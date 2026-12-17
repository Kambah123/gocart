import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function emailAuthReady() {
    const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/settings", {
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    return (await response.json()).external?.email === true;
}

export async function GET() {
    const [db, auth] = await Promise.allSettled([
        Promise.all([
            prisma.product.findFirst({ select: { id: true } }),
            prisma.$queryRaw`SELECT 1 FROM kebbimart_media.upload_grants LIMIT 0`,
        ]),
        emailAuthReady(),
    ]);
    const connected = db.status === "fulfilled";
    const available = auth.status === "fulfilled" && auth.value;
    const ok = connected && available;
    return NextResponse.json({
        ok, service: "kebbimart",
        database: connected ? "connected" : "unavailable",
        emailAuth: available ? "available" : "unavailable",
    }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
