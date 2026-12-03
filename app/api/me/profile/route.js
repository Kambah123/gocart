import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        return NextResponse.json({
            user: { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role },
        });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.message.includes("required") ? 401 : 403;
            return NextResponse.json({ error: error.message }, { status });
        }
        return NextResponse.json({ error: "Unable to load your profile." }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        const user = await requireUser();
        const body = await request.json();
        const image = typeof body.image === "string" ? body.image.trim() : "";
        if (!image || image.length > 2048) return NextResponse.json({ error: "A valid profile image URL is required." }, { status: 400 });

        const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;
        if (!endpoint) return NextResponse.json({ error: "Image uploads are not configured." }, { status: 503 });
        const expectedHost = new URL(endpoint).hostname;
        let parsed;
        try { parsed = new URL(image); } catch { return NextResponse.json({ error: "Invalid image URL." }, { status: 400 }); }
        if (parsed.protocol !== "https:" || parsed.hostname !== expectedHost) {
            return NextResponse.json({ error: "Profile pictures must be uploaded through the marketplace image service." }, { status: 400 });
        }

        const updated = await prisma.user.update({ where: { id: user.id }, data: { image } });
        return NextResponse.json({ user: { id: updated.id, name: updated.name, email: updated.email, image: updated.image, role: updated.role } });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        console.error("Profile image update failed:", error instanceof Error ? error.message : String(error));
        return NextResponse.json({ error: "Unable to update your profile picture." }, { status: 500 });
    }
}
