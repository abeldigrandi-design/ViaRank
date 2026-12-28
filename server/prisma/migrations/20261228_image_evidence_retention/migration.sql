ALTER TABLE "ImageActivitySubmission"
    ALTER COLUMN "image" DROP NOT NULL,
    ALTER COLUMN "ocrText" DROP NOT NULL,
    ADD COLUMN "image2" BYTEA,
    ADD COLUMN "ocrText2" TEXT,
    ADD COLUMN "evidencePurgedAt" TIMESTAMP(3);

CREATE INDEX "ImageActivitySubmission_status_reviewedAt_idx"
    ON "ImageActivitySubmission"("status", "reviewedAt");