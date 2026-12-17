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
            orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        });
        return NextResponse.json({ stores });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load stores." }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        await requireRole("ADMIN");
        const { storeId, status, isFeatured } = await request.json();
        if (!storeId) return NextResponse.json({ error: "A store is required." }, { status: 400 });
        if (status !== undefined && !["approved", "rejected", "suspended"].includes(status)) {
            return NextResponse.json({ error: "A valid store status is required." }, { status: 400 });
        }
        if (isFeatured !== undefined && typeof isFeatured !== "boolean") {
            return NextResponse.json({ error: "A valid featured flag is required." }, { status: 400 });
        }

        const data = {};
        if (status !== undefined) {
            data.status = status;
            data.isActive = status === "approved";
        }
        if (isFeatured !== undefined) data.isFeatured = isFeatured;
        if (!Object.keys(data).length) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

        const store = await prisma.$transaction(async tx => {
            const updated = await tx.store.update({ where: { id: storeId }, data });
            if (status) {
                // Store approval must never replace marketplace administration.
                await tx.user.updateMany({
                    where: { id: updated.userId, role: { in: ["VENDOR", "CUSTOMER"] } },
                    data: { role: status === "approved" ? "VENDOR" : "CUSTOMER" },
                });
            }
            return updated;
        });
        return NextResponse.json({ store });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to update store status." }, { status: 500 });
    }
}
