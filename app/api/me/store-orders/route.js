import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        const store = await prisma.store.findUnique({ where: { userId: user.id } });
        if (!store || !store.isActive || store.status !== "approved") return NextResponse.json({ orders: [] });
        const orders = await prisma.order.findMany({
            where: { storeId: store.id },
            include: { user: { select: { name: true, email: true } }, address: true, orderItems: { include: { product: { select: { name: true, images: true } } } } },
            orderBy: { createdAt: "desc" },
        });
        return NextResponse.json({ orders });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to load store orders." }, { status: 500 });
    }
}
