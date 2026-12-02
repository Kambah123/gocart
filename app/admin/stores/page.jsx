'use client'
import StoreInfo from "@/components/admin/StoreInfo"
import Loading from "@/components/Loading"
import { useEffect,useState } from "react"
import toast from "react-hot-toast"

export default function AdminStores(){
 const [stores,setStores]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState("")
 const fetchStores=async()=>{try{const r=await fetch("/api/admin/stores?status=approved",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load stores.");setStores(d.stores||[])}catch(e){toast.error(e.message)}finally{setLoading(false)}}
 const suspend=async(storeId)=>{setBusy(storeId);try{const r=await fetch("/api/admin/stores",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,status:"suspended"})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to suspend store.");setStores(items=>items.filter(s=>s.id!==storeId));toast.success("Store suspended.")}catch(e){toast.error(e.message)}finally{setBusy("")}}
 useEffect(()=>{fetchStores()},[])
 if(loading)return <Loading/>
 return <div className="text-slate-600 mb-28"><h1 className="text-2xl text-slate-800 font-semibold">Live stores</h1>{stores.length?<div className="flex flex-col gap-4 mt-5">{stores.map(store=><div key={store.id} className="bg-white border rounded-lg p-6 flex max-md:flex-col gap-4 md:items-end max-w-4xl"><StoreInfo store={store}/><button disabled={!!busy} onClick={()=>suspend(store.id)} className="px-4 py-2 bg-red-600 text-white rounded disabled:opacity-50">{busy===store.id?"Saving...":"Suspend store"}</button></div>)}</div>:<p className="py-20 text-center">No approved stores yet.</p>}</div>
}
