import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        await releaseExpired(prisma);
        const store = await prisma.store.findUnique({ where: { userId: user.id } });
        if (!store) return NextResponse.json({ products: [], store: null });
        const products = await prisma.product.findMany({ where: { storeId: store.id }, include: { rating: true }, orderBy: { createdAt: "desc" } });
        return NextResponse.json({ products, store });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load your products." }, { status: 500 });
    }
}
