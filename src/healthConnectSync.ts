import { Capacitor, registerPlugin } from "@capacitor/core";

interface HealthConnectPlugin {
  requestHealthPermissions(): Promise<void>;
  checkPermissions(): Promise<{ exercise: boolean; distance: boolean; allGranted: boolean }>;
  readActivities(): Promise<{ count: number; activities: unknown[] }>;
  readDistances(): Promise<{ count: number; totalKilometers: number; distances: unknown[] }>;
}

const HealthConnect = registerPlugin<HealthConnectPlugin>("HealthConnect");

const healthConnectSports: Record<number, { code: string; name: string }> = {
  8:  { code: "RIDE", name: "Ciclismo" },
  37: { code: "HIKE", name: "Senderismo" },
  53: { code: "ROW", name: "Remo" },
  56: { code: "RUN", name: "Carrera" },
  58: { code: "SAIL", name: "Vela" },
  73: { code: "SWIM", name: "Nataci\u00f3n" },
  74: { code: "SWIM", name: "Nataci\u00f3n" },
  79: { code: "WALK", name: "Caminata" },
  82: { code: "WHEELCHAIR", name: "Silla de ruedas" },
};

export { HealthConnect };

export async function leerHealthConnect() {
    const sesiones = await HealthConnect.readActivities();
      const distancias = await HealthConnect.readDistances();

      const resumen = (sesiones.activities as any[]).map((a) => {
        const inicio = new Date(a.startTime).getTime();
        const fin = new Date(a.endTime).getTime();

        const registros = (distancias.distances as any[]).filter((d) =>
          d.source === a.source &&
          new Date(d.startTime).getTime() >= inicio &&
          new Date(d.endTime).getTime() <= fin
        );

        const kilometros = registros.reduce(
          (total, d) => total + Number(d.kilometers), 0
        );

        return {
          deporte: healthConnectSports[a.exerciseType]?.name
            ?? ("No compatible (" + a.exerciseType + ")"),
          codigoViaRank: healthConnectSports[a.exerciseType]?.code ?? null,
          externalId: a.id,
          origen: a.source,
          fin: a.endTime,
          duracionEjercicio: Number(a.exerciseDurationSeconds),
          segundosPausa: Number(a.pausedSeconds),
          cantidadPausas: Number(a.pauseCount),
          cantidadSegmentos: Number(a.segmentCount),
          inicio: a.startTime,
          kilometros,
          registros: registros.length,
          duracionMinutos: Math.round((fin - inicio) / 60000),
          apta: Boolean(healthConnectSports[a.exerciseType]) &&
            Number.isFinite(kilometros) &&
            kilometros > 0 &&
            Number.isFinite(inicio) &&
            Number.isFinite(fin) &&
            fin > inicio
        };
      });
    return { sesiones, distancias, resumen };
}

type HealthConnectActivity = {
  externalId: string;
  origen: string;
  codigoViaRank: string | null;
  kilometros: number;
  duracionEjercicio: number;
  inicio: string;
  fin: string;
  apta: boolean;
};

const API_URL = "https://viarank.onrender.com";

