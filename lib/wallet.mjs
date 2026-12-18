import {vendorNetForOrder} from "./monetization/commission.mjs"
const cents = amount => Math.round(amount*100)
export function balance(orders,requests) {
 const holds=requests.filter(r=>r.state!=="DECLINED")
 const disputed=new Set(holds.filter(r=>r.kind==="REFUND").map(r=>r.orderId))
 let cash=0, online=0, reserve=0, transit=0
 for(const order of orders){
  if(!order.isPaid || order.releasedAt || order.reviewTransaction)continue
  const net=cents(vendorNetForOrder(order))
  if(order.paymentMethod==="COD"){cash+=net;continue}
  if(order.paymentMethod!=="FLUTTERWAVE")continue
  if(order.status!=="DELIVERED"){transit+=net;continue}
  online+=net
  if(disputed.has(order.id))reserve+=net
 }
 const withdrawals=holds.filter(r=>r.kind==="WITHDRAWAL").reduce((n,r)=>n+cents(r.amount),0)
 return {cash:cash/100,online:online/100,transit:transit/100,refundHold:reserve/100,withdrawals:withdrawals/100,
   available:Math.max(0,online-reserve-withdrawals)/100,shortfall:Math.max(0,withdrawals+reserve-online)/100}
}