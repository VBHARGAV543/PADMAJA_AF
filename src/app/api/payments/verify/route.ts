import { NextRequest,NextResponse } from "next/server";
import { createHmac,timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { userSupabase } from "@/lib/server-supabase";
export const runtime="nodejs";
export async function POST(req:NextRequest){try{
 const auth=req.headers.get("authorization")||"";const token=auth.startsWith("Bearer ")?auth.slice(7):"";if(!token)return NextResponse.json({error:"Sign in required"},{status:401});
 const body=await req.json();const orderId=String(body.razorpay_order_id||"");const paymentId=String(body.razorpay_payment_id||"");const signature=String(body.razorpay_signature||"");const addressId=String(body.addressId||"");const items=body.items as {product_id:string;quantity:number}[];
 if(!orderId||!paymentId||!signature||!addressId||!Array.isArray(items)||!items.length||items.length>30)return NextResponse.json({error:"Missing payment verification details"},{status:400});
 const keyId=process.env.RAZORPAY_KEY_ID;const secret=process.env.RAZORPAY_KEY_SECRET;if(!keyId||!secret)return NextResponse.json({error:"Payment verification is not configured"},{status:503});
 const expected=createHmac("sha256",secret).update(orderId+"|"+paymentId).digest();let supplied:Buffer;try{supplied=Buffer.from(signature,"hex")}catch{return NextResponse.json({error:"Invalid payment signature"},{status:400})}if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return NextResponse.json({error:"Payment signature verification failed"},{status:400});
 const sb=userSupabase(token);const {data:{user},error:authError}=await sb.auth.getUser(token);if(authError||!user)return NextResponse.json({error:"Invalid session"},{status:401});
 const {data:address,error:addressError}=await sb.from("addresses").select("id").eq("id",addressId).eq("user_id",user.id).single();if(addressError||!address)return NextResponse.json({error:"Delivery address does not belong to this account"},{status:400});
 const ids=[...new Set(items.map(i=>i.product_id))];if(ids.length!==items.length)return NextResponse.json({error:"Duplicate cart entries are not allowed"},{status:400});
 let subtotal=0;for(const item of items){if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>100)return NextResponse.json({error:"Invalid quantity"},{status:400})}
 const {data:products,error:productsError}=await sb.from("products").select("id,price,stock,active").in("id",ids);if(productsError||!products||products.length!==items.length)return NextResponse.json({error:"One or more products are unavailable"},{status:400});
 for(const item of items){const p=products.find(x=>x.id===item.product_id);if(!p||!p.active||p.stock<item.quantity)return NextResponse.json({error:"Insufficient stock for one or more products"},{status:409});subtotal+=Number(p.price)*item.quantity}
 const delivery=subtotal<1500?80:0;const expectedAmount=Math.round((subtotal+delivery)*100);
 const razorpay=new Razorpay({key_id:keyId,key_secret:secret});const razorpayOrder=await razorpay.orders.fetch(orderId);const razorpayPayment=await razorpay.payments.fetch(paymentId);
 const cartHash=Buffer.from(JSON.stringify(items)).toString("base64").slice(0,240);
 if(razorpayOrder.id!==orderId||razorpayOrder.amount!==expectedAmount||razorpayOrder.currency!=="INR"||razorpayOrder.notes?.user_id!==user.id||razorpayOrder.notes?.address_id!==addressId||razorpayOrder.notes?.cart_hash!==cartHash)return NextResponse.json({error:"Payment order does not match this cart or account"},{status:400});
 if(razorpayPayment.order_id!==orderId||razorpayPayment.amount!==expectedAmount||razorpayPayment.currency!=="INR"||razorpayPayment.status!=="captured")return NextResponse.json({error:"Payment is not captured for the expected amount. Please retry or contact support."},{status:409});
 const {data:order,error}=await sb.rpc("place_order",{p_address_id:addressId,p_items:items,p_payment_method:"razorpay",p_notes:"Razorpay test payment"});
 if(error||!order?.id)return NextResponse.json({error:error?.message||"Unable to create order"},{status:400});
 const {error:confirmError}=await sb.rpc("confirm_razorpay_payment",{p_order_id:order.id,p_payment_id:paymentId});if(confirmError){console.error("Payment captured but database confirmation failed",confirmError);return NextResponse.json({error:"Payment was verified but order confirmation needs support. Contact the store with payment ID "+paymentId},{status:500})}
 return NextResponse.json({success:true,order});
 }catch(e){console.error("Razorpay verification failed",e);return NextResponse.json({error:"Unable to verify payment. If money was debited, contact the store with your Razorpay payment ID."},{status:500})}}
