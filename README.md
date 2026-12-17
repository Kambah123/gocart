# KebbiMart — Nigerian multi-vendor marketplace

KebbiMart is a multi-vendor shopping app for Kebbi State, Nigeria. Customers can browse approved stores, save products on their device and check out with cash on delivery or a configured Flutterwave integration. Live payment processing still requires end-to-end verification.

## V2 preview

The `kebbimart-v2` preview uses Supabase Postgres through a server-only `KEBBIMART_DATABASE_URL` with the transaction pooler and the private `kebbimart` schema. Without this variable the existing Neon adapter uses `DATABASE_URL`. Authentication is still handled separately by Neon Auth. Never expose database credentials through NEXT_PUBLIC variables.

The new Supabase project started empty. The first four Prisma migrations through `20261204100000_p2_monetization` were applied together as a Supabase migration named `kebbimart_private_marketplace_baseline`. Row-level security is enabled and the app role has data access only in the marketplace schema. Before using Prisma Migrate on Supabase, compare the schema, back it up and baseline those four migrations with Prisma using migration credentials targeting the private schema. The Neon setup commands below are for Neon only. Do not apply the original DDL a second time.

The preview is separate from production. Before switching production, reconcile any existing data, confirm auth identities, move preview writes off the production database, and test seller uploads, payments and webhooks. The preview has no production Flutterwave or ImageKit credentials.

## Existing application and stack

- Next.js 16 App Router (currently pinned to 16.5.0), React 19, and Tailwind CSS 4
- Redux Toolkit, Recharts, Lucide React, and react-hot-toast
- Prisma 6 with Neon PostgreSQL adapter
- Neon Auth for authentication (no webhook required)
- Inngest for asynchronous background workflows
- ImageKit for marketplace image storage and delivery
- npm as the package manager

The source starter includes storefront, product, cart, order, store dashboard, and admin dashboard pages, plus Product, Store, Order, Address, Coupon, Rating, and User Prisma models. Public product browsing, store applications, seller product management, seller metrics, customer order history, seller order views and admin store review use server routes backed by Prisma. Online orders require verified payment to enter fulfilment.

## Requirements and local setup

Use Node.js 20 or newer and npm.

```bash
git clone https://github.com/Kambah123/gocart.git
cd gocart
npm install
cp .env.example .env.local
cp .env.example .env      # Prisma CLI reads .env, not .env.local
```

Replace the placeholders in **both** files with your service values. Next.js loads `.env.local`; the Prisma CLI (migrate/validate/studio) only reads `.env`, so keeping the two in sync avoids `P1012 Environment variable not found`. Do not commit either file. Public product browsing works without credentials; protected routes intentionally fail closed until Neon Auth is configured.

```bash
npm run dev
# http://localhost:3000
```

## Neon Auth

