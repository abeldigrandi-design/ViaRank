CREATE TABLE "IntervalsConnection" (
    "userId" TEXT NOT NULL,
    "athleteId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "IntervalsConnection_pkey" PRIMARY KEY ("userId")
);

CREATE UNIQUE INDEX "IntervalsConnection_athleteId_key"
ON "IntervalsConnection"("athleteId");

ALTER TABLE "IntervalsConnection"
ADD CONSTRAINT "IntervalsConnection_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;