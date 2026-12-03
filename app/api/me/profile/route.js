import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        return NextResponse.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                image: user.image,
                role: user.role,
            },
        });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            const status = error.message.includes("required") ? 401 : 403;
            return NextResponse.json({ error: error.message }, { status });
        }
        return NextResponse.json({ error: "Unable to load your profile." }, { status: 500 });
    }
}
