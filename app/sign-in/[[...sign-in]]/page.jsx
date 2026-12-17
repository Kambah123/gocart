"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { destination } from "@/lib/auth/destination.mjs";
import { browserClient } from "@/lib/auth/client";

export default function SignInPage() {
  const router=useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [notice, setNotice] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("confirmation") === "check") {
      setNotice("Sign in or request a fresh password reset link. Open the link in the same browser.");
    } else if (new URLSearchParams(window.location.search).get("reset") === "done") {
      setNotice("Password updated. Sign in with your new password.");
    }
  }, []);
  async function resend() {
    if (!email.trim()) return setError("Enter your email address first.");
    setPending(true); setError(""); setNotice("");
    try {
      const { error } = await browserClient().auth.resend({
        type: "signup", email: email.trim().toLowerCase(),
        options: { emailRedirectTo: window.location.origin + "/auth/callback" }
      });
      if (error) throw error;
      setNotice("If your account needs confirmation, check your email for a new link.");
    } catch (err) { setError(err.message || "Please try again later."); }
    finally { setPending(false); }
  }
  async function submit(event) {
    event.preventDefault(); setPending(true); setError(""); setNotice(""); setPendingEmail("");
    try {
      const result=await browserClient().auth.signInWithPassword({email:email.trim().toLowerCase(),password});
      if (result.error?.code === "email_not_confirmed") {
        setPendingEmail(email.trim().toLowerCase());
        throw new Error("This account still needs confirmation. You can request a new link below.");
      }
      if (result.error) throw new Error(result.error.message || "Unable to sign in.");
      if (!result.data?.session) throw new Error("Unable to start your session. Please sign in again.");
      const roleResponse = await fetch("/api/me/role", { cache: "no-store" });
      const roleData = await roleResponse.json().catch(() => ({}));
      if (!roleResponse.ok) {
        throw new Error(roleData.error || "Your session was created, but your account could not be verified. Please try again.");
      }
      window.dispatchEvent(new Event("kebbimart:auth-changed"));
      router.replace(destination(roleData.role, new URLSearchParams(window.location.search).get("redirect_url")));
      router.refresh();
    } catch(err) { setError(err?.message || "Unable to sign in. Please try again."); }
    finally { setPending(false); }
  }
  return <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
    <Link href="/" className="text-sm text-[#00502E]">← Back to KebbiMart</Link><h1 className="mt-6 text-3xl font-semibold text-slate-900">Welcome back</h1><p className="mt-2 text-sm text-slate-500">Sign in to continue to your KebbiMart account.</p>
    <label className="mt-6 block text-sm font-medium text-slate-700">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#00502E]"/></label>
    <Link href="/forgot-password" className="mt-3 block text-right text-sm font-semibold text-emerald-800">Forgot password?</Link>
    {notice && <p role="status" className="mt-4 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <button disabled={pending} className="mt-6 w-full rounded-lg bg-[#00502E] p-3 font-medium text-white disabled:opacity-60">{pending?"Signing in...":"Sign in"}</button><p className="mt-5 text-center text-sm text-slate-600">New to KebbiMart? <Link href="/sign-up" className="font-semibold text-[#00502E]">Create an account</Link></p>
    {pendingEmail && pendingEmail === email.trim().toLowerCase() && <button type="button" disabled={pending} onClick={resend} className="mt-4 w-full text-sm text-emerald-800">Resend confirmation email</button>}
  </form></main>;
}
