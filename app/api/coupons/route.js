import { requireRole,requireUser,AuthorizationError } from "@/lib/auth/authorization"
import { prisma } from "@/lib/db/prisma"
import { usable } from "@/lib/coupons.mjs"

const fail=(error,status=400)=>Response.json({error},{status})
function error(e){
 if(e instanceof AuthorizationError)return fail(e.message,e.status)
 if(e.code==="P2002")return fail("That code already exists.",409)
 return fail("Could not update coupons.",500)
}
export async function GET(request){
 try{
  const code=new URL(request.url).searchParams.get("code")
  if(code!==null){
   await requireUser()
   const coupon=await prisma.coupon.findUnique({where:{code:code.trim().toUpperCase()}})
   if(!usable(coupon))return fail("This code is invalid or has expired.",404)
   return Response.json({code:coupon.code,discount:coupon.discount})
  }
  await requireRole("ADMIN")
  return Response.json({coupons:await prisma.coupon.findMany({orderBy:{createdAt:"desc"}})})
 }catch(e){return error(e)}
}
export async function POST(request){
 try{
  await requireRole("ADMIN")
  const body=await request.json()
  const code=String(body.code||"").trim().toUpperCase(),discount=Number(body.discount)
  const expiresAt=new Date(body.date+"T23:59:59.999+01:00")
  const data={code,discount,expiresAt,description:discount+"% off products",isPublic:false,forNewUser:false,forMember:false}
  if(!/^[A-Z0-9_-]{3,24}$/.test(code)||!usable(data))return fail("Choose a 3–24 character code, 1–99% discount and a valid expiry.")
  return Response.json({coupon:await prisma.coupon.create({data})},{status:201})
 }catch(e){return error(e)}
}
export async function PATCH(request){
 try{
  await requireRole("ADMIN")
  const {code}=await request.json()
  if(typeof code!=="string" || !code)return fail("Select a coupon.")
  await prisma.coupon.update({where:{code},data:{expiresAt:new Date()}})
  return Response.json({ok:true})
 }catch(e){return error(e)}
}