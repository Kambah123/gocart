-- Additive Flutterwave checkout fields. Existing payment history remains intact.
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'FLUTTERWAVE';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentReference" TEXT;
CREATE INDEX IF NOT EXISTS "Order_paymentReference_idx" ON "Order"("paymentReference");
