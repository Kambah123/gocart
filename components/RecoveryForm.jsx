"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { browserClient } from "@/lib/auth/client";

export default function RecoveryForm({ userId }) {
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (new URLSearchParams(window.location.search).has("expired")) {
            setError("This link expired or opened in another browser. Request a fresh link here.");
        }
    }, []);
    async function submit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError("");
        try {
            const auth = browserClient().auth;
            if (!userId) {
                const { error } = await auth.resetPasswordForEmail(form.get("email").trim().toLowerCase(), {
                    redirectTo: window.location.origin + "/auth/callback",
                });
                if (error) {
                    if (error.status === 429) return setError("Please wait before requesting another link.");
                    if (error.status >= 500) return setError("Email delivery is temporarily unavailable. Try again later.");
                }
                setSent(true);
                return;
            }
            const password = form.get("password");
            if (password !== form.get("repeat")) return setError("The two passwords must match.");
            const { data } = await auth.getUser();
            if (data?.user?.id !== userId) return window.location.replace("/forgot-password?expired=1");
            const { error } = await auth.updateUser({ password });
            if (error) return setError(error.message || "Request another reset link.");
            await auth.signOut();
            window.location.replace("/sign-in?reset=done");
        } catch {
            setError("We couldn’t reach the account service. Please try again.");
        } finally {
            setBusy(false);
        }
    }
    const input = "mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-2 focus:outline-emerald-700";
    return <main className="min-h-screen grid place-items-center bg-[#f3f7f4] px-5 py-12">
        <section className="w-full max-w-md rounded-3xl border border-emerald-900/10 bg-white p-7 shadow-sm sm:p-9">
            <Link href="/" className="text-lg font-bold text-[#00502E]">KebbiMart</Link>
            <div className="mt-8 grid size-12 place-items-center rounded-2xl bg-emerald-50 text-[#00502E]">
                {sent ? <MailCheck/> : <KeyRound/>}
            </div>
            <h1 className="mt-5 text-2xl font-semibold text-slate-900">{sent ? "Check your inbox" : userId ? "Choose a new password" : "Forgot your password?"}</h1>
            <p role="status" className="mt-2 text-sm leading-6 text-slate-600">{sent ? "If an account matches, open the reset link in this browser. Check your spam folder too." : userId ? "Use at least 8 characters. You’ll sign in again after you save." : "Enter the email you use for KebbiMart. We’ll send you a link to reset your password."}</p>
            {sent ? <button onClick={()=>setSent(false)} className="mt-6 text-sm font-semibold text-emerald-800">Try a different email</button> :
            <form onSubmit={submit} className="mt-6 space-y-4 text-sm font-medium text-slate-800">
                {userId ? <>
                    <label className="block">New password<input className={input} type="password" name="password" autoComplete="new-password" minLength={8} required/></label>
                    <label className="block">Repeat new password<input className={input} type="password" name="repeat" autoComplete="new-password" minLength={8} required/></label>
                </> : <label className="block">Email address<input className={input} type="email" name="email" autoComplete="email" required/></label>}
                {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
                <button disabled={busy} className="w-full rounded-xl bg-[#00502E] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : userId ? "Save password" : "Send reset link"}</button>
            </form>}
            <Link href="/sign-in" className="mt-7 block text-sm font-medium text-emerald-800">← Back to sign in</Link>
        </section>
    </main>;
}
