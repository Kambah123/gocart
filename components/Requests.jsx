"use client"
import {useEffect,useState,useCallback,useRef} from "react"
import toast from "react-hot-toast"
const money=n=>"₦"+n.toLocaleString("en-NG",{maximumFractionDigits:2})
const input="border border-slate-300 p-3 w-full rounded-lg bg-white"
const button="py-3 px-5 rounded-lg text-sm font-semibold text-white bg-emerald-900 disabled:opacity-40"
export default function Requests({view,orders=[]}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("")
 const key=useRef(null)
 const load=useCallback(async()=>{
   const r=await fetch("/api/requests?view="+view,{cache:"no-store"})
   const j=await r.json()
   if(!r.ok)throw Error(j.error)
   setData(j);setError("")
 },[view])
 useEffect(()=>{load().catch(e=>setError(e.message))},[load])
 async function send(e){
   e.preventDefault()
   const form=e.currentTarget
   const body=Object.fromEntries(new FormData(form))
   if(view==="admin")body.state=e.nativeEvent.submitter.value
   else {
    body.kind=view==="store"?"WITHDRAWAL":"REFUND"
    if(body.amount)body.amount=Number(body.amount)
    key.current ||= crypto.randomUUID()
    body.requestKey=key.current
   }
   setBusy(true)
   try{
    const res=await fetch("/api/requests",{method:view==="admin"?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
    if(!res.ok)throw Error((await res.json()).error)
    key.current=null;form.reset();toast.success("Request recorded")
    await load()
   }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const funds=data?.wallet
 const eligible=orders.filter(o=>o.isPaid && o.status==="DELIVERED" && !o.releasedAt && !o.reviewTransaction && !data?.requests.some(r=>r.orderId===o.id))
 return <section className="max-w-4xl space-y-5 text-slate-700 pb-10">
  <h2 className="text-2xl font-semibold text-slate-900">{{store:"Seller wallet",admin:"Refunds and withdrawals",buyer:"Refund requests"}[view]}</h2>
  {error && <p role="alert" className="text-red-700">{error} <button onClick={()=>load().catch(e=>setError(e.message))} className="underline">Refresh</button></p>}
  {!data&&!error&&<p>Loading…</p>}
  {funds&&<>
    <div className="rounded-2xl bg-emerald-950 text-white p-6"><p>Available online earnings</p><p className="text-3xl mt-2">{money(funds.available)}</p>
    <p className="text-sm mt-4 text-emerald-100">Cash collected on delivery is tracked separately. Only paid, delivered online orders count toward withdrawals.</p></div>
    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">{[["COD net","cash"],["Online net","online"],["In transit","transit"],["Refund holds","refundHold"],["Withdrawals reserved","withdrawals"],["Shortfall","shortfall"]].map(([title,k])=><div key={k} className="rounded-xl border p-4"><dt className="text-sm">{title}</dt><dd className="text-xl font-medium">{money(funds[k])}</dd></div>)}</dl>
    <form onSubmit={send} className="flex flex-wrap gap-3 items-end"><label>Withdrawal amount (₦)<input required type="number" name="amount" disabled={!funds.available} step="0.01" min="0.01" max={funds.available} className={input}/></label><button disabled={busy||!funds.available} className={button}>Request withdrawal</button></form>
  </>}
  {view==="buyer"&&data&&eligible.length>0&&<details className="rounded-xl border p-4">
   <summary className="font-medium text-emerald-900 cursor-pointer">Request a full refund</summary>
   <form className="mt-4 space-y-3" onSubmit={send}>
    <select name="orderId" aria-label="Order for refund" className={input}>{eligible.map(o=><option key={o.id} value={o.id}>{o.store.name} · {money(o.total)} · {o.id.slice(-8)}</option>)}</select>
    <textarea className={input} name="reason" minLength={5} maxLength={500} required aria-label="Refund reason" placeholder="Describe what happened. Leave out payment details."/>
    <button disabled={busy} className={button}>Submit for review</button>
   </form></details>}
  <p className="text-sm text-slate-500">Approval records a decision only. Money transfers are not enabled.</p>
  {data?.requests.length===0 && <p>No requests yet.</p>}
  {data?.requests.map(r=><article key={r.id} className="rounded-xl border p-4 space-y-2 break-words">
   <div className="flex justify-between flex-wrap gap-2"><strong>{r.kind==="REFUND"?"Refund":"Withdrawal"} · {money(r.amount)}</strong><span className="text-sm">{r.state==="APPROVED"?"Approved · awaiting transfer":r.state==="PENDING"?"Awaiting review":"Declined"}</span></div>
   <p className="text-xs">{r.shop} {r.orderId||r.id} · {new Date(r.createdAt).toLocaleDateString("en-GB")}</p>
   <p>{r.reason}</p>{r.response&&<p className="bg-slate-50 p-3">Decision · {r.response}</p>}
   {view==="admin"&&r.state==="PENDING"&&(r.canReview?<form className="flex flex-wrap gap-2" onSubmit={send}>
    <input type="hidden" name="id" value={r.id}/><input className={input} required minLength={3} maxLength={300} name="response" placeholder="Decision note visible to requester"/>
    <button className={button} disabled={busy} value="APPROVED">Approve for processing</button><button className="p-3 text-red-700" disabled={busy} value="DECLINED">Decline</button>
   </form>:<p>Requires another administrator.</p>)}
  </article>)}
 </section>
}