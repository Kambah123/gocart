import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { setupPing } from "@/inngest/functions/setup-ping";

export const runtime = "nodejs";
export const { GET, POST, PUT } = serve({ client: inngest, functions: [setupPing] });
