import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function emailAuthSettings() {
    const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/settings", {
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return response.json();
}

export async function GET() {
    const [db, auth] = await Promise.allSettled([
        Promise.all([
            prisma.product.findFirst({ select: { id: true, stock: true } }),
            prisma.order.findFirst({ select: { checkoutKey: true, reservedUntil: true, releasedAt: true, reviewTransaction: true } }),
            prisma.$queryRaw`SELECT 1 FROM kebbimart_media.upload_grants LIMIT 0`,
        ]),
        emailAuthSettings(),
    ]);
    const connected = db.status === "fulfilled";
    const settings = auth.status === "fulfilled" ? auth.value : null;
    const available = settings?.external?.email === true;
    const ok = connected && available;
    return NextResponse.json({
        ok, service: "kebbimart",
        database: connected ? "connected" : "unavailable",
        emailAuth: available ? "available" : "unavailable",
        instantSignup: available && settings.disable_signup === false && settings.mailer_autoconfirm === true,
    }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
