import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Admin catalogue view: every product, including ones hidden from the storefront.
export async function GET(request) {
    try {
        await requireRole("ADMIN");
        const { searchParams } = new URL(request.url);
        const search = (searchParams.get("search") || "").trim().slice(0, 100);
        const visibility = searchParams.get("visibility");
        const featuredOnly = ["1", "true", "yes"].includes((searchParams.get("featured") || "").toLowerCase());
        const limit = Math.min(Math.max(Number(searchParams.get("limit") || 100) || 100, 1), 200);

        const products = await prisma.product.findMany({
            where: {
                ...(visibility === "hidden" ? { NOT: { adminHidden:false,inStock:true,stock:{gt:0},store:{isActive:true,status:"approved"} } } : visibility === "live" ? { adminHidden:false,inStock:true,stock:{gt:0},store:{isActive:true,status:"approved"} } : {}),
                ...(featuredOnly ? { isFeatured: true } : {}),
                ...(search
                    ? {
                        OR: [
                            { name: { contains: search, mode: "insensitive" } },
                            { store: { name: { contains: search, mode: "insensitive" } } },
                        ],
                    }
                    : {}),
            },
            include: {
                store: { select: { name: true, username: true, status: true, isActive: true } },
                _count: { select: { orderItems: true, rating: true } },
            },
            orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
            take: limit,
        });

        return NextResponse.json({ products });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Admin products failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
    }
}
