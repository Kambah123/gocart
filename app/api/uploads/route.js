import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { uploadMarketplaceImage } from "@/lib/imagekit/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function POST(request) {
    try {
        const user = await requireUser();
        const declaredLength = Number(request.headers.get("content-length") || 0);
        if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) {
            return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 413 });
        }

        const form = await request.formData();
        const file = form.get("file");
        const purpose = form.get("purpose") || "products";
        if (!(file instanceof File)) {
            return NextResponse.json({ error: "A file field is required." }, { status: 400 });
        }

        // Uploads for products/storefronts are restricted to an approved seller.
        // Admins may upload marketplace assets for moderation.
        if (purpose === "products" || purpose === "storefronts") {
            if (user.role !== "ADMIN") {
                const store = await prisma.store.findUnique({ where: { userId: user.id }, select: { isActive: true, status: true } });
                if (!store || !store.isActive || store.status !== "approved") {
                    return NextResponse.json({ error: "Your seller account must be approved before uploading marketplace images." }, { status: 403 });
                }
            }
        } else if (purpose === "categories" && user.role !== "ADMIN") {
            return NextResponse.json({ error: "Only administrators can upload category images." }, { status: 403 });
        }

        const image = await uploadMarketplaceImage(file, { userId: user.id, purpose });
        return NextResponse.json({ image }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.message === "Authentication required." ? 401 : 403;
            return NextResponse.json({ error: error.message }, { status });
        }
        if (error instanceof TypeError || error instanceof RangeError) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }
        // Keep provider diagnostics in server logs, never expose private details to clients.
        console.error("ImageKit upload failed:", error instanceof Error ? error.message : String(error));
        const configured = Boolean(process.env.IMAGEKIT_PRIVATE_KEY && process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY && process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT);
        return NextResponse.json({
            error: configured ? "ImageKit could not store this image. Please retry." : "Image uploads are not configured yet. Contact the marketplace administrator."
        }, { status: configured ? 502 : 503 });
    }
}
