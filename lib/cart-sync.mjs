import {cartKey,cleanCart,mergeCart} from "./cart.mjs"

// A synchronous device snapshot survives navigation. Queue account writes
// in order so a slow previous save cannot replace a newer quantity.
export function connectCart({store,restore,auth,storage,send}){
 let key,stop,active=true
 const read=k=>{try{return JSON.parse(storage.getItem(k))}catch{return null}}
 function write(k,value){try{storage.setItem(k,JSON.stringify(value))}catch{}}
 function remove(k){try{storage.removeItem(k)}catch{}}
 function switchUser(id){
  const next=cartKey(id)
  if(!active||key===next)return
  stop?.()
  const first=!key,guest=cartKey(null),pending=next+":pending"
  key=next
  let closed=false,saving=false,dirty=!!read(pending)
  let extras=id?cleanCart(read(guest)):{}
  if(first)extras=mergeCart(extras,store.getState().cart.cartItems)
  const initial=mergeCart(read(next),extras)
  const hasExtras=Object.keys(extras).length>0
  const current=()=>store.getState().cart.cartItems
  store.dispatch(restore(initial))
  write(next,initial)
  if(id)remove(guest)
  let last=current(),version=0
  async function save(){
    if(!id||saving||closed)return
    saving=true
    try {
      while(!closed){
        const at=version
        const response=await send("/api/me/cart",{method:"PUT",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({owner:id,items:current()})})
        if(!response.ok||closed)return
        if(version===at){remove(pending);return}
      }
    }catch{}finally{saving=false}
  }
  function persist(){
    if(last===current())return
    last=current()
    version++
    write(next,last)
    if(id){write(pending,true);void save()}
  }
  const unsubscribe=store.subscribe(persist)
  stop=()=>{closed=true;unsubscribe()}
  if(!id)return
  if(hasExtras)write(pending,true)
  if(dirty){void save();return}
  send("/api/me/cart",{cache:"no-store"}).then(async res=>{
    if(!res.ok)return
    const data=await res.json()
    if(closed||version||data.owner!==id)return
    const merged=mergeCart(data.items,extras)
    // Ignore a late response if this tab has already edited the basket.
    last=merged
    store.dispatch(restore(merged))
    write(next,merged)
    if(hasExtras)void save()
  }).catch(()=>{})
 }
 const {data:{subscription}}=auth.onAuthStateChange((event,session)=>{
   if(session||event==="SIGNED_OUT"||event==="INITIAL_SESSION")switchUser(session?.user?.id)
 })
 return ()=>{active=false;stop?.();subscription.unsubscribe()}
}