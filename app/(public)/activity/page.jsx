"use client"
import Link from "next/link"
import {useEffect,useState} from "react"
export default function Activity(){
 const [items,setItems]=useState([]),[message,setMessage]=useState("Loading updates…")
 useEffect(()=>{
  let active=true
  async function refresh(){
   try{
    const r=await fetch("/api/activity",{cache:"no-store"})
    if(r.status===401){window.location.assign("/sign-in");return}
    if(!r.ok)throw Error()
    const d=await r.json()
    if(active){setItems(d.items);setMessage(d.items.length?"":"No recent updates.")}
   }catch{if(active)setMessage("Unable to refresh updates.")}
  }
  refresh();window.addEventListener("focus",refresh)
  return ()=>{active=false;window.removeEventListener("focus",refresh)}
 },[])
 async function mark(){
  try{
   const r=await fetch("/api/activity",{method:"PATCH"})
   if(!r.ok)throw Error()
   setItems(list=>list.map(row=>({...row,unread:false})))
  }catch{setMessage("Could not mark notifications as read.")}
 }
 return <main className="max-w-3xl mx-auto min-h-[55vh] px-5 py-12">
 <div className="flex flex-wrap justify-between gap-3 mb-6"><h1 className="text-2xl font-semibold">Notifications</h1>
 {items.some(i=>i.unread)&&<button onClick={mark} className="text-emerald-800 underline">Mark all as read</button>}</div>
 {message&&<p>{message}</p>}
 {items.map((row,i)=><Link key={i} href={row.href} className={"block border-b p-4 "+(row.unread?"bg-emerald-50 font-medium":"")}>
 {row.unread&&<span className="text-xs text-emerald-800 pr-3">NEW</span>}{row.title}
 <time className="block mt-1 font-normal text-sm text-slate-500">{new Date(row.date).toLocaleString("en-NG")}</time></Link>)}</main>
}