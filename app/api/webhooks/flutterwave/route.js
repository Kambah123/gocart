import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { verifyFlutterwaveTransaction } from "@/lib/payments/flutterwave";

export const runtime="nodejs";
export async function POST(request) {
  const secret=process.env.FLW_WEBHOOK_SECRET_HASH, supplied=request.headers.get("verif-hash")||"";
  if(!secret || Buffer.byteLength(supplied)!==Buffer.byteLength(secret) || !timingSafeEqual(Buffer.from(supplied),Buffer.from(secret))) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const body=await request.json(), id=body?.data?.id, ref=body?.data?.tx_ref;
    if(!id || !ref) return NextResponse.json({received:true});
    const result=await verifyFlutterwaveTransaction(String(id),String(ref));
    if(result.reason==="verification_failed") return NextResponse.json({received:false},{status:503});
    if(!result.ok) return NextResponse.json({received:true,verified:false});
    return NextResponse.json({received:true,verified:true});
  } catch(error) { console.error("Flutterwave webhook failed",error); return NextResponse.json({error:"Webhook processing failed"},{status:500}); }
}
