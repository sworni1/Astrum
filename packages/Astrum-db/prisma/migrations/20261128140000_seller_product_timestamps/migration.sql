-- AlterTable
ALTER TABLE "Product" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "publishedAt" TIMESTAMP(3);

-- BackfillUpdatedAt
UPDATE "Product" SET "updatedAt" = "createdAt";

-- BackfillPublishedAt
UPDATE "Product" SET "publishedAt" = "createdAt" WHERE "status" = 'Published';

-- DropDefault
ALTER TABLE "Product" ALTER COLUMN "updatedAt" DROP DEFAULT;
