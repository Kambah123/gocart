# GoCart Setup Status

**Prepared:** 2026-12-02
**Repository:** `GreatStackDev/gocart` (public `main` branch at initial inspection)
**Deployment:** Not performed.

## Technical assessment before changes

The source repository already uses Next.js 15.3.5, React 19, Tailwind CSS 4, Redux Toolkit, Recharts, Lucide React, and react-hot-toast. It contains customer storefront/cart/order pages, store onboarding/dashboard screens, admin screens, demo assets, and a Prisma PostgreSQL schema. The initial schema has User, Product, Store, Order, OrderItem, Rating, Address, and Coupon models. An Order is tied to one Store. The initial User ID is a string but was not documented as a Clerk ID. There were no API routes, no installed authentication/database/image/job integrations, and no Prisma migrations directory. Store submission and other data operations visible in pages are UI placeholders rather than live backend behavior.

Compatibility observations: Prisma already declares PostgreSQL `DATABASE_URL` and `DIRECT_URL`; adding Neon-specific runtime access is compatible with this base schema. Next.js 15 App Router is compatible with Clerk middleware and route handlers. The JavaScript codebase was retained rather than migrated to TypeScript. The existing Redux provider and UI components remain in place. Because there is no migration history and no supplied database URL, a real database's schema/history cannot be assessed and no migration was applied to a database.

## Completed

- Added Clerk SDK, Prisma 6 client/Neon adapter, Neon serverless driver, Inngest, and ImageKit dependencies; retained the existing npm lockfile and UI stack.
- Added conditional root Clerk provider and Clerk sign-in/sign-up routes. New Clerk identities are intended to sync through a verified webhook into the existing `User` table using Clerk ID as the ID.
- Added middleware authentication on orders, store onboarding, store dashboard, and admin paths; added database-backed server role checks at admin and vendor dashboard layouts, plus a store ownership helper for future store-specific handlers. Admin authorization uses `User.role` and cannot be granted from the browser.
- Extended the existing Prisma schema additively with `UserRole` defaulting to `CUSTOMER` and `clerkDeletedAt`; created an initial migration matching the repository baseline for fresh empty databases plus an additive SQL migration preserving existing records/relations. Existing databases must be baselined only after schema comparison.
- Added a lazy Neon-adapter Prisma singleton using the pooled `DATABASE_URL` at runtime and preserved `DIRECT_URL` for Prisma CLI use.
- Added an Inngest client, Next.js route `/api/inngest`, and a harmless retriable `gocart/setup.ping` test function.
- Added a server-only ImageKit upload utility and an authenticated upload API restricting file type and size and using a per-user folder.
- Updated `.env.example`, ignored local `.env*` files except the example, added Prisma npm scripts, and documented installation, setup, migration safety, and future schema direction.
- Existing product/storefront UI, Redux state, and the single-store order schema were retained. Multi-vendor checkout and delivery are not implemented.

## Files added or modified

Added: `middleware.js`; `lib/db/prisma.js`; `lib/auth/authorization.js`; `lib/imagekit/upload.js`; `inngest/client.js`; `inngest/functions/setup-ping.js`; `app/api/inngest/route.js`; `app/api/webhooks/clerk/route.js`; `app/api/uploads/route.js`; `app/sign-in/[[...sign-in]]/page.jsx`; `app/sign-up/[[...sign-up]]/page.jsx`; `prisma/migrations/20261201000000_initial_gocart_schema/migration.sql`; `prisma/migrations/20261202100000_add_user_role_and_clerk_soft_delete/migration.sql`; `prisma/migrations/migration_lock.toml`; `SETUP_STATUS.md`.

Modified: `package.json`; `package-lock.json`; `.env.example`; `.gitignore`; `.eslintrc.json`; `README.md`; `app/layout.jsx`; `app/admin/layout.jsx`; `app/store/layout.jsx`; `components/Hero.jsx` (escaped existing apostrophes to remove strict lint errors); `prisma/schema.prisma`.

## Verification

- Dependency installation: **completed**; ESLint 8 and `eslint-config-next` 15 were added to match Next.js 15. Following the Vercel deployment security block, `next` and `eslint-config-next` are now pinned to `15.5.29`. `npm audit` reports 19 findings (8 moderate, 10 high, 1 critical) across the dependency tree; review before production use.
- Prisma Client generation: **passed**. Prisma schema validation: **passed** using placeholder local URLs (no database connection). Next.js production build: **passed**. `npm run lint`: **passed** with three pre-existing warnings in cart/product hook dependencies and an `<img>` in the store orders page.
- Production-server smoke checks without credentials: storefront returns 200; `/orders` and `/admin` fail closed with 503; upload and Clerk webhook return configuration/auth errors as expected. These checks do not verify live account authentication.
- Vercel deployment diagnosis (2026-12-02): the attached log shows the Next.js build completed, then Vercel blocked deployment because the built app used vulnerable Next.js `15.3.5` (CVE-2025-66478). Vercel cloned `Kambah123/gocart` branch `main` at `8366667`, not this integration branch. Updated this branch to the official maintained Next.js 15 release `15.5.29` and matching `eslint-config-next`; the production build and lint both pass locally with the three existing warnings. No Vercel settings or deployment were changed. To deploy the fix, merge this branch into `main` or deliberately select this branch in the Vercel project; do not bypass the security block.
- Neon database connectivity/migration: **not tested; credentials unavailable**. No database was modified.
- Clerk auth/webhook: **code prepared; live sign-in and webhook verification not tested; credentials unavailable**.
- Inngest local Dev Server discovery: **passed** (`function_count: 1`); local runner accepted and logged the ping event. **Successful function completion is not confirmed**: the run did not produce a completion marker during the current smoke test. Continue troubleshooting before relying on background jobs. Hosted Inngest is unconfigured.
- ImageKit upload: **code prepared; upload not tested; credentials unavailable**.

## Credentials and dashboard work still required

Provide/configure Clerk publishable key, secret key, and webhook signing secret; create the `user.created`, `user.updated`, and `user.deleted` webhook pointing to `/api/webhooks/clerk`. Provide separate development and production Neon pooled/direct connection URLs. Configure Inngest event/signing keys and register `/api/inngest` for hosted use (or install/run the Inngest Dev Server locally). Configure ImageKit public/private keys and URL endpoint. Never place private keys in `NEXT_PUBLIC_` variables.

After authenticating a new user, assign `VENDOR` only after a trusted vendor approval process and `ADMIN` only through owner-controlled provisioning. No privileged self-registration endpoint or admin-approval implementation has been added.

## Known issues / limitations

- The repository's checkout, vendor workflows, and admin actions are not fully backed by production APIs; several pages are placeholders/demo scaffolding. Auth/service wiring alone does not make those operations live.
- No real Neon schema/migration baseline was available. Reconcile migration history before applying to any existing database.
- Role assignment/approval is intentionally not exposed through public APIs; a controlled provisioning/admin path remains necessary.
- ImageKit file validation checks MIME, signature bytes, and size at the app boundary; production upload rate limits, quotas, virus/content scanning, retention, and account-side restrictions still need operational policy.
- Current order amounts are floating-point and each order has one store. Move to decimal/minor currency units and parent-order/vendor-suborder structure before production payments or multi-vendor checkout.
- npm reported security audit issues in the dependency tree; review and remediate without unreviewed breaking upgrades.
- No delivery management, rider app, payment gateway integration, settlement, or production deployment has been implemented.

## Recommended next steps

1. Configure dev service credentials and verify Clerk registration/login and webhook sync end-to-end.
2. Inspect/back up any existing Neon database; reconcile/baseline Prisma migration history, apply the additive role migration to a disposable dev database, then verify connectivity and query behavior.
3. Promote users through an audited role assignment flow; implement vendor applications and admin approval with explicit server authorization.
4. Resolve the outstanding Inngest ping execution test (discovery and event receipt work, completion remains unverified), then verify repeated-event behavior and connect hosted keys.
5. Test authorized and unauthorized ImageKit upload requests, content/size limits, and storage cleanup policy.
6. Build real, server-authorized marketplace APIs and persist actual catalog, store, order, and customer data before launch.
7. Add automated tests, rate limits/observability, database backup policy, review audit findings, and only then request production deployment approval.
