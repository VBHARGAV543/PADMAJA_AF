import { NextRequest,NextResponse } from "next/server";
import { createHmac,timingSafeEqual } from "node:crypto";
import { userSupabase } from "@/lib/server-supabase";
export const runtime="nodejs";
export async function POST(req:NextRequest){try{
 const auth=req.headers.get("authorization")||"";const token=auth.startsWith("Bearer ")?auth.slice(7):"";if(!token)return NextResponse.json({error:"Sign in required"},{status:401});
 const body=await req.json();const orderId=String(body.razorpay_order_id||"");const paymentId=String(body.razorpay_payment_id||"");const signature=String(body.razorpay_signature||"");const addressId=String(body.addressId||"");const items=body.items as {product_id:string;quantity:number}[];
 if(!orderId||!paymentId||!signature||!addressId||!Array.isArray(items)||!items.length)return NextResponse.json({error:"Missing payment verification details"},{status:400});
 const secret=process.env.RAZORPAY_KEY_SECRET;if(!secret)return NextResponse.json({error:"Payment verification is not configured"},{status:503});
 const expected=createHmac("sha256",secret).update(orderId+"|"+paymentId).digest();let supplied:Buffer;try{supplied=Buffer.from(signature,"hex")}catch{return NextResponse.json({error:"Invalid payment signature"},{status:400})}if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return NextResponse.json({error:"Payment signature verification failed"},{status:400});
 const sb=userSupabase(token);const {data:{user},error:authError}=await sb.auth.getUser(token);if(authError||!user)return NextResponse.json({error:"Invalid session"},{status:401});
 const {data:order,error}=await sb.rpc("place_order",{p_address_id:addressId,p_items:items,p_payment_method:"razorpay",p_notes:"Razorpay test payment"});if(error||!order?.id)return NextResponse.json({error:error?.message||"Unable to create order"},{status:400});
 const {error:confirmError}=await sb.rpc("confirm_razorpay_payment",{p_order_id:order.id,p_payment_id:paymentId});if(confirmError){console.error("Payment captured but database confirmation failed",confirmError);return NextResponse.json({error:"Payment was verified but order confirmation needs support. Contact the store with payment ID "+paymentId},{status:500});}
 return NextResponse.json({success:true,order});
 }catch(e){console.error("Razorpay verification failed",e);return NextResponse.json({error:"Unable to verify payment"},{status:500});}}