export async function importarHealthConnect(
  actividades: HealthConnectActivity[],
  autorizacionVigente: () => boolean = () => false
) {
  const token = localStorage.getItem("viarank_auth_token");

  if (!token) {
    throw new Error("Sesion no disponible");
  }

  let confirmadas = 0;
  let repetidas = 0;
  let posiblesDuplicados = 0;
  let excluidas = 0;
  let errores = 0;

  for (const actividad of actividades) {
    const inicio = Date.parse(actividad.inicio);
    const fin = Date.parse(actividad.fin);
    const distancia = actividad.kilometros * 1000;
    const duracion = actividad.duracionEjercicio;

    if (
      !actividad.apta ||
      typeof actividad.externalId !== "string" ||
      !actividad.externalId.trim() ||
      typeof actividad.origen !== "string" ||
      !actividad.origen.trim() ||
      !actividad.codigoViaRank ||
      !Number.isFinite(distancia) ||
      distancia <= 0 ||
      !Number.isInteger(duracion) ||
      duracion <= 0 ||
      !Number.isFinite(inicio) ||
      !Number.isFinite(fin) ||
      fin <= inicio ||
      duracion > Math.ceil((fin - inicio) / 1000)
    ) {
      excluidas++;
      continue;
    }

    if (
      localStorage.getItem("viarank_auth_token") !== token || !autorizacionVigente()
    ) {
      throw new Error("La sesion ha cambiado");
    }

    try {
      const respuesta = await fetch(
        `${API_URL}/api/activities/health-connect`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            externalId: actividad.externalId,
            origin: actividad.origen,
            type: actividad.codigoViaRank,
            distance: distancia,
            movingTime: duracion,
            startDate: actividad.inicio,
            endDate: actividad.fin,
          }),
        }
      );

      if (!respuesta.ok) {
        errores++;
        continue;
      }

      const resultado = await respuesta.json();

      if (resultado.ok === true && resultado.activityId) {
        if (resultado.status === "already_imported") {
          repetidas++;
        } else if (resultado.status === "possible_duplicate") {
          posiblesDuplicados++;
        } else {
          confirmadas++;
        }
      } else {
        errores++;
      }
    } catch {
      errores++;
    }
  }

  return { confirmadas, excluidas, errores, repetidas, posiblesDuplicados };
}

function claveHealthConnect(userId: string) {
  return "viarank_health_connect_" + userId;
}

export function autorizarHealthConnect(userId: string) {
  if (!userId.trim()) {
    throw new Error("Usuario no disponible");
  }

  const existente = obtenerAutorizacionHealthConnect(userId);

  if (existente !== null) {
    return existente;
  }

  const desde = Date.now();

  localStorage.setItem(
    claveHealthConnect(userId),
    String(desde)
  );

  return desde;
}

export function obtenerAutorizacionHealthConnect(
  userId: string
): number | null {
  if (!userId.trim()) return null;

  const valor = localStorage.getItem(
    claveHealthConnect(userId)
  );

  if (!valor) return null;

  const desde = Number(valor);

  return Number.isFinite(desde) &&
    desde > 0 &&
    desde <= Date.now()
    ? desde
    : null;
}

export function desconectarHealthConnect(userId: string) {
  localStorage.removeItem(claveHealthConnect(userId));
}

let sincronizacionEnCurso = false;

export async function sincronizarHealthConnect(userId?: string) {
  if (!userId) return null;

  const desde = obtenerAutorizacionHealthConnect(userId);

  if (desde === null) return null;
  if (Capacitor.getPlatform() !== "android") {
    return null;
  }

  if (sincronizacionEnCurso) {
    return null;
  }

  const token = localStorage.getItem("viarank_auth_token");

  if (!token) {
    return null;
  }

  sincronizacionEnCurso = true;

  try {
    const permisos = await HealthConnect.checkPermissions();

    if (!permisos.allGranted) {
      return null;
    }

    const respuestaCuenta = await fetch(
      `${API_URL}/api/strava-status`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!respuestaCuenta.ok) return null;

    const cuenta = await respuestaCuenta.json();

    if (
      cuenta.user?.id !== userId ||
      localStorage.getItem("viarank_auth_token") !== token ||
      obtenerAutorizacionHealthConnect(userId) !== desde
    ) {
      return null;
    }

    const { resumen } = await leerHealthConnect();

    if (
      obtenerAutorizacionHealthConnect(userId) !== desde ||
      localStorage.getItem("viarank_auth_token") !== token
    ) {
      return null;
    }

    if (localStorage.getItem("viarank_auth_token") !== token) {
      return null;
    }

    const candidatas = resumen.filter(a =>
      Date.parse(a.inicio) >= desde &&
      a.apta &&
      Number.isInteger(a.duracionEjercicio) &&
      a.duracionEjercicio > 0
    );

    const resultado = await importarHealthConnect(
      candidatas,
      () =>
        obtenerAutorizacionHealthConnect(userId) === desde &&
        localStorage.getItem("viarank_auth_token") === token
    );

    return {
      candidatas: candidatas.length,
      ...resultado,
    };

  } catch (error) {
    console.warn("Health Connect: sincronizacion no disponible", error);
    return null;
  } finally {
    sincronizacionEnCurso = false;
  }
}
