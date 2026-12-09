-- AlterTable
ALTER TABLE "GroupActivityVarResolution" ADD COLUMN     "firstAdminActivityId" TEXT,
ADD COLUMN     "pairKey" TEXT,
ADD COLUMN     "secondAdminActivityId" TEXT,
ALTER COLUMN "firstActivityId" DROP NOT NULL,
ALTER COLUMN "secondActivityId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "GroupExternalActivity" ADD COLUMN     "withdrawalReason" TEXT,
ADD COLUMN     "withdrawnAt" TIMESTAMP(3),
ADD COLUMN     "withdrawnById" TEXT;

-- CreateIndex
CREATE INDEX "GroupActivityVarResolution_groupId_firstAdminActivityId_idx" ON "GroupActivityVarResolution"("groupId", "firstAdminActivityId");

-- CreateIndex
CREATE INDEX "GroupActivityVarResolution_groupId_secondAdminActivityId_idx" ON "GroupActivityVarResolution"("groupId", "secondAdminActivityId");

-- CreateIndex
CREATE UNIQUE INDEX "GroupActivityVarResolution_groupId_pairKey_key" ON "GroupActivityVarResolution"("groupId", "pairKey");

-- AddForeignKey
ALTER TABLE "GroupActivityVarResolution" ADD CONSTRAINT "GroupActivityVarResolution_firstAdminActivityId_fkey" FOREIGN KEY ("firstAdminActivityId") REFERENCES "GroupExternalActivity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupActivityVarResolution" ADD CONSTRAINT "GroupActivityVarResolution_secondAdminActivityId_fkey" FOREIGN KEY ("secondAdminActivityId") REFERENCES "GroupExternalActivity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
