# KebbiMart — Nigerian multi-vendor marketplace

KebbiMart is a multi-vendor shopping app for Kebbi State, Nigeria. Customers can browse approved stores, save products on their device and check out with cash on delivery or a configured Flutterwave integration. Live payment processing still requires end-to-end verification.

## Supabase setup

KebbiMart uses Next.js, React, Redux, Prisma and Supabase. The app reads and writes private marketplace data through server routes. Supabase Auth issues sessions and Supabase Storage holds the public listing photos, shop logos and profile pictures.

Use Node.js 22 or 24 and npm. Run `npm ci`, copy `.env.example` to a local ignored `.env` file and fill in the values for your environment. Run `npm run prisma:generate` and `npm run dev`. Use a separate Supabase project for development once the production project contains real customers.

### Authentication

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using the project's publishable key. For instant signup, turn off **Confirm email** in Authentication → Sign In / Providers. This project-wide setting affects production and preview. Set the Site URL to the canonical storefront domain in Supabase Authentication. Allow the exact callback for each approved environment, including `https://gocart-eosin.vercel.app/auth/callback` for production and `https://gocart-git-kebbimart-v2-kebbimert.vercel.app/auth/callback` for the V2 preview and `http://localhost:3000/auth/callback` for local work. The preview also requires Vercel access.

With instant signup, Supabase returns a session immediately. Treat the email address as self-reported, even if Supabase has automatically populated `email_confirmed_at`. Verify identity independently before granting administrative or seller access. If a previous signup still needs confirmation, sign-in offers a resend link. Protected APIs verify the user with Supabase Auth. Only the authenticated UUID is used to match a marketplace account. The database assigns CUSTOMER by default. Only trusted operators may bootstrap the first ADMIN, and approving a store assigns VENDOR. User-editable metadata supplies the display name only.

### Postgres

Use `KEBBIMART_DATABASE_URL` with the transaction pooler and the private `kebbimart` schema. The runtime has no fallback database. Production uses the restricted kebbimart_live login, inheriting the kebbimart_app role. V2 preview uses the kebbimart_preview_app login with its own kebbimart_preview schema. The preview has no database privileges on production orders, users or catalog tables. Keep schema changes synchronized between the two environments. Both use the same Supabase Auth project and image bucket, so use dedicated preview accounts and avoid sensitive test content. Use `KEBBIMART_MIGRATION_URL` only for Prisma CLI operations against a verified migration target.

The hosted project already contains the first four Prisma migrations through `20261204100000_p2_monetization` as one Supabase baseline. Never reapply that SQL to it. Before using Prisma Migrate on an existing deployment, back it up, compare the schema to the migrations and baseline the matching migrations with Prisma. The Supabase migrations include separate private schema permissions and image policies. The database login password is provisioned outside source control.

### Images

Use the Storage bucket `kebbimart-images` for public images only. Do not upload private documents. The server checks roles, scope, size and file signatures before authorizing a unique path. Uploads use the signed-in user's session. Storage policies require the same user and an unexpired grant for that exact path. The upload size limit is 4 MB per image. Supported types are JPEG, PNG, WebP and AVIF.

## Marketplace money and visibility

Set `COMMISSION_RATE_PERCENT` in each environment (default `10`). Commission is calculated only on **paid product revenue**, never on delivery fees. Delivery fees remain separate KebbiMart income. The admin dashboard shows gross product revenue, commission, vendor net payouts, and delivery fees; `/admin/commissions` provides a per-store and per-order ledger derived from paid orders. Vendor dashboards show gross sales, commission, and net earnings.

Featured placement is admin-controlled. `isFeatured` on `Product` and `Store` is added by the P2 migration. Admin can toggle it from Product listings and Live stores. Public catalogs sort featured products/stores first, and `/api/stores?featured=1` returns active featured stores for the shop page banner. Vendors cannot set `isFeatured` themselves through the product API.

## Verification and release

Run `npm test`, `npm run lint`, `npm run prisma:validate` and `npm run build`. The health endpoint at `/api/health` checks database access and Supabase email auth availability. The `instantSignup` flag reports whether Supabase allows signups, enables email authentication and auto-confirms new addresses. Test signup, login, logout and cross-role image uploads before opening the storefront. Existing accounts from another provider require verified identity mapping before transferring orders or permissions. Avoid linking old account privileges by email.

Configure Flutterwave, the app origin and webhook secret together in the intended environment. Test payment callbacks and failed starts before accepting real orders.

## Contribution and license

See [CONTRIBUTING.md](./CONTRIBUTING.md). The project is licensed under [MIT](./LICENSE.md).

## Phase 1 operations

Password recovery uses Supabase PKCE and the approved storefront URL ending in `/auth/callback`. Open the email on the same browser that requested it. Configure a production SMTP sender and test delivery to a customer address before opening recovery to the public.

Enter available units on every listing. Hiding a listing is independent of stock. Checkout locks stock in product order and rejects stale prices, shortages and repeated checkout keys. Cash orders consume units immediately. Flutterwave offers a 25-minute payment window with a 30-minute reservation. Catalog, checkout and order reads reclaim expired unpaid holds in batches. Late verified payments on released orders need manual review under Admin → Orders before any refund or reordering. Do not ship those orders.

For Flutterwave v3, register the HTTPS storefront endpoint `/api/webhooks/flutterwave` with the matching server secret hash and retries enabled. Use separate sandbox credentials and the preview origin when testing. Check success, failure, duplicate notifications, mismatched totals, delayed verification and refunds before processing customer payments.
