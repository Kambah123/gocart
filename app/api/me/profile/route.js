import { ownsImage } from "@/lib/storage/images.mjs";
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
            const status = error.status ?? 403;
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

        if (!ownsImage(image, user.id, "profiles")) {
            return NextResponse.json({ error: "Upload a picture to your own profile first." }, { status: 400 });
        }

        const updated = await prisma.user.update({ where: { id: user.id }, data: { image } });
        return NextResponse.json({ user: { id: updated.id, name: updated.name, email: updated.email, image: updated.image, role: updated.role } });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Profile image update failed:", error instanceof Error ? error.message : String(error));
        return NextResponse.json({ error: "Unable to update your profile picture." }, { status: 500 });
    }
}
