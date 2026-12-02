import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db/prisma";

export class AuthorizationError extends Error {
    constructor(message = "Forbidden") {
        super(message);
        this.name = "AuthorizationError";
    }
}

export async function requireUser() {
    if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        throw new AuthorizationError("Authentication is not configured.");
    }
    const session = await auth();
    if (!session.userId) throw new AuthorizationError("Authentication required.");
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || user.clerkDeletedAt) throw new AuthorizationError("Application user is not provisioned.");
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
