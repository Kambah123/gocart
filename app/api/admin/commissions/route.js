import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";
import { commissionForOrder, getCommissionRatePercent, productRevenue, vendorNetForOrder } from "@/lib/monetization/commission.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        await requireRole("ADMIN");
        const rate = getCommissionRatePercent();
        const orders = await prisma.order.findMany({
            select: {
                id: true,
                createdAt: true,
                commissionRate: true, total: true,
                deliveryFee: true,
                isPaid: true,
                paymentMethod: true,
                paymentReference: true,
                store: { select: { id: true, name: true, username: true } },
            },
            orderBy: { createdAt: "desc" },
        });

        const ledger = orders.filter(order => order.isPaid).map(order => ({
            orderId: order.id,
            date: order.createdAt,
            store: order.store,
            productRevenue: productRevenue(order),
            deliveryFee: order.deliveryFee,
            commission: commissionForOrder(order, rate),
            vendorNet: vendorNetForOrder(order, rate),
            paymentMethod: order.paymentMethod,
            paymentReference: order.paymentReference,
        }));

        const byStoreMap = ledger.reduce((acc, row) => {
            const key = row.store?.id || "unknown";
            if (!acc[key]) {
                acc[key] = {
                    store: row.store,
                    orders: 0,
                    productRevenue: 0,
                    commission: 0,
                    vendorNet: 0,
                    deliveryFees: 0,
                };
            }
            acc[key].orders += 1;
            acc[key].productRevenue += row.productRevenue;
            acc[key].commission += row.commission;
            acc[key].vendorNet += row.vendorNet;
            acc[key].deliveryFees += row.deliveryFee;
            return acc;
        }, {});

        const byStore = Object.values(byStoreMap).sort((a, b) => b.commission - a.commission);
        const totals = byStore.reduce((sum, row) => ({
            orders: sum.orders + row.orders,
            productRevenue: sum.productRevenue + row.productRevenue,
            commission: sum.commission + row.commission,
            vendorNet: sum.vendorNet + row.vendorNet,
            deliveryFees: sum.deliveryFees + row.deliveryFees,
        }), { orders: 0, productRevenue: 0, commission: 0, vendorNet: 0, deliveryFees: 0 });

        return NextResponse.json({ commissionRatePercent: rate, ledger, byStore, totals });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load commission ledger." }, { status: 500 });
    }
}
