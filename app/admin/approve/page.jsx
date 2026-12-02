'use client'
import StoreInfo from "@/components/admin/StoreInfo"
import Loading from "@/components/Loading"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"

export default function AdminApprove() {
    const [stores,setStores]=useState([])
    const [loading,setLoading]=useState(true)
    const [busy,setBusy]=useState("")
    const fetchStores=async()=>{
        try { const r=await fetch("/api/admin/stores?status=pending",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load applications.");setStores(d.stores||[]) }
        catch(e){toast.error(e.message)} finally{setLoading(false)}
    }
    const handleApprove=async(storeId,status)=>{
        setBusy(storeId)
        try{const r=await fetch("/api/admin/stores",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to update application.");setStores(items=>items.filter(s=>s.id!==storeId));toast.success(status==="approved"?"Store approved.":"Application rejected.")}
        catch(e){toast.error(e.message)}finally{setBusy("")}
    }
    useEffect(()=>{fetchStores()},[])
    if(loading)return <Loading/>
    return <div className="text-slate-600 mb-28"><h1 className="text-2xl text-slate-800 font-semibold">Review seller applications</h1>
        {stores.length?<div className="flex flex-col gap-4 mt-5">{stores.map(store=><div key={store.id} className="bg-white border rounded-lg p-6 flex max-md:flex-col gap-4 md:items-end max-w-4xl"><StoreInfo store={store}/><div className="flex gap-3"><button disabled={!!busy} onClick={()=>handleApprove(store.id,"approved")} className="px-4 py-2 bg-[#00502E] text-white rounded disabled:opacity-50">{busy===store.id?"Saving...":"Approve"}</button><button disabled={!!busy} onClick={()=>handleApprove(store.id,"rejected")} className="px-4 py-2 bg-slate-600 text-white rounded disabled:opacity-50">Reject</button></div></div>)}</div>:<p className="py-20 text-center text-slate-500">No applications waiting for review.</p>}
    </div>
}
