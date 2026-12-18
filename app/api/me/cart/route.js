import {requireUser, AuthorizationError} from "@/lib/auth/authorization"
import {cleanCart} from "@/lib/cart.mjs"
import {prisma} from "@/lib/db/prisma"

function fail(e){
 return Response.json({error:"Unable to sync this cart."},{status:e instanceof AuthorizationError?e.status:500})
}
export async function GET(){
 try{
  const user=await requireUser()
  return Response.json({owner:user.id,items:cleanCart(user.cart)},{headers:{"Cache-Control":"private, no-store"}})
 }catch(e){return fail(e)}
}
export async function PUT(req){
 try{
  const user=await requireUser()
  const {owner,items}=await req.json()
  if(owner!==user.id)return Response.json({error:"Account changed."},{status:403})
  const cart=cleanCart(items)
  if(!items||typeof items!=="object"||Array.isArray(items)||Object.keys(cart).length!==Object.keys(items).length)
   return Response.json({error:"Invalid cart."},{status:400})
  await prisma.user.update({where:{id:user.id},data:{cart}})
  return Response.json({ok:true})
 }catch(e){return fail(e)}
}