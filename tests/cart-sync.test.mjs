import {connectCart} from "../lib/cart-sync.mjs"
import {test} from "node:test"
import assert from "node:assert/strict"
import {setImmediate as tick} from "node:timers/promises"

test("guest migration, switching accounts, cloud restore and clear on checkout",async()=>{
 const memory=new Map(),remote={alice:{product45:2}}
 let login,observer,cartItems={}
 const store={
  dispatch(items){cartItems=items;observer?.()},
  getState:()=>({cart:{cartItems}}),
  subscribe(cb){observer=cb;return ()=>{observer=null}}
 }
 let owner
 const auth={onAuthStateChange(cb){login=id=>{owner=id;cb("INITIAL_SESSION",id?{user:{id}}:null)};return {data:{subscription:{unsubscribe(){}}}}}}
 const storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
 const send=async(_,options)=>{
  if(options.method==="PUT"){const data=JSON.parse(options.body);remote[data.owner]=data.items}
  return Response.json({owner,items:remote[owner]||{}})
 }
 const stop=connectCart({auth,store,storage,send,restore:x=>x})
 login(null)
 store.dispatch({product11:1})
 login("alice");await tick()
 assert.deepEqual(cartItems,{product11:1,product45:2})
 assert.deepEqual(remote.alice,cartItems)
 login(null);login("bob");await tick()
 assert.deepEqual(cartItems,{})
 login("alice");await tick()
 assert.deepEqual(cartItems,{product11:1,product45:2})
 store.dispatch({product45:1});store.dispatch({});await tick()
 assert.deepEqual(remote.alice,{})
 stop()
})