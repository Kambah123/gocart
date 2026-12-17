import { validateImage, PURPOSES, MAX_UPLOAD_BYTES } from "@/lib/storage/images.mjs";
import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { uploadMarketplaceImage } from "@/lib/storage/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
    try {
        const user = await requireUser();
        const declaredLength = Number(request.headers.get("content-length") || 0);
        if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) {
            return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 413 });
        }

        const form = await request.formData();
        const file = form.get("file");
        const purpose = String(form.get("purpose") || "products");
        if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file first." }, { status: 400 });
        if (!PURPOSES.has(purpose)) return NextResponse.json({ error: "Unsupported image type." }, { status: 400 });

        if (purpose === "products" && user.role !== "ADMIN") {
            const store = await prisma.store.findUnique({ where: { userId: user.id }, select: { status: true, isActive: true } });
            if (!store?.isActive || store.status !== "approved" || user.role !== "VENDOR") {
                return NextResponse.json({ error: "Store approval is required before uploading product images." }, { status: 403 });
            }
        }
        if (purpose === "categories" && user.role !== "ADMIN") {
            return NextResponse.json({ error: "Only administrators can upload category images." }, { status: 403 });
        }

        if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 413 });
        const bytes = Buffer.from(await file.arrayBuffer());
        const extension = validateImage(bytes, file.type);
        if (!extension) return NextResponse.json({ error: "Choose a valid JPEG, PNG, WebP or AVIF image." }, { status: 400 });
        const image = await uploadMarketplaceImage(bytes, { userId: user.id, purpose, extension, contentType: file.type });
        return NextResponse.json({ image }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.status ?? 403;
            return NextResponse.json({ error: error.message }, { status });
        }
        console.error("Marketplace upload failed", error?.name);
        return NextResponse.json({ error: "The image could not be uploaded. Please retry." }, { status: 502 });
    }
}
