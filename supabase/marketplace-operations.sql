ALTER TABLE kebbimart_preview."Product" ADD COLUMN "adminHidden" boolean NOT NULL DEFAULT false;
ALTER TABLE kebbimart_preview."Order" ADD COLUMN "deliveryNote" text NOT NULL DEFAULT '', ADD COLUMN "commissionRate" double precision;
ALTER TABLE kebbimart_preview."OrderItem" ADD COLUMN "productName" text;
ALTER TABLE kebbimart_preview."User" ADD COLUMN "noticesSeenAt" timestamp(3);
CREATE TABLE kebbimart_preview."MoneyRequest" (
 id text PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('REFUND','WITHDRAWAL')),
 "userId" text NOT NULL REFERENCES kebbimart_preview."User"(id),
 "storeId" text NOT NULL REFERENCES kebbimart_preview."Store"(id),
 "orderId" text UNIQUE REFERENCES kebbimart_preview."Order"(id),
 "requestKey" text UNIQUE NOT NULL, amount double precision NOT NULL CHECK(amount>0 AND amount < 'Infinity'),
 reason text NOT NULL, state text NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','APPROVED','DECLINED')),
 "reviewerId" text, response text NOT NULL DEFAULT '', "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamp(3) NOT NULL,
 CHECK((kind='REFUND')=("orderId" IS NOT NULL))
);
CREATE INDEX "MoneyRequest_storeId_idx" ON kebbimart_preview."MoneyRequest" ("storeId");
CREATE INDEX "MoneyRequest_userId_idx" ON kebbimart_preview."MoneyRequest" ("userId");
ALTER TABLE kebbimart_preview."MoneyRequest" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kebbimart_preview."MoneyRequest" FROM PUBLIC, anon, authenticated;
GRANT SELECT,INSERT,UPDATE ON kebbimart_preview."MoneyRequest" TO kebbimart_preview_app;
CREATE POLICY marketplace_runtime ON kebbimart_preview."MoneyRequest" FOR ALL TO kebbimart_preview_app USING (true) WITH CHECK (true);
ALTER TABLE kebbimart."Product" ADD COLUMN "adminHidden" boolean NOT NULL DEFAULT false;
ALTER TABLE kebbimart."Order" ADD COLUMN "deliveryNote" text NOT NULL DEFAULT '', ADD COLUMN "commissionRate" double precision;
ALTER TABLE kebbimart."OrderItem" ADD COLUMN "productName" text;
ALTER TABLE kebbimart."User" ADD COLUMN "noticesSeenAt" timestamp(3);
CREATE TABLE kebbimart."MoneyRequest" (
 id text PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('REFUND','WITHDRAWAL')),
 "userId" text NOT NULL REFERENCES kebbimart."User"(id),
 "storeId" text NOT NULL REFERENCES kebbimart."Store"(id),
 "orderId" text UNIQUE REFERENCES kebbimart."Order"(id),
 "requestKey" text UNIQUE NOT NULL, amount double precision NOT NULL CHECK(amount>0 AND amount < 'Infinity'),
 reason text NOT NULL, state text NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','APPROVED','DECLINED')),
 "reviewerId" text, response text NOT NULL DEFAULT '', "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamp(3) NOT NULL,
 CHECK((kind='REFUND')=("orderId" IS NOT NULL))
);
CREATE INDEX "MoneyRequest_storeId_idx" ON kebbimart."MoneyRequest" ("storeId");
CREATE INDEX "MoneyRequest_userId_idx" ON kebbimart."MoneyRequest" ("userId");
ALTER TABLE kebbimart."MoneyRequest" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kebbimart."MoneyRequest" FROM PUBLIC, anon, authenticated;
GRANT SELECT,INSERT,UPDATE ON kebbimart."MoneyRequest" TO kebbimart_app;
CREATE POLICY marketplace_runtime ON kebbimart."MoneyRequest" FOR ALL TO kebbimart_app USING (true) WITH CHECK (true);