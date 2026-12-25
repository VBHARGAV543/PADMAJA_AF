import { NextRequest,NextResponse } from "next/server";
import Razorpay from "razorpay";
import { userSupabase } from "@/lib/server-supabase";
export const runtime="nodejs";
export async function POST(req:NextRequest){try{
 const auth=req.headers.get("authorization")||"";const token=auth.startsWith("Bearer ")?auth.slice(7):"";if(!token)return NextResponse.json({error:"Sign in required"},{status:401});
 const body=await req.json();const addressId=String(body.addressId||"");const items=body.items as {product_id:string;quantity:number}[];
 if(!addressId||!Array.isArray(items)||!items.length||items.length>30)return NextResponse.json({error:"Invalid checkout details"},{status:400});
 const sb=userSupabase(token);const {data:{user},error:authError}=await sb.auth.getUser(token);if(authError||!user)return NextResponse.json({error:"Invalid session"},{status:401});
 const {data:address,error:addressError}=await sb.from("addresses").select("id").eq("id",addressId).eq("user_id",user.id).single();if(addressError||!address)return NextResponse.json({error:"Select a valid delivery address"},{status:400});
 const ids=[...new Set(items.map(i=>i.product_id))];if(ids.length!==items.length)return NextResponse.json({error:"Duplicate cart entries are not allowed"},{status:400});
 const {data:products,error}=await sb.from("products").select("id,price,stock,active").in("id",ids);if(error||!products||products.length!==items.length)return NextResponse.json({error:"Some products are unavailable"},{status:400});
 let subtotal=0;for(const item of items){if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>100)return NextResponse.json({error:"Invalid quantity"},{status:400});const p=products.find(x=>x.id===item.product_id);if(!p||!p.active||p.stock<item.quantity)return NextResponse.json({error:"Insufficient stock for one or more products"},{status:409});subtotal+=Number(p.price)*item.quantity;}
 const delivery=subtotal<1500?80:0;const amount=Math.round((subtotal+delivery)*100);const keyId=process.env.RAZORPAY_KEY_ID;const secret=process.env.RAZORPAY_KEY_SECRET;if(!keyId||!secret)return NextResponse.json({error:"Razorpay test credentials are not configured"},{status:503});
 const razorpay=new Razorpay({key_id:keyId,key_secret:secret});const order=await razorpay.orders.create({amount,currency:"INR",receipt:`pa_${Date.now()}`,notes:{user_id:user.id,address_id:addressId,cart_hash:Buffer.from(JSON.stringify(items)).toString("base64").slice(0,240)}});
 return NextResponse.json({razorpayOrderId:order.id,amount:order.amount,currency:order.currency,keyId,items,deliveryFee:delivery});
 }catch(e){console.error("Razorpay create-order failed",e);return NextResponse.json({error:"Unable to start test payment. Please try again."},{status:500});}}
