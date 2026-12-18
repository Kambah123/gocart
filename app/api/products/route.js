import { validStock, releaseExpired } from "@/lib/orders/inventory.mjs";
import { ownsImage } from "@/lib/storage/images.mjs";
import { catalogLimit } from "@/lib/catalog/limits.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireOwnedStore } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
    try {
        await releaseExpired(prisma);
        const { searchParams } = new URL(request.url);
        const search = (searchParams.get("search") || "").trim().slice(0, 100);
        const category = (searchParams.get("category") || "").trim().slice(0, 80);
        const featuredOnly = ["1", "true", "yes"].includes((searchParams.get("featured") || "").toLowerCase());
        const take = catalogLimit(searchParams.get("limit"));
        // Explicit id lookup, used by the cart and product page so they are not
        // limited to the most recent page of the catalogue.
        const ids = [...new Set((searchParams.get("ids") || "").split(",").map(value => value.trim()).filter(Boolean))].slice(0, 100);

        const page = Math.min(1000, Math.max(1, parseInt(searchParams.get("page"), 10) || 1));
        const sort = searchParams.get("sort");
        const orderBy = sort === "low" || sort === "high"
            ? [{ price: sort === "low" ? "asc" : "desc" }]
            : sort === "new" ? [] : [{ isFeatured: "desc" }];
        const products = await prisma.product.findMany({
            where: ids.length
                ? { id: { in: ids }, adminHidden:false, inStock:true, stock: { gt: 0 }, store: { isActive: true, status: "approved" } }
                : {
                    adminHidden:false, inStock:true, stock: { gt: 0 },
                    store: { isActive: true, status: "approved" },
                    ...(featuredOnly ? { isFeatured: true } : {}),
                    ...(category ? { category } : {}),
                    ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }, { store: { name: { contains: search, mode: "insensitive" } } }] } : {}),
                },
            include: { rating: { select: { rating: true, ...(ids.length===1 ? {review:true,createdAt:true} : {}) }, orderBy:{createdAt:"desc"} }, store: { select: { name: true, username: true } } },
            orderBy: [...orderBy, { createdAt: "desc" }, { id: "asc" }],
            skip: ids.length ? 0 : (page - 1) * take,
            take: ids.length ? ids.length : take + 1,
        });
        return NextResponse.json({ products: ids.length ? products : products.slice(0, take), hasMore: !ids.length && products.length > take && page < 1000 });
    } catch (error) {
        console.error("Product listing failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const body = await request.json();
        const storeId = body.storeId;
        if (!validStock(body.stock)) return NextResponse.json({ error: "Enter the number of available units." }, { status: 400 });
        const user = await requireOwnedStore(storeId);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const description = typeof body.description === "string" ? body.description.trim() : "";
        const category = typeof body.category === "string" ? body.category.trim() : "";
        const images = Array.isArray(body.images) ? body.images.filter(url => ownsImage(url, user.id, "products")).slice(0, 5) : [];
        const mrp = Number(body.mrp);
        const price = Number(body.price);
        if (!name || name.length > 120 || !description || description.length > 5000 || !category || category.length > 80 || !images.length || ![mrp,price].every(n => Number.isSafeInteger(Math.round(n*100)) && n >= 1 && n === Math.round(n*100)/100) || price > mrp) {
            return NextResponse.json({ error: "Provide valid product details, at least one image, and prices where the selling price does not exceed the listed price." }, { status: 400 });
        }
        const product = await prisma.product.create({ data: { name, description, category, images, mrp, price, storeId, stock: body.stock } });
        return NextResponse.json({ product }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Product creation failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
    }
}
