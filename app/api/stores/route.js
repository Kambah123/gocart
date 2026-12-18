import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { ownsImage } from "@/lib/storage/images.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
    try {
        const user = await requireUser();
        const body = await request.json();
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const username = typeof body.username === "string" ? body.username.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") : "";
        const description = typeof body.description === "string" ? body.description.trim() : "";
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const contact = typeof body.contact === "string" ? body.contact.trim() : "";
        const address = typeof body.address === "string" ? body.address.trim() : "";
        const logo = body.logo || "";
        if (logo && !ownsImage(logo, user.id, "storefronts")) {
            return NextResponse.json({ error: "Upload the store logo from this account." }, { status: 400 });
        }
        if (!name || name.length > 100 || username.length < 3 || username.length > 40 || !/^[a-z0-9-]+$/.test(username) || !description || description.length > 1500 || !/^\S+@\S+\.\S+$/.test(email) || !contact || contact.length > 30 || !address || address.length > 300) {
            return NextResponse.json({ error: "Complete all store details with a valid store username and email." }, { status: 400 });
        }
        const existing = await prisma.store.findFirst({ where: { OR: [{ userId: user.id }, { username }] } });
        if (existing) return NextResponse.json({ error: existing.userId === user.id ? "You have already submitted a store application." : "That store username is already taken." }, { status: 409 });
        const store = await prisma.store.create({
            data: { userId: user.id, name, username, description, email, contact, address, logo, status: "pending", isActive: false },
        });
        // The seller role is granted only when an administrator approves the
        // store (app/api/admin/stores). Applying must never promote the account.
        return NextResponse.json({ store, message: "Your store application has been submitted for review." }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Store application failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to submit your store application." }, { status: 500 });
    }
}

export async function GET(request) {
    try {
        const params = new URL(request.url).searchParams;
        const username = params.get("username");
        const featuredOnly = ["1", "true", "yes"].includes((params.get("featured") || "").toLowerCase());
        if (!username) {
            const stores = await prisma.store.findMany({
                where: { isActive: true, status: "approved", ...(featuredOnly ? { isFeatured: true } : {}) },
                select: { id: true, name: true, username: true, logo: true, description: true, isFeatured: true },
                orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
                take: 12,
            });
            return NextResponse.json({ stores });
        }
        await releaseExpired(prisma);
        const store = await prisma.store.findFirst({
            where: { username: username.toLowerCase(), isActive: true, status: "approved" },
            select: {
                name: true, username: true, logo: true, description: true, address: true, email: true,
                Product: {
                    where: { adminHidden:false, inStock:true, stock: { gt: 0 } },
                    include: { rating: { select: { rating: true } } },
                    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
                },
            },
        });
        if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
        return NextResponse.json({ store });
    } catch (error) {
        return NextResponse.json({ error: "Unable to load store." }, { status: 500 });
    }
}
