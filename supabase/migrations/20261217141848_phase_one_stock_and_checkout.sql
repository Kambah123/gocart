SET LOCAL search_path = kebbimart_preview;
-- Existing listings stay hidden until a seller counts their available units.
ALTER TABLE "Product" ADD COLUMN "stock" INTEGER NOT NULL DEFAULT 0 CHECK ("stock" >= 0);
ALTER TABLE "Order" ADD COLUMN "checkoutKey" TEXT,
    ADD COLUMN "reservedUntil" TIMESTAMP(3),
    ADD COLUMN "releasedAt" TIMESTAMP(3),
    ADD COLUMN "reviewTransaction" TEXT;
CREATE UNIQUE INDEX "Order_userId_checkoutKey_storeId_key" ON "Order" ("userId","checkoutKey","storeId");
CREATE INDEX "Order_reservedUntil_idx" ON "Order" ("reservedUntil");
SET LOCAL search_path = kebbimart;
-- Existing listings stay hidden until a seller counts their available units.
ALTER TABLE "Product" ADD COLUMN "stock" INTEGER NOT NULL DEFAULT 0 CHECK ("stock" >= 0);
ALTER TABLE "Order" ADD COLUMN "checkoutKey" TEXT,
    ADD COLUMN "reservedUntil" TIMESTAMP(3),
    ADD COLUMN "releasedAt" TIMESTAMP(3),
    ADD COLUMN "reviewTransaction" TEXT;
CREATE UNIQUE INDEX "Order_userId_checkoutKey_storeId_key" ON "Order" ("userId","checkoutKey","storeId");
CREATE INDEX "Order_reservedUntil_idx" ON "Order" ("reservedUntil");
SET LOCAL search_path = public;
