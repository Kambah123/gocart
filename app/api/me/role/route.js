import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        return NextResponse.json({ role: user.role });
    } catch (error) {
        if (error instanceof AuthorizationError) {
            return NextResponse.json(
                { error: error.message },
                { status: error.status ?? 403 }
            );
        }
        console.error("Unable to resolve signed-in account role:", error);
        return NextResponse.json(
            { error: "Unable to verify your account right now. Please try again." },
            { status: 500 }
        );
    }
}
