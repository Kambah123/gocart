import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireOwnedStore } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const existing = await prisma.product.findUnique({ where: { id }, select: { storeId: true } });
        if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
        await requireOwnedStore(existing.storeId);
        if (typeof body.inStock !== "boolean") return NextResponse.json({ error: "A valid stock status is required." }, { status: 400 });
        const product = await prisma.product.update({ where: { id }, data: { inStock: body.inStock } });
        return NextResponse.json({ product });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
    }
}

export async function DELETE(_request, { params }) {
    try {
        const { id } = await params;
        const existing = await prisma.product.findUnique({ where: { id }, select: { storeId: true } });
        if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
        await requireOwnedStore(existing.storeId);
        await prisma.product.delete({ where: { id } });
        return NextResponse.json({ deleted: true });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to delete product." }, { status: 500 });
    }
}
