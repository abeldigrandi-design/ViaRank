import type { Prisma, PrismaClient } from "@prisma/client";

export async function purgeExpiredImageEvidence(
  prisma: PrismaClient,
  now = new Date()
): Promise<number> {
  const cutoff = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000
  );

  const where: Prisma.ImageActivitySubmissionWhereInput = {
    status: { in: ["APPROVED", "REJECTED"] },
    reviewedAt: { lte: cutoff },
    evidencePurgedAt: null
  };

  let total = 0;

  for (let batch = 0; batch < 10; batch++) {
    const items = await prisma.imageActivitySubmission.findMany({
      where,
      select: { id: true },
      take: 100
    });

    if (!items.length) break;

    const result = await prisma.imageActivitySubmission.updateMany({
      where: {
        ...where,
        id: { in: items.map(item => item.id) }
      },
      data: {
        image: null,
        image2: null,
        image3: null,
        ocrText: null,
        ocrText2: null,
        ocrText3: null,
        evidencePurgedAt: now
      }
    });

    total += result.count;

    if (items.length < 100) break;
  }

  return total;
}