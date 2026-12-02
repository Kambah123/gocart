-- Additive change only: preserve every existing GoCart user and marketplace relation.
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'VENDOR', 'ADMIN');
ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER';
ALTER TABLE "User" ADD COLUMN "clerkDeletedAt" TIMESTAMP(3);
