import test from "node:test"
import assert from "node:assert/strict"
import {mergeCart,cartKey,cleanCart} from "../lib/cart.mjs"
import {discounted,usable} from "../lib/coupons.mjs"
import {balance} from "../lib/wallet.mjs"
test("cart reload, account isolation and guest migration",()=>{
 const a={product11:2},b={product11:1,product22:4}
 assert.notEqual(cartKey("a"),cartKey("b"))
 assert.notEqual(cartKey("a"),cartKey())
 assert.deepEqual(cleanCart(JSON.parse(JSON.stringify(a))),a)
 assert.deepEqual(mergeCart(a,b),{product11:3,product22:4})
 assert.deepEqual(cleanCart({product11:0,product22:200,product33:-1}),{})
})
test("coupon expiry and per-unit rounding",()=>{
 assert.equal(discounted(10.05,10),9.05)
 assert.equal(usable({discount:25,expiresAt:new Date(0)}),false)
})
test("settlement excludes COD, pending deliveries and platform revenue",()=>{
 const order={id:"a",paymentMethod:"FLUTTERWAVE",status:"DELIVERED",isPaid:true,commissionRate:10,total:6000,deliveryFee:1000}
 const rows=[order,{...order,id:"b",paymentMethod:"COD"},{...order,id:"c",status:"SHIPPED"}]
 const w=balance(rows,[])
 assert.equal(w.cash,4500);assert.equal(w.available,4500);assert.equal(w.transit,4500)
 assert.equal(balance(rows,[{kind:"REFUND",orderId:"a",state:"PENDING"}]).available,0)
})