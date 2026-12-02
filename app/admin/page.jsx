'use client'
import Loading from "@/components/Loading"
import OrdersAreaChart from "@/components/OrdersAreaChart"
import { CircleDollarSignIcon, ShoppingBasketIcon, StoreIcon, TagsIcon } from "lucide-react"
import { useEffect,useState } from "react"
import toast from "react-hot-toast"

const currency=process.env.NEXT_PUBLIC_CURRENCY_SYMBOL||"₦"

export default function AdminDashboard(){
 const [loading,setLoading]=useState(true)
 const [data,setData]=useState({products:0,revenue:0,orders:0,stores:0,allOrders:[]})
 useEffect(()=>{fetch("/api/admin/overview",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load dashboard.");setData(d)}).catch(e=>toast.error(e.message)).finally(()=>setLoading(false))},[])
 if(loading)return <Loading/>
 const cards=[{title:"Total Products",value:data.products,icon:ShoppingBasketIcon},{title:"Total Revenue",value:currency+Number(data.revenue).toLocaleString("en-NG"),icon:CircleDollarSignIcon},{title:"Total Orders",value:data.orders,icon:TagsIcon},{title:"Approved Stores",value:data.stores,icon:StoreIcon}]
 return <div className="text-slate-600"><h1 className="text-2xl text-slate-800 font-semibold">KebbiMart admin</h1><div className="flex flex-wrap gap-5 my-10">{cards.map(({title,value,icon:Icon})=><div key={title} className="flex items-center gap-8 border border-slate-200 p-4 rounded-lg"><div><p className="text-xs">{title}</p><b className="text-2xl text-slate-800">{value}</b></div><Icon size={34} className="text-slate-400"/></div>)}</div><OrdersAreaChart allOrders={data.allOrders}/></div>
}
