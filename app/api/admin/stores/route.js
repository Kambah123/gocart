import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
    try {
        await requireRole("ADMIN");
        const status = new URL(request.url).searchParams.get("status");
        const stores = await prisma.store.findMany({
            where: status === "pending" ? { status: "pending" } : status === "approved" ? { status: "approved", isActive: true } : {},
            include: { user: { select: { name: true, email: true } }, _count: { select: { Product: true, Order: true } } },
            orderBy: { createdAt: "desc" },
        });
        return NextResponse.json({ stores });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to load stores." }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        await requireRole("ADMIN");
        const { storeId, status } = await request.json();
        if (!storeId || !["approved", "rejected", "suspended"].includes(status)) return NextResponse.json({ error: "A valid store and status are required." }, { status: 400 });
        const store = await prisma.store.update({ where: { id: storeId }, data: { status, isActive: status === "approved" } });
        if (status === "rejected" || status === "suspended") {
            await prisma.user.update({ where: { id: store.userId }, data: { role: "CUSTOMER" } });
        } else {
            await prisma.user.update({ where: { id: store.userId }, data: { role: "VENDOR" } });
        }
        return NextResponse.json({ store });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to update store status." }, { status: 500 });
    }
}
