import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { serverClient } from "@/lib/auth/server";
import { BUCKET } from "./images.mjs";

export async function uploadMarketplaceImage(bytes, { userId, purpose, extension, contentType }) {
    const supabase = await serverClient();
    const bucket = supabase.storage.from(BUCKET);
    const path = userId + "/" + purpose + "/" + randomUUID() + "." + extension;
    // Server has validated the caller, purpose and file. Authorize exactly one
    // new object. The storage request runs as the caller, with no elevated key.
    await prisma.$executeRaw`DELETE FROM kebbimart_media.upload_grants WHERE expires_at < now()`;
    await prisma.$executeRaw`INSERT INTO kebbimart_media.upload_grants (object_path,user_id)
                             VALUES (${path}, ${userId}::uuid)`;
    try {
        const { error } = await bucket.upload(path, bytes, { contentType, upsert: false, cacheControl: "31536000" });
        if (error) throw new Error("Storage upload was rejected");
        return { url: bucket.getPublicUrl(path).data.publicUrl, fileId: path };
    } finally {
        // If the cleanup fails, the grant still expires in two minutes.
        await prisma.$executeRaw`DELETE FROM kebbimart_media.upload_grants WHERE object_path = ${path}`
            .catch(() => console.warn("Image grant cleanup deferred"));
    }
}
