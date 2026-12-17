"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/auth/client";

export default function SignUpPage() {
  const router=useRouter(); const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [pending,setPending]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  async function submit(event) {
    event.preventDefault(); setPending(true); setError(""); setNotice("");
    try {
      const { data, error } = await browserClient().auth.signUp({
        email: email.trim().toLowerCase(), password,
        options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin + "/auth/callback" }
      });
      if (error) throw error;
      if (!data.session) {
        setPassword("");
        setNotice("Check your inbox for a confirmation link. Open it in this browser, then sign in.");
        return;
      }
      window.dispatchEvent(new Event("kebbimart:auth-changed"));
      router.replace("/"); router.refresh();
    } catch(err) { setError(err?.message || "Unable to create your account. Please try again."); }
    finally { setPending(false); }
  }
  return <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
    <Link href="/" className="text-sm text-[#00502E]">← Back to KebbiMart</Link><h1 className="mt-6 text-3xl font-semibold text-slate-900">Create your account</h1><p className="mt-2 text-sm text-slate-500">Join shoppers and local sellers on KebbiMart.</p>
    <label className="mt-6 block text-sm font-medium text-slate-700">Full name<input required maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}
    <button disabled={pending} className="mt-6 w-full rounded-lg bg-[#00502E] p-3 font-medium text-white disabled:opacity-60">{pending?"Creating account...":"Create account"}</button><p className="mt-5 text-center text-sm text-slate-600">Already have an account? <Link href="/sign-in" className="font-semibold text-[#00502E]">Sign in</Link></p>
  </form></main>;
}
