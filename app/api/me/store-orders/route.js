import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { awaitingPayment, canTransition, isOrderStatus, statusLabel, paymentPatchForTransition } from "@/lib/orders/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        await releaseExpired(prisma);
        const store = await prisma.store.findUnique({ where: { userId: user.id } });
        if (!store || !store.isActive || store.status !== "approved") return NextResponse.json({ orders: [] });
        const orders = await prisma.order.findMany({
            where: { storeId: store.id },
            include: { user: { select: { name: true, email: true } }, address: true, orderItems: { include: { product: { select: { name: true, images: true } } } } },
            orderBy: { createdAt: "desc" },
        });
        return NextResponse.json({ orders });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load store orders." }, { status: 500 });
    }
}

// Advance one of the signed-in vendor's orders to the next fulfilment state.
export async function PATCH(request) {
    try {
        const user = await requireUser();
        const store = await prisma.store.findUnique({ where: { userId: user.id }, select: { id: true, status: true, isActive: true } });
        if (!store) return NextResponse.json({ error: "Submit a seller application before managing orders." }, { status: 403 });
        if (!store.isActive || store.status !== "approved") {
            return NextResponse.json({ error: "Your seller account cannot manage orders." }, { status: 403 });
        }

        const body = await request.json();
        const orderId = typeof body.orderId === "string" ? body.orderId : "";
        const status = body.status;
        if (!orderId || !isOrderStatus(status)) {
            return NextResponse.json({ error: "A valid order and status are required." }, { status: 400 });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            select: { id: true, storeId: true, status: true, paymentMethod: true, isPaid: true },
        });
        // Deliberately 404 (not 403) so vendors cannot probe other stores' order IDs.
        if (!order || order.storeId !== store.id) return NextResponse.json({ error: "Order not found." }, { status: 404 });

        if (awaitingPayment(order)) {
            return NextResponse.json({ error: "Wait for payment confirmation before fulfilment." }, { status: 409 });
        }
        if (!canTransition(order.status, status)) {
            return NextResponse.json(
                { error: `An order that is "${statusLabel(order.status)}" cannot move to "${statusLabel(status)}".` },
                { status: 409 },
            );
        }

        const deliveryNote=typeof body.deliveryNote==="string"?body.deliveryNote.trim().slice(0,160):"";
        const data = { status, ...(status==="SHIPPED"?{deliveryNote}:{}), ...paymentPatchForTransition(order, status) };
        // Guard against two tabs racing the same transition.
        const updated = await prisma.order.updateMany({ where: { id: order.id, status: order.status, isPaid: order.isPaid }, data });
        if (updated.count !== 1) {
            return NextResponse.json({ error: "This order was updated elsewhere. Refresh and try again." }, { status: 409 });
        }

        const fresh = await prisma.order.findUnique({
            where: { id: order.id },
            include: { user: { select: { name: true, email: true } }, address: true, orderItems: { include: { product: { select: { name: true, images: true } } } } },
        });
        return NextResponse.json({ order: fresh });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Order status update failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to update this order." }, { status: 500 });
    }
}
