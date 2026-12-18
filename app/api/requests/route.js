import {prisma} from "@/lib/db/prisma"
import {requireUser,requireRole,AuthorizationError} from "@/lib/auth/authorization"
import {balance} from "@/lib/wallet.mjs"

const deny=(message,status=400)=>{throw new AuthorizationError(message,status)}
function failure(e){
 if(e instanceof AuthorizationError)return Response.json({error:e.message},{status:e.status})
 if(["P2002","P2034"].includes(e.code))return Response.json({error:"This request already exists or has changed. Refresh to check."},{status:409})
 return Response.json({error:"Unable to process this request."},{status:500})
}
async function vendor(db,user){
 const store=await db.store.findUnique({where:{userId:user.id}})
 if(!store?.isActive||store.status!=="approved"||!["VENDOR","ADMIN"].includes(user.role))deny("An active shop is required.",403)
 return store
}
async function wallet(db,storeId){
 const orders=await db.order.findMany({where:{storeId,isPaid:true},select:{id:true,isPaid:true,reviewTransaction:true,releasedAt:true,total:true,deliveryFee:true,commissionRate:true,paymentMethod:true,status:true}})
 const requests=await db.moneyRequest.findMany({where:{storeId,state:{not:"DECLINED"}}})
 return balance(orders,requests)
}
export async function GET(req){
 try{
  const view=new URL(req.url).searchParams.get("view")
  const user=view==="admin"?await requireRole("ADMIN"):await requireUser()
  const shop=view==="store"?await vendor(prisma,user):null
  const where=view==="admin"?{}:shop?{storeId:shop.id,kind:"WITHDRAWAL"}:{userId:user.id,kind:"REFUND"}
  const requests=await prisma.moneyRequest.findMany({where,orderBy:{createdAt:"desc"}})
  const shops=view==="admin"?await prisma.store.findMany({where:{id:{in:requests.map(r=>r.storeId)}},select:{id:true,name:true,userId:true}}):[]
  const list=requests.map(r=>{
    const store=shops.find(s=>s.id===r.storeId)
    return {...r,shop:store?.name,canReview:view==="admin"&&r.userId!==user.id&&store?.userId!==user.id}
  })
  return Response.json({requests:list,wallet:shop?await wallet(prisma,shop.id):null})
 }catch(e){return failure(e)}
}
export async function POST(req){
 try{
  const user=await requireUser()
  const {kind,orderId,amount,reason,requestKey}=await req.json()
  if(typeof requestKey!=="string"||!/^[a-f0-9-]{36}$/i.test(requestKey))deny("Reload the page and retry.")
  const base={userId:user.id,requestKey,kind}
  const result=await prisma.$transaction(async tx=>{
   if(kind==="REFUND"){
    if(typeof orderId!=="string"||!orderId||typeof reason!=="string"||reason.trim().length<5||reason.length>500)deny("Describe the issue in 5 to 500 characters.")
    const order=await tx.order.findFirst({where:{id:orderId,userId:user.id,isPaid:true,status:"DELIVERED",releasedAt:null,reviewTransaction:null}})
    if(!order)deny("Only your own delivered, paid orders qualify.",403)
    return tx.moneyRequest.create({data:{...base,orderId,reason:reason.trim(),amount:order.total,storeId:order.storeId}})
   }
   if(kind!=="WITHDRAWAL"||!Number.isSafeInteger(Math.round(amount*100))||amount!==Math.round(amount*100)/100||amount<=0)deny("Enter a positive amount with at most two decimal places.")
   const store=await vendor(tx,user)
   const funds=await wallet(tx,store.id)
   if(amount>funds.available)deny("Amount exceeds available online earnings.",409)
   return tx.moneyRequest.create({data:{...base,storeId:store.id,amount,reason:"Vendor withdrawal"}})
  },{isolationLevel:"Serializable",timeout:15000})
  return Response.json({request:result},{status:201})
 }catch(e){return failure(e)}
}
export async function PATCH(req){
 try{
  const admin=await requireRole("ADMIN")
  const {id,state,response}=await req.json()
  if(!id||typeof id!=="string"||!["APPROVED","DECLINED"].includes(state)||typeof response!=="string"||response.trim().length<3||response.length>300)deny("Add a short decision note.")
  await prisma.$transaction(async tx=>{
   const row=await tx.moneyRequest.findUnique({where:{id}})
   if(!row||row.state!=="PENDING")deny("This request is no longer pending.",409)
   const store=await tx.store.findUnique({where:{id:row.storeId}})
   if(admin.id===row.userId||admin.id===store?.userId)deny("Another administrator must review this request.",403)
   if(state==="APPROVED"&&row.kind==="WITHDRAWAL"&&(!store?.isActive||(await wallet(tx,row.storeId)).shortfall>0))deny("Review the shop and balance before approval.",409)
   const result=await tx.moneyRequest.updateMany({where:{id,state:"PENDING"},data:{reviewerId:admin.id,state,response:response.trim()}})
   if(!result.count)deny("Already reviewed.",409)
  },{isolationLevel:"Serializable",timeout:15000})
  return Response.json({ok:true})
 }catch(e){return failure(e)}
}