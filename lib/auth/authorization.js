import { serverClient } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

export class AuthorizationError extends Error {
    constructor(message = "Forbidden", status = 403) {
        super(message);
        this.name = "AuthorizationError";
        this.status = status;
    }
}

// The auth service could not be reached at all (bad base URL, outage, DNS).
// Distinct from "you are not signed in": callers should surface 503, not 401.
export class AuthUnavailableError extends AuthorizationError {
    constructor(message = "Sign-in is temporarily unavailable. Please try again shortly.") {
        super(message, 503);
        this.name = "AuthUnavailableError";
    }
}

export async function requireUser() {
    let result;
    try {
        const supabase = await serverClient();
        result = await supabase.auth.getUser();
    } catch {
        throw new AuthUnavailableError();
    }
    const { data, error } = result;
    if (error?.status >= 500 || error?.name === "AuthRetryableFetchError") throw new AuthUnavailableError();
    if (error || !data?.user) throw new AuthorizationError("Authentication required.", 401);
    const identity = data.user;
    const email = identity.email?.trim().toLowerCase();
    if (!email || !identity.email_confirmed_at) throw new AuthorizationError("Verify your email address first.", 403);

    // The Auth UUID is the only identity key. Never inherit privileges by email.
    const display = identity.user_metadata?.name;
    const name = typeof display === "string" && display.trim() ? display.trim().slice(0,120) : email;
    return prisma.user.upsert({
        where: { id: identity.id },
        create: { id: identity.id, name, email, image: "" },
        update: { name, email },
    });
}

export async function requireRole(...roles) {
    const user = await requireUser();
    if (!roles.includes(user.role)) throw new AuthorizationError("Insufficient permissions.");
    return user;
}

export async function requireOwnedStore(storeId) {
    if (typeof storeId !== "string" || !storeId) throw new AuthorizationError("A store is required.");
    const user = await requireRole("VENDOR", "ADMIN");
    if (user.role === "ADMIN") return user;
    const store = await prisma.store.findFirst({ where: { id: storeId, userId: user.id } });
    if (!store) throw new AuthorizationError("Store access denied.");
    // Pending sellers may prepare products and upload images for review.
    // Public product queries still hide all products until the store is approved.
    if (store.status === "rejected" || store.status === "suspended") {
        throw new AuthorizationError("Your seller account is not allowed to publish products.");
    }
    return { user, store };
}
