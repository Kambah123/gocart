import { getCommissionRatePercent } from "@/lib/monetization/commission.mjs";
import { discounted,usable } from "@/lib/coupons.mjs";
import { NextResponse } from "next/server";
import { reserve, releaseExpired, CheckoutConflict, HOLD_MINUTES } from "@/lib/orders/inventory.mjs";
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
    const checkoutKey = body?.checkoutKey;
    if (typeof checkoutKey !== "string" || !/^[0-9a-f-]{36}$/i.test(checkoutKey)) {
      return NextResponse.json({error:"Refresh your cart before checking out."},{status:400});
    }
    const lines = Array.isArray(body.items) ? body.items : [];
    const addressInput = body.address || {};
    const paymentMethod = body.paymentMethod;
    if (!lines.length || lines.length > 50) return NextResponse.json({error:"Your cart is empty or too large."},{status:400});
    if (!["COD","FLUTTERWAVE"].includes(paymentMethod)) return NextResponse.json({error:"Choose a supported payment method."},{status:400});
    const required = ["name","email","street","city","state","zip","country","phone"];
    if (required.some(key=>typeof addressInput[key]!=="string" || !addressInput[key].trim()) || !/^\S+@\S+\.\S+$/.test(addressInput.email)) return NextResponse.json({error:"Complete a valid delivery address."},{status:400});
    const ids = [...new Set(lines.map(x=>x?.productId).filter(x=>typeof x==="string"))];
    if (!ids.length || ids.length !== lines.length) return NextResponse.json({error:"Invalid cart items."},{status:400});
    const quantities = new Map();
    for (const line of lines) { const q=Number(line.quantity); if(!Number.isInteger(q)||q<1||q>50) return NextResponse.json({error:"Invalid item quantity."},{status:400}); quantities.set(line.productId,q); }
    await releaseExpired(prisma);
    const duplicate = await prisma.order.findFirst({where:{userId:user.id,checkoutKey},select:{id:true}});
    if (duplicate) throw new CheckoutConflict("This checkout already exists. Check My orders before retrying.");
    const products = await prisma.product.findMany({where:{id:{in:ids},adminHidden:false, inStock:true,store:{isActive:true,status:"approved"}},include:{store:true}});
    if(products.length!==ids.length || products.some(p=>p.stock<quantities.get(p.id))) return NextResponse.json({error:"One or more products are unavailable. Refresh your cart."},{status:409});
    const groups = new Map();
    for(const product of products){ const list=groups.get(product.storeId)||[]; list.push({product,quantity:quantities.get(product.id)}); groups.set(product.storeId,list); }
    const code=String(body.couponCode||"").trim().toUpperCase();
    const coupon=code ? await prisma.coupon.findUnique({where:{code}}) : null;
    if(code&&!usable(coupon)) throw new CheckoutConflict("Discount code expired or disabled.");
    const unit = product=>discounted(product.price,coupon?.discount);
    const subtotal = products.reduce((sum,p)=>sum+Math.round(unit(p)*100)*quantities.get(p.id),0)/100;
    const fee = getDeliveryFee(addressInput.city,addressInput.state);
    const total = Math.round((subtotal + fee)*100)/100;
    if (body.total !== total) throw new CheckoutConflict("Your total changed. Refresh the cart to review it.");
    const allocations = new Map(allocateCheckoutDeliveryFee([...groups.keys()],fee).map(x=>[x.storeId,x.deliveryFee]));
    const checkoutRef = "KM-"+randomUUID();
    const secret=process.env.FLW_SECRET_KEY;
    const appUrl=(process.env.NEXT_PUBLIC_APP_URL||"").replace(/\/$/, "");
    if (paymentMethod === "FLUTTERWAVE" && (!secret || !process.env.FLW_WEBHOOK_SECRET_HASH || !appUrl.startsWith("https://"))) {
      return NextResponse.json({error:"Online payment is temporarily unavailable. Please choose cash on delivery."},{status:503});
    }
    // A failed hosted-checkout request must not leave an address or seller orders.
    // Do not return the hosted link until every seller order has committed.
    let paymentLink;
    if (paymentMethod === "FLUTTERWAVE") {
      const flw=await fetch("https://api.flutterwave.com/v3/payments",{method:"POST",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({
        tx_ref:checkoutRef,amount:total,configurations:{session_duration:HOLD_MINUTES-5},currency:"NGN",
        redirect_url:appUrl+"/api/payments/flutterwave/callback",
        customer:{email:user.email,name:user.name,phonenumber:addressInput.phone},
        customizations:{title:"KebbiMart",description:"Marketplace order"}
      })});
      const result=await flw.json();
      if(!flw.ok || result.status!=="success" || typeof result.data?.link !== "string" || !result.data.link.startsWith("https://checkout.flutterwave.com/")) {
        return NextResponse.json({error:"Flutterwave could not start payment. Please retry or choose cash on delivery."},{status:502});
      }
      paymentLink = result.data.link;
    }
    const reservedUntil = paymentLink ? new Date(Date.now() + HOLD_MINUTES * 60000) : null;
    const created = await prisma.$transaction(async tx=>{
      if(code){
        const current=await tx.coupon.findUnique({where:{code}});
        if(!usable(current)||current.discount!==coupon.discount) throw new CheckoutConflict("Discount code changed. Check your cart.");
      }
      await reserve(tx, products, quantities);
      const address=await tx.address.create({data:{userId:user.id,...Object.fromEntries(required.map(k=>[k,addressInput[k].trim()]))}});
      const orders=[];
      for(const [storeId,group] of groups){
        const itemTotal=group.reduce((s,x)=>s+Math.round(unit(x.product)*100)*x.quantity,0)/100;
        const allocatedFee=allocations.get(storeId)||0;
        const order=await tx.order.create({data:{
          isCouponUsed:!!code,coupon:code?{code,discount:coupon.discount}:{},total:Math.round((itemTotal+allocatedFee)*100)/100,deliveryFee:allocatedFee,userId:user.id,storeId,addressId:address.id,
          commissionRate:getCommissionRatePercent(),checkoutKey,reservedUntil,paymentMethod,isPaid:false,paymentReference:paymentMethod==="FLUTTERWAVE"?checkoutRef:null,
          orderItems:{create:group.map(x=>({productId:x.product.id,productName:x.product.name,quantity:x.quantity,price:unit(x.product)}))}
        }});
        orders.push(order);
      }
      // Clear only the exact submitted cart. Keep any edits from another device.
      if(paymentMethod==="COD"){
        const submitted=Object.fromEntries(quantities);
        await tx.user.updateMany({where:{id:user.id,cart:{equals:submitted}},data:{cart:{}}});
      }
      return orders;
    }, { timeout: 15000 });
    if(paymentMethod==="COD") return NextResponse.json({orders:created.map(x=>x.id),total},{status:201});
    return NextResponse.json({paymentLink,reference:checkoutRef,total},{status:201});
  } catch(error) {
    if (error instanceof CheckoutConflict) return NextResponse.json({error:error.message},{status:409});
    if (error?.code==="P2002") return NextResponse.json({error:"Order already submitted. Check My orders."},{status:409});
    if (error?.name==="TimeoutError") return NextResponse.json({error:"Payment service timed out. Please retry."},{status:502});
    if(error instanceof AuthorizationError) return NextResponse.json({error:error.message},{ status: error.status ?? 403 });
    console.error("Checkout failed",error instanceof Error?error.message:"unknown");
    return NextResponse.json({error:"Unable to create your order."},{status:500});
  }
}
