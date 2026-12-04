"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignInPage() {
  const router=useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  async function submit(event) {
    event.preventDefault(); setPending(true); setError("");
    try {
      const result=await authClient.signIn.email({email:email.trim().toLowerCase(),password});
      if(result?.error) throw new Error(result.error.message || "Unable to sign in.");
      const session=await authClient.getSession();
      if(session?.error) throw new Error(session.error.message || "Could not verify your session.");
      if(!session?.data?.user) throw new Error("The login request succeeded but no active session was found. Please try again.");
      const roleResponse = await fetch("/api/me/role", { cache: "no-store" });
      const roleData = await roleResponse.json().catch(() => ({}));
      if (!roleResponse.ok) {
        throw new Error(roleData.error || "Your session was created, but your account could not be verified. Please try again.");
      }
      window.dispatchEvent(new Event("kebbimart:auth-changed"));
      router.replace(roleData.role === "ADMIN" ? "/admin" : "/");
      router.refresh();
    } catch(err) { setError(err?.message || "Unable to sign in. Please try again."); }
    finally { setPending(false); }
  }
  return <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
    <Link href="/" className="text-sm text-[#00502E]">← Back to KebbiMart</Link><h1 className="mt-6 text-3xl font-semibold text-slate-900">Welcome back</h1><p className="mt-2 text-sm text-slate-500">Sign in to continue to your KebbiMart account.</p>
    <label className="mt-6 block text-sm font-medium text-slate-700">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <button disabled={pending} className="mt-6 w-full rounded-lg bg-[#00502E] p-3 font-medium text-white disabled:opacity-60">{pending?"Signing in...":"Sign in"}</button><p className="mt-5 text-center text-sm text-slate-600">New to KebbiMart? <Link href="/sign-up" className="font-semibold text-[#00502E]">Create an account</Link></p>
  </form></main>;
}
