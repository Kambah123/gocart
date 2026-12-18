import {requireUser,AuthorizationError} from "@/lib/auth/authorization"
import {prisma} from "@/lib/db/prisma"
import {statusLabel} from "@/lib/orders/status"

function fail(e){return Response.json({error:"Unable to load notifications."},{status:e instanceof AuthorizationError?e.status:500})}
export async function GET(){
 try{
  const user=await requireUser(),admin=user.role==="ADMIN"
  const shop=await prisma.store.findUnique({where:{userId:user.id}})
  const recent={take:40,orderBy:{updatedAt:"desc"}}
  const [orders,requests,applications]=await Promise.all([
    prisma.order.findMany({...recent,where:admin?{}:{OR:[{userId:user.id},...(shop?.isActive?[{storeId:shop.id}]:[])]},select:{id:true,userId:true,status:true,updatedAt:true,isPaid:true,releasedAt:true,paymentMethod:true,reviewTransaction:true}}),
    prisma.moneyRequest.findMany({...recent,where:admin?{}:{userId:user.id}}),
    admin?prisma.store.findMany({...recent,where:{status:"pending"}}):[]
  ])
  const items=[]
  const add=(row,title,href)=>items.push({title,href,date:row.updatedAt,unread:!user.noticesSeenAt||row.updatedAt>user.noticesSeenAt})
  if(shop)add(shop,shop.name+" · "+shop.status,"/create-store")
  for(const s of applications)add(s,"Seller application · "+s.name,"/admin/approve")
  for(const o of orders){
    const own=o.userId===user.id
    const status=o.reviewTransaction?"Payment review":o.releasedAt?"Expired":statusLabel(o.status)+(o.isPaid?" · Paid":o.paymentMethod==="COD"?" · Cash on delivery":" · Awaiting payment")
    add(o,(own?"Purchase ":admin?"Order ":"Sale ")+o.id.slice(-8)+" · "+status,own?"/orders":admin?"/admin/orders":"/store/orders")
  }
  for(const r of requests)add(r,(r.kind==="REFUND"?"Refund":"Withdrawal")+" · "+r.state,admin?"/admin/requests":r.kind==="REFUND"?"/orders":"/store/wallet")
  return Response.json({items:items.sort((a,b)=>b.date-a.date)})
 }catch(e){return fail(e)}
}
export async function PATCH(){
 try{
  const user=await requireUser()
  await prisma.user.update({where:{id:user.id},data:{noticesSeenAt:new Date()}})
  return Response.json({ok:true})
 }catch(e){return fail(e)}
}