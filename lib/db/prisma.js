import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

function createPrismaClient() {
    const url = process.env.KEBBIMART_DATABASE_URL;
    if (url) {
        // Supabase transaction pooler uses standard Postgres, not Neon WebSockets.
        return new PrismaClient({ datasourceUrl: url, log: ["error"] });
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL is required before accessing the database.");
    }

    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({ adapter, log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"] });
}

function getPrismaClient() {
    if (!globalForPrisma.__gocartPrisma) {
        globalForPrisma.__gocartPrisma = createPrismaClient();
    }
    return globalForPrisma.__gocartPrisma;
}

// Defer client construction until a query is made so public routes and builds
// remain usable without credentials; actual DB access still fails closed.
export const prisma = new Proxy({}, {
    get(_target, property) {
        const client = getPrismaClient();
        const value = client[property];
        return typeof value === "function" ? value.bind(client) : value;
    },
});
