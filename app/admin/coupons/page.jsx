"use client"
import {useEffect,useState} from "react"
import toast from "react-hot-toast"
export default function Coupons(){
 const [list,setList]=useState([]),[busy,setBusy]=useState(false)
 async function load(){
  const r=await fetch("/api/coupons",{cache:"no-store"})
  if(!r.ok)throw Error("Unable to load coupons.")
  setList((await r.json()).coupons)
 }
 useEffect(()=>{load().catch(e=>toast.error(e.message))},[])
 async function change(method,body,form){
  setBusy(true)
  try{
   const r=await fetch("/api/coupons",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
   if(!r.ok)throw Error((await r.json()).error)
   form?.reset();await load();toast.success(method==="POST"?"Code created":"Code disabled")
  }catch(e){toast.error(e.message)}finally{setBusy(false)}
 }
 return <main className="max-w-3xl space-y-5 text-slate-700">
  <h1 className="font-semibold text-2xl">Discount codes</h1>
  <p>Codes apply to all shops until midnight in Lagos. They reduce product revenue before commission. Delivery stays the same.</p>
  <form className="grid sm:grid-cols-2 gap-3 bg-emerald-50 rounded-xl p-5" onSubmit={e=>{e.preventDefault();change("POST",Object.fromEntries(new FormData(e.currentTarget)),e.currentTarget)}}>
   <label>Code<input className="block border bg-white p-3 rounded-lg w-full" required name="code" maxLength={24} placeholder="WELCOME10"/></label>
   <label>Discount (%)<input className="block border bg-white p-3 rounded-lg w-full" type="number" min="1" max="99" required name="discount"/></label>
   <label>Valid through<input className="block border bg-white p-3 rounded-lg w-full" required type="date" name="date"/></label>
   <button disabled={busy} className="self-end rounded-lg bg-emerald-900 p-3 text-white">Create code</button>
  </form>
  {list.map(c=><div key={c.code} className="flex gap-3 flex-wrap border-b pb-3"><strong>{c.code}</strong><span>{c.discount}% off · {new Date(c.expiresAt).toLocaleDateString("en-GB",{timeZone:"Africa/Lagos"})}</span>
  {new Date(c.expiresAt)>new Date()?<button disabled={busy} className="ml-auto text-red-700" onClick={()=>change("PATCH",{code:c.code})}>Disable</button>:<span>Inactive</span>}</div>)}
 </main>
}