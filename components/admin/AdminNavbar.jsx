import Link from "next/link"
import BrandLogo from "@/components/BrandLogo"
export default function AdminNavbar(){
 return <header className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
  <BrandLogo/><Link className="text-emerald-800 text-sm" href="/activity">Notifications</Link><Link href="/" className="text-sm">View shop</Link>
 </header>
}