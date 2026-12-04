'use client'
import Loading from "@/components/Loading"
import OrdersAreaChart from "@/components/OrdersAreaChart"
import { CircleDollarSignIcon, ShoppingBasketIcon, StoreIcon, TagsIcon, TruckIcon } from "lucide-react"
import { useEffect,useState } from "react"
import toast from "react-hot-toast"
import Link from "next/link"

const currency=process.env.NEXT_PUBLIC_CURRENCY_SYMBOL||"₦"

export default function AdminDashboard(){
 const [loading,setLoading]=useState(true)
 const [data,setData]=useState({products:0,revenue:0,commission:0,vendorNet:0,commissionRatePercent:10,orders:0,stores:0,paidOrders:0,unpaidOrders:0,deliveryFees:0,allOrders:[]})
 useEffect(()=>{fetch("/api/admin/overview",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load dashboard.");setData(d)}).catch(e=>toast.error(e.message)).finally(()=>setLoading(false))},[])
 if(loading)return <Loading/>
 const cards=[
  {title:"Product revenue (paid)",value:currency+Number(data.revenue).toLocaleString("en-NG"),icon:CircleDollarSignIcon},
  {title:"Commission (" + data.commissionRatePercent + "%)",value:currency+Number(data.commission).toLocaleString("en-NG"),icon:CircleDollarSignIcon},
  {title:"Vendor net payouts",value:currency+Number(data.vendorNet).toLocaleString("en-NG"),icon:CircleDollarSignIcon},
  {title:"Delivery fees (paid)",value:currency+Number(data.deliveryFees).toLocaleString("en-NG"),icon:TruckIcon},
  {title:"Orders",value:`${data.orders} (${data.unpaidOrders} unpaid)`,icon:TagsIcon},
  {title:"Products",value:data.products,icon:ShoppingBasketIcon},
  {title:"Approved stores",value:data.stores,icon:StoreIcon},
 ]
 return <div className="text-slate-600">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h1 className="text-2xl text-slate-800 font-semibold">KebbiMart admin</h1>
   <div className="flex gap-2 text-sm"><Link href="/admin/orders" className="rounded-lg border border-slate-200 px-3 py-2">View orders</Link><Link href="/admin/commissions" className="rounded-lg border border-slate-200 px-3 py-2">Commissions</Link><Link href="/admin/products" className="rounded-lg border border-slate-200 px-3 py-2">Review products</Link></div>
  </div>
  <p className="mt-1 text-sm text-slate-500">Revenue counts paid orders only. Commission is deducted from product revenue; delivery fees remain separate marketplace income.</p>
  <div className="flex flex-wrap gap-5 my-10">{cards.map(({title,value,icon:Icon})=><div key={title} className="flex items-center gap-8 border border-slate-200 p-4 rounded-lg"><div><p className="text-xs">{title}</p><b className="text-2xl text-slate-800">{value}</b></div><Icon size={34} className="text-slate-400"/></div>)}</div>
  <OrdersAreaChart allOrders={data.allOrders}/>
 </div>
}
