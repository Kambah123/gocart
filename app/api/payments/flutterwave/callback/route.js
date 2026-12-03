import { NextResponse } from "next/server";
import { verifyFlutterwaveTransaction } from "@/lib/payments/flutterwave";

export const runtime="nodejs";
export async function GET(request) {
  const url=new URL(request.url), status=url.searchParams.get("status"), id=url.searchParams.get("transaction_id"), ref=url.searchParams.get("tx_ref");
  const base=(process.env.NEXT_PUBLIC_APP_URL||url.origin).replace(/\/$/,"");
  if(status!=="successful" || !id || !ref) return NextResponse.redirect(base+"/orders?payment=failed");
  try {
    const result=await verifyFlutterwaveTransaction(id,ref);
    return NextResponse.redirect(base+(result.ok?"/orders?payment=success":"/orders?payment=pending"));
  } catch(error) { console.error("Flutterwave callback failed",error); return NextResponse.redirect(base+"/orders?payment=pending"); }
}
