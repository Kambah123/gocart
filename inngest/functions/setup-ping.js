import { inngest } from "@/inngest/client";

export const setupPing = inngest.createFunction(
    { id: "gocart-setup-ping", retries: 3, triggers: { event: "gocart/setup.ping" } },
    async ({ event, step }) => step.run("acknowledge-setup-ping", async () => ({
        ok: true,
        eventId: event.id,
        receivedAt: new Date().toISOString(),
    })),
);
