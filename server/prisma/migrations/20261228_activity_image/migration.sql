ALTER TYPE "ActivitySource" ADD VALUE 'IMAGEN';

CREATE TYPE "ImageValidationStatus" AS ENUM (
    'PENDING', 'APPROVED', 'REJECTED'
);

CREATE TABLE "ImageActivitySubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityId" TEXT,
    "image" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "ocrText" TEXT NOT NULL,
    "parsed" JSONB,
    "status" "ImageValidationStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImageActivitySubmission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ImageActivitySubmission_activityId_key"
    ON "ImageActivitySubmission"("activityId");

CREATE INDEX "ImageActivitySubmission_userId_createdAt_idx"
    ON "ImageActivitySubmission"("userId", "createdAt");

CREATE INDEX "ImageActivitySubmission_status_createdAt_idx"
    ON "ImageActivitySubmission"("status", "createdAt");

ALTER TABLE "ImageActivitySubmission"
    ADD CONSTRAINT "ImageActivitySubmission_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ImageActivitySubmission"
    ADD CONSTRAINT "ImageActivitySubmission_activityId_fkey"
    FOREIGN KEY ("activityId") REFERENCES "Activity"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;