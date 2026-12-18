import test from "node:test"
import assert from "node:assert/strict"
import {variant} from "../lib/storage/variants.mjs"
test("only public marketplace images use the configured delivery endpoint",()=>{
 const origin="https://example.supabase.co", endpoint="https://ik.imagekit.io/shop"
 const id="10000000-0000-0000-0000-000000000000"
 const path=id+"/products/"+id+".png"
 const url=origin+"/storage/v1/object/public/kebbimart-images/"+path
 assert.equal(variant(url,480,endpoint,origin),endpoint+"/tr:w-640,q-80/"+path)
 assert.equal(variant(url,500,endpoint,origin),endpoint+"/tr:w-1200,q-80/"+path)
 assert.equal(variant(url,50,"",origin),url)
 assert.equal(variant(url+"?token=private",50,endpoint,origin),url+"?token=private")
 assert.equal(variant("blob:x",50,endpoint,origin),"blob:x")
})