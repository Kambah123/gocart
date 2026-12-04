import { auth } from "@/lib/auth/server";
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
    let session;
    try {
        session = await auth.getSession();
    } catch (cause) {
        console.error("Neon Auth is unreachable:", cause instanceof Error ? cause.message : String(cause));
        throw new AuthUnavailableError();
    }

    const { data, error } = session || {};
    if (error || !data?.user) throw new AuthorizationError("Authentication required.", 401);

    const identity = data.user;
    const email = identity.email?.trim().toLowerCase();
    if (!email) throw new AuthorizationError("Your account needs a verified email address.", 403);

    const name = identity.name?.trim() || email;
    const image = typeof identity.image === "string" ? identity.image : "";
    // Keep a marketplace-uploaded profile image. Only seed it from the identity
    // provider when the local profile has no image yet.
    const existing = await prisma.user.findUnique({ where: { id: identity.id }, select: { image: true } });
    const user = await prisma.user.upsert({
        where: { id: identity.id },
        create: { id: identity.id, name, email, image },
        update: { name, email, ...(existing?.image ? {} : { image }), clerkDeletedAt: null },
    });

    return user;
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
