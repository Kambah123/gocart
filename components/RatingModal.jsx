"use client"
import {useState} from "react"
import {Star} from "lucide-react"
import toast from "react-hot-toast"
export default function RatingModal({ratingModal,setRatingModal,onSaved}){
 const [rating,rate]=useState(0),[review,write]=useState(""),[busy,setBusy]=useState(false)
 async function save(){
  setBusy(true)
  try {
   const r=await fetch("/api/me/ratings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...ratingModal,rating,review})})
   const data=await r.json()
   if(!r.ok)throw Error(data.error)
   onSaved(data.rating);setRatingModal(null);toast.success("Review saved")
  }catch(e){toast.error(e.message)}finally{setBusy(false)}
 }
 return <div role="dialog" aria-modal="true" aria-label="Rate product" className="fixed inset-0 bg-black/40 z-[120] grid place-items-center p-4"><div className="bg-white p-6 rounded-2xl w-full max-w-sm space-y-4">
 <h2 className="text-lg font-semibold">How was your purchase?</h2>
 <div className="flex">{[1,2,3,4,5].map(n=><button key={n} aria-label={n+" stars"} aria-pressed={rating===n} className="p-2" onClick={()=>rate(n)}><Star fill={n<=rating?"#e9a315":"none"}/></button>)}</div>
 <textarea maxLength={1000} placeholder="Write your review (optional)" className="w-full border p-3 rounded-lg" value={review} onChange={e=>write(e.target.value)}/>
 <p className="text-xs">Reviews are public. Leave out personal details.</p>
 <button disabled={busy||!rating} onClick={save} className="bg-emerald-900 rounded-lg text-white p-3 disabled:opacity-40">Submit rating</button>
 <button disabled={busy} className="ml-4" onClick={()=>setRatingModal(null)}>Cancel</button></div></div>
}