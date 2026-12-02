# Kebbi Marketplace — Nigerian multi-vendor marketplace

This repository adapts the GoCart Next.js marketplace starter for an initial launch in Kebbi State, Nigeria. “Kebbi Marketplace” is a temporary working label until the permanent brand name is confirmed. The storefront, Redux-backed shopping UI, vendor/admin dashboards, sample catalog, and original Prisma commerce schema are retained. This setup adds production-oriented service foundations; it does **not** implement delivery management, multi-vendor checkout, payment processing, or production deployment.

## Existing application and stack

- Next.js 15 App Router (currently pinned to the maintained security release 15.5.29), React 19, and Tailwind CSS 4
- Redux Toolkit, Recharts, Lucide React, and react-hot-toast
- Prisma 6 with Neon PostgreSQL adapter
- Clerk for authentication and verified user webhooks
- Inngest for asynchronous background workflows
- ImageKit for marketplace image storage and delivery
- npm as the package manager

The source starter includes storefront, product, cart, order, store dashboard, and admin dashboard pages, plus Product, Store, Order, Address, Coupon, Rating, and User Prisma models. Several screens are UI/demo scaffolding; do not assume they already perform real database-backed commerce operations.

## Requirements and local setup

Use Node.js 20 or newer and npm.

```bash
git clone https://github.com/Kambah123/gocart.git
cd gocart
npm install
cp .env.example .env.local
```

Replace the placeholders in `.env.local` with your service values. Do not commit `.env.local` or any secret. Public product browsing and non-auth-dependent screens can be inspected without credentials; protected routes intentionally fail closed until Clerk is configured.

```bash
npm run dev
# http://localhost:3000
```

## Clerk

1. Create a Clerk application and copy its publishable and secret keys into `.env.local`.
2. Configure the sign-in and sign-up paths as `/sign-in` and `/sign-up` (or set the optional route URL variables).
3. Add a Clerk webhook endpoint at `https://YOUR_HOST/api/webhooks/clerk`, subscribe to `user.created`, `user.updated`, and `user.deleted`, and set its signing secret as `CLERK_WEBHOOK_SECRET`.
4. Verify webhook deliveries in Clerk before allowing customer accounts to depend on synchronization.

Clerk user IDs are the `User.id` primary keys. Webhooks upsert profile fields and never accept a role from Clerk metadata or a browser request. New records receive `CUSTOMER`. Deleted Clerk users are soft-marked in the application database to preserve order history. `requireUser` and `requireRole` are server-side authorization helpers. Middleware requires authentication for `/orders`, `/create-store`, `/store`, and `/admin`; server layouts additionally require a database role for vendor/admin dashboards. Promotion to `VENDOR` or `ADMIN` must happen through trusted, audited server/database administration—never client metadata or public self-service input. Vendor application approval UI/API is not implemented in this infrastructure task.

## Neon and Prisma

Create separate Neon development and production databases/branches. Set `DATABASE_URL` to the pooled Neon connection URL for runtime access and `DIRECT_URL` to its unpooled/direct URL for Prisma CLI migrations. Preserve `sslmode=require` and Neon-provided host/database settings.

```bash
npm run prisma:generate
npm run prisma:validate
```

This repository initially had no migration history. The migration directory now records the original GoCart schema in `20261201000000_initial_gocart_schema`, followed by the additive role migration at `20261202100000_add_user_role_and_clerk_soft_delete` (`UserRole` defaults to `CUSTOMER`; `clerkDeletedAt` preserves order history). For a new, empty development database, configure URLs and run:

```bash
npm run prisma:migrate
```

For an existing database, first take a backup and compare its actual schema with the original migration. If it exactly matches that original GoCart schema, a qualified operator can baseline only the original migration, then deploy the additive role migration:

```bash
npx prisma migrate resolve --applied 20261201000000_initial_gocart_schema
npm run prisma:migrate:deploy
```

Do not mark a migration applied unless the live schema has been inspected and verified to match. If it differs, reconcile it with a qualified operator before deployment. Never use `prisma db push` or run these migrations against valuable data without a reviewed backup and schema comparison.

The Prisma singleton connects only when application code accesses it. Live database connectivity requires valid Neon credentials and has not been represented as verified by code setup alone.

## Inngest

The Next.js handler is `/api/inngest`, and functions live under `inngest/functions/`. The `gocart/setup.ping` event is a no-side-effect discovery/smoke-test function. Inngest retries and durable steps make its execution safe to retry.

For local development, run the Inngest Dev Server alongside the app: start Next.js with `INNGEST_DEV=1 npm run dev`, then run `npx inngest-cli@latest dev -u http://localhost:3000/api/inngest` in another terminal. `INNGEST_DEV=1` is local-only and must not be set in hosted production. For hosted Inngest, set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in the deployment environment and register the endpoint. The endpoint has not been live-tested without an Inngest service/dev server.

## ImageKit

Set the public key, private key, and URL endpoint in server/deployment environment settings. The private key is read only from server-side code. `POST /api/uploads` accepts multipart `file` and optional `purpose` (`products`, `storefronts`, or `categories`), requires a database-backed `VENDOR` or `ADMIN` role, permits JPEG/PNG/WebP/AVIF up to 5 MB, and stores uploads in a user-scoped folder. The ImageKit upload utility returns an optimized delivery URL; use ImageKit URL transformations in existing image components when connecting persisted product records. Uploads are currently proxied through the app to validate actual file MIME and size before ImageKit accepts the file.

## Testing and checks

```bash
npm run prisma:generate
npm run prisma:validate
npm run build
```

Set real service keys only in ignored local/deployment environment files. Neon connectivity, Clerk sign-in/webhook delivery, Inngest discovery/execution with a running dev/hosted server, and ImageKit upload require credentials/service dashboards and must be tested separately. This setup does not migrate production data or deploy the app.

## Production preparation

- Configure environment variables separately for development, preview, and production.
- Confirm Clerk production keys, webhook URL/secret, authorized redirect URLs, and webhook retry logs.
- Review and baseline the existing production Neon schema before applying additive migrations; configure backup/PITR policy.
- Configure Inngest production endpoint and keys, then test retries, failure visibility, and event delivery.
- Configure ImageKit account restrictions and check upload costs/retention.
- Add and test database-backed store application/approval and real commerce APIs before enabling operational orders.
- Review security headers, rate limiting, logging/alerting, privacy retention, and Nigerian consumer/payment obligations.
- Do not publish/deploy until the owner explicitly approves.

### Vercel security-block troubleshooting

Vercel blocks new deployments when the resolved Next.js version is vulnerable to CVE-2025-66478. Keep `next` and `eslint-config-next` updated together; this branch uses Next.js `15.5.29`, the maintained Next.js 15 security release. If Vercel reports a successful build followed by a vulnerable-version block, check the exact branch and commit in the deployment log and inspect the resolved dependency from that commit. The supplied deployment log built `main` at `8366667`, not the integration branch containing this update. Merge the fixed branch into `main`, or deliberately change the Vercel project's deployment branch after reviewing its implications. Do not set `DANGEROUSLY_DEPLOY_VULNERABLE_CVE_2025_66478` to bypass the protection.

## Future marketplace schema direction

The current `Order` belongs to exactly one `Store`; multi-vendor checkout should introduce a `ParentOrder` (buyer, address snapshot, checkout total, payment intent/status) and vendor-specific `VendorOrder`/suborders (store, fulfillment status, subtotal, commission/settlement snapshot), with `OrderItem` linked to a suborder. A phased migration can retain the current order table as the vendor suborder table while introducing a parent record and backfilling one parent per existing order. Model payment attempts/transactions separately from orders, including provider references, idempotency keys, amount/currency, and immutable status events. Add explicit `Commission`/`VendorSettlement` ledger records with gross, fee, net, payout status, and audit references. Future delivery assignments should reference a vendor suborder (or shipment package), customer/store pickup and delivery addresses, assigned rider, status history, and timestamps; delivery is deliberately out of scope now. Use `Decimal`/integer minor currency units rather than current floating-point prices before live payments.

## Contribution and license

See [CONTRIBUTING.md](./CONTRIBUTING.md). The project is licensed under [MIT](./LICENSE.md).
