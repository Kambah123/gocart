import { prisma } from "@/lib/db/prisma";
import { requireUser,AuthorizationError } from "@/lib/auth/authorization";
export async function POST(request){
  try {
    const user=await requireUser()
    const {orderId,productId,rating,review=""}=await request.json()
    if(typeof orderId!=="string"||typeof productId!=="string"||typeof review!=="string"||review.length>1000||!Number.isInteger(rating)||rating<1||rating>5)
      return Response.json({error:"Choose one to five stars and use up to 1,000 characters."},{status:400})
    const order=await prisma.order.findFirst({where:{id:orderId,userId:user.id,status:"DELIVERED",isPaid:true,releasedAt:null,orderItems:{some:{productId}}},select:{id:true}})
    if(!order)return Response.json({error:"Only delivered purchases can be reviewed."},{status:403})
    const saved={orderId,productId,userId:user.id,rating,review:review.trim()}
    const created=await prisma.rating.createMany({data:[saved],skipDuplicates:true})
    if(!created.count)return Response.json({error:"Already reviewed. Refresh your orders."},{status:409})
    return Response.json({rating:saved},{status:201})
  } catch(e) {
    if(e.code==="P2002")return Response.json({error:"Already reviewed. Refresh your orders."},{status:409})
    return Response.json({error:"Unable to save the rating."},{status:e instanceof AuthorizationError?e.status:500})
  }
}