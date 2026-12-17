import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

function createPrismaClient() {
    const url = process.env.KEBBIMART_DATABASE_URL;
    if (!url) throw new Error("KEBBIMART_DATABASE_URL must point to Supabase Postgres.");
    return new PrismaClient({ datasourceUrl: url, log: ["error"] });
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
