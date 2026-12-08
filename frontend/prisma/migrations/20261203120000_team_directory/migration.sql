-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "logo" TEXT,
    "region" TEXT NOT NULL,
    "isPartner" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Team_normalizedName_idx" ON "Team"("normalizedName");

-- CreateIndex
CREATE INDEX "Team_region_idx" ON "Team"("region");
