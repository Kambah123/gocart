import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { releaseExpired } from "../lib/orders/inventory.mjs";

const url = process.env.KEBBIMART_DATABASE_URL;
if (process.env.VERCEL_ENV !== "preview" || new URL(url).searchParams.get("schema") !== "kebbimart_preview") {
    throw Error("Integration tests require the isolated preview database.");
}
const db = new PrismaClient({ datasourceUrl: url });
const self = import.meta.url;
const hook = registerHooks({
    resolve(spec, context, next) {
        if (spec === "next/server") return next("next/server.js",context);
        if (["server-only","@/lib/db/prisma","@/lib/auth/server"].includes(spec)) {
            return { shortCircuit:true, url:new URL("./preview-fixtures.mjs",self).href };
        }
        if (spec.startsWith("@/")) {
            const file = "../" + spec.slice(2) + (spec.endsWith(".mjs") ? "" : ".js");
            return { shortCircuit:true, url:new URL(file,self).href };
        }
        return next(spec,context);
    },
});
const { fixture } = await import("./preview-fixtures.mjs");
const route = name => import("../app/api/" + name + "/route.js");
const stores = await route("stores");
const review = await route("admin/stores");
const upload = await route("uploads");
const catalog = await route("products");
const checkout = await route("checkout");
const orders = await route("me/store-orders");
const webhook = await route("webhooks/flutterwave");
const adminOverview = await route("admin/overview");
const callback = await route("payments/flutterwave/callback");
const productRoute = await route("products/[id]");
const myStore = await route("me/store");
const myProducts = await route("me/products");
const myOrders = await route("me/orders");
const adminProducts = await route("admin/products");
const adminOrders = await route("admin/orders");
const commissions = await route("admin/commissions");
const ratings = await route("me/ratings");
const coupons = await route("coupons");
hook.deregister();

