import type { Express, Request } from "express";
import type { PrismaClient } from "@prisma/client";
import { parseImageActivity, normalizeText } from "./imageActivityParser.js";

export function registerImageActivityRoutes(
  app: Express,
  prisma: PrismaClient,
  authenticate: (req: Request) => string | null | undefined
) {
  async function getUser(req: Request) {
    const id = authenticate(req);
    if (!id) return null;

    return prisma.user.findFirst({
      where: { id, isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true
      }
    });
  }

  function readText(body: any) {
    if (
      typeof body?.ocrText !== "string" ||
      body.ocrText.length > 16000
    ) return null;

    const offset = body.offsetMinutes ?? 180;

    if (
      !Number.isInteger(offset) ||
      offset < -840 || offset > 840
    ) return null;

    return { text: body.ocrText, offset };
  }

  function inspect(text: string, offset: number, user: {
    firstName: string;
    lastName: string;
  }) {
    const parsed = parseImageActivity(text, offset);

    const compact = (value: string) =>
      normalizeText(value).replace(/[^a-z0-9]/g, "");

    const first = compact(user.firstName);
    const last = compact(user.lastName);
    const visible = compact(text);

    const ownerMatched = Boolean(
      first && last && (
        visible.includes(first + last) ||
        visible.includes(last + first)
      )
    );

    const reasons = [...parsed.reasons];

    if (!ownerMatched) {
      reasons.push("TITULAR_NO_CONFIRMADO");
    }

    return { ...parsed, ownerMatched, reasons };
  }

  app.post("/api/activities/image/preview", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.status(401).json({ error: "Ingresa nuevamente" });

      const input = readText(req.body);
      if (!input) return res.status(400).json({ error: "Datos no validos" });

      return res.json(inspect(input.text, input.offset, user));
    } catch {
      return res.status(500).json({ error: "No se pudo analizar la lectura" });
    }
  });

  app.post("/api/activities/image", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.status(401).json({ error: "Ingresa nuevamente" });

      const input = readText(req.body);
      const { image, submissionId, confirmedStartDate } = req.body || {};

      if (
        !input ||
        typeof submissionId !== "string" ||
        !/^[a-f0-9-]{36}$/i.test(submissionId) ||
        typeof image !== "string" ||
        !image.startsWith("data:image/jpeg;base64,") ||
        image.length > 820000
      ) {
        return res.status(400).json({ error: "Imagen o datos no validos" });
      }

      const encoded = image.slice("data:image/jpeg;base64,".length);

      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
        return res.status(400).json({ error: "Imagen no valida" });
      }

      const bytes = Buffer.from(encoded, "base64");

      if (
        bytes.length < 4 ||
        bytes.length > 600000 ||
        bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255
      ) {
        return res.status(400).json({ error: "Imagen JPEG no valida" });
      }

      const id = `${user.id}:${submissionId}`;

      const existing = await prisma.imageActivitySubmission.findUnique({
        where: { id },
        select: { id: true, status: true, activityId: true }
      });

      if (existing) return res.json(existing);

      const data = inspect(input.text, input.offset, user);

      if (confirmedStartDate !== data.startDate || !data.startDate) {
        data.reasons.push("FECHA_PENDIENTE_DE_CONFIRMACION");
      }

      const result = await prisma.$transaction(async tx => {
        const submission = await tx.imageActivitySubmission.create({
          data: {
            id,
            userId: user.id,
            image: bytes,
            mimeType: "image/jpeg",
            ocrText: input.text,
            parsed: data,
            reason: data.reasons.join(",") || null,
          },
          select: { id: true, status: true, activityId: true }
        });

        if (
          data.reasons.length > 0 ||
          !data.type ||
          !data.distance ||
          !data.movingTime ||
          !data.startDate
        ) {
          return submission;
        }

        const activity = await tx.activity.create({
          data: {
            userId: user.id,
            source: "IMAGEN",
            externalId: submission.id,
            type: data.type,
            name: "Actividad validada con IA",
            distance: data.distance,
            movingTime: data.movingTime,
            elevationGain: 0,
            averageSpeed: data.averageSpeed,
            startDate: new Date(data.startDate),
          },
          select: { id: true }
        });

        return tx.imageActivitySubmission.update({
          where: { id },
          data: {
            status: "APPROVED",
            activityId: activity.id,
            reviewedAt: new Date(),
          },
          select: { id: true, status: true, activityId: true }
        });
      });

      return res.json(result);

    } catch {
      return res.status(500).json({ error: "No se pudo guardar la imagen" });
    }
  });

  app.get("/api/activities/image", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.status(401).json({ error: "Ingresa nuevamente" });

      const items = await prisma.imageActivitySubmission.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          status: true,
          parsed: true,
          reason: true,
          activityId: true,
          createdAt: true
        }
      });

      return res.json(items);
    } catch {
      return res.status(500).json({ error: "No se pudo consultar el historial" });
    }
  });

  async function reviewScope(user: { id: string; role: string }) {
    if (user.role === "SUPER_ADMIN") {
      return { allowed: true, where: {} };
    }

    const groups = await prisma.sportGroup.findMany({
      where: {
        OR: [
          { administratorId: user.id },
          {
            members: {
              some: {
                userId: user.id,
                OR: [
                  { isGroupAdmin: true },
                  { canValidateExternalKm: true }
                ]
              }
            }
          }
        ]
      },
      select: {
        sport: true,
        members: { select: { userId: true } }
      }
    });

    return {
      allowed: groups.length > 0,
      where: {
        OR: groups.map(group => ({
          userId: { in: group.members.map(member => member.userId) },
          parsed: { path: ["type"], equals: group.sport }
        }))
      }
    };
  }

  app.get("/api/activities/image/review", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.sendStatus(401);

      const scope = await reviewScope(user);

      if (!scope.allowed) {
        return res.json({ canReview: false, items: [] });
      }

      const items = await prisma.imageActivitySubmission.findMany({
        where: {
          ...scope.where,
          status: "PENDING"
        },
        orderBy: { createdAt: "asc" },
        take: 50,
        select: {
          id: true,
          parsed: true,
          reason: true,
          createdAt: true,
          user: {
            select: { firstName: true, lastName: true }
          }
        }
      });

      res.set("Cache-Control", "no-store");

      return res.json({
        canReview: true,
        canChangeSport: user.role === "SUPER_ADMIN",
        items
      });

    } catch {
      return res.status(500).json({
        error: "No se pudo consultar las revisiones"
      });
    }
  });

  app.get("/api/activities/image/review/:id", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.sendStatus(401);

      const scope = await reviewScope(user);
      if (!scope.allowed) return res.sendStatus(403);

      const item = await prisma.imageActivitySubmission.findFirst({
        where: {
          ...scope.where,
          id: String(req.params.id),
          status: "PENDING"
        },
        select: { image: true }
      });

      if (!item) return res.sendStatus(404);

      res.set("Cache-Control", "no-store");

      return res.json({
        image: "data:image/jpeg;base64," +
          Buffer.from(item.image).toString("base64")
      });

    } catch {
      return res.status(500).json({
        error: "No se pudo obtener la imagen"
      });
    }
  });

  app.post("/api/activities/image/review/:id", async (req, res) => {
    try {
      const user = await getUser(req);
      if (!user) return res.sendStatus(401);

      const scope = await reviewScope(user);
      if (!scope.allowed) return res.sendStatus(403);

      const item = await prisma.imageActivitySubmission.findFirst({
        where: {
          ...scope.where,
          id: String(req.params.id),
          status: "PENDING"
        },
        select: { id: true, userId: true, parsed: true }
      });

      if (!item) return res.sendStatus(404);

      const { decision, type, distance, movingTime, startDate } =
        req.body || {};

      const reason = String(req.body?.reason || "").trim().slice(0, 500);

      if (!["APPROVE", "REJECT"].includes(decision)) {
        return res.status(400).json({ error: "Decision no valida" });
      }

      if (decision === "REJECT" && !reason) {
        return res.status(400).json({
          error: "Indica el motivo de la decision"
        });
      }

      const types = [
        "RIDE", "RUN", "WALK", "HIKE", "SWIM",
        "KAYAK", "ROW", "SAIL", "WINDSURF", "WHEELCHAIR"
      ];

      const date = new Date(startDate || "");

      if (decision === "APPROVE") {
        if (
          !types.includes(type) ||
          !Number.isFinite(distance) ||
          distance <= 0 || distance > 2000000 ||
          !Number.isInteger(movingTime) ||
          movingTime <= 0 || movingTime > 604800 ||
          !Number.isFinite(date.getTime()) ||
          date.getTime() > Date.now() + 300000 ||
          distance / movingTime * 3.6 > 300
        ) {
          return res.status(400).json({
            error: "Revisa los datos de la actividad"
          });
        }

        const parsed = item.parsed as { type?: string } | null;

        if (user.role !== "SUPER_ADMIN" && parsed?.type !== type) {
          return res.status(403).json({
            error: "No tienes permiso para cambiar el deporte"
          });
        }
      }

      const result = await prisma.$transaction(async tx => {
        const updated = await tx.imageActivitySubmission.updateMany({
          where: { id: item.id, status: "PENDING" },
          data: {
            status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
            reviewedBy: user.id,
            reviewedAt: new Date(),
            reason: reason || null
          }
        });

        if (updated.count !== 1) return null;

        if (decision === "APPROVE") {
          const activity = await tx.activity.create({
            data: {
              userId: item.userId,
              externalId: item.id,
              source: "IMAGEN",
              type,
              name: "Actividad revisada por imagen",
              distance,
              movingTime,
              elevationGain: 0,
              averageSpeed: distance / movingTime,
              startDate: date
            }
          });

          await tx.imageActivitySubmission.update({
            where: { id: item.id },
            data: {
              activityId: activity.id,
              parsed: {
                type,
                distance,
                movingTime,
                startDate: date.toISOString()
              }
            }
          });
        }

        return { status: decision === "APPROVE" ? "APPROVED" : "REJECTED" };
      });

      if (!result) return res.sendStatus(409);

      return res.json(result);

    } catch {
      return res.status(500).json({
        error: "No se pudo guardar la revision"
      });
    }
  });

}