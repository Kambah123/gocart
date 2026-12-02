import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

export class AuthorizationError extends Error {
    constructor(message = "Forbidden") {
        super(message);
        this.name = "AuthorizationError";
    }
}

export async function requireUser() {
    const { data, error } = await auth.getSession();
    if (error || !data?.user) throw new AuthorizationError("Authentication required.");

    const identity = data.user;
    const email = identity.email?.trim().toLowerCase();
    if (!email) throw new AuthorizationError("Your account needs a verified email address.");

    const name = identity.name?.trim() || email;
    const image = identity.image || "";
    const user = await prisma.user.upsert({
        where: { id: identity.id },
        create: { id: identity.id, name, email, image },
        update: { name, email, image, clerkDeletedAt: null },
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
    if (!store.isActive || store.status !== "approved") throw new AuthorizationError("Your store is awaiting approval.");
    return { user, store };
}