const admin = randomUUID(), vendor = randomUUID(), buyer = randomUUID();
const rollback = new Error("End of preview check");
const json = body => ({ json: async () => body });
const expect = async (promise, status = 200) => {
    const response = await promise;
    const data = await response.json();
    assert.equal(response.status, status, data.error || "Unexpected response status");
    return data;
};
const originalFetch = globalThis.fetch;
process.env.FLW_SECRET_KEY = "preview-placeholder";
process.env.FLW_WEBHOOK_SECRET_HASH = "preview-fixture";
process.env.NEXT_PUBLIC_APP_URL = "https://example.invalid";
let provider;
globalThis.fetch = async (target, options) => {
    if (target === "https://api.flutterwave.com/v3/payments") {
        const body = JSON.parse(options.body);
        assert.equal(body.amount, 9000);
        assert.equal(body.currency,"NGN");
        if (!provider) return Response.json({ status:"error" },{status:502});
        provider.tx_ref = body.tx_ref;
        return Response.json({status:"success",data:{link:"https://checkout.flutterwave.com/fixture"}});
    }
    assert.equal(target,"https://api.flutterwave.com/v3/transactions/21/verify");
    return Response.json({status:"success", data:provider});
};
const image = async (purpose,status=201) => {
    const form = new FormData();
    form.set("purpose",purpose);
    form.set("file",new File([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")],"item.png",{type:"image/png"}));
    const result = await expect(upload.POST(new Request("https://example.invalid",{method:"POST",body:form})),status);
    return result.image?.url;
};
async function scenario(tx) {
    fixture.db = tx;
    const [auth] = await tx.$queryRaw`SELECT current_user::text AS role_name`;
    assert.equal(auth.role_name,"kebbimart_preview_app");
    await tx.user.create({data:{id:admin,email:admin+"@example.invalid",name:"Preview",image:"",role:"ADMIN"}});
    fixture.id = admin;
    const previousOrders = (await expect(adminOverview.GET())).orders;
    const items = [];
    for (const id of [admin,vendor]) {
        fixture.id = id;
        const logo = await image("storefronts");
        const {store} = await expect(stores.POST(json({name:"Preview shop",username:id,description:"Fixture",email:id+"@example.invalid",contact:"000",address:"Preview",logo})),201);
        assert.equal(store.status,"pending");
        const approve = () => review.PATCH(json({storeId:store.id,status:"approved"}));
        if (id === vendor) {
            await expect(approve(),403);
            assert.equal((await expect(myStore.GET())).role,"CUSTOMER");
            await expect(stores.POST(json({name:"Duplicate shop",username:id,description:"Fixture",email:id+"@example.invalid",contact:"000",address:"Preview",logo})),409);
            fixture.id = admin;
            await expect(review.PATCH(json({storeId:store.id,status:"rejected"})));
            fixture.id = vendor;
            assert.equal((await expect(myStore.GET())).store.status,"rejected");
            assert.equal((await expect(myStore.GET())).role,"CUSTOMER");
            await image("products",403);
        }
        fixture.id = admin;
        await expect(approve());
        const owner = await tx.user.findUnique({where:{id}});
        assert.equal(owner.role, id === admin ? "ADMIN" : "VENDOR");
        fixture.id = id;
        const price = id === admin ? 5000 : 3000;
        const {product} = await expect(catalog.POST(json({storeId:store.id,name:"Test",category:"Other",description:"Fixture",images:[await image("products")],stock:3,price,mrp:price})),201);
        items.push({productId:product.id,quantity:1});
    }
    console.log("Preview pass: store applications, upload grants, product creation, roles");
    const [other, own] = items.map(x => x.productId);
    const shop = (await expect(myStore.GET())).store;
    const endpoint = (search = "") => ({url:"https://example.invalid/" + search});
    const patch = (id, body, status = 200) =>
        expect(productRoute.PATCH(json(body), {params:{id}}), status);
    const visible = async () => (await expect(catalog.GET(endpoint("?ids="+own)))).products.length;
    const moderate = (status) => expect(review.PATCH(json({storeId:shop.id,status})));
    const noAdmin = async () => {
        for (const api of [adminOverview, review, adminProducts, adminOrders, commissions]) {
            await expect(api.GET(endpoint()),403);
        }
    };
    assert.equal((await expect(myStore.GET())).role,"VENDOR");
    await noAdmin();
    assert.deepEqual((await expect(myProducts.GET())).products.map(p=>p.id),[own]);
    await patch(other,{price:1},403);
    await patch(own,{isFeatured:true},403);
    await patch(own,{price:3100},400);
    await patch(own,{stock:5,previousStock:2},409);
    await patch(own,{stock:0,previousStock:3});
    assert.equal(await visible(),0);
    await patch(own,{name:"Kebbi fixture",stock:3,previousStock:0});
    assert.equal(await visible(),1);
    fixture.id = admin;
    await patch(own,{adminHidden:true,isFeatured:true});
    fixture.id=vendor;
    await patch(own,{adminHidden:false},403);
    await patch(own,{inStock:true});
    fixture.id=admin;
    assert.equal(await visible(),0);
    assert.ok((await expect(adminProducts.GET(endpoint("?featured=1")))).products.some(p=>p.id===own));
    await patch(own,{adminHidden:false,isFeatured:false});
    await moderate("suspended");
    assert.equal(await visible(),0);
    fixture.id = vendor;
    assert.equal((await expect(myStore.GET())).role,"CUSTOMER");
    await image("products",403);
    await patch(own,{name:"Denied"},403);
    fixture.id = admin;
    await moderate("approved");
    assert.equal(await visible(),1);
    fixture.id = buyer;
    assert.equal((await expect(myStore.GET())).role,"CUSTOMER");
    assert.equal((await expect(myProducts.GET())).products.length,0);
    await noAdmin();
    await image("products",403);
    await patch(own,{price:1},403);
    console.log("Preview pass: role boundaries, ownership, stock conflicts, moderation, suspension and restoration");
    const address = {name:"Preview",street:"Example",city:"Birnin Kebbi",state:"Kebbi",country:"Nigeria",email:"test@example.invalid",zip:"000",phone:"000"};
    const basket = {address,items,checkoutKey:randomUUID(),paymentMethod:"COD",total:9000};
    const submit = (overrides={},status=201) => expect(checkout.POST(json({...basket,...overrides})),status);
    await submit({total:4},409);
    await submit({items:[]},400);
    await submit({items:[items[0],items[0]]},400);
    await submit({items:[{productId:own,quantity:0}]},400);
    await submit({items:[{productId:own,quantity:4}],total:13000},409);
    await submit({address:{...address,email:"invalid"}},400);
    await submit({address:{...address,city:"Aliero"}},409);
    await submit({paymentMethod:"STRIPE"},400);
    assert.equal((await expect(myOrders.GET())).orders.length,0);
    const cod = await submit();
    assert.equal(cod.orders.length,2);
    await submit({},409);
    const order = await tx.order.findFirst({where:{id:{in:cod.orders},store:{userId:vendor}}});
    fixture.id = vendor;
    const advance = (orderId,status) => orders.PATCH(json({orderId,status}));
    fixture.id = buyer;
    const history = async () => (await expect(myOrders.GET())).orders;
    const buyerOrders = await history();
    assert.deepEqual(buyerOrders.map(o=>o.id).sort(),[...cod.orders].sort());
    assert.equal(buyerOrders.reduce((s,o)=>s+o.total,0),9000);
    assert.equal(buyerOrders.reduce((s,o)=>s+o.deliveryFee,0),1000);
    assert.ok(buyerOrders.every(o=>!o.isPaid && o.status==="ORDER_PLACED"));
    assert.equal((await expect(orders.GET())).orders.length,0);
    const foreign = cod.orders.find(id=>id!==order.id);
    const transition = (orderId,status) => json({orderId,status});
    await expect(orders.PATCH(transition(order.id,"PROCESSING")),403);
    await expect(adminOrders.PATCH(transition(order.id,"PROCESSING")),403);
    fixture.id = vendor;
    assert.equal((await history()).length,0);
    assert.deepEqual((await expect(orders.GET())).orders.map(o=>o.id),[order.id]);
    await expect(advance(foreign,"PROCESSING"),404);
    await expect(advance(order.id,"DELIVERED"),409);
    fixture.id = admin;
    const pendingRows = (await expect(adminOrders.GET(endpoint("?paid=false")))).orders;
    assert.equal(pendingRows.filter(o=>cod.orders.includes(o.id)).length,2);
    assert.ok(!(await expect(commissions.GET())).ledger.some(o=>cod.orders.includes(o.orderId)));
    await expect(adminOrders.PATCH(transition(foreign,"SHIPPED")),409);
    for (const state of ["PROCESSING","SHIPPED","DELIVERED"]) {
        fixture.id = vendor;
        await expect(advance(order.id,state));
        fixture.id = admin;
        await expect(adminOrders.PATCH(transition(foreign,state)));
        fixture.id = buyer;
        const rows = await history();
        assert.equal(rows.length,2);
        assert.ok(rows.every(o=>o.status===state && o.isPaid===(state==="DELIVERED")));
    }
    fixture.id = vendor;
    await expect(advance(order.id,"SHIPPED"),409);
    fixture.id = admin;
    const report = await expect(commissions.GET());
    const rows = report.ledger.filter(o=>cod.orders.includes(o.orderId));
    assert.equal(rows.length,2);
    const sum = key => rows.reduce((s,o)=>s+o[key],0);
    assert.equal(sum("deliveryFee"),1000);
    assert.equal(sum("productRevenue"),8000);
    assert.equal(sum("commission"),8000*report.commissionRatePercent/100);
    assert.equal(sum("vendorNet")+sum("commission"),8000);
    console.log("Preview pass: seller order isolation, buyer tracking, admin fulfilment, paid-only commission and delivery fees");
    assert.equal((await tx.order.findUnique({where:{id:order.id}})).isPaid,true);
    console.log("Preview pass: price check, multi-store COD, repeat submission, delivery");
    fixture.id = buyer;
    const rateOrder = id=>ratings.POST(json({orderId:id,productId:own,rating:4,review:"Preview"}));
    await expect(rateOrder(foreign),403);
    await expect(rateOrder(order.id),201);
    await expect(rateOrder(order.id),409);
    assert.equal((await history()).find(o=>o.id===order.id).ratings[0].rating,4);
    fixture.id=vendor;
    await expect(rateOrder(order.id),403);
    fixture.id=buyer;
    const online = status => submit({checkoutKey:randomUUID(),paymentMethod:"FLUTTERWAVE"},status);
    await online(502);
    provider = {id:21,status:"successful",currency:"NGN",amount:9000,charged_amount:9000};
    const {reference} = await online();
    const pending = await tx.order.findFirst({where:{paymentReference:reference,store:{userId:vendor}}});
    fixture.id = vendor;
    await expect(advance(pending.id,"PROCESSING"),409);
    const notify = hash => webhook.POST({headers:new Headers({"verif-hash":hash}), ...json({data:provider})});
    await expect(notify("wrong"),401);
    provider.amount = 1;
    assert.equal((await expect(notify("preview-fixture"))).verified,false);
    provider.amount = 9000;
    assert.equal((await expect(notify("preview-fixture"))).verified,true);
    const returned = await callback.GET({url:"https://example.invalid/?status=successful&transaction_id=21&tx_ref="+reference});
    assert.match(returned.headers.get("location"),/payment=success/);
    assert.equal(await tx.order.count({where:{paymentReference:reference,isPaid:true}}),2);
    fixture.id = buyer;
    const late = await online();
    await submit({checkoutKey:randomUUID()},409);
    const { prisma } = await import("./preview-fixtures.mjs");
    await tx.order.updateMany({where:{paymentReference:late.reference},data:{reservedUntil:new Date(0)}});
    await releaseExpired(prisma);
    await releaseExpired(prisma);
    assert.equal((await expect(notify("preview-fixture"))).verified,false);
    assert.equal(await tx.order.count({where:{paymentReference:late.reference,isPaid:false,reviewTransaction:"21"}}),2);
    for (const item of items) assert.equal((await tx.product.findUnique({where:{id:item.productId}})).stock,1);
    fixture.id = admin;
    const overview = await adminOverview.GET();
    const summary = await expect(overview);
    assert.equal(summary.orders, previousOrders + 4);
    console.log("Preview pass: simulated gateway, webhook, callback, stock recovery and late payment");
    const code = randomUUID().slice(0,10).toUpperCase();
    const promo=json({code,date:"2099-12-31",discount:10});
    await expect(coupons.POST(promo),201);
    fixture.id=buyer;
    await expect(coupons.POST(promo),403);
    const discountBasket={couponCode:code,total:8200,checkoutKey:randomUUID()};
    await submit({...discountBasket,total:8000},409);
    const result=await submit(discountBasket);
    assert.equal(result.total,8200);
    fixture.id=admin;
    await expect(coupons.PATCH(json({code})));
    fixture.id=buyer;
    await submit({...discountBasket,checkoutKey:randomUUID()},409);
    console.log("Preview pass: reviews, restriction enforcement and multi-store discount");
    throw rollback;
}
try {
    await db.$transaction(scenario,{timeout:240000,maxWait:10000});
    throw Error("Preview test did not roll back");
} catch (error) {
    if (error !== rollback) throw error;
    assert.equal(await db.user.count({where:{id:{in:[buyer,admin,vendor]}}}),0);
    console.log("Preview pass: verified fixture rollback");
} finally {
    globalThis.fetch = originalFetch;
    await db.$disconnect();
}
