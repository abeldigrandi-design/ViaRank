import { encryptIntervalsToken, decryptIntervalsToken } from "./intervalsCrypto.js";
import type { Express, Request } from "express";
import type { PrismaClient } from "@prisma/client";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const REDIRECT_URI =
  "https://viarank.onrender.com/api/intervals/callback";

const pending = new Map<string, {
  userId: string;
  verifier: string;
  expiresAt: number;
}>();

export function registerIntervalsRoutes(
  app: Express,
  prisma: PrismaClient,
  getAuthenticatedUserId: (req: Request) => string | null
) {
  app.get("/api/intervals/status", async (req, res) => {
    try {
      const userId = getAuthenticatedUserId(req);
      if (!userId) {
        return res.sendStatus(401);
      }

      const connection = await prisma.intervalsConnection.findUnique({
        where: { userId },
        select: { athleteId: true, connectedAt: true }
      });

      res.setHeader("Cache-Control", "no-store");
      return res.json({
        connected: Boolean(connection),
        connection
      });
    } catch {
      return res.sendStatus(500);
    }
  });

  app.get("/api/intervals/connections", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");

    try {
      const userId = getAuthenticatedUserId(req);
      if (!userId) return res.sendStatus(401);

      const connection = await prisma.intervalsConnection.findUnique({
        where: { userId }
      });

      if (!connection) {
        return res.json({
          authorized: false,
          polar: false,
          coros: false,
          suunto: false,
          wahoo: false
        });
      }

      const token = decryptIntervalsToken(connection.accessToken);

      const response = await fetch(
        "https://intervals.icu/api/v1/athlete/" +
        encodeURIComponent(connection.athleteId) +
        "/connections",
        {
          redirect: "error",
          headers: {
            Authorization: `Bearer ${token}`
          },
          signal: AbortSignal.timeout(15000)
        }
      );

      if (!response.ok) {
        return res.status(502).json({
          authorized: true,
          verified: false,
          upstreamStatus: response.status
        });
      }

      const data = await response.json();

      return res.json({
        authorized: true,
        verified: true,
        polar: typeof data.polar_connected === "boolean"
          ? data.polar_connected : null,
        coros: typeof data.coros_connected === "boolean"
          ? data.coros_connected : null,
        suunto: typeof data.suunto_connected === "boolean"
          ? data.suunto_connected : null,
        wahoo: typeof data.wahoo_connected === "boolean"
          ? data.wahoo_connected : null
      });

    } catch {
      return res.sendStatus(500);
    }
  });

  app.post("/api/intervals/authorize", async (req, res) => {
    try {
      const userId = getAuthenticatedUserId(req);
      if (!userId) {
        return res.sendStatus(401);
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { isActive: true }
      });

      if (!user?.isActive) {
        return res.sendStatus(403);
      }

      const clientId = process.env.INTERVALS_CLIENT_ID;

      if (!clientId || !process.env.INTERVALS_CLIENT_SECRET) {
        return res.sendStatus(503);
      }

      const now = Date.now();

      for (const [key, value] of pending) {
        if (value.expiresAt <= now || value.userId === userId) {
          pending.delete(key);
        }
      }

      if (pending.size >= 5000) {
        return res.sendStatus(429);
      }

      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const challenge = createHash("sha256")
        .update(verifier)
        .digest("base64url");

      pending.set(state, {
        userId,
        verifier,
        expiresAt: now + 600000
      });

      const url = new URL("https://intervals.icu/oauth/authorize");

      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: REDIRECT_URI,
        scope: "ACTIVITY:READ",
        state,
        code_challenge: challenge,
        code_challenge_method: "S256"
      }).toString();

      res.setHeader("Cache-Control", "no-store");
      return res.json({ url: url.toString() });
    } catch {
      return res.sendStatus(500);
    }
  });

  app.get("/api/intervals/callback", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");

    try {
      const { code, state } = req.query;

      if (typeof state !== "string") {
        return res.status(400).send("Autorizacion no valida o cancelada.");
      }

      const authorization = pending.get(state);
      pending.delete(state);

      if (!authorization || authorization.expiresAt <= Date.now()) {
        return res.status(400).send("Autorizacion vencida. Volve a ViaRank.");
      }

      if (typeof code !== "string" || !code) {
        return res.status(400).send("Autorizacion cancelada.");
      }

      const user = await prisma.user.findUnique({
        where: { id: authorization.userId },
        select: { isActive: true }
      });

      if (!user?.isActive) {
        return res.sendStatus(403);
      }

      const clientId = process.env.INTERVALS_CLIENT_ID;
      const clientSecret = process.env.INTERVALS_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        return res.sendStatus(503);
      }

      const response = await fetch(
        "https://intervals.icu/api/oauth/token",
        {
          method: "POST",
          redirect: "error",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            code_verifier: authorization.verifier
          }),
          signal: AbortSignal.timeout(15000)
        }
      );

      if (!response.ok) {
        return res.status(502).send("No se pudo completar la autorizacion.");
      }

      const data = await response.json() as {
        access_token?: string;
        scope?: string;
        athlete?: { id?: string };
      };

      const athleteId = data.athlete?.id;

      if (
        typeof athleteId !== "string" ||
        !athleteId ||
        typeof data.access_token !== "string" ||
        !data.access_token ||
        typeof data.scope !== "string" ||
        !data.scope.split(",").map(s => s.trim()).includes("ACTIVITY:READ")
      ) {
        return res.status(400).send("Permisos insuficientes.");
      }

      const existing = await prisma.intervalsConnection.findUnique({
        where: { athleteId }
      });

      if (existing && existing.userId !== authorization.userId) {
        return res.status(409).send("Esta cuenta ya esta vinculada.");
      }

      const current = await prisma.intervalsConnection.findUnique({
        where: { userId: authorization.userId }
      });

      if (current && current.athleteId !== athleteId) {
        return res.status(409).send("Desconecta primero la cuenta anterior.");
      }

      const accessToken = encryptIntervalsToken(data.access_token);

      await prisma.intervalsConnection.upsert({
        where: { userId: authorization.userId },
        create: {
          userId: authorization.userId,
          athleteId,
          accessToken,
          scope: data.scope
        },
        update: {
          accessToken,
          scope: data.scope
        }
      });

      return res.send("Intervals.icu conectado. Ya podes volver a ViaRank.");
    } catch {
      return res.status(500).send("No se pudo completar la conexion.");
    }
  });


  app.post("/api/intervals/disconnect", async (req, res) => {
    try {
      const userId = getAuthenticatedUserId(req);

      if (!userId) {
        return res.sendStatus(401);
      }

      for (const [key, value] of pending) {
        if (value.userId === userId) {
          pending.delete(key);
        }
      }

      const connection = await prisma.intervalsConnection.findUnique({
        where: { userId }
      });

      if (!connection) {
        return res.json({ connected: false });
      }

      const token = decryptIntervalsToken(connection.accessToken);

      const response = await fetch(
        "https://intervals.icu/api/v1/disconnect-app",
        {
          method: "DELETE",
          redirect: "error",
          headers: {
            Authorization: `Bearer ${token}`
          },
          signal: AbortSignal.timeout(15000)
        }
      );

      if (!response.ok) {
        return res.status(502).json({
          error: "No se pudo revocar la autorizacion"
        });
      }

      await prisma.intervalsConnection.deleteMany({
        where: {
          userId,
          accessToken: connection.accessToken
        }
      });

      return res.json({ connected: false });
    } catch {
      return res.sendStatus(500);
    }
  });


  app.post("/api/intervals/webhook", async (req, res) => {
    console.log("INTERVALS_DIAG: webhook recibido");
    const expected = process.env.INTERVALS_WEBHOOK_SECRET;
    const received = req.body?.secret;

    if (!expected || typeof received !== "string") {
      return res.sendStatus(403);
    }

    const a = createHash("sha256").update(expected).digest();
    const b = createHash("sha256").update(received).digest();

    if (!timingSafeEqual(a, b)) {
      return res.sendStatus(403);
    }

    if (!Array.isArray(req.body?.events)) {
      return res.sendStatus(400);
    }

    try {
      for (const event of req.body.events) {
        if (!event || typeof event !== "object") { console.log("INTERVALS_DIAG: filtro descartado", "!event || typeof event !== \"object\""); continue; }
        if (event.type !== "ACTIVITY_UPLOADED") { console.log("INTERVALS_DIAG: filtro descartado", "event.type !== \"ACTIVITY_UPLOADED\""); continue; }

        const activity = event.activity;
        if (!activity) { console.log("INTERVALS_DIAG: filtro descartado", "!activity"); continue; }
        const isIGPSPORT =
          activity.source === "OAUTH_CLIENT" &&
          activity.oauth_client_id === 355;

        const isPolar = activity.source === "POLAR";

        if (!isIGPSPORT && !isPolar) continue;

        const source = isIGPSPORT ? "IGPSPORT" : "POLAR";

        const sports = {
          Ride: "RIDE",
          Run: "RUN",
          Walk: "WALK",
          Hike: "HIKE",
          Swim: "SWIM"
        } as const;

        if (isIGPSPORT && activity.type !== "Ride") continue;

        if (!Object.prototype.hasOwnProperty.call(sports, activity.type)) continue;

        const sport = sports[activity.type as keyof typeof sports];

        const sportNames = {
          RIDE: "Ciclismo",
          RUN: "Carrera",
          WALK: "Caminata",
          HIKE: "Senderismo",
          SWIM: "Natacion"
        };

        const athleteId = String(event.athlete_id ?? "");
        if (!athleteId) { console.log("INTERVALS_DIAG: filtro descartado", "!athleteId"); continue; }
        if (String(activity.icu_athlete_id ?? "") !== athleteId) { console.log("INTERVALS_DIAG: filtro descartado", "String(activity.icu_athlete_id ?? \"\") !== athleteId"); continue; }

        const connection = await prisma.intervalsConnection.findUnique({
          where: { athleteId },
          include: { user: { select: { isActive: true } } }
        });

        if (!connection?.user.isActive) { console.log("INTERVALS_DIAG: filtro descartado", "!connection?.user.isActive"); continue; }

        if (typeof activity.id !== "string" || !activity.id) { console.log("INTERVALS_DIAG: filtro descartado", "typeof activity.id !== \"string\" || !activity.id"); continue; }
        if (typeof activity.start_date !== "string") { console.log("INTERVALS_DIAG: filtro descartado", "typeof activity.start_date !== \"string\""); continue; }

        const startDate = new Date(activity.start_date);
        const distance = activity.distance;
        const movingTime = activity.moving_time;

        if (!Number.isFinite(startDate.getTime())) { console.log("INTERVALS_DIAG: filtro descartado", "!Number.isFinite(startDate.getTime())"); continue; }
        if (startDate < connection.connectedAt) { console.log("INTERVALS_DIAG: filtro descartado", "startDate \u003c connection.connectedAt"); continue; }
        if (startDate.getTime() > Date.now()) { console.log("INTERVALS_DIAG: filtro descartado", "startDate.getTime() \u003e Date.now()"); continue; }

        if (!Number.isFinite(distance) || distance <= 0) { console.log("INTERVALS_DIAG: filtro descartado", "!Number.isFinite(distance) || distance \u003c= 0"); continue; }
        if (!Number.isInteger(movingTime) || movingTime <= 0) { console.log("INTERVALS_DIAG: filtro descartado", "!Number.isInteger(movingTime) || movingTime \u003c= 0"); continue; }

        const externalId = JSON.stringify([
          connection.userId,
          "INTERVALS",
          activity.id
        ]);

        if (process.env.INTERVALS_IMPORT_ENABLED !== "true") {
          console.log(`${source}: actividad validada, importacion desactivada`);
          continue;
        }


        await prisma.activity.upsert({
          where: {
            source_externalId: {
              source,
              externalId
            }
          },
          update: {},
          create: {
            source,
            externalId,
            userId: connection.userId,
            type: sport,
            name: `${sportNames[sport]} ${isIGPSPORT ? "iGPSPORT" : "Polar"}`,
            distance,
            movingTime,
            elevationGain: Number.isFinite(activity.total_elevation_gain)
              ? activity.total_elevation_gain : 0,
            averageSpeed: distance / movingTime,
            calories: null,
            startDate
          }
        });

        console.log(`${source}: actividad procesada`);
      }
    } catch {
      console.error("Error importando actividad de Intervals");
      return res.sendStatus(500);
    }

    return res.sendStatus(200);
  });

}