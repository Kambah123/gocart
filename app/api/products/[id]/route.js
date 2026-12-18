import { validStock } from "@/lib/orders/inventory.mjs";
import { ownsImage } from "@/lib/storage/images.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireOwnedStore, requireRole } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGES = 5;

function cleanText(value, maxLength) {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > maxLength) return null;
    return trimmed;
}

// Partial update: vendors can change any listing field, not just stock.
export async function PATCH(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const existing = await prisma.product.findUnique({ where: { id }, select: { storeId: true, mrp: true, price: true, images: true } });
        if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
        const user = await requireOwnedStore(existing.storeId);

        const data = {};
        if ("adminHidden" in body) {
            await requireRole("ADMIN");
            if (typeof body.adminHidden !== "boolean") return NextResponse.json({error:"Invalid restriction."},{status:400});
            data.adminHidden = body.adminHidden;
        }

        if ("stock" in body) {
            if (!validStock(body.stock) || !validStock(body.previousStock)) {
                return NextResponse.json({ error: "Enter a whole number of units between 0 and 1,000,000." }, { status: 400 });
            }
            data.stock = body.stock;
        }
        if ("inStock" in body) {
            if (typeof body.inStock !== "boolean") return NextResponse.json({ error: "A valid stock status is required." }, { status: 400 });
            data.inStock = body.inStock;
        }
        if ("isFeatured" in body) {
            // Vendors cannot buy placement through the normal product form.
            await requireRole("ADMIN");
            if (typeof body.isFeatured !== "boolean") return NextResponse.json({ error: "A valid featured flag is required." }, { status: 400 });
            data.isFeatured = body.isFeatured;
        }
        if ("name" in body) {
            const name = cleanText(body.name, 120);
            if (!name) return NextResponse.json({ error: "Product name must be 1-120 characters." }, { status: 400 });
            data.name = name;
        }
        if ("description" in body) {
            const description = cleanText(body.description, 5000);
            if (!description) return NextResponse.json({ error: "Description must be 1-5000 characters." }, { status: 400 });
            data.description = description;
        }
        if ("category" in body) {
            const category = cleanText(body.category, 80);
            if (!category) return NextResponse.json({ error: "A category is required." }, { status: 400 });
            data.category = category;
        }
        if ("images" in body) {
            const images = Array.isArray(body.images)
                ? body.images.filter(url => existing.images.includes(url) || ownsImage(url, user.id, "products")).slice(0, MAX_IMAGES)
                : [];
            if (!images.length) return NextResponse.json({ error: "Keep at least one product image." }, { status: 400 });
            data.images = images;
        }

        const mrp = "mrp" in body ? Number(body.mrp) : existing.mrp;
        const price = "price" in body ? Number(body.price) : existing.price;
        if (![mrp,price].every(n => Number.isSafeInteger(Math.round(n*100)) && n >= 1 && n === Math.round(n*100)/100) || price > mrp) {
            return NextResponse.json({ error: "Prices must be positive and the selling price cannot exceed the listed price." }, { status: 400 });
        }
        if ("mrp" in body) data.mrp = mrp;
        if ("price" in body) data.price = price;

        if (!Object.keys(data).length) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

        const product = await prisma.product.update({
            where: { id, ...("stock" in body ? { stock: body.previousStock } : {}) }, data,
        });
        return NextResponse.json({ product });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        if (error?.code === "P2025") return NextResponse.json({ error: "Stock changed. Reload the listing before editing it." }, { status: 409 });
        console.error("Product update failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
    }
}

export async function DELETE(_request, { params }) {
    try {
        const { id } = await params;
        const existing = await prisma.product.findUnique({ where: { id }, select: { storeId: true } });
        if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
        await requireOwnedStore(existing.storeId);

        try {
            await prisma.product.delete({ where: { id } });
        } catch (deleteError) {
            // OrderItem.productId is ON DELETE RESTRICT, so ordered products cannot
            // be removed without destroying order history. Hide them instead.
            if (deleteError?.code === "P2003") {
                return NextResponse.json({ error: "This product appears in past orders, so it cannot be deleted. Hide it from the storefront instead." }, { status: 409 });
            }
            throw deleteError;
        }
        return NextResponse.json({ deleted: true });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Product delete failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to delete product." }, { status: 500 });
    }
}
