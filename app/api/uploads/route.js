import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { uploadMarketplaceImage } from "@/lib/imagekit/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const PURPOSES = new Set(["products", "storefronts", "categories", "profiles"]);

function describeUploadError(error) {
    if (error instanceof Error && error.message) return error.message;
    if (error && typeof error === "object") {
        const message = error.message
            || error?.response?.data?.message
            || error?.response?.data?.error
            || error?.help;
        if (message) return String(message);
    }
    return String(error);
}

export async function POST(request) {
    try {
        const user = await requireUser();
        const declaredLength = Number(request.headers.get("content-length") || 0);
        if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) {
            return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 413 });
        }

        const form = await request.formData();
        const file = form.get("file");
        const purpose = String(form.get("purpose") || "products");
        if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file first." }, { status: 400 });
        if (!PURPOSES.has(purpose)) return NextResponse.json({ error: "Unsupported image type." }, { status: 400 });

        if (purpose === "products" && user.role !== "ADMIN") {
            const store = await prisma.store.findUnique({ where: { userId: user.id }, select: { status: true } });
            if (!store || ["rejected", "suspended"].includes(store.status)) {
                return NextResponse.json({ error: "Submit a seller application before uploading product images." }, { status: 403 });
            }
        }
        if (purpose === "categories" && user.role !== "ADMIN") {
            return NextResponse.json({ error: "Only administrators can upload category images." }, { status: 403 });
        }

        const image = await uploadMarketplaceImage(file, { userId: user.id, purpose });
        return NextResponse.json({ image }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.status ?? 403;
            return NextResponse.json({ error: error.message }, { status });
        }
        if (error instanceof TypeError || error instanceof RangeError) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }
        const detail = describeUploadError(error);
        console.error("ImageKit upload failed:", detail);
        const configured = Boolean(process.env.IMAGEKIT_PRIVATE_KEY && process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY && process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT);
        if (!configured) {
            return NextResponse.json({ error: "Image uploads are not configured. Check the ImageKit environment variables in the deployment settings." }, { status: 503 });
        }
        const authFailure = /authenticat|unauthoriz|invalid.*key|private key/i.test(detail);
        return NextResponse.json({
            error: authFailure
                ? "ImageKit credentials are invalid. Check the IMAGEKIT_* variables in the deployment settings."
                : `ImageKit rejected the upload: ${detail}`
        }, { status: 502 });
    }
}
