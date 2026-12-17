import { NextResponse } from "next/server";
import { serverClient } from "@/lib/auth/server";

export async function GET(request) {
    const code = new URL(request.url).searchParams.get("code");
    let verified = false;
    if (code) {
        const supabase = await serverClient();
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        verified = !error && Boolean(data?.user);
    }
    // A confirmation opened on another device may lack the PKCE verifier.
    const target = verified ? "/profile" : "/sign-in?confirmation=check";
    const response = NextResponse.redirect(new URL(target, request.url), 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
}
