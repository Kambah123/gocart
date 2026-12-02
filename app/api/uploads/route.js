import { NextResponse } from "next/server";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";
import { uploadMarketplaceImage } from "@/lib/imagekit/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
    try {
        const user = await requireRole("VENDOR", "ADMIN");
        const form = await request.formData();
        const file = form.get("file");
        const purpose = form.get("purpose") || "products";
        if (!(file instanceof File)) return NextResponse.json({ error: "A file field is required." }, { status: 400 });
        const image = await uploadMarketplaceImage(file, { userId: user.id, purpose });
        return NextResponse.json({ image }, { status: 201 });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.message === "Authentication required." ? 401 : error.message === "Insufficient permissions." ? 403 : 503;
            return NextResponse.json({ error: error.message }, { status });
        }
        if (error instanceof TypeError || error instanceof RangeError) return NextResponse.json({ error: error.message }, { status: 400 });
        console.error("Image upload failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to upload image." }, { status: 502 });
    }
}
