-- CreateEnum
CREATE TYPE "ArtifactSource" AS ENUM ('AI_GENERATED', 'USER_CREATED');

-- CreateEnum
CREATE TYPE "ModuleReviewStatus" AS ENUM ('PENDING_REVIEW', 'REVIEWED');

-- CreateTable
CREATE TABLE "Module" (
    "id" TEXT NOT NULL,
    "discoveryRunId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "source" "ArtifactSource" NOT NULL DEFAULT 'AI_GENERATED',
    "reviewStatus" "ModuleReviewStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Module_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feature" (
    "id" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "isIncluded" BOOLEAN NOT NULL DEFAULT true,
    "source" "ArtifactSource" NOT NULL DEFAULT 'AI_GENERATED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Feature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_DiscoveredPageToFeature" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_DiscoveredPageToFeature_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "Module_discoveryRunId_idx" ON "Module"("discoveryRunId");

-- CreateIndex
CREATE INDEX "Module_reviewStatus_idx" ON "Module"("reviewStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Module_discoveryRunId_name_key" ON "Module"("discoveryRunId", "name");

-- CreateIndex
CREATE INDEX "Feature_moduleId_idx" ON "Feature"("moduleId");

-- CreateIndex
CREATE INDEX "Feature_isIncluded_idx" ON "Feature"("isIncluded");

-- CreateIndex
CREATE UNIQUE INDEX "Feature_moduleId_name_key" ON "Feature"("moduleId", "name");

-- CreateIndex
CREATE INDEX "_DiscoveredPageToFeature_B_index" ON "_DiscoveredPageToFeature"("B");

-- AddForeignKey
ALTER TABLE "Module" ADD CONSTRAINT "Module_discoveryRunId_fkey" FOREIGN KEY ("discoveryRunId") REFERENCES "DiscoveryRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feature" ADD CONSTRAINT "Feature_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscoveredPageToFeature" ADD CONSTRAINT "_DiscoveredPageToFeature_A_fkey" FOREIGN KEY ("A") REFERENCES "DiscoveredPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscoveredPageToFeature" ADD CONSTRAINT "_DiscoveredPageToFeature_B_fkey" FOREIGN KEY ("B") REFERENCES "Feature"("id") ON DELETE CASCADE ON UPDATE CASCADE;
