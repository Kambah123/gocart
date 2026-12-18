'use client'
import StoreInfo from "@/components/admin/StoreInfo"
import Loading from "@/components/Loading"
import { useEffect,useState } from "react"
import toast from "react-hot-toast"

export default function AdminStores(){
 const [stores,setStores]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState("")
 const fetchStores=async()=>{try{const r=await fetch("/api/admin/stores",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load stores.");setStores((d.stores||[]).filter(s=>s.status!=="pending"))}catch(e){toast.error(e.message)}finally{setLoading(false)}}
 const suspend=async(storeId,status)=>{setBusy(storeId);try{const r=await fetch("/api/admin/stores",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to suspend store.");await fetchStores();toast.success(status==="approved"?"Store restored.":"Store suspended.")}catch(e){toast.error(e.message)}finally{setBusy("")}}
 const toggleFeatured=async(store)=>{setBusy(store.id);try{const r=await fetch("/api/admin/stores",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId:store.id,isFeatured:!store.isFeatured})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to update featured status.");setStores(items=>items.map(s=>s.id===store.id?{...s,isFeatured:d.store.isFeatured}:s));toast.success(d.store.isFeatured?"Store is now featured.":"Store is no longer featured.")}catch(e){toast.error(e.message)}finally{setBusy("")}}
 useEffect(()=>{fetchStores()},[])
 if(loading)return <Loading/>
 return <div className="text-slate-600 mb-28"><h1 className="text-2xl text-slate-800 font-semibold">Store management</h1>{stores.length?<div className="flex flex-col gap-4 mt-5">{stores.map(store=><div key={store.id} className="bg-white border rounded-lg p-6 flex max-md:flex-col gap-4 md:items-end max-w-4xl"><StoreInfo store={store}/><div className="flex flex-wrap gap-2">{store.isActive && <button disabled={!!busy} onClick={()=>toggleFeatured(store)} className={`px-4 py-2 rounded disabled:opacity-50 ${store.isFeatured?"bg-emerald-700 text-white":"bg-emerald-50 text-emerald-700"}`}>{busy===store.id?"Saving...":store.isFeatured?"Remove featured":"Feature store"}</button>}<button disabled={!!busy} onClick={()=>suspend(store.id,store.isActive?"suspended":"approved")} className="px-4 py-2 bg-red-600 text-white rounded disabled:opacity-50">{busy===store.id?"Saving...":store.isActive?"Suspend store":"Restore store"}</button></div></div>)}</div>:<p className="py-20 text-center">No reviewed stores yet.</p>}</div>
}
