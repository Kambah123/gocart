import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

export async function POST(request) {
    const secret = process.env.CLERK_WEBHOOK_SECRET;
    if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

    let event;
    try {
        event = await verifyWebhook(request, { signingSecret: secret });
    } catch {
        return NextResponse.json({ error: "Invalid webhook signature." }, { status:  svixStatus(request) });
    }

    try {
        if (event.type === "user.created" || event.type === "user.updated") {
            const clerkUser = event.data;
            const email = clerkUser.email_addresses?.find((entry) => entry.id === clerkUser.primary_email_address_id)?.email_address
                ?? clerkUser.email_addresses?.[0]?.email_address;
            if (!email) return NextResponse.json({ error: "Clerk user has no email address." }, { status: 422 });

            const name = [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(" ") || email;
            await prisma.user.upsert({
                where: { id: clerkUser.id },
                create: { id: clerkUser.id, name, email, image: clerkUser.image_url ?? "" },
                update: { name, email, image: clerkUser.image_url ?? "", clerkDeletedAt: null },
            });
        } else if (event.type === "user.deleted") {
            const clerkId = event.data.id;
            if (clerkId) await prisma.user.updateMany({ where: { id: clerkId }, data: { clerkDeletedAt: new Date() } });
        }
        return NextResponse.json({ received: true });
    } catch (error) {
        console.error("Clerk webhook processing failed", { type: event.type, error: error instanceof Error ? error.message : "unknown" });
        return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
    }
}

function svixStatus() {
    return 400;
}
