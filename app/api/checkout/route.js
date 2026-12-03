import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { getDeliveryFee, allocateCheckoutDeliveryFee } from "@/lib/delivery/pricing.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const lines = Array.isArray(body.items) ? body.items : [];
    const addressInput = body.address || {};
    const paymentMethod = body.paymentMethod;
    if (!lines.length || lines.length > 50) return NextResponse.json({error:"Your cart is empty or too large."},{status:400});
    if (!["COD","FLUTTERWAVE"].includes(paymentMethod)) return NextResponse.json({error:"Choose a supported payment method."},{status:400});
    const required = ["name","email","street","city","state","zip","country","phone"];
    if (required.some(key=>typeof addressInput[key]!=="string" || !addressInput[key].trim()) || !/^\S+@\S+\.\S+$/.test(addressInput.email)) return NextResponse.json({error:"Complete a valid delivery address."},{status:400});
    const ids = [...new Set(lines.map(x=>x.productId).filter(x=>typeof x==="string"))];
    if (!ids.length || ids.length !== lines.length) return NextResponse.json({error:"Invalid cart items."},{status:400});
    const quantities = new Map();
    for (const line of lines) { const q=Number(line.quantity); if(!Number.isInteger(q)||q<1||q>50) return NextResponse.json({error:"Invalid item quantity."},{status:400}); quantities.set(line.productId,q); }
    const products = await prisma.product.findMany({where:{id:{in:ids},inStock:true,store:{isActive:true,status:"approved"}},include:{store:true}});
    if(products.length!==ids.length) return NextResponse.json({error:"One or more products are unavailable. Refresh your cart."},{status:409});
    const groups = new Map();
    for(const product of products){ const list=groups.get(product.storeId)||[]; list.push({product,quantity:quantities.get(product.id)}); groups.set(product.storeId,list); }
    const subtotal = products.reduce((sum,p)=>sum+p.price*quantities.get(p.id),0);
    const fee = getDeliveryFee(addressInput.city,addressInput.state);
    const allocations = new Map(allocateCheckoutDeliveryFee([...groups.keys()],fee).map(x=>[x.storeId,x.deliveryFee]));
    const checkoutRef = "KM-"+randomUUID();
    const secret=process.env.FLW_SECRET_KEY;
    const appUrl=(process.env.NEXT_PUBLIC_APP_URL||"").replace(/\\/$/, "");
    if (paymentMethod === "FLUTTERWAVE" && (!secret || !appUrl.startsWith("https://"))) {
      return NextResponse.json({error:"Online payment is temporarily unavailable. Please choose cash on delivery."},{status:503});
    }
    const created = await prisma.$transaction(async tx=>{
      const address=await tx.address.create({data:{userId:user.id,...Object.fromEntries(required.map(k=>[k,addressInput[k].trim()]))}});
      const orders=[];
      for(const [storeId,group] of groups){
        const itemTotal=group.reduce((s,x)=>s+x.product.price*x.quantity,0);
        const allocatedFee=allocations.get(storeId)||0;
        const order=await tx.order.create({data:{
          total:itemTotal+allocatedFee,deliveryFee:allocatedFee,userId:user.id,storeId,addressId:address.id,
          paymentMethod,isPaid:false,paymentReference:paymentMethod==="FLUTTERWAVE"?checkoutRef:null,
          orderItems:{create:group.map(x=>({productId:x.product.id,quantity:x.quantity,price:x.product.price}))}
        }});
        orders.push(order);
      }
      return orders;
    });
    if(paymentMethod==="COD") return NextResponse.json({orders:created.map(x=>x.id),total:subtotal+fee},{status:201});
    const secret=process.env.FLW_SECRET_KEY;
    const appUrl=(process.env.NEXT_PUBLIC_APP_URL||"").replace(/\/$/,"");
    if(!secret || !appUrl.startsWith("https://")) return NextResponse.json({error:"Online payment is temporarily unavailable. Please choose cash on delivery."},{status:503});
    const flw=await fetch("https://api.flutterwave.com/v3/payments",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({
      tx_ref:checkoutRef,amount:Math.round((subtotal+fee)*100)/100,currency:"NGN",
      redirect_url:appUrl+"/api/payments/flutterwave/callback",
      customer:{email:user.email,name:user.name,phonenumber:addressInput.phone},
      customizations:{title:"KebbiMart",description:"Marketplace order"}
    })});
    const result=await flw.json();
    if(!flw.ok || result.status!=="success" || !result.data?.link) {
      await prisma.order.updateMany({where:{id:{in:created.map(x=>x.id)}},data:{paymentReference:null}});
      return NextResponse.json({error:"Flutterwave could not start payment. Please retry or choose cash on delivery."},{status:502});
    }
    return NextResponse.json({paymentLink:result.data.link,reference:checkoutRef,total:subtotal+fee},{status:201});
  } catch(error) {
    if(error instanceof AuthorizationError) return NextResponse.json({error:error.message},{status:error.message.includes("required")?401:403});
    console.error("Checkout failed",error instanceof Error?error.message:"unknown");
    return NextResponse.json({error:"Unable to create your order."},{status:500});
  }
}
