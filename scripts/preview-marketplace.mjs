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
    fixture.id = buyer;
    const address = {name:"Preview",street:"Example",city:"Birnin Kebbi",state:"Kebbi",country:"Nigeria",email:"test@example.invalid",zip:"000",phone:"000"};
    const basket = {address,items,checkoutKey:randomUUID(),paymentMethod:"COD",total:9000};
    const submit = (overrides={},status=201) => expect(checkout.POST(json({...basket,...overrides})),status);
    await submit({total:4},409);
    const cod = await submit();
    assert.equal(cod.orders.length,2);
    await submit({},409);
    const order = await tx.order.findFirst({where:{id:{in:cod.orders},store:{userId:vendor}}});
    fixture.id = vendor;
    const advance = (orderId,status) => orders.PATCH(json({orderId,status}));
    for (const state of ["PROCESSING","SHIPPED","DELIVERED"]) await expect(advance(order.id,state));
    assert.equal((await tx.order.findUnique({where:{id:order.id}})).isPaid,true);
    console.log("Preview pass: price check, multi-store COD, repeat submission, delivery");
    fixture.id = buyer;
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
    throw rollback;
}
try {
    await db.$transaction(scenario,{timeout:120000,maxWait:10000});
    throw Error("Preview test did not roll back");
} catch (error) {
    if (error !== rollback) throw error;
    assert.equal(await db.user.count({where:{id:{in:[buyer,admin,vendor]}}}),0);
    console.log("Preview pass: verified fixture rollback");
} finally {
    globalThis.fetch = originalFetch;
    await db.$disconnect();
}
