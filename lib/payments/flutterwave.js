import { prisma } from "@/lib/db/prisma";

export async function verifyFlutterwaveTransaction(transactionId, expectedReference) {
  const secret=process.env.FLW_SECRET_KEY;
  if(!secret || !transactionId || !expectedReference) return {ok:false,reason:"missing_details"};
  const response=await fetch("https://api.flutterwave.com/v3/transactions/"+encodeURIComponent(transactionId)+"/verify",{headers:{Authorization:"Bearer "+secret}});
  if(!response.ok) return {ok:false,reason:"verification_failed"};
  const result=await response.json(), tx=result.data;
  if(result.status!=="success" || tx?.status!=="successful" || tx?.tx_ref!==expectedReference || tx?.currency!=="NGN") return {ok:false,reason:"payment_mismatch"};
  const orders=await prisma.order.findMany({where:{paymentReference:expectedReference,paymentMethod:"FLUTTERWAVE"}});
  if(!orders.length) return {ok:false,reason:"order_not_found"};
  const expected=Math.round(orders.reduce((sum,o)=>sum+o.total,0)*100)/100;
  if(Number(tx.amount)<expected || Number(tx.charged_amount)<expected) return {ok:false,reason:"amount_mismatch"};
  await prisma.order.updateMany({where:{paymentReference:expectedReference,paymentMethod:"FLUTTERWAVE"},data:{isPaid:true}});
  return {ok:true,orderIds:orders.map(o=>o.id)};
}
