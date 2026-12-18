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
        const orders = await prisma.order.findMany({
            where: { userId: user.id },
            include: { address: true, store: { select: { name: true, username: true } }, orderItems: { include: { product: { select: { id: true, name: true, images: true, category: true } } } } },
            orderBy: { createdAt: "desc" },
        });
        const ratings=await prisma.rating.findMany({where:{userId:user.id,orderId:{in:orders.map(o=>o.id)}},select:{orderId:true,productId:true,rating:true}});
        return NextResponse.json({ orders:orders.map(o=>({...o,ratings:ratings.filter(r=>r.orderId===o.id)})) });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
    }
}
