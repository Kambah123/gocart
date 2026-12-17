import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request) {
    const pending = new Map();
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll(items, cacheHeaders = {}) {
                    for (const item of items) {
                        request.cookies.set(item.name, item.value);
                        pending.set(item.name, item);
                    }
                    for (const [key, value] of Object.entries(cacheHeaders)) headers.set(key, value);
                },
            },
        }
    );
    const { data, error } = await supabase.auth.getClaims();
    const login = new URL("/sign-in", request.url);
    login.searchParams.set("redirect_url", request.nextUrl.pathname);
    // API handlers check the user with Auth and return their own JSON errors.
    const api = request.nextUrl.pathname.startsWith("/api/");
    const response = !api && (error || !data?.claims?.sub)
        ? NextResponse.redirect(login)
        : NextResponse.next({ request });
    for (const { name, value, options } of pending.values()) response.cookies.set(name, value, options);
    headers.forEach((v, k) => response.headers.set(k, v));
    return response;
}

export const config = {
    matcher: ["/orders/:path*", "/profile/:path*", "/create-store", "/store/:path*", "/admin/:path*",
        "/api/me/:path*", "/api/admin/:path*", "/api/uploads", "/api/checkout"],
};