Authentication is provided by [Neon Auth](https://neon.tech/docs/guides/neon-auth) (a managed, Better Auth-compatible service), not Clerk. The older Clerk variables still present in some deployments are unused.

1. Enable Neon Auth on your Neon project branch and copy its base URL (for example `https://ep-xxx.neonauth.<region>.aws.neon.tech/neondb/auth`) into `NEON_AUTH_BASE_URL`.
2. Set `NEON_AUTH_COOKIE_SECRET` to a random value of **at least 32 characters** (`openssl rand -hex 32`). The server refuses shorter values.
3. No webhook is required: the app resolves the session on the server via `auth.getSession()` and upserts the user row on first authenticated request (`lib/auth/authorization.js`).

Neon Auth user IDs are the `User.id` primary keys; new records receive `CUSTOMER`. `requireUser` and `requireRole` are server-side authorization helpers, and `proxy.js` requires authentication for `/orders`, `/create-store`, `/store`, and `/admin`. Server layouts additionally require a database role for the vendor/admin dashboards. **Applying to sell does not grant the seller role** — only an administrator approving the store does (`app/api/admin/stores`), and promotion to `ADMIN` must happen through trusted server/database administration. Only approved, active stores can publish products or appear in the public catalog.

## Neon and Prisma

Create separate Neon development and production databases/branches. Set `DATABASE_URL` to the pooled Neon connection URL for runtime access and `DATABASE_URL_UNPOOLED` to its unpooled/direct URL for Prisma CLI migrations. Preserve `sslmode=require` and Neon-provided host/database settings.

```bash
npm run prisma:generate
npm run prisma:validate
```

This repository initially had no migration history. The migration directory now records the original GoCart schema in `20261201000000_initial_gocart_schema`, the additive role migration at `20261202100000_add_user_role_and_clerk_soft_delete` (`UserRole` defaults to `CUSTOMER`; `clerkDeletedAt` preserves order history), the Flutterwave/delivery migration at `20261203120000_flutterwave_delivery`, and the P2 featured-store/product migration at `20261204100000_p2_monetization`. For a new, empty development database, configure URLs and run:

```bash
npm run prisma:migrate
```

For an existing database, first take a backup and compare its actual schema with the original migration. If it exactly matches that original GoCart schema, a qualified operator can baseline only the original migration, then deploy the additive role migration:

```bash
npx prisma migrate resolve --applied 20261201000000_initial_gocart_schema
npm run prisma:migrate:deploy
```

Do not mark a migration applied unless the live schema has been inspected and verified to match. If it differs, reconcile it with a qualified operator before deployment. Never use `prisma db push` or run these migrations against valuable data without a reviewed backup and schema comparison.

The Prisma singleton connects only when application code accesses it. The KebbiMart Neon production and development branches are configured in Vercel with separate pooled and direct connection URLs; verify runtime connectivity with a deployed health check before launch.

## Marketplace money and visibility

Set `COMMISSION_RATE_PERCENT` in each environment (default `10`). Commission is calculated only on **paid product revenue**, never on delivery fees. Delivery fees remain separate KebbiMart income. The admin dashboard shows gross product revenue, commission, vendor net payouts, and delivery fees; `/admin/commissions` provides a per-store and per-order ledger derived from paid orders. Vendor dashboards show gross sales, commission, and net earnings.

Featured placement is admin-controlled. `isFeatured` on `Product` and `Store` is added by the P2 migration. Admin can toggle it from Product listings and Live stores. Public catalogs sort featured products/stores first, and `/api/stores?featured=1` returns active featured stores for the shop page banner. Vendors cannot set `isFeatured` themselves through the product API.

## Inngest

The Next.js handler is `/api/inngest`, and functions live under `inngest/functions/`. The `gocart/setup.ping` event is a no-side-effect discovery/smoke-test function. Inngest retries and durable steps make its execution safe to retry.

For local development, run the Inngest Dev Server alongside the app: start Next.js with `INNGEST_DEV=1 npm run dev`, then run `npx inngest-cli@latest dev -u http://localhost:3000/api/inngest` in another terminal. `INNGEST_DEV=1` is local-only and must not be set in hosted production. For hosted Inngest, set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in the deployment environment and register the endpoint. The endpoint has not been live-tested without an Inngest service/dev server.

## ImageKit

Set the public key, private key, and URL endpoint in server/deployment environment settings. The private key is read only from server-side code. `POST /api/uploads` accepts multipart `file` and optional `purpose` (`products`, `storefronts`, or `categories`), requires a database-backed `VENDOR` or `ADMIN` role, permits JPEG/PNG/WebP/AVIF up to 5 MB, and stores uploads in a user-scoped folder. The ImageKit upload utility returns an optimized delivery URL; use ImageKit URL transformations in existing image components when connecting persisted product records. Uploads are currently proxied through the app to validate actual file MIME and size before ImageKit accepts the file.

## Testing and checks

```bash
npm test                 # unit tests (order status, delivery pricing, commission math)
npm run lint             # ESLint 9 flat config (eslint.config.mjs)
npm run prisma:generate
npm run prisma:validate
npm run build
```

Set real service keys only in ignored local/deployment environment files. Neon connectivity, Neon Auth sign-in, Inngest discovery/execution with a running dev/hosted server, and ImageKit upload require credentials/service dashboards and must be tested separately. This setup does not migrate production data or deploy the app.

## Production preparation

- Configure environment variables separately for development, preview, and production.
- Confirm Neon Auth base URL, cookie secret, and authorized redirect URLs.
- Review and baseline the existing production Neon schema before applying additive migrations; configure backup/PITR policy.
- Configure Inngest production endpoint and keys, then test retries, failure visibility, and event delivery.
- Configure ImageKit account restrictions and check upload costs/retention.
- Configure Neon Auth and ImageKit keys, bootstrap the first trusted ADMIN account, and test seller applications, approvals, image uploads and catalog publishing. Verify checkout, payment callbacks, failures and retries before enabling operational orders.
- Review security headers, rate limiting, logging/alerting, privacy retention, and Nigerian consumer/payment obligations.
- Do not publish/deploy until the owner explicitly approves.

### Vercel security-block troubleshooting

Vercel blocks new deployments when the resolved Next.js version is vulnerable to CVE-2025-66478. Keep `next` and `eslint-config-next` updated together; this branch uses Next.js `16.5.0`, a maintained Next.js security release. If Vercel reports a successful build followed by a vulnerable-version block, check the exact branch and commit in the deployment log and inspect the resolved dependency from that commit. Check the exact branch and commit in the deployment log before assuming a code change is live. Do not set `DANGEROUSLY_DEPLOY_VULNERABLE_CVE_2025_66478` to bypass the protection.

## Future marketplace schema direction

The current `Order` belongs to exactly one `Store`; multi-vendor checkout should introduce a `ParentOrder` (buyer, address snapshot, checkout total, payment intent/status) and vendor-specific `VendorOrder`/suborders (store, fulfillment status, subtotal, commission/settlement snapshot), with `OrderItem` linked to a suborder. A phased migration can retain the current order table as the vendor suborder table while introducing a parent record and backfilling one parent per existing order. Model payment attempts/transactions separately from orders, including provider references, idempotency keys, amount/currency, and immutable status events. Add explicit `Commission`/`VendorSettlement` ledger records with gross, fee, net, payout status, and audit references. Future delivery assignments should reference a vendor suborder (or shipment package), customer/store pickup and delivery addresses, assigned rider, status history, and timestamps; courier assignment is still pending. Use `Decimal`/integer minor currency units rather than current floating-point prices before live payments.

## Contribution and license

See [CONTRIBUTING.md](./CONTRIBUTING.md). The project is licensed under [MIT](./LICENSE.md).
