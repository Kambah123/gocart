import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireOwnedStore } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const search = (searchParams.get("search") || "").trim().slice(0, 100);
        const category = (searchParams.get("category") || "").trim().slice(0, 80);
        const featuredOnly = ["1", "true", "yes"].includes((searchParams.get("featured") || "").toLowerCase());
        const requestedLimit = Number(searchParams.get("limit"));
        const take = Number.isFinite(requestedLimit) ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 100) : 48;
        // Explicit id lookup, used by the cart and product page so they are not
        // limited to the most recent page of the catalogue.
        const ids = [...new Set((searchParams.get("ids") || "").split(",").map(value => value.trim()).filter(Boolean))].slice(0, 100);

        const products = await prisma.product.findMany({
            where: ids.length
                ? { id: { in: ids }, store: { isActive: true, status: "approved" } }
                : {
                    inStock: true,
                    store: { isActive: true, status: "approved" },
                    ...(featuredOnly ? { isFeatured: true } : {}),
                    ...(category ? { category } : {}),
                    ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }] } : {}),
                },
            include: { rating: { select: { rating: true } }, store: { select: { name: true, username: true } } },
            orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
            take: ids.length ? ids.length : take,
        });
        return NextResponse.json({ products });
    } catch (error) {
        console.error("Product listing failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const body = await request.json();
        const storeId = body.storeId;
        await requireOwnedStore(storeId);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const description = typeof body.description === "string" ? body.description.trim() : "";
        const category = typeof body.category === "string" ? body.category.trim() : "";
        const images = Array.isArray(body.images) ? body.images.filter((url) => typeof url === "string" && /^https:\/\//i.test(url)).slice(0, 5) : [];
        const mrp = Number(body.mrp);
        const price = Number(body.price);
        if (!name || name.length > 120 || !description || description.length > 5000 || !category || category.length > 80 || !images.length || !Number.isFinite(mrp) || !Number.isFinite(price) || mrp <= 0 || price <= 0 || price > mrp) {
            return NextResponse.json({ error: "Provide valid product details, at least one image, and prices where the selling price does not exceed the listed price." }, { status: 400 });
        }
        const product = await prisma.product.create({ data: { name, description, category, images, mrp, price, storeId } });
        return NextResponse.json({ product }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Product creation failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
    }
}
