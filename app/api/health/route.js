import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return NextResponse.json({ ok: true, service: "kebbimart", database: "connected" });
    } catch (error) {
        console.error("KebbiMart health check failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ ok: false, service: "kebbimart", database: "unavailable" }, { status: 503 });
    }
}
