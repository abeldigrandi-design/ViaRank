import VarSpeedSettings from "./VarSpeedSettings";
import { Capacitor } from "@capacitor/core";
import ViaRankPublicidad from "../components/ViaRankPublicidad";
import GroupExternalKmForm from "./GroupExternalKmForm";
import EstadoEventoPublicado from "../components/EstadoEventoPublicado";
import EstadoEvento from "../components/eventos/EstadoEvento";
import FichaInscripcionEvento from "../components/eventos/FichaInscripcionEvento";
import FichaSumarmeSalida from "../components/eventos/FichaSumarmeSalida";
import FichaEventoAtleta from "../components/eventos/FichaEventoAtleta";
import BotonesEvento from "../components/eventos/BotonesEvento";
import sportCiclismo from "../assets/sports/sport-ciclismo.png";
import viarankHeaderLogo from "../assets/viarank-header-logo-clean.png";
type RankingAthlete = {
  position: number;
  userId: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
  activities: number;
  distance: number;
  movingTime: number;
  elevationGain: number;
  distanceKm: number;
  hours: number;
  hasOverlap?: boolean;
  hasSpeedReview?: boolean;
  hasPendingVar?: boolean;
  hasPenalty?: boolean;
  penalty?: {
    rankingDistanceKm: number;
    appliedAt: string;
  } | null;
};

type ActivityHistoryItem = {
  id: string;
  externalId: string;
  source: string;
  type: string;
  name: string;
  distance: number;
  movingTime: number;
  elevationGain: number;
  averageSpeed: number | null;
  calories: number | null;
  startDate: string;
  distanceKm: number;
  endDate: string;
  hasOverlap?: boolean;
  hasSpeedReview?: boolean;
  speedReviewId?: string | null;
  speedReview?: {
    referenceSpeed: number | null;
    referenceMinSpeed: number | null;
    maximumMinutes: number;
    maxContinuousSeconds: number;
    minContinuousSeconds: number | null;
    reviewReason: string | null;
  } | null;
  overlappingActivityIds?: string[];
  pendingOverlapActivityIds?: string[];
  hasPendingVar?: boolean;
  isPenalized?: boolean;
  penalty?: {
    reason: string;
    rankingDistanceKm: number;
    appliedAt: string;
  } | null;
};

type Group = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  coverImageUrl?: string | null;
  sport: string;
  joinCode: string;
  visibility: "PUBLIC" | "PRIVATE";
  administrator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  members: number;
};

const EQUIPAMIENTO_POR_DEPORTE: Record<string, string[]> = {
  Ciclismo: [
    "Casco", "Luz delantera", "Luz trasera", "Cámara de repuesto",
    "Parches y pegamento", "Inflador", "Herramientas básicas",
    "Hidratación", "Protector solar"
  ],
  Carrera: [
    "Zapatillas adecuadas", "Ropa deportiva", "Hidratación",
    "Protector solar", "Identificación personal"
  ],
  Caminata: [
    "Calzado cómodo", "Ropa adecuada", "Hidratación",
    "Protector solar", "Gorra"
  ],
  Senderismo: [
    "Calzado de trekking", "Mochila", "Hidratación",
    "Alimentos", "Abrigo", "Protector solar",
    "Linterna", "Botiquín básico", "Mapa o GPS"
  ],
  "Natación": [
    "Traje de baño", "Antiparras", "Gorra de natación",
    "Toalla", "Hidratación"
  ],
  Kayak: [
    "Chaleco salvavidas", "Remo", "Silbato",
    "Ropa adecuada para el agua", "Hidratación",
    "Bolsa impermeable"
  ],
  Remo: [
    "Chaleco salvavidas", "Remo", "Ropa deportiva",
    "Protección solar", "Hidratación"
  ],
  Vela: [
    "Chaleco salvavidas", "Calzado antideslizante",
    "Protección solar", "Ropa adecuada",
    "Hidratación"
  ],
  Windsurf: [
    "Chaleco de flotación", "Traje adecuado",
    "Calzado acuático", "Protección solar",
    "Hidratación"
  ],
  "Silla de ruedas": [
    "Silla en condiciones", "Revisión de ruedas y frenos",
    "Kit básico de reparación", "Hidratación",
    "Protección solar"
  ],
  "Triatlón": [
    "Equipamiento de natación", "Bicicleta y casco",
    "Zapatillas de carrera", "Ropa de transición",
    "Hidratación"
  ]
};

function obtenerEquipamientoDeportes(deportes: string[]): string {
  const seleccionados = deportes.includes("Triatlón")
    ? [...deportes, "Natación", "Ciclismo", "Carrera"]
    : deportes;

  const elementos = seleccionados.flatMap(
    deporte => EQUIPAMIENTO_POR_DEPORTE[deporte] || []
  );

  return [...new Map(
    elementos.map(elemento => [elemento.toLocaleLowerCase("es"), elemento])
  ).values()].join(", ") + (elementos.length ? "." : "");
}
const EVENT_SPORTS = ["Ciclismo", "Carrera", "Caminata", "Senderismo", "Natación", "Kayak", "Remo", "Vela", "Windsurf", "Silla de ruedas", "Triatlón"] as const;

const EVENT_SPORT_FIELDS: Record<string, { key: string; label: string; options: string[] }[]> = {
  Ciclismo: [
    { key: "terrain", label: "Terreno", options: ["Asfalto", "Tierra", "Mixto"] },
    { key: "pace", label: "Velocidad prevista", options: ["Recreativa", "Moderada", "Rápida"] },
  ],
  Carrera: [
    { key: "terrain", label: "Superficie", options: ["Asfalto", "Tierra", "Pista", "Mixto"] },
    { key: "pace", label: "Ritmo", options: ["Recreativo", "Moderado", "Intenso"] },
  ],
  Caminata: [
    { key: "terrain", label: "Tipo de recorrido", options: ["Urbano", "Rural", "Sendero", "Mixto"] },
  ],
  Senderismo: [
    { key: "terrain", label: "Tipo de sendero", options: ["Señalizado", "Montaña", "Bosque", "Mixto"] },
  ],
  "Natación": [
    { key: "water", label: "Entorno acuático", options: ["Pileta", "Río", "Lago", "Mar"] },
  ],
  Kayak: [
    { key: "water", label: "Tipo de agua", options: ["Río", "Lago", "Mar"] },
    { key: "current", label: "Corriente", options: ["Sin corriente", "Suave", "Moderada", "Fuerte"] },
  ],
  Remo: [
    { key: "water", label: "Tipo de agua", options: ["Río", "Lago", "Mar"] },
  ],
  Vela: [
    { key: "water", label: "Entorno", options: ["Río", "Lago", "Mar"] },
    { key: "wind", label: "Viento previsto", options: ["Suave", "Moderado", "Fuerte"] },
  ],
  Windsurf: [
    { key: "wind", label: "Viento previsto", options: ["Suave", "Moderado", "Fuerte"] },
    { key: "level", label: "Nivel recomendado", options: ["Inicial", "Intermedio", "Avanzado"] },
  ],
  "Silla de ruedas": [
    { key: "accessibility", label: "Accesibilidad", options: ["Accesible", "Con asistencia", "Exigente"] },
  ],
};
type GroupEvent = {
  details?: {
    sports?: string[];
    sportDetails?: Record<string, Record<string, string>>;
    routeDescription?: string;
    returnDate?: string;
    foodNotes?: string;
    distance?: number | null;
    elevation?: number | null;
    surface?: string;
    difficulty?: string;
    bicycleTypes?: string[];
    food?: string[];
    foodTime?: string;
    foodTimes?: Record<string, string>;
    bringFood?: boolean;
    bringFoodOption?: "RECOMMENDED" | "NOT_PLANNED" | "OPTIONAL" | "";
    requiredEquipment?: string[];
    equipmentText?: string;
    disclaimer?: string;
  } | null;
  status?: string;
  publicationStatus?: "DRAFT" | "PUBLISHED";
  id: string;
  groupId: string;
  title: string;
  eventDate: string;
  departureTime: string;
  meetingPlace: string;
  destination?: string | null;
  estimatedReturn?: string | null;
  plannedSpeed?: string | null;
  rules?: string | null;
  weatherLatitude?: number | null;
  weatherLongitude?: number | null;
  organizer?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
};
function EventTimeSelect({value,onChange}: {value:string;onChange:(value:string)=>void}) {
  const [hours, minutes] = value && /^\d{2}:\d{2}$/.test(value) ? value.split(":") : ["", ""];
  const hourOptions = Array.from({length:24}, (_,i)=>String(i).padStart(2,"0"));
  const minuteOptions = Array.from({length:60}, (_,i)=>String(i).padStart(2,"0"));
  const style: React.CSSProperties = {flex:1,minWidth:0,padding:"9px 6px",borderRadius:8,border:"1px solid #2584c5",background:"#092c4b",color:"#fff",fontSize:14};
  return <div style={{display:"flex",gap:5,alignItems:"center"}}>
    <select aria-label="Hora" value={hours} onChange={e=>onChange(`${e.target.value}:${minutes || "00"}`)} style={style}>
      <option value="">Hora</option>{hourOptions.map(h=><option key={h} value={h}>{h}</option>)}
    </select><span style={{color:"#b9e5ff"}}>:</span>
    <select aria-label="Minutos" value={minutes} onChange={e=>onChange(`${hours || "00"}:${e.target.value}`)} style={style}>
      <option value="">Min.</option>{minuteOptions.map(m=><option key={m} value={m}>{m}</option>)}
    </select>
  </div>;
}

function EventCompactWeather({ event }: { event: GroupEvent }) {
  const [forecast, setForecast] = useState<EventWeatherForecast | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const lat = event.weatherLatitude;
    const lon = event.weatherLongitude;
    if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      setForecast(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getEventWeatherForecast({ latitude: lat, longitude: lon }, event.eventDate.slice(0, 10), event.departureTime)
      .then(result => { if (!cancelled) setForecast(result); })
      .catch(() => { if (!cancelled) setForecast(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [event.id, event.weatherLatitude, event.weatherLongitude, event.eventDate, event.departureTime]);
  return <div style={{background:"#123e62",border:"1px solid #2879a9",borderRadius:8,padding:"4px 5px",display:"flex",alignItems:"center",justifyContent:"center",gap:8,minWidth:0,color:"#fff"}}>
    {forecast ? <>
      <EventWeatherIcon weatherCode={forecast.weatherCode} size={20}/>
      <div style={{minWidth:0,display:"grid",gap:4}}>
        <strong style={{fontSize:19,lineHeight:1.1}}>{Math.round(forecast.temperature)}°</strong>
        <span style={{fontSize:11,lineHeight:1.35}}>Lluvia {forecast.precipitationProbability}%</span>
        <span style={{fontSize:11,lineHeight:1.35}}>Viento {forecast.windSpeed} km/h</span>
      </div>
    </> : <span style={{fontSize:11,textAlign:"center"}}>{loading ? "Consultando clima..." : "Pronóstico no disponible"}</span>}
  </div>;
}

function ClimaProximaSalida({ event }: { event: GroupEvent }) {
  const [forecast, setForecast] = useState<EventWeatherForecast | null>(null);

  useEffect(() => {
    const lat = event.weatherLatitude;
    const lon = event.weatherLongitude;

    if (typeof lat !== "number" || typeof lon !== "number" ||
        !Number.isFinite(lat) || !Number.isFinite(lon)) {
      setForecast(null);
      return;
    }

    let cancelled = false;
    setForecast(null);

    getEventWeatherForecast(
      { latitude: lat, longitude: lon },
      event.eventDate.slice(0, 10),
      event.departureTime
    ).then(result => {
      if (!cancelled) setForecast(result);
    }).catch(() => {
      if (!cancelled) setForecast(null);
    });

    return () => { cancelled = true; };
  }, [event.id, event.weatherLatitude, event.weatherLongitude,
      event.eventDate, event.departureTime]);

  const grados = forecast?.windDirection;
  const direcciones = ["Norte", "NE", "Este", "SE", "Sur", "SO", "Oeste", "NO"];
  const direccion = typeof grados === "number" && Number.isFinite(grados)
    ? direcciones[Math.round((((grados % 360) + 360) % 360) / 45) % 8]
    : null;

  return (
    <span style={{
      display:"inline-flex",
      alignItems:"center",
      justifyContent:"center",
      flexWrap:"wrap",
      gap:6,
      minWidth:0,
      color:"#e5f6ff",
      fontSize:10
    }}>
      {forecast ? (
        <>
          <span style={{display:"inline-flex",alignItems:"center",gap:3}}>
            <EventWeatherIcon weatherCode={forecast.weatherCode} size={17}/>
            <strong style={{fontSize:12}}>
              {Math.round(forecast.temperature)}°C
            </strong>
          </span>
          <span style={{display:"inline-flex",alignItems:"center",gap:4}}>
            <span style={{color:"#73d8ff",fontSize:16}}>≋</span>
            Viento {forecast.windSpeed} km/h
            {direccion ? ` (${direccion})` : ""}
          </span>
        </>
      ) : (
        <span style={{color:"#9dcbe8",fontSize:10}}>
          Pronóstico no disponible
        </span>
      )}
    </span>
  );
}
type Props = {
  group: Group;
  ranking: RankingAthlete[];
  loading: boolean;
  period: string;
  sexFilter: string;
  profilePicture?: string | null;
  activityHistory: ActivityHistoryItem[];
  activityHistoryLoading: boolean;
  activityHistoryAthlete: RankingAthlete | null;
  onPeriodChange: (period: string) => void;
  onSexFilterChange: (sex: string) => void;
  onBack: () => void;
  onOpenAthlete: (athlete: RankingAthlete) => void;
  onHistoryPeriodChange?: (selection: {
    period: string;
    year: string;
    month: string;
  } | null) => void;
  canCreateEvents: boolean;
  isSuperAdmin: boolean;
  currentUserId: string | null;
  apiUrl: string;
  invitationEventId?: string | null;
  onUpdateGroupProfile: (
    groupId: string,
    profile: { description: string | null; imageUrl: string | null; coverImageUrl: string | null }
  ) => Promise<void>;  onUpdateGroupAdminPermission: (groupId: string, memberUserId: string, isGroupAdmin: boolean) => Promise<void>;
  canApplyPenalty: boolean;
  onResolveSpeedReview?: (reviewId: string, withdraw: boolean) => Promise<void>;
  onApplyPenalty: (
    activityIds: string[],
    resolutionPairs: Array<{
      firstActivityId: string;
      secondActivityId: string;
    }>
  ) => Promise<unknown>;
  onCreateEvent: (
    groupId: string,
    eventData: {
      title: string;
      eventDate: string;
      departureTime: string;
      meetingPlace: string;
      destination: string;
      estimatedReturn: string;
      plannedSpeed: string;
      rules: string;
      weatherLatitude?: number | null;
      weatherLongitude?: number | null;
      details?: GroupEvent["details"];
      status?: string;
    }
  ) => Promise<unknown>;
};

import { useEffect, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";
import EventWeatherIcon from "../components/EventWeatherIcon";
import {
  getEventWeatherForecast,
  type EventWeatherForecast,
} from "../services/eventWeather";

async function exportarRankingJpg(
  group: Group,
  ranking: RankingAthlete[],
  period: string,
  sexFilter: string,
  logoUrl: string
): Promise<void> {
  if (!ranking.length) return;

  const lista = document.querySelector<HTMLElement>(
    "[data-viarank-ranking-list]"
  );
  if (!lista) throw new Error("No se encontró la lista del ranking.");

  const ancho = Math.max(
    340,
    Math.round(lista.getBoundingClientRect().width)
  );

  const contenedor = document.createElement("div");
  Object.assign(contenedor.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: ancho + "px",
    padding: "12px",
    boxSizing: "border-box",
    background: "linear-gradient(160deg,#06182e,#123a63)",
    color: "#ffffff",
    fontFamily: "Arial, sans-serif",
    zIndex: "-1"
  });

  const cabecera = document.createElement("div");
  Object.assign(cabecera.style, {
    textAlign: "center",
    padding: "12px 8px 18px"
  });

  const logo = document.createElement("img");
  logo.src = logoUrl;
  logo.style.width = "180px";
  logo.style.maxWidth = "80%";
  logo.style.height = "auto";
  cabecera.appendChild(logo);

  const titulo = document.createElement("h2");
  titulo.textContent = group.name;
  titulo.style.margin = "10px 0 5px";
  titulo.style.fontSize = "21px";
  cabecera.appendChild(titulo);

  const subtitulo = document.createElement("div");
  const periodos: Record<string, string> = {
    week: "Semana en curso",
    month: "Mes en curso",
    year: "Año en curso",
    total: "Total acumulado"
  };

  const categoria =
    sexFilter === "FEMALE" ? "Femenino" :
    sexFilter === "MALE" ? "Masculino" : "General";

  subtitulo.textContent =
    group.sport + " · " +
    (periodos[period] || period) + " · " + categoria;

  subtitulo.style.color = "#9ddcff";
  subtitulo.style.fontSize = "12px";
  cabecera.appendChild(subtitulo);
  contenedor.appendChild(cabecera);

  const filas = document.createElement("div");
  Object.assign(filas.style, {
    display: "grid",
    gap: "5px"
  });

  Array.from(lista.children).forEach((tarjeta) => {
    const filaOriginal = tarjeta.querySelector("button");
    if (!filaOriginal) return;

    const tarjetaCopia = tarjeta.cloneNode(false) as HTMLElement;
    const filaCopia = filaOriginal.cloneNode(true) as HTMLElement;

    filaCopia.style.cursor = "default";

    const foto = filaCopia.querySelector("img");
    if (foto) {
      const url = foto.getAttribute("src") || "";
      const esFotoExterna =
        url.startsWith("http://") || url.startsWith("https://");

      if (esFotoExterna && new URL(url).origin !== window.location.origin) {
        const nombre = filaCopia.querySelectorAll("strong");
        const textoNombre = nombre.length > 1
          ? nombre[1].textContent || ""
          : "";

        const iniciales = textoNombre
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((parte) => parte.charAt(0))
          .join("")
          .toUpperCase();

        const sustituto = document.createElement("div");
        sustituto.textContent = iniciales;

        Object.assign(sustituto.style, {
          width: "34px",
          height: "34px",
          borderRadius: "50%",
          background: "#173d61",
          border: "2px solid #2878b7",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          fontSize: "12px",
          fontWeight: "bold",
          boxSizing: "border-box"
        });

        foto.replaceWith(sustituto);
      }
    }

    tarjetaCopia.appendChild(filaCopia);
    filas.appendChild(tarjetaCopia);
  });

  if (filas.children.length !== ranking.length) {
    throw new Error("La cantidad de atletas no coincide.");
  }

  contenedor.appendChild(filas);

  const pie = document.createElement("div");
  pie.textContent =
    "ViaRank · " + new Date().toLocaleString("es-AR");

  Object.assign(pie.style, {
    textAlign: "center",
    color: "#9ddcff",
    fontSize: "11px",
    padding: "18px 0 8px"
  });

  contenedor.appendChild(pie);
  document.body.appendChild(contenedor);

  try {
    const { toJpeg } = await import("html-to-image");

    const imagen = await toJpeg(contenedor, {
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: "#06182e",
      cacheBust: true,
      imagePlaceholder: "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">' +
          '<circle cx="20" cy="20" r="20" fill="#173d61"/>' +
          '</svg>'
        )
    });

    const nombreArchivo =
      "ViaRank-Ranking-" +
      group.name.replace(/[^a-zA-Z0-9_-]/g, "-") +
      "-" + period + "-" + categoria + ".jpg";

    const { Capacitor } = await import("@capacitor/core");

    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory } =
        await import("@capacitor/filesystem");
      const { Share } = await import("@capacitor/share");

      const archivoGuardado = await Filesystem.writeFile({
        path: nombreArchivo,
        data: imagen.split(",")[1],
        directory: Directory.Cache
      });

      await Share.share({
        title: "Ranking ViaRank",
        text: "Ranking del grupo " + group.name,
        url: archivoGuardado.uri,
        dialogTitle: "Compartir ranking JPG"
      });
    } else {
      const enlace = document.createElement("a");
      enlace.href = imagen;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
    }
  } finally {
    contenedor.remove();
  }
}
export default function GroupPage({
  group,
  ranking,
  loading,
  period,
  sexFilter,
  profilePicture,
  activityHistory,
  activityHistoryLoading,
  activityHistoryAthlete,
  onPeriodChange,
  onSexFilterChange,
  onBack,
  onOpenAthlete,
  onHistoryPeriodChange,
  canCreateEvents,
  isSuperAdmin,
  currentUserId,
  apiUrl,
  invitationEventId,
  onUpdateGroupProfile,
  onUpdateGroupAdminPermission,
  canApplyPenalty,
  onResolveSpeedReview,
  onApplyPenalty,
  onCreateEvent,
}: Props) {
  const speedGroup = group as typeof group & {
    activityControlSpeed?: number | null;
    activityControlMinSpeed?: number | null;
    activityControlMinutes?: number | null;
  };

  const historialDisponible = true;
const [historialAbierto, setHistorialAbierto] = useState(false);
const [historialTipo, setHistorialTipo] = useState("month");
const [historialAnio, setHistorialAnio] = useState("2026");
const [historialMes, setHistorialMes] = useState("12");
const [historialSexo, setHistorialSexo] = useState("");
const [historialRanking, setHistorialRanking] = useState<RankingAthlete[]>([]);
const [historialCargando, setHistorialCargando] = useState(false);
const [historialError, setHistorialError] = useState("");

const mesesHistorial = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const etiquetaHistorial = historialTipo === "year"
  ? "Anual " + historialAnio
  : mesesHistorial[Number(historialMes) - 1] + " " + historialAnio;

useEffect(() => {
  setHistorialAbierto(false);
  setHistorialRanking([]);
}, [group.id]);

useEffect(() => {
  if (!historialDisponible || !historialAbierto) return;

  const controller = new AbortController();

  setHistorialCargando(true);
  setHistorialRanking([]);
  setHistorialError("");

  const params = new URLSearchParams({
    period: historialTipo,
    year: historialAnio,
    month: historialMes,
    sex: historialSexo
  });

  fetch(
    `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/ranking?${params}`,
    {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`
      }
    }
  )
    .then(async response => {
      if (!response.ok) throw new Error("Historial no disponible.");
      const data = await response.json();
      if (!Array.isArray(data.ranking)) {
        throw new Error("Respuesta de historial invalida.");
      }
      if (!controller.signal.aborted) {
        setHistorialRanking(data.ranking);
      }
    })
    .catch(error => {
      if (!controller.signal.aborted) {
        setHistorialError(error.message);
      }
    })
    .finally(() => {
      if (!controller.signal.aborted) {
        setHistorialCargando(false);
      }
    });

  return () => controller.abort();
}, [
  historialAbierto, historialTipo, historialAnio,
  historialMes, historialSexo, group.id, apiUrl, ranking
]);

useEffect(() => {
  onHistoryPeriodChange?.(historialAbierto ? {
    period: historialTipo,
    year: historialAnio,
    month: historialMes
  } : null);

  return () => onHistoryPeriodChange?.(null);
}, [historialAbierto, historialTipo,
    historialAnio, historialMes, group.id]);

const rankingVisible = historialAbierto ? historialRanking : ranking;
const rankingCargando = historialAbierto ? historialCargando : loading;

const [activityControlSpeed, setActivityControlSpeed] = useState("");
  const [activityControlMinSpeed, setActivityControlMinSpeed] = useState("");
  const [activityControlMinutes, setActivityControlMinutes] = useState("");
  const [activityControlMessage, setActivityControlMessage] = useState("");
  const [savingActivityControl, setSavingActivityControl] = useState(false);

  const speedSettingsLoaded =
    speedGroup.activityControlSpeed !== undefined &&
    speedGroup.activityControlMinSpeed !== undefined &&
    speedGroup.activityControlMinutes !== undefined;

  useEffect(() => {
    setActivityControlSpeed(String(speedGroup.activityControlSpeed ?? ""));
    setActivityControlMinSpeed(String(speedGroup.activityControlMinSpeed ?? ""));
    setActivityControlMinutes(String(speedGroup.activityControlMinutes ?? ""));
    setActivityControlMessage("");
  }, [group.id, speedGroup.activityControlSpeed,
      speedGroup.activityControlMinSpeed, speedGroup.activityControlMinutes]);

  async function saveActivityControl() {
    if (!speedSettingsLoaded || savingActivityControl) return;
    if (!isSuperAdmin && currentUserId !== group.administrator.id) return;

    const token = localStorage.getItem("viarank_auth_token");
    if (!token) return;

    const parse = (value: string) =>
      value.trim() === "" ? null : Number(value);

    const speed = parse(activityControlSpeed);
    const minSpeed = parse(activityControlMinSpeed);
    const minutes = parse(activityControlMinutes);

    if ([speed, minSpeed, minutes].some(
      v => v !== null && (!Number.isFinite(v) || v < 0)
    ) || (minutes !== null && !Number.isInteger(minutes))) {
      setActivityControlMessage("Revisa los valores ingresados.");
      return;
    }

    if (speed !== null && minSpeed !== null && minSpeed >= speed) {
      setActivityControlMessage("La velocidad minima debe ser menor que la maxima.");
      return;
    }

    setSavingActivityControl(true);
    setActivityControlMessage("");

    try {
      const response = await fetch(`${apiUrl}/api/groups/${group.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          activityControlSpeed: speed,
          activityControlMinSpeed: minSpeed,
          activityControlMinutes: minutes
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo guardar.");
      }

      setActivityControlMessage("Guardado.");
    } catch (error) {
      setActivityControlMessage(
        error instanceof Error ? error.message : "No se pudo guardar."
      );
    } finally {
      setSavingActivityControl(false);
    }
  }

  const [speedReviewBusy, setSpeedReviewBusy] = useState(false);

  async function handleSpeedReview(
    reviewId: string,
    withdraw: boolean
  ) {
    if (speedReviewBusy || !canApplyPenalty || !onResolveSpeedReview) return;

    if (!window.confirm(
      withdraw
        ? "Retirar este recorrido y computar 0,01 km en el grupo?"
        : "Aceptar este recorrido sin penalizacion?"
    )) return;

    setSpeedReviewBusy(true);

    try {
      await onResolveSpeedReview(reviewId, withdraw);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "No se pudo resolver la alerta."
      );
    } finally {
      setSpeedReviewBusy(false);
    }
  }

  const [selectedPenaltyActivities, setSelectedPenaltyActivities] = useState<string[]>([]);
  const [applyingPenalty, setApplyingPenalty] = useState(false);
  const [penaltyMessage, setPenaltyMessage] = useState("");

  const [showGroupAdministration, setShowGroupAdministration] = useState(false);
  const [groupAdminMenuOpen, setGroupAdminMenuOpen] = useState(false);
  const [adminSection, setAdminSection] = useState<
    "profile" | "members" | "var" | "permissions" | "events" | "travel" | "externalKm" | null
  >(null);
  const [varReviewPeriod, setVarReviewPeriod] = useState("total");
  const [varPendingAthletes, setVarPendingAthletes] = useState<RankingAthlete[]>([]);
  const [varPendingLoading, setVarPendingLoading] = useState(false);
  const [varPendingError, setVarPendingError] = useState("");

  useEffect(() => {
    if (!showGroupAdministration || adminSection !== "var") return;

    let cancelled = false;

    async function loadVarPending() {
      setVarPendingLoading(true);
      setVarPendingError("");

      try {
        const response = await fetch(
          `${apiUrl}/api/groups/${group.id}/ranking?period=${varReviewPeriod}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("No se pudieron cargar las alertas VAR.");
        }

        const data = await response.json();

        if (!cancelled) {
          setVarPendingAthletes(
            (data.ranking || []).filter(
              (athlete: RankingAthlete) => athlete.hasPendingVar
            )
          );
        }
      } catch {
        if (!cancelled) {
          setVarPendingError("No se pudieron cargar las alertas pendientes.");
        }
      } finally {
        if (!cancelled) setVarPendingLoading(false);
      }
    }

    void loadVarPending();

    return () => {
      cancelled = true;
    };
  }, [showGroupAdministration, adminSection, group.id, apiUrl, ranking, varReviewPeriod]);

  const [administrationMembers, setAdministrationMembers] = useState<Array<{
    membershipId: string;
    isGroupAdmin: boolean;
    canCreateEvents: boolean;
    canRemoveMembers: boolean;
    canValidateExternalKm: boolean;
    canManageVar: boolean;
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>>([]);
  const [administrationLoading, setAdministrationLoading] = useState(false);
  const [selectedAdministrationMembers, setSelectedAdministrationMembers] = useState<string[]>([]);
  const [removingAdministrationMembers, setRemovingAdministrationMembers] = useState(false);
  const [administrationMessage, setAdministrationMessage] = useState("");
  const [updatingAdminId, setUpdatingAdminId] = useState<string | null>(null);
  // VIARANK_PERMISOS_MULTIPLES_2026
  const [permissionSelection, setPermissionSelection] = useState<string[]>([]);
  type PermissionKey = "isGroupAdmin" | "canCreateEvents" | "canManageVar" | "canValidateExternalKm" | "canRemoveMembers";
  const permissionFields: { key: PermissionKey; label: string }[] = [
    { key: "isGroupAdmin", label: "Administrador adicional" },
    { key: "canCreateEvents", label: "Organizar eventos" },
    { key: "canManageVar", label: "Gestionar VAR" },
    { key: "canValidateExternalKm", label: "Validar kilómetros externos" },
    { key: "canRemoveMembers", label: "Eliminar atletas del grupo" },
  ];
  // null significa conservar el valor actual (especialmente en selección múltiple).
  const [permissionDraft, setPermissionDraft] = useState<Partial<Record<PermissionKey, boolean | null>>>({});
  function selectPermissionMember(userId: string, checked: boolean) {
    setPermissionSelection(previous => checked
      ? [...previous.filter(id => id !== userId), userId]
      : previous.filter(id => id !== userId));
    setPermissionDraft({});
    setMultiplePermissionsMessage("");
  }
  const [savingMultiplePermissions, setSavingMultiplePermissions] = useState(false);
  const [multiplePermissionsMessage, setMultiplePermissionsMessage] = useState("");

  async function applyMultiplePermissions() {
    if (!canManageGroup || savingMultiplePermissions) return;
    const selected = administrationMembers.filter(member =>
      permissionSelection.includes(member.user.id) && member.user.id !== group.administrator.id
    );
    if (!selected.length) {
      setMultiplePermissionsMessage("Seleccioná al menos un integrante.");
      return;
    }
    const changes = permissionFields.filter(field => permissionDraft[field.key] !== undefined && permissionDraft[field.key] !== null);
    if (!changes.length) {
      setMultiplePermissionsMessage("No hay permisos modificados para aplicar.");
      return;
    }
    const summary = changes.map(field => `${permissionDraft[field.key] ? "Conceder" : "Quitar"}: ${field.label}`).join("\n");
    if (!window.confirm(`¿Aplicar estos cambios a ${selected.length} integrante(s)?\n\n${summary}`)) return;

    setSavingMultiplePermissions(true);
    setMultiplePermissionsMessage("");
    let completed = 0;
    const failures: string[] = [];
    async function updatePermission(userId: string, endpoint: string, body: Record<string, boolean>) {
      const response = await fetch(
        `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/members/${encodeURIComponent(userId)}/${endpoint}`,
        { method: "PATCH", headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`
        }, body: JSON.stringify(body) }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo actualizar el permiso.");
      }
    }
    try {
      for (const member of selected) {
        try {
          const admin = permissionDraft.isGroupAdmin;
          const events = permissionDraft.canCreateEvents;
          if (admin != null && admin !== member.isGroupAdmin) {
            await updatePermission(member.user.id, "admin-permission", { isGroupAdmin: admin });
          }
          if (events != null && events !== member.canCreateEvents) {
            await updatePermission(member.user.id, "event-permission", { canCreateEvents: events });
          }
          const management: Record<string, boolean> = {};
          for (const field of ["canManageVar", "canValidateExternalKm", "canRemoveMembers"] as const) {
            const value = permissionDraft[field];
            if (value != null && value !== member[field]) management[field] = value;
          }
          if (Object.keys(management).length) {
            await updatePermission(member.user.id, "management-permissions", management);
          }
          completed++;
        } catch (error) {
          failures.push(`${member.user.firstName} ${member.user.lastName}: ${error instanceof Error ? error.message : "Error desconocido"}`);
        }
      }
      setMultiplePermissionsMessage(`${completed} de ${selected.length} integrante(s) procesados.` +
        (failures.length ? ` Errores: ${failures.join(" | ")}. Algunos permisos pueden haber cambiado parcialmente.` : " Permisos actualizados correctamente."));
      if (!failures.length) {
        setPermissionSelection([]);
        setPermissionDraft({});
      }
    } finally {
      try { await loadAdministrationMembers(); }
      finally { setSavingMultiplePermissions(false); }
    }
  }

  const [profileDescription, setProfileDescription] = useState(group.description || "");
  const [profileImageUrl, setProfileImageUrl] = useState(group.imageUrl || "");
  const [profileCoverImageUrl, setProfileCoverImageUrl] = useState(group.coverImageUrl || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  const isPrincipalAdministrator =
    currentUserId === group.administrator.id;

  const canManageGroup =
    isPrincipalAdministrator || isSuperAdmin;

  async function uploadGroupImage(dataUrl: string, kind: "cover" | "logo"): Promise<string> {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    const maxWidth = kind === "cover" ? 1600 : 600;
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo procesar la imagen");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("No se pudo comprimir la imagen")), "image/jpeg", 0.78);
    });
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/groups/${encodeURIComponent(group.id)}/images?kind=${kind}`, {
      method: "POST",
      headers: {
        "Content-Type": "image/jpeg",
        Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
      },
      body: blob,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo subir la imagen");
    if (!data.imageUrl) throw new Error("El servidor no devolvio la fotografia");
    return data.imageUrl;
  }

  async function saveGroupProfile() {
    if (!isPrincipalAdministrator || savingProfile) return;
    setSavingProfile(true);
    setProfileMessage("");
    try {
      let imageUrl = profileImageUrl.trim() || null;
      let coverImageUrl = profileCoverImageUrl.trim() || null;
      if (imageUrl?.startsWith("data:image/")) {
        setProfileMessage("Subiendo imagen pequeña...");
        imageUrl = await uploadGroupImage(imageUrl, "logo");
      }
      if (coverImageUrl?.startsWith("data:image/")) {
        setProfileMessage("Subiendo portada...");
        coverImageUrl = await uploadGroupImage(coverImageUrl, "cover");
      }
      setProfileMessage("Guardando perfil...");
      await onUpdateGroupProfile(group.id, {
        description: profileDescription.trim() || null,
        imageUrl,
        coverImageUrl,
      });
      setProfileImageUrl(imageUrl || "");
      setProfileCoverImageUrl(coverImageUrl || "");
      setProfileMessage("Perfil actualizado correctamente.");
    } catch (error) {
      setProfileMessage(error instanceof Error ? error.message : "No se pudo guardar el perfil");
    } finally {
      setSavingProfile(false);
    }
  }

  async function loadAdministrationMembers() {
    if (!canManageGroup) return;

    setAdministrationLoading(true);
    setAdministrationMessage("");

    try {
      const response = await fetch(
        `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/members`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar los integrantes");
      }

      setAdministrationMembers(data.members || []);
    } catch (error) {
      setAdministrationMessage(
        error instanceof Error ? error.message : "Error cargando integrantes"
      );
    } finally {
      setAdministrationLoading(false);
    }
  }

  async function removeSelectedAdministrationMembers() {
    if (!isPrincipalAdministrator || removingAdministrationMembers) return;

    const selected = administrationMembers.filter(
      (member) =>
        selectedAdministrationMembers.includes(member.user.id) &&
        member.user.id !== group.administrator.id
    );

    if (selected.length === 0) return;

    const names = selected.map(
      (member) => `${member.user.firstName} ${member.user.lastName}`
    );

    if (!window.confirm(
      `¿Quitar ${selected.length} atleta(s) del grupo?\n\n${names.join("\n")}\n\nSus actividades personales no se borrarán.`
    )) return;

    setRemovingAdministrationMembers(true);
    setAdministrationMessage("");

    const removed: string[] = [];
    const errors: string[] = [];

    try {
      for (const member of selected) {
        try {
          const response = await fetch(
            `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/members/${encodeURIComponent(member.user.id)}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
              },
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "No se pudo quitar al atleta");
          }

          removed.push(member.user.id);
        } catch (error) {
          errors.push(
            `${member.user.firstName} ${member.user.lastName}: ${
              error instanceof Error ? error.message : "Error desconocido"
            }`
          );
        }
      }

      setAdministrationMembers((previous) =>
        previous.filter((member) => !removed.includes(member.user.id))
      );

      setSelectedAdministrationMembers((previous) =>
        previous.filter((id) => !removed.includes(id))
      );

      setAdministrationMessage(
        `${removed.length} atleta(s) quitado(s) del grupo.` +
        (errors.length ? ` Errores: ${errors.join(" | ")}` : "")
      );
    } finally {
      setRemovingAdministrationMembers(false);
    }
  }
  async function changeAdditionalAdministrator(
    memberUserId: string,
    isGroupAdmin: boolean
  ) {
    if (!isPrincipalAdministrator) return;

    setUpdatingAdminId(memberUserId);
    setAdministrationMessage("");

    try {
      await onUpdateGroupAdminPermission(group.id, memberUserId, isGroupAdmin);

      setAdministrationMembers((previous) =>
        previous.map((member) =>
          member.user.id === memberUserId
            ? { ...member, isGroupAdmin }
            : member
        )
      );
    } catch (error) {
      setAdministrationMessage(
        error instanceof Error ? error.message : "No se pudo cambiar el permiso"
      );
    } finally {
      setUpdatingAdminId(null);
    }
  }
  const [activeTab, setActiveTab] = useState<"ranking" | "events">("ranking");
  const [showEventForm, setShowEventForm] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<GroupEvent | null>(null);
  const [modoParticipante, setModoParticipante] = useState(false); // VIARANK_VISTA_ATLETA_FINAL
  const [editingEvent, setEditingEvent] = useState<GroupEvent | null>(null);
  const [publicarViaRankNuevo, setPublicarViaRankNuevo] = useState(false);
  const [generarPlantillaNueva, setGenerarPlantillaNueva] = useState(false);
  const [publicarFacebookNuevo, setPublicarFacebookNuevo] = useState(false);
    const [redesEvento, setRedesEvento] = useState<{
      whatsapp?: boolean;
      enlaceWhatsApp?: string;
      facebook: boolean;
      instagram: boolean;
      enlace: string;
      titulo: string;
estado: string;
datos: string[];
} | null>(null);

    const [compartiendoEvento, setCompartiendoEvento] = useState(false);
const [flyerEvento, setFlyerEvento] = useState("");
const [pasoDifusion,setPasoDifusion] = useState(0);

    async function compartirImagenEvento(imagen: string, enlace?: string) {
  const nombre = "ViaRank-evento-" + Date.now() + ".jpg";

  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } =
      await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");

    const archivo = await Filesystem.writeFile({
      path: nombre,
      data: imagen.split(",")[1],
      directory: Directory.Cache
    });

    await Share.share({
      files: [archivo.uri],
      ...(enlace ? { text: "Sumate desde ViaRank\n" + enlace } : {}),
      dialogTitle: "Compartir evento"
    });
  } else {
    const descarga = document.createElement("a");
    descarga.href = imagen;
    descarga.download = nombre;
    descarga.click();
  }
}

  const [publicarInstagramNuevo, setPublicarInstagramNuevo] = useState(false);
  const [guardarBorradorNuevo, setGuardarBorradorNuevo] = useState(false);
  const [publicarWhatsAppNuevo, setPublicarWhatsAppNuevo] = useState(false);
  const [selectedEventWeather, setSelectedEventWeather] = useState<EventWeatherForecast | null>(null);
  const [selectedEventWeatherLoading, setSelectedEventWeatherLoading] = useState(false);
  const [selectedEventWeatherMessage, setSelectedEventWeatherMessage] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventMessage, setEventMessage] = useState("");
  const [eventValidation, setEventValidation] = useState("");
  const [events, setEvents] = useState<GroupEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventSlide, setEventSlide] = useState(0);
  const [eventClock, setEventClock] = useState(() => Date.now());

  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [meetingPlace, setMeetingPlace] = useState("");
  const [destination, setDestination] = useState("");
  const [estimatedReturn, setEstimatedReturn] = useState("");
  const [eventReturnDate, setEventReturnDate] = useState("");
  const [eventFoodNotes, setEventFoodNotes] = useState("");
  const [plannedSpeed, setPlannedSpeed] = useState("");
  const [eventRules, setEventRules] = useState("");
  // VIARANK_EVENTOS_CAMPOS_V2 - campos visuales, aun no persistidos
  const [eventRouteDescription, setEventRouteDescription] = useState("");
  const [eventDistance, setEventDistance] = useState("");
  const [eventElevation, setEventElevation] = useState("");
  const [eventSurface, setEventSurface] = useState("");
  const [eventDifficulty, setEventDifficulty] = useState("");
  const [eventBicycleTypes, setEventBicycleTypes] = useState<string[]>([]);
  const [eventSports, setEventSports] = useState<string[]>([]);
  const [eventSportDetails, setEventSportDetails] = useState<Record<string, Record<string, string>>>({});
  const [eventFood, setEventFood] = useState<string[]>([]);
  const [eventFoodTimes, setEventFoodTimes] = useState<Record<string,string>>({});
  const [eventBringFoodOption, setEventBringFoodOption] = useState<"RECOMMENDED" | "NOT_PLANNED" | "OPTIONAL" | "">("");
  const [editandoEquipamiento, setEditandoEquipamiento] = useState(false);
  const [eventEquipmentText, setEventEquipmentText] = useState("Casco, luz delantera, luz trasera, cámara de repuesto, kit para pinchaduras e inflador.");
  const [eventDisclaimer, setEventDisclaimer] = useState("La participación es voluntaria. Cada participante debe contar con el equipamiento adecuado, respetar las normas de tránsito y seguir las indicaciones del organizador. Al inscribirse en la salida, el participante declara haber leído y aceptado las condiciones, normas y recomendaciones establecidas por el organizador.");
  const [eventStatus, setEventStatus] = useState<"CONFIRMED" | "EVALUATING" | "SUSPENDED" | "">("");
  const [eventWeather, setEventWeather] = useState<EventWeatherForecast | null>(null);
  const [eventWeatherLoading, setEventWeatherLoading] = useState(false);
  const [eventWeatherMessage, setEventWeatherMessage] = useState("");

  const [eventWeatherCoordinates, setEventWeatherCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  async function requestEventWeatherLocation() {
    setEventWeatherLoading(true);
    setEventWeatherMessage("");

    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 15000,
      });

      setEventWeatherCoordinates({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      setEventWeatherCoordinates(null);
      setEventWeatherMessage(
        "No se pudo obtener la ubicación. Revisá los permisos del dispositivo."
      );
    } finally {
      setEventWeatherLoading(false);
    }
  }
  const [eventTemplates, setEventTemplates] = useState<Array<{
    id: string;
    title: string;
    meetingPlace: string | null;
    destination: string | null;
    departureTime: string | null;
    estimatedReturn: string | null;
    plannedSpeed: string | null;
    rules: string | null;
  }>>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  useEffect(() => {
    if (!showEventForm) return;

    void requestEventWeatherLocation();
  }, [showEventForm]);

  useEffect(() => {
    if (!showEventForm || !eventWeatherCoordinates || !eventDate || !departureTime) {
      setEventWeather(null);
      return;
    }

    let cancelled = false;

    async function loadEventWeather() {
      setEventWeatherLoading(true);
      setEventWeatherMessage("");
      setEventWeather(null);

      try {
        const forecast = await getEventWeatherForecast(
          eventWeatherCoordinates!,
          eventDate,
          departureTime
        );

        if (cancelled) return;

        setEventWeather(forecast);

        if (!forecast) {
          setEventWeatherMessage("Pronóstico todavía no disponible para esa fecha.");
        }
      } catch {
        if (!cancelled) {
          setEventWeatherMessage("No se pudo consultar el pronóstico.");
        }
      } finally {
        if (!cancelled) {
          setEventWeatherLoading(false);
        }
      }
    }

    void loadEventWeather();

    return () => {
      cancelled = true;
    };
  }, [showEventForm, eventWeatherCoordinates, eventDate, departureTime]);
  // Pronostico actualizado al abrir el evento.
  // Se usa la ubicacion guardada por el organizador, nunca la del atleta.
  useEffect(() => {
    if (!selectedEvent) {
      setSelectedEventWeather(null);
      setSelectedEventWeatherLoading(false);
      setSelectedEventWeatherMessage("");
      return;
    }

    const latitude = selectedEvent.weatherLatitude;
    const longitude = selectedEvent.weatherLongitude;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setSelectedEventWeather(null);
      setSelectedEventWeatherLoading(false);
      setSelectedEventWeatherMessage(
        "Este evento no tiene una ubicacion meteorologica registrada."
      );
      return;
    }

    let cancelled = false;

    async function loadSelectedEventWeather() {
      setSelectedEventWeatherLoading(true);
      setSelectedEventWeather(null);
      setSelectedEventWeatherMessage("");

      try {
        const forecast = await getEventWeatherForecast(
          { latitude: latitude!, longitude: longitude! },
          selectedEvent!.eventDate.slice(0, 10),
          selectedEvent!.departureTime
        );

        if (!cancelled) {
          setSelectedEventWeather(forecast);
          if (!forecast) {
            setSelectedEventWeatherMessage(
              "El pronostico aun no esta disponible para esta fecha."
            );
          }
        }
      } catch {
        if (!cancelled) {
          setSelectedEventWeatherMessage(
            "No se pudo consultar el pronostico en este momento."
          );
        }
      } finally {
        if (!cancelled) {
          setSelectedEventWeatherLoading(false);
        }
      }
    }

    void loadSelectedEventWeather();

    return () => {
      cancelled = true;
    };
  }, [selectedEvent]);
  function togglePenaltyActivity(activityId: string) {
    setSelectedPenaltyActivities((current) =>
      current.includes(activityId)
        ? current.filter((id) => id !== activityId)
        : [...current, activityId]
    );
    setPenaltyMessage("");
  }

  async function handleApplyPenalty() {
    if (selectedPenaltyActivities.length < 1) {
      setPenaltyMessage("Seleccioná al menos una actividad superpuesta.");
      return;
    }

    const resolutionPairs: Array<{
      firstActivityId: string;
      secondActivityId: string;
    }> = [];

    for (const activityId of selectedPenaltyActivities) {
      const activity = activityHistory.find(
        (item) => item.id === activityId
      );

      const pendingPartners =
        activity?.pendingOverlapActivityIds ?? [];

      if (pendingPartners.length !== 1) {
        setPenaltyMessage(
          "Este caso VAR tiene más de una superposición pendiente y debe revisarse por separado."
        );
        return;
      }

      const pair = [activityId, pendingPartners[0]].sort();

      if (
        !resolutionPairs.some(
          (existingPair) =>
            existingPair.firstActivityId === pair[0] &&
            existingPair.secondActivityId === pair[1]
        )
      ) {
        resolutionPairs.push({
          firstActivityId: pair[0],
          secondActivityId: pair[1],
        });
      }
    }


    if (resolutionPairs.length !== 1) {
      setPenaltyMessage(
        "Seleccioná actividades pertenecientes a un solo caso VAR por vez."
      );
      return;
    }
    const confirmed = window.confirm(
      "¿Confirmás aplicar la penalización VAR? Las actividades seleccionadas computarán 0,01 km cada una únicamente en el ranking de este grupo."
    );

    if (!confirmed) return;

    try {
      setApplyingPenalty(true);
      setPenaltyMessage("");

      await onApplyPenalty(
        selectedPenaltyActivities,
        resolutionPairs
      );

      setSelectedPenaltyActivities([]);
      setPenaltyMessage("Penalización aplicada correctamente.");
    } catch (error) {
      setPenaltyMessage(
        error instanceof Error
          ? error.message
          : "No se pudo aplicar la penalización."
      );
    } finally {
      setApplyingPenalty(false);
    }
  }

  async function saveEventTemplate() {
    const faltantesPlantilla = [
      !eventTitle.trim() && "título",
      !departureTime && "hora de salida",
      !meetingPlace.trim() && "lugar de encuentro",
      !destination.trim() && "destino",
    ].filter(Boolean);

    if (faltantesPlantilla.length) {
      setEventValidation(`Para generar la plantilla faltan datos obligatorios: ${faltantesPlantilla.join(", ")}.`);
      return;
    }

    setEventValidation("");

    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      setEventValidation("Iniciá sesión para guardar una salida habitual.");
      return;
    }

    try {
      setTemplatesLoading(true);
      setEventMessage("");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/groups/${group.id}/event-templates`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: eventTitle,
            meetingPlace,
            destination,
            departureTime,
            estimatedReturn,
            plannedSpeed,
            rules: eventRules,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo guardar la salida habitual.");
      }

      await fetchEventTemplates();
      setEventValidation("");
      setEventMessage("Salida habitual guardada correctamente.");
    } catch (error) {
      setEventMessage(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la salida habitual."
      );
    } finally {
      setTemplatesLoading(false);
    }
  }
  async function loadEventTemplates() {
    setTemplatesLoading(true);
    try {
      await fetchEventTemplates();
    } catch (error) {
      console.error("Error cargando salidas guardadas:", error);
    } finally {
      setTemplatesLoading(false);
    }
  }

  async function fetchEventTemplates() {
    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      throw new Error("Iniciá sesión para consultar las salidas guardadas.");
    }

    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/groups/${group.id}/event-templates`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No se pudieron cargar las salidas guardadas.");
    }

    setEventTemplates(data.templates || []);
  }
  function startCreatingEvent() {
    if (!canCreateEvents || savingEvent) return;
    setEditingEvent(null);
      setSelectedEvent(null);
      setModoParticipante(false);
      setEventTitle("");
      setEventDate("");
      setDepartureTime("");
      setMeetingPlace("");
      setDestination("");
      setEstimatedReturn(""); setEventReturnDate(""); setEventFoodNotes("");
      setPlannedSpeed("");
      setEventRules("");
      setEventStatus("");
      setEventRouteDescription("");
      setEventDistance("");
      setEventElevation("");
      setEventSurface("");
      setEventDifficulty("");
      setEventBicycleTypes([]);
      setEventSports([]);
      setEventSportDetails({});
      setEventFood([]);
      setEventFoodTimes({});
      setEventBringFoodOption("");
      setEventEquipmentText("");
      setEditandoEquipamiento(false);
      setEventDisclaimer("");
      setEventWeatherCoordinates(null);
      setEventValidation("");
      setEventMessage("");
      setShowEventForm(true);
  }
  function startEditingEvent(event: GroupEvent) {
    if (!canCreateEvents) return;
    setEditingEvent(event);
    setEventTitle(event.title);
    setEventDate(event.eventDate.slice(0, 10));
    setDepartureTime(event.departureTime);
    setMeetingPlace(event.meetingPlace);
    setDestination(event.destination || "");
    setEstimatedReturn(event.estimatedReturn || "");
    setEventReturnDate(event.details?.returnDate || "");
    setEventFoodNotes(event.details?.foodNotes || "");
    setPlannedSpeed(event.plannedSpeed || "");
    setEventRules(event.rules || "");
    setEventStatus(event.status === "CONFIRMED" || event.status === "EVALUATING" || event.status === "SUSPENDED" ? event.status : "CONFIRMED");
    setEventRouteDescription(event.details?.routeDescription || "");
    setEventDistance(event.details?.distance == null ? "" : String(event.details.distance));
    setEventElevation(event.details?.elevation == null ? "" : String(event.details.elevation));
    setEventSurface(event.details?.surface || "");
    setEventDifficulty(event.details?.difficulty || "");
    setEventBicycleTypes(event.details?.bicycleTypes || []);
    setEventSports(
      event.details?.sports?.length
        ? event.details.sports
        : group?.sport && EVENT_SPORTS.some(s => s === group.sport)
          ? [group.sport]
          : []
    );
    setEventSportDetails(event.details?.sportDetails || {});
    setEventFood(event.details?.food || []);
    setEventFoodTimes(event.details?.foodTimes || {});
    setEventBringFoodOption(event.details?.bringFoodOption || (event.details?.bringFood ? "OPTIONAL" : ""));
    setEventEquipmentText(event.details?.equipmentText || "");
    setEditandoEquipamiento(false);
    setEventDisclaimer(event.details?.disclaimer || "");
    setEventWeatherCoordinates(event.weatherLatitude != null && event.weatherLongitude != null ? {latitude:event.weatherLatitude,longitude:event.weatherLongitude} : null);
    setEventValidation("");
    setSelectedEvent(null);
    setShowEventForm(true);
  }

  function crearEnlaceInvitacion(eventId: string): string {
    const base = `https://viarank.onrender.com/invitacion/${encodeURIComponent(group.id)}/${encodeURIComponent(eventId)}`;
    const codigo = group.joinCode?.trim();

    return codigo
      ? `${base}?codigo=${encodeURIComponent(codigo)}`
      : base;
  }
  async function saveEventWithPublication(mode: "DRAFT" | "PUBLISHED" | "WHATSAPP") {
    if (savingEvent) return;
    if (mode !== "DRAFT") {
      const faltantes = [
        !eventTitle.trim() && "Título de la salida",
        !eventDate && "Fecha de salida",
        !departureTime && "Hora de salida",
        !meetingPlace.trim() && "Lugar de encuentro",
        !destination.trim() && "Destino",
        eventSports.length === 0 && "Deportes del evento",
        !eventStatus && "Estado del evento",
      ].filter(Boolean);

      if (faltantes.length) {
        setEventValidation(`Faltan campos obligatorios: ${faltantes.join(", ")}.`);
        return;
      }
    }
    setEventValidation("");
    const alreadyPublished = editingEvent?.publicationStatus === "PUBLISHED";

    if (!alreadyPublished && eventReturnDate && eventDate) {
      if (eventReturnDate < eventDate ||
          (eventReturnDate === eventDate &&
           estimatedReturn && departureTime &&
           estimatedReturn < departureTime)) {
        setEventValidation("El regreso no puede ser anterior a la partida.");
        return;
      }
    }
    if (alreadyPublished && mode !== "PUBLISHED") {
      setEventValidation("Un evento publicado no puede volver a borrador. Para cambiar la salida, suspendé el original y creá uno nuevo.");
      return;
    }
    // Abrir durante el clic evita que el navegador bloquee la ventana tras la espera de red.
    
    let savedEvent: GroupEvent | null = null;
    let eventWasSaved = false;
    try {
      setSavingEvent(true);
      setEventMessage("");
      const eventPayload = {
        title: eventTitle, eventDate, departureTime, meetingPlace, destination,
        estimatedReturn, plannedSpeed, rules: eventRules,
        details: {
          sports: eventSports,
          sportDetails: eventSportDetails,
          routeDescription: eventRouteDescription.trim(),
        returnDate: eventReturnDate,
        foodNotes: eventFoodNotes.trim(),
          distance: eventDistance.trim() ? Number(eventDistance) : null,
          elevation: eventElevation.trim() ? Number(eventElevation) : null,
          surface: eventSurface, difficulty: eventDifficulty,
          bicycleTypes: eventBicycleTypes, food: eventFood, foodTimes: eventFoodTimes,
          bringFood: eventBringFoodOption === "OPTIONAL" || eventBringFoodOption === "RECOMMENDED",
          bringFoodOption: eventBringFoodOption,
          equipmentText: eventEquipmentText, disclaimer: eventDisclaimer,
        },
        status: eventStatus || "CONFIRMED",
        weatherLatitude: eventWeatherCoordinates?.latitude ?? null,
        weatherLongitude: eventWeatherCoordinates?.longitude ?? null,
      };
      if (editingEvent) {
        const response = await fetch(`${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(editingEvent.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}` },
          body: JSON.stringify(eventPayload),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "No se pudo editar el evento.");
        savedEvent = result.event as GroupEvent;
      } else {
        savedEvent = await onCreateEvent(group.id, eventPayload) as GroupEvent | null;
      }
      if (!savedEvent?.id) throw new Error("El servidor no devolvió el identificador del evento.");
      eventWasSaved = true;
      // Si la publicación falla, el siguiente intento editará el evento ya creado, sin duplicarlo.
      setEditingEvent(savedEvent);
      const targetPublication = alreadyPublished || mode !== "DRAFT" ? "PUBLISHED" : "DRAFT";
      if (savedEvent.publicationStatus !== targetPublication) {
        const response = await fetch(`${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(savedEvent.id)}/publication`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}` },
          body: JSON.stringify({ publicationStatus: targetPublication }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "El evento se guardó, pero no se pudo cambiar su publicación.");
      }
      if (mode !== "DRAFT" && (publicarWhatsAppNuevo || publicarFacebookNuevo || publicarInstagramNuevo)) {
        setFlyerEvento(""); setPasoDifusion(0);
        setRedesEvento({
          whatsapp: publicarWhatsAppNuevo,
          enlaceWhatsApp: crearEnlaceInvitacion(savedEvent.id),
          facebook: publicarFacebookNuevo,
          instagram: publicarInstagramNuevo,
          enlace: crearEnlaceInvitacion(savedEvent.id).split("?")[0],
          titulo: eventTitle,
estado: eventStatus || "CONFIRMED",
datos: [
  ...(eventSports.length ? [eventSports.join(" / ")] : []),
  "Fecha: " + new Date(eventDate + "T12:00:00").toLocaleDateString("es-AR"),
  "Hora: " + departureTime,
  "Encuentro: " + meetingPlace,
  ...(destination ? ["Destino: " + destination] : []),
  ...((eventReturnDate || estimatedReturn) ? ["Regreso: " + [
    eventReturnDate ? eventReturnDate.split("-").reverse().join("/") : "",
    estimatedReturn ? estimatedReturn + " hs." : ""
  ].filter(Boolean).join(" - ")] : [])
]
        });
      } else {
        setRedesEvento(null);
      }

      setEventMessage(alreadyPublished ? "Correcciones guardadas. El evento sigue publicado." : targetPublication === "DRAFT" ? "Borrador guardado correctamente." : "Evento publicado en ViaRank correctamente.");
      setShowEventForm(false);
      setEditingEvent(null);
      await loadEvents();
      setEventTitle(""); setEventDate(""); setDepartureTime("");
      setMeetingPlace(""); setDestination(""); setEstimatedReturn(""); setEventReturnDate(""); setEventFoodNotes("");
      setPlannedSpeed(""); setEventRules("");
    } catch (error) {
      
      setEventMessage(`${eventWasSaved ? "El evento se guardó, pero hubo un problema: " : ""}${error instanceof Error ? error.message : "No se pudo guardar el evento."}`);
    } finally {
      setSavingEvent(false);
    }
  }
  async function changeEventPublication(event: GroupEvent) {
    if (!canCreateEvents || event.publicationStatus === "PUBLISHED") return;
    if (!window.confirm("¿Publicar este evento en ViaRank? Los atletas podrán verlo.")) return;
    try {
      const response = await fetch(`${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(event.id)}/publication`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}` },
        body: JSON.stringify({ publicationStatus: "PUBLISHED" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo publicar el evento.");
      await loadEvents();
    } catch (error) {
      setEventMessage(error instanceof Error ? error.message : "No se pudo publicar el evento.");
    }
  }

  async function deleteGroupEvent(event: GroupEvent) {
    if (!canCreateEvents || !window.confirm(`¿Eliminar definitivamente «${event.title}»? Esta acción no se puede deshacer.`)) return;
    try {
      const response = await fetch(`${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(event.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}` },
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "No se pudo eliminar el evento.");
      }
      await loadEvents();
    } catch (error) {
      setEventMessage(error instanceof Error ? error.message : "No se pudo eliminar el evento.");
    }
  }

  async function loadEvents() {
    try {
      setEventsLoading(true);

      const response = await fetch(
        `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}` } }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar los eventos");
      }

      const eventosActualizados: GroupEvent[] = data.events || [];
      setEvents(eventosActualizados);

      const invitacionPendiente =
        invitationEventId &&
        sessionStorage.getItem("viarank_invitation_event_id") === invitationEventId;

      const eventoInvitado = invitacionPendiente
        ? eventosActualizados.find(
            evento => evento.id === invitationEventId
          )
        : null;

      if (eventoInvitado) {
        setModoParticipante(true);
        setSelectedEvent(eventoInvitado);
        setShowEventForm(false);
        setActiveTab("events");
        sessionStorage.removeItem("viarank_invitation_event_id");
      } else {
        setSelectedEvent(actual =>
          actual
            ? eventosActualizados.find(evento => evento.id === actual.id) || null
            : null
        );
      }
    } catch (error) {
      setEventMessage(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los eventos."
      );
    } finally {
      setEventsLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
    void loadEventTemplates();
  }, [group.id]);
  useEffect(() => {
    const timer = window.setInterval(() => setEventClock(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const upcomingEvents = events
    .filter((event) => {
      const fechaArgentina = event.eventDate.slice(0, 10);

      const vencimiento = new Date(`${fechaArgentina}T23:59:59-03:00`);

      return !Number.isNaN(vencimiento.getTime()) &&
        vencimiento.getTime() >= eventClock;
    })
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.departureTime.localeCompare(b.departureTime));



  const upcomingEvent =
    upcomingEvents.length > 0
      ? upcomingEvents[eventSlide % upcomingEvents.length]
      : undefined;
  const periodLabel =
    period === "week"
      ? "Semana"
      : period === "month"
        ? "Mes"
        : period === "year"
          ? "Año"
          : "Total";

  const eventInputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "4px 8px",
    borderRadius: "7px",
    border: "1px solid #4ca7dd",
    background: "linear-gradient(110deg, #d9f4ff, #a6dcf8)",
    color: "#061B30",
    fontSize: "17px", fontWeight: 700,
    outline: "none",
    boxShadow: "inset 0 1px 2px rgba(255,255,255,.85), 0 0 8px rgba(31,164,255,.12)",
  };
  const shell: React.CSSProperties = {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at 50% 0%, #1b507e 0%, #10385d 42%, #071d35 100%)",
    color: "#fff",
    fontFamily: "Arial, sans-serif",
  };

  const card: React.CSSProperties = {
    background: "linear-gradient(145deg, #102e4d, #09233e)",
    border: "1px solid #1b527e",
    borderRadius: "15px",
    boxShadow: "0 8px 20px rgba(0,0,0,.22)",
  };

  return (
    <div style={shell}>
      <div
        style={{
          width: "min(100%, 515px)",
          minHeight: "100vh",
          margin: "0 auto",
          padding: "18px 14px 90px",
          boxSizing: "border-box",
        }}
      >
        <header
          style={{
            display: "grid",
            gridTemplateColumns: "42px 1fr 42px",
            alignItems: "center",
            marginBottom: activeTab === "events" ? "0px" : "18px",
          }}
        >
          <button
            onClick={() => activeTab === "events" ? setActiveTab("ranking") : onBack()}
            aria-label="Volver"
            style={{
              border: 0,
              background: "transparent",
              color: "#fff",
              fontSize: "31px",
              cursor: "pointer",
            }}
          >
            ‹
          </button>

          <img
            src={viarankHeaderLogo}
            alt="ViaRank"
            style={{
              width: "120px",
              height: "38px",
              objectFit: "contain",
              display: "block",
              justifySelf: "center",
            }}
          />

          <div
            style={{
              position: "relative",
              width: "38px",
              height: "38px",
              justifySelf: "end",
            }}
          >
            {profilePicture ? (
              <img
                src={profilePicture}
                alt=""
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid #188cff",
                }}
              />
            ) : (
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#173d61",
                  border: "2px solid #188cff",
                }}
              />
            )}
            <span
              style={{
                position: "absolute",
                right: "-1px",
                bottom: "1px",
                width: "9px",
                height: "9px",
                borderRadius: "50%",
                background: "#19df66",
                border: "2px solid #071b31",
              }}
            />
          </div>
          {activeTab === "events" && (
            <div style={{
              gridColumn: "1 / -1",
              gridRow: "2",
              marginTop: "3px",
              marginBottom: "5px"
            }}>
              <div style={{
                fontSize: "20px",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.2
              }}>
                Eventos
              </div>
              <div style={{
                fontSize: "12px",
                color: "#a9cbea",
                marginTop: "3px"
              }}>
                Próximas salidas organizadas por el grupo.
              </div>
            </div>
          )}
        </header>

        {activeTab === "ranking" && (
          <>
        <section
          style={{
            ...card,
            padding: "10px 12px",
            marginBottom: "12px",
            border: "1px solid #168cff",
            background: "linear-gradient(145deg, #103353, #09233e)",
          }}
        >
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}>
            <div style={{
              width: "65px",
              height: "65px",
              flexShrink: 0,
              borderRadius: "10px",
              overflow: "hidden",
              border: "1px solid #286b9e",
            }}>
              <img
                src={group.imageUrl || sportCiclismo}
                alt="Imagen del grupo"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{
                margin: 0,
                fontSize: "19px",
                lineHeight: 1.2,
                fontWeight: 750,
              }}>
                {group.name}
              </h1>

              {group.description && (
                <p style={{
                  margin: "5px 0 0",
                  fontSize: "12px",
                  lineHeight: 1.4,
                  color: "#c5e6f7",
                }}>
                  {group.description}
                </p>
              )}

              <div style={{
                marginTop: "4px",
                color: "#b5d3e8",
                fontSize: "12px",
              }}>
                Administrador: {group.administrator.firstName}{" "}
                {group.administrator.lastName}
              </div>

              <div style={{
                marginTop: "3px",
                color: "#77caff",
                fontSize: "12px",
              }}>
                {group.visibility === "PUBLIC"
                  ? "Grupo público"
                  : "Grupo privado"}
              </div>

              {canManageGroup && group.joinCode && (
                <button
                  type="button"
                  title="Copiar código del grupo"
                  onClick={() => {
                    navigator.clipboard.writeText(group.joinCode)
                      .then(() => window.alert("Código copiado"))
                      .catch(() => window.prompt("Copiá el código:", group.joinCode));
                  }}
                  style={{
                    marginTop: "3px",
                    padding: "1px 4px",
                    border: "1px solid #285778",
                    borderRadius: "4px",
                    background: "transparent",
                    color: "#9ac9e5",
                    fontSize: "9px",
                    cursor: "pointer",
                  }}
                >
                  Código: {group.joinCode} ⧉
                </button>
              )}
            </div>

            <div style={{
              flexShrink: 0,
              textAlign: "center",
              minWidth: "42px",
            }}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="#38bdf8"
                style={{ display: "block", margin: "0 auto" }}
              >
                <circle cx="12" cy="7" r="3" />
                <circle cx="5.5" cy="9" r="2.4" />
                <circle cx="18.5" cy="9" r="2.4" />
                <path d="M7 18c0-3.3 2.2-5.5 5-5.5s5 2.2 5 5.5v1H7v-1Z" />
                <path d="M1.5 18c0-2.7 1.7-4.6 4-4.6 1 0 1.9.4 2.6 1-1.1 1.2-1.7 4.6H1.5v-1Z" />
                <path d="M22.5 18c0-2.7-1.7-4.6-4-4.6-1 0-1.9.4-2.6 1 1.1 1.2 1.7 2.8 1.7 4.6h4.9v-1Z" />
              </svg>
              <strong style={{
                display: "block",
                marginTop: "3px",
                fontSize: "16px",
              }}>
                {group.members}
              </strong>
              <div style={{
                color: "#8eabc3",
                fontSize: "9px",
              }}>
                atletas
              </div>
            </div>
          </div>
        </section>
        {(canManageGroup || canApplyPenalty) && (
          <div style={{
            display: "flex",
            justifyContent: "stretch", gap: "6px",
            marginBottom: "12px",
          }}>
            <button
              type="button"
              onClick={() => {
                const next = !showGroupAdministration;
                setShowGroupAdministration(next);
                if (next && canManageGroup) void loadAdministrationMembers();
                if (next && !canManageGroup) setAdminSection("var");
              }}
              style={{
                display: "block",
                flex: 1, minWidth: 0,
                minHeight: "24px",
                padding: "4px 2px", whiteSpace: "nowrap", fontSize: "11px",
                borderRadius: "8px",
                border: "1px solid #35baff",
                background: "linear-gradient(180deg, #208fd0, #12649b 55%, #08426f)",
                boxShadow: "inset 0 2px 2px rgba(255,255,255,0.24), 0 4px 0 #062b4a, 0 6px 12px rgba(0,0,0,0.3)",
                color: "#ffffff",
                
                fontWeight: 800,
                textAlign: "center",
                cursor: "pointer",
              }}
            >
              {showGroupAdministration
                ? "Cerrar administración"
                : "Administrar grupo"}
            </button>
            {canManageGroup && group.joinCode && (
              <button
                type="button"
                onClick={() => {
                  const enlace =
                    `https://viarank.onrender.com/invitacion/${encodeURIComponent(group.id)}?codigo=${encodeURIComponent(group.joinCode)}`;

                  const mensaje = [
                    "¡Te invito a formar parte de mi grupo deportivo en ViaRank!",
                    "",
                    `Grupo: ${group.name}`,
                    `Código de ingreso: ${group.joinCode}`,
                    "",
                    "Tocá este enlace para sumarte al grupo:",
                    enlace,
                    "",
                    "¡Te esperamos!"
                  ].join("\n");

                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(mensaje)}`,
                    "_blank",
                    "noopener,noreferrer"
                  );
                }}
                style={{
                  display: "block",
                  flex: 1,
                  minWidth: 0,
                  minHeight: "24px",
                  padding: "4px 2px",
                  borderRadius: "8px",
                  border: "1px solid #55df91",
                  background: "linear-gradient(180deg, #28ad61, #168743 55%, #09502b)",
                  boxShadow: "inset 0 2px 2px rgba(255,255,255,0.24), 0 4px 0 #06381e, 0 6px 12px rgba(0,0,0,0.3)",
                  color: "#ffffff",
                  fontSize: "9px",
                  lineHeight: "8px",
                  fontWeight: 800,
                  textAlign: "center",
                  cursor: "pointer",
                }}
              >
                Invitá a un amigo<br />a tu grupo
              </button>
            )}
          </div>
        )}
        {showGroupAdministration && (canManageGroup || (canApplyPenalty && adminSection === "var")) && (
          <section style={{
            padding: "12px",
            marginBottom: "14px",
            borderRadius: "12px",
            border: "1px solid #168cff",
            background: "#0b2946",
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              paddingBottom: "12px",
              borderBottom: "2px solid #45c5ff",
              marginBottom: "12px",
            }}>

              <div style={{ flex: 1, minWidth: 0 }}>
                
                <div style={{
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 800,
                  lineHeight: 1.25, whiteSpace: "normal",
                }}>
                  Centro de Gestión de Administración
                </div>
              </div>

              <div style={{ position: "relative", flexShrink: 0 }}>
                <button
                  type="button"
                  aria-label="Abrir funciones de administración"
                  aria-expanded={groupAdminMenuOpen}
                  onClick={() => setGroupAdminMenuOpen((open) => !open)}
                  style={{
                    minHeight: "36px",
                    padding: "5px 9px",
                    borderRadius: "9px",
                    border: "1px solid #66d6ff",
                    background: "linear-gradient(180deg,#168bc8,#07517f)",
                    boxShadow: "inset 0 1px 1px rgba(255,255,255,.35), 0 3px 5px #031525",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  ☰ Funciones ▾
                </button>

                {groupAdminMenuOpen && (
                  <>
                    <div
                      onClick={() => setGroupAdminMenuOpen(false)}
                      style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 99,
                      }}
                    />

                    <div
                      style={{
                        position: "absolute",
                        top: "42px",
                        right: 0,
                        width: "min(225px, calc(100vw - 40px))",
                        maxWidth: "calc(100vw - 40px)",
                        padding: "5px",
                        borderRadius: "13px",
                        border: "1px solid rgba(20,140,255,.65)",
                        background: "#071d38",
                        boxShadow: "0 12px 30px rgba(0,0,0,.45)",
                        zIndex: 100,
                        boxSizing: "border-box",
                      }}
                    >
                      {([
                        ["events", "Crear y editar evento"],
                        ["members", "Administrar atletas"],
                        ["var", "Control de actividad (VAR)"],
                        ["externalKm", "Validar kilómetros externos"],
                        ["permissions", "Administradores y colaboradores"],
                        ["profile", "Perfil del grupo"],
                        ["travel", "ViaRank Viajes"],
                      ] as const).filter(([section]) => canManageGroup || section === "var").map(([section, label]) => (
                        <button
                          key={section}
                          type="button"
                          onClick={() => {
                            setGroupAdminMenuOpen(false);
                            if (section === "events") {
                              setShowGroupAdministration(false);
                              setAdminSection(null);
                              startCreatingEvent();
                              setActiveTab("events");
                            } else {
                              setAdminSection(section);
                            }
                          }}
                          style={{
                            display: "block",
                            width: "100%",
                            minHeight: "31px",
                            padding: "6px 9px",
                            border: "none",
                            borderBottom: "1px solid #173e63",
                            borderRadius: "7px",
                            background: adminSection === section
                              ? "#155080"
                              : "transparent",
                            color: "#ffffff",
                            fontSize: "11px",
                            fontWeight: 700,
                            textAlign: "left",
                            cursor: "pointer",
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* VIARANK_ADMIN_MENU_V3 */}
            {adminSection === "externalKm" && (
              <GroupExternalKmForm
                groupId={group.id}
                apiUrl={apiUrl}
                currentUserId={currentUserId}
                isSuperAdmin={isSuperAdmin}
                isPrincipalAdministrator={isPrincipalAdministrator}
                onSaved={() => {
                  window.alert("Kilometros ADMIN registrados correctamente.");
                  setAdminSection(null);
                }}
              />
            )}
            {adminSection && (
              <div style={{
                color: "#ffffff",
                fontSize: "15px",
                fontWeight: 800,
                marginBottom: "10px",
              }}>
                {adminSection === "externalKm" ? null : ({
                  events: "Crear y editar evento",
                  members: "Administrar atletas",
                  var: "Control de actividad (VAR)",
                  permissions: "Administradores y colaboradores",
                  profile: "Perfil del grupo",
                  travel: "ViaRank Viajes",
                  externalKm: "Validar kilómetros externos",
                }[adminSection])}
              </div>
            )}
            {adminSection === "events" && (
              <p style={{ color: "#c5e6f7", fontSize: "12px" }}>
                Gestión de eventos del grupo.
              </p>
            )}

                        {adminSection === "members" && (
              <div style={{
                display:"grid",gap:9,marginTop:10,padding:10,
                border:"1px solid #2584c5",borderRadius:10,
                background:"#0b2e4e"
              }}>
                <strong style={{color:"#ffffff",fontSize:14}}>
                  Atletas del grupo ({administrationMembers.length})
                </strong>

                {administrationLoading && (
                  <span style={{color:"#bceaff",fontSize:12}}>
                    Cargando atletas...
                  </span>
                )}

                {!isPrincipalAdministrator && (
                  <span style={{color:"#bceaff",fontSize:12}}>
                    Solo el administrador principal puede quitar atletas.
                  </span>
                )}

                {!administrationLoading && administrationMembers.length === 0 && (
                  <span style={{color:"#bceaff",fontSize:12}}>
                    No hay atletas disponibles.
                  </span>
                )}

                {!administrationLoading && administrationMembers.length > 0 && (
                  <>
                    <label style={{
                      display:"flex",alignItems:"center",gap:9,
                      color:"#d8f2ff",fontSize:12,padding:"5px 2px"
                    }}>
                      <input
                        type="checkbox"
                        disabled={!isPrincipalAdministrator || removingAdministrationMembers}
                        checked={
                          administrationMembers.filter(
                            (m) => m.user.id !== group.administrator.id
                          ).length > 0 &&
                          administrationMembers.filter(
                            (m) => m.user.id !== group.administrator.id
                          ).every((m) =>
                            selectedAdministrationMembers.includes(m.user.id)
                          )
                        }
                        onChange={(e) => setSelectedAdministrationMembers(
                          e.target.checked
                            ? administrationMembers
                                .filter((m) => m.user.id !== group.administrator.id)
                                .map((m) => m.user.id)
                            : []
                        )}
                      />
                      Seleccionar todos
                    </label>

                    <div style={{display:"grid",gap:4}}>
                      {administrationMembers.map((member) => {
                        const principal = member.user.id === group.administrator.id;

                        return (
                          <label key={member.membershipId} style={{
                            display:"flex",alignItems:"center",gap:9,
                            minHeight:37,padding:"5px 8px",
                            borderRadius:7,background:"#123c61",
                            color:"#ffffff",fontSize:13
                          }}>
                            <input
                              type="checkbox"
                              disabled={principal || !isPrincipalAdministrator || removingAdministrationMembers}
                              checked={selectedAdministrationMembers.includes(member.user.id)}
                              onChange={(e) => setSelectedAdministrationMembers(
                                (previous) => e.target.checked
                                  ? [...previous, member.user.id]
                                  : previous.filter((id) => id !== member.user.id)
                              )}
                            />

                            <span style={{flex:1}}>
                              {member.user.firstName} {member.user.lastName}
                            </span>

                            {principal && (
                              <span style={{fontSize:10,color:"#9edcff"}}>
                                Principal
                              </span>
                            )}

                            {!principal && member.isGroupAdmin && (
                              <span style={{fontSize:10,color:"#9edcff"}}>
                                Admin
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>

                    <span style={{color:"#bceaff",fontSize:12}}>
                      Seleccionados: {selectedAdministrationMembers.length}
                    </span>

                    <button
                      type="button"
                      disabled={
                        !isPrincipalAdministrator ||
                        removingAdministrationMembers ||
                        selectedAdministrationMembers.length === 0
                      }
                      onClick={() => void removeSelectedAdministrationMembers()}
                      style={{
                        padding:"9px 12px",borderRadius:8,
                        border:"1px solid #ff7777",
                        background:"linear-gradient(180deg,#df4444,#941c25)",
                        color:"#ffffff",fontSize:13,fontWeight:800,
                        cursor:"pointer",
                        opacity:selectedAdministrationMembers.length ? 1 : .55
                      }}
                    >
                      {removingAdministrationMembers
                        ? "Quitando atletas..."
                        : "Eliminar del grupo"}
                    </button>
                  </>
                )}

                {administrationMessage && (
                  <span role="status" style={{color:"#d8f2ff",fontSize:12}}>
                    {administrationMessage}
                  </span>
                )}
              </div>
            )}

            {adminSection === "var" && (
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  border: "1px solid #289fe0",
                  background: "linear-gradient(135deg,#103b62,#08253f)"
                }}>
                  <div>
                    <div style={{ color: "#ffffff", fontSize: 16, fontWeight: 800 }}>
                      Control de actividad (VAR)
                    </div>
                    <div style={{ color: "#b9e5fa", fontSize: 12, marginTop: 5 }}>
                      Atletas con alertas pendientes de revisión.
                    </div>
                  </div>

                  <label style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    color: "#d5efff",
                    fontSize: 12
                  }}>
                    Período
                    <select
                      value={varReviewPeriod}
                      onChange={(e) => setVarReviewPeriod(e.target.value)}
                      style={{
                        minHeight: 36,
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #59c9ff",
                        background: "#0b2946",
                        color: "#ffffff",
                        fontSize: 13,
                        fontWeight: 700
                      }}
                    >
                      <option value="week">Semana</option>
                      <option value="month">Mes</option>
                      <option value="year">Año</option>
                      <option value="total">Total</option>
                    </select>
                  </label>
                </div>

                                {canManageGroup && (speedSettingsLoaded ? (
                  <VarSpeedSettings
                    activityControlSpeed={activityControlSpeed}
                    activityControlMinSpeed={activityControlMinSpeed}
                    activityControlMinutes={activityControlMinutes}
                    activityControlMessage={activityControlMessage}
                    savingActivityControl={savingActivityControl}
                    setActivityControlSpeed={setActivityControlSpeed}
                    setActivityControlMinSpeed={setActivityControlMinSpeed}
                    setActivityControlMinutes={setActivityControlMinutes}
                    setActivityControlMessage={setActivityControlMessage}
                    saveActivityControl={saveActivityControl}
                  />
                ) : (
                  <p>Configuracion de velocidades no disponible.</p>
                ))}

{varPendingLoading ? (
                  <p style={{ color: "#c5e6f7", fontSize: 12 }}>
                    Cargando alertas VAR...
                  </p>
                ) : varPendingError ? (
                  <p role="alert" style={{ color: "#ff9999", fontSize: 12 }}>
                    {varPendingError}
                  </p>
                ) : varPendingAthletes.length === 0 ? (
                  <p style={{ color: "#c5e6f7", fontSize: 12 }}>
                    No hay actividades pendientes de revisión.
                  </p>
                ) : (
                  varPendingAthletes.map((athlete) => {
                    const isOpen = activityHistoryAthlete?.userId === athlete.userId;

                    return (
                      <div
                        key={athlete.userId}
                        className="var-athlete-review-card"
                        style={{
                          borderRadius: 10,
                          border: "1px solid #2584c5",
                          background: "#103758",
                          overflow: "hidden"
                        }}
                      >
                        <div style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "nowrap",
                          gap: 9,
                          padding: "7px 8px"
                        }}>
                          {athlete.profilePicture && (
                            <img
                              src={athlete.profilePicture}
                              alt=""
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: "50%",
                                objectFit: "cover"
                              }}
                            />
                          )}

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <strong style={{
                              display: "block",
                              color: "#ffffff",
                              fontSize: 13
                            }}>
                              {athlete.firstName} {athlete.lastName}
                            </strong>

                            <span
                              title="Actividad pendiente de revisión"
                              style={{
                                display: "inline-block",
                                width: 17,
                                height: 10,
                                background: "#ffff00",
                                border: "1px solid #e1c900",
                                borderRadius: 2,
                                marginRight: 8
                              }}
                            />

                            <strong style={{
                              color: "#ff3434",
                              fontSize: 11,
                              animation: "viarankVarBlink 1s infinite"
                            }}>
                              VAR
                            </strong>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPenaltyActivities([]);
                              setPenaltyMessage("");
                              onOpenAthlete(athlete);
                            }}
                            style={{
                              padding: "5px 7px",
                              borderRadius: 8,
                              border: "1px solid #67d7ff",
                              background: "linear-gradient(180deg,#176caa,#093f70)",
                              color: "#ffffff",
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap"
                            }}
                          >
                            {isOpen ? "Cerrar recorridos" : "Ver recorridos ›"}
                          </button>
                        </div>

                        {isOpen && (
                          <div style={{
                            padding: 10,
                            borderTop: "1px solid #2584c5",
                            background: "#081f38"
                          }}>
                            {activityHistoryLoading ? (
                              <p style={{ color: "#b9e5fa", fontSize: 12 }}>
                                Cargando recorridos...
                              </p>
                            ) : activityHistory.length === 0 ? (
                              <p style={{ color: "#b9e5fa", fontSize: 12 }}>
                                No hay recorridos registrados.
                              </p>
                            ) : (
                              <>
                                <div style={{
                                  color: "#b9e5fa",
                                  fontSize: 11,
                                  marginBottom: 8
                                }}>
                                  Historial completo. Las actividades con alerta
                                  pendiente tienen una casilla de selección.
                                </div>

                                {activityHistory.map((activity) => (
                                  <div
                                    key={activity.id}
                                    style={{
                                      padding: "9px 0",
                                      borderBottom: "1px solid #245273"
                                    }}
                                  >
                                    <div style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 7
                                    }}>
                                      {canApplyPenalty && onResolveSpeedReview && activity.hasSpeedReview && activity.speedReviewId && (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
{activity.speedReview && (
      <div style={{
        flexBasis: "100%",
        color: "#ffe58a",
        fontSize: 11,
        lineHeight: 1.5
      }}>
        <strong>Alerta de velocidad VAR</strong>
        {activity.speedReview.reviewReason && (
          <div>
  {activity.speedReview.reviewReason === "BOTH"
    ? "Velocidad maxima y minima fuera de los limites"
    : activity.speedReview.reviewReason === "MIN_SPEED"
      ? "Velocidad inferior al minimo permitido"
      : activity.speedReview.reviewReason === "MAX_SPEED"
        ? "Velocidad superior al maximo permitido"
        : activity.speedReview.reviewReason}
</div>
        )}
        <div>
          Limite superior: {activity.speedReview.referenceSpeed ?? "-"} km/h
        </div>
        <div>
          Limite inferior: {activity.speedReview.referenceMinSpeed ?? "-"} km/h
        </div>
        <div>
          Tiempo permitido: {activity.speedReview.maximumMinutes} min
        </div>
        <div>
          Sobre el maximo: {(activity.speedReview.maxContinuousSeconds / 60).toFixed(1)} min
        </div>
        <div>
          Bajo el minimo: {((activity.speedReview.minContinuousSeconds ?? 0) / 60).toFixed(1)} min
        </div>
      </div>
    )}
    <button
      type="button"
      disabled={speedReviewBusy}
      onClick={(event) => {
        event.stopPropagation();
        void handleSpeedReview(activity.speedReviewId!, false);
      }}
      style={{
        background: "linear-gradient(#269c59, #146436)",
        color: "#fff", border: "1px solid #55c785",
        borderRadius: 6, padding: "5px 9px", fontSize: 11
      }}
    >
      Aceptar recorrido
    </button>
    <button
      type="button"
      disabled={speedReviewBusy}
      onClick={(event) => {
        event.stopPropagation();
        void handleSpeedReview(activity.speedReviewId!, true);
      }}
      style={{
        background: "linear-gradient(#d84545, #922323)",
        color: "#fff", border: "1px solid #ef7777",
        borderRadius: 6, padding: "5px 9px", fontSize: 11
      }}
    >
      Retirar recorrido
    </button>
  </div>
)}
{canApplyPenalty && activity.hasPendingVar && !!activity.pendingOverlapActivityIds?.length && (
                                        <input
                                          type="checkbox"
                                          checked={selectedPenaltyActivities.includes(activity.id)}
                                          onChange={() => togglePenaltyActivity(activity.id)}
                                          aria-label={"Seleccionar " + activity.name}
                                          style={{
                                            width: 18,
                                            height: 18,
                                            accentColor: "#ffcc00",
                                            flexShrink: 0
                                          }}
                                        />
                                      )}

                                      <strong style={{
                                        color: "#ffffff",
                                        fontSize: 12,
                                        overflowWrap: "anywhere"
                                      }}>
                                        {activity.name}
                                      </strong>

                                      {(activity.hasOverlap || activity.hasSpeedReview || activity.isPenalized) && (
                                        <button
                                          type="button"
                                          title={activity.isPenalized
                                            ? "Ver penalización aplicada"
                                            : "Actividad con alerta VAR"}
                                          onClick={() => {
                                            if (activity.isPenalized && activity.penalty) {
                                              window.alert(
                                                "Penalización aplicada\n\n" +
                                                "Motivo: " + activity.penalty.reason + "\n" +
                                                "Actividad computada: 0,01 km\n" +
                                                "Aplicación: " +
                                                new Date(activity.penalty.appliedAt)
                                                  .toLocaleString("es-AR")
                                              );
                                            }
                                          }}
                                          style={{
                                            background: "#ffff00",
                                            border: "1px solid #e1c900",
                                            borderRadius: 2,
                                            minWidth: 19,
                                            height: 15,
                                            fontSize: 10,
                                            fontWeight: 900,
                                            color: "#282000",
                                            flexShrink: 0
                                          }}
                                        >
                                          {activity.isPenalized ? "?" : ""}
                                        </button>
                                      )}
                                    </div>

                                    <div style={{
                                      color: "#a9d8f3",
                                      fontSize: 11,
                                      marginTop: 5,
                                      lineHeight: 1.6
                                    }}>
                                      {new Date(activity.startDate).toLocaleString("es-AR")}
                                      {" · "}
                                      {activity.distanceKm.toLocaleString("es-AR")} km
                                      {" · "}
                                      {Math.floor(activity.movingTime / 3600).toString().padStart(2, "0")}:
                                      {Math.floor((activity.movingTime % 3600) / 60).toString().padStart(2, "0")}:
                                      {Math.floor(activity.movingTime % 60).toString().padStart(2, "0")}
                                      {" · "}
                                      {activity.averageSpeed != null
                                        ? (activity.averageSpeed * 3.6).toLocaleString("es-AR", {
                                            maximumFractionDigits: 1
                                          }) + " km/h"
                                        : "Velocidad no disponible"}
                                      {" · "}
                                      {activity.source}
                                    </div>
                                  </div>
                                ))}

                                {canApplyPenalty &&
                                  activityHistory.some((activity) => activity.hasPendingVar && !!activity.pendingOverlapActivityIds?.length) && (
                                    <div style={{ marginTop: 12 }}>
                                      <div style={{
                                        color: "#b9e5fa",
                                        fontSize: 12,
                                        marginBottom: 8
                                      }}>
                                        Seleccionadas: {selectedPenaltyActivities.length}
                                      </div>

                                      <button
                                        type="button"
                                        disabled={
                                          applyingPenalty ||
                                          selectedPenaltyActivities.length === 0
                                        }
                                        onClick={handleApplyPenalty}
                                        style={{
                                          width: "100%",
                                          padding: "10px 12px",
                                          borderRadius: 9,
                                          border: "1px solid #ff7777",
                                          background: "#a51f2b",
                                          color: "#ffffff",
                                          fontSize: 13,
                                          fontWeight: 800,
                                          opacity: selectedPenaltyActivities.length ? 1 : 0.5,
                                          cursor: selectedPenaltyActivities.length
                                            ? "pointer"
                                            : "not-allowed"
                                        }}
                                      >
                                        {applyingPenalty
                                          ? "Aplicando penalización..."
                                          : "APLICAR PENALIZACIÓN"}
                                      </button>

                                      {penaltyMessage && (
                                        <p role="status" style={{
                                          color: "#ffb4b4",
                                          fontSize: 12
                                        }}>
                                          {penaltyMessage}
                                        </p>
                                      )}
                                    </div>
                                  )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {adminSection === "permissions" && (
              <div style={{
                display: "grid",
                gap: 12,
                padding: 12,
                marginTop: 10,
                borderRadius: 12,
                border: "1px solid #2584c5",
                background: "linear-gradient(135deg,#103b62,#08253f)"
              }}>
                <strong style={{ color: "#ffffff", fontSize: 15 }}>
                  Administradores y colaboradores
                </strong>

                <div style={{ display: "grid", gap: 8, color: "#e1f5ff", fontSize: 12 }}>
                  <strong>Permisos para los atletas seleccionados</strong>
                  <span>Con un atleta, las casillas muestran sus permisos actuales. Con varios, elegí Conceder, Quitar o Sin cambios.</span>
                  {permissionFields.map(field => {
                    const single = permissionSelection.length === 1
                      ? administrationMembers.find(m => m.user.id === permissionSelection[0]) : undefined;
                    const current = single ? Boolean(single[field.key]) : false;
                    const draft = permissionDraft[field.key];
                    return (
                      <div key={field.key} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #245c87", background: "#0b2946" }}>
                        {single ? (
                          <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }}>
                            <input type="checkbox" disabled={!canManageGroup || savingMultiplePermissions}
                              checked={draft == null ? current : draft}
                              onChange={e => setPermissionDraft(previous => ({ ...previous, [field.key]: e.target.checked }))}
                              style={{ width: 18, height: 18, accentColor: "#38bdf8" }} />
                            {field.label}
                          </label>
                        ) : (
                          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                            <span>{field.label}</span>
                            <select aria-label={field.label} disabled={!canManageGroup || savingMultiplePermissions || !permissionSelection.length}
                              value={draft == null ? "keep" : draft ? "grant" : "revoke"}
                              onChange={e => setPermissionDraft(previous => ({ ...previous,
                                [field.key]: e.target.value === "keep" ? null : e.target.value === "grant"
                              }))}
                              style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #59c9ff", background: "#103758", color: "#fff" }}>
                              <option value="keep">Sin cambios</option>
                              <option value="grant">Conceder</option>
                              <option value="revoke">Quitar</option>
                            </select>
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div style={{ color: "#bceaff", fontSize: 12 }}>
                  Seleccionados: {permissionSelection.length}
                </div>

                {administrationLoading ? (
                  <p style={{ color: "#bceaff", fontSize: 12 }}>
                    Cargando integrantes...
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 7 }}>
                    {administrationMembers.map((member) => {
                      const principal = member.user.id === group.administrator.id;

                      return (
                        <label
                          key={member.membershipId}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            minHeight: 40,
                            padding: "7px 9px",
                            borderRadius: 9,
                            border: "1px solid #245c87",
                            background: "#103758",
                            color: "#ffffff"
                          }}
                        >
                          <input
                            type="checkbox"
                            disabled={principal || !canManageGroup || savingMultiplePermissions}
                            checked={permissionSelection.includes(member.user.id)}
                            onChange={(e) => selectPermissionMember(member.user.id, e.target.checked)}
                            style={{
                              width: 18,
                              height: 18,
                              accentColor: "#38bdf8",
                              flexShrink: 0
                            }}
                          />

                          <span style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
                            {member.user.firstName} {member.user.lastName}
                          </span>

                          <span style={{
                            fontSize: 10,
                            color: principal ? "#ffdc76" : "#9edcff",
                            textAlign: "right"
                          }}>
                            {principal
                              ? "Principal"
                              : member.isGroupAdmin
                                ? "Administrador"
                                : member.canCreateEvents
                                  ? "Colaborador"
                                  : "Integrante"}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {!canManageGroup && (
                  <p style={{ color: "#ffb4b4", fontSize: 12 }}>
                    Solo el administrador principal o SUPER_ADMIN puede cambiar estos permisos.
                  </p>
                )}

                <button
                  type="button"
                  disabled={
                    !canManageGroup ||
                    savingMultiplePermissions ||
                    permissionSelection.length === 0 ||
                    !Object.values(permissionDraft).some(value => value !== null && value !== undefined)
                  }
                  onClick={() => void applyMultiplePermissions()}
                  style={{
                    minHeight: 38,
                    padding: "8px 12px",
                    borderRadius: 9,
                    border: "1px solid #59c9ff",
                    background: "linear-gradient(180deg,#238ee0,#07548d)",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    opacity: permissionSelection.length ? 1 : 0.55,
                    cursor: "pointer"
                  }}
                >
                  {savingMultiplePermissions ? "Guardando..." : "Aplicar cambios"}
                </button>

                {multiplePermissionsMessage && (
                  <p role="status" style={{
                    color: "#ffd1d1",
                    fontSize: 12,
                    overflowWrap: "anywhere"
                  }}>
                    {multiplePermissionsMessage}
                  </p>
                )}
              </div>
            )}

            {adminSection === "profile" && (
  <div style={{
    padding: 14,
    marginTop: 10,
    borderRadius: 12,
    background: "#103758",
    border: "1px solid #2584c5"
  }}>
    <h3 style={{margin:"0 0 12px",fontSize:16,color:"#fff"}}>
      Perfil del grupo
    </h3>

    <div style={{display:"grid",gap:12,marginBottom:16}}>
<div>
        <label style={{display:"block",color:"#bceaff",marginBottom:6}}>Logo o imagen del grupo</label>
        <img src={profileImageUrl || sportCiclismo} alt="Vista previa de imagen pequeña" style={{width:85,height:85,objectFit:"cover",borderRadius:12,border:"2px solid #54c4ff",marginBottom:8}} />
        <label style={{display:"block",padding:12,textAlign:"center",borderRadius:10,background:"#1678bb",color:"#fff",fontWeight:800,cursor:"pointer"}}>
          Cambiar logo o imagen
          <input type="file" accept="image/*" disabled={!isPrincipalAdministrator} style={{display:"none"}} onChange={(e)=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==="string"){setProfileImageUrl(reader.result);setProfileMessage("Imagen pequeña seleccionada. Aún no fue guardada.");}};reader.readAsDataURL(file);}} />
        </label>
      </div>
    </div>
    <label style={{display:"block",color:"#bceaff",marginBottom:6}}>Descripción del grupo</label>
    <textarea
      value={profileDescription}
      onChange={(e) => setProfileDescription(e.target.value)}
      disabled={!isPrincipalAdministrator}
      rows={3}
      style={{
        width:"100%",
        boxSizing:"border-box",
        padding:10,
        borderRadius:8,
        border:"1px solid #329de1",
        background:"#d9f2ff",
        color:"#102d45",
        marginBottom:12
      }}
    />

    <button
      type="button"
      onClick={() => void saveGroupProfile()}
      disabled={!isPrincipalAdministrator || savingProfile}
      style={{
        width:"100%",
        padding:"9px 12px",
        borderRadius:9,
        border:"1px solid #45c5ff",
        background:"linear-gradient(180deg,#238ee0,#07548d)",
        color:"#fff",
        fontWeight:800,
        cursor:"pointer"
      }}
    >
      {savingProfile ? "Guardando..." : "Guardar perfil"}
    </button>

    {profileMessage && (
      <p style={{color:"#bceaff",fontSize:12}}>
        {profileMessage}
      </p>
    )}
  </div>
)}

            {adminSection === "travel" && (
              <p style={{ color: "#c5e6f7", fontSize: "12px" }}>
                ViaRank Viajes: servicio sujeto a autorización.
              </p>
            )}
          </section>
        )}        <div style={{ marginBottom: "12px" }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 11px",
            marginBottom: "9px",
            border: "1px solid #168cff",
            borderRadius: "9px",
            background: "#0b2946",
            color: "#e5f6ff",
            fontSize: "12px",
            fontWeight: 800,
          }}>
            <style>{`
  /* VIA RANK - LEGIBILIDAD CAMPOS EVENTOS */
.viarank-event-form-luminous input:not([type="checkbox"]):not([type="radio"]),
.viarank-event-form-luminous select,
.viarank-event-form-luminous textarea {
  color: #061B30 !important;
  font-size: 17px !important;
  font-weight: 700 !important;
}

.viarank-event-form-luminous input::placeholder,
.viarank-event-form-luminous textarea::placeholder {
  color: #173C57 !important;
  opacity: 1 !important;
  font-size: 17px !important;
  font-weight: 700 !important;
}
  /* VIA RANK - PLACEHOLDERS OSCUROS */
  .viarank-event-form-luminous input::placeholder,
  .viarank-event-form-luminous textarea::placeholder,
  .viarank-event-form-luminous input::-webkit-input-placeholder,
  .viarank-event-form-luminous textarea::-webkit-input-placeholder {
    color: #061B30 !important;
    -webkit-text-fill-color: #061B30 !important;
    opacity: 1 !important;
    font-size: 17px !important;
    font-weight: 700 !important;
  }
`}</style>
<span>Próximas salidas</span>
            
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
          {upcomingEvents.length > 0 ? upcomingEvents.map((upcomingEvent) => (
  <div key={upcomingEvent.id} style={{
    border: "1px solid #43c8ff",
    borderRadius: "13px",
    padding: "11px",
    background: "radial-gradient(ellipse at top left,#164c79 0%,#0a2848 45%,#041326 100%)",
    boxShadow: "inset 0 0 14px #17639955,0 0 10px #139fff44"
  }}>
    <div style={{
      display:"flex",
      alignItems:"center",
      justifyContent:"space-between",
      gap:8
    }}>
      <strong style={{
        color:"#fff",
        fontSize:23,
        fontWeight:900,
        fontStyle:"italic",
        textShadow:"0 2px 4px #000"
      }}>Evento</strong>
      <EstadoEvento
        status={upcomingEvent.status}
        style={{padding:"4px 8px",fontSize:11}}
      />
    </div>

    <div style={{
      height:2,
      margin:"8px 0 10px",
      background:"linear-gradient(90deg,transparent,#37bfff,#e2faff,#37bfff,transparent)",
      boxShadow:"0 0 7px #24baff"
    }}/>

    <div style={{
      display:"flex",
      alignItems:"center",
      gap:6
    }}>
      <img
        src={group.imageUrl || sportCiclismo}
        alt=""
        style={{
          width:"29%",
          maxWidth:110,
          aspectRatio:"1 / 1",
          objectFit:"contain",
          borderRadius:10,
          flexShrink:0
        }}
      />

      <div style={{
        width:2,
        alignSelf:"stretch",
        flexShrink:0,
        background:"linear-gradient(180deg,transparent,#37bfff,#e2faff,#37bfff,transparent)",
        boxShadow:"0 0 7px #24baff"
      }}/>

      <div style={{
        flex:1,
        minWidth:0,
        display:"grid",
        gap:5
      }}>
        <div style={{minWidth:0}}>
          <div style={{
            color:"#a5dfff",
            fontSize:15,
            fontWeight:800,
            marginBottom:3
          }}>
            Destino:
          </div>

          <div style={{
            color:"#fff",
            fontSize:(upcomingEvent.destination || "").length > 20 ? 22 : 26,
            fontWeight:900,
            fontStyle:"italic",
            lineHeight:1.08,
            overflowWrap:"anywhere",
            textShadow:"0 2px 5px #000"
          }}>
            {upcomingEvent.destination || "A definir"}
          </div>
        </div>

        <div style={{
          color:"#e4f4ff",
          fontSize:14,
          fontWeight:800
        }}>
          {"\u{1F4C5} "}
          {new Date(upcomingEvent.eventDate.slice(0,10) + "T12:00:00").toLocaleDateString("es-AR")}
          {" \u00B7 "}
          {upcomingEvent.departureTime}
        </div>

        {upcomingEvent.organizer && (
          <div style={{
            color:"#d7edff",
            fontSize:12,
            fontWeight:700,
            overflowWrap:"anywhere"
          }}>
            {"\u{1F464} "}Organiza: {`${upcomingEvent.organizer.firstName || ""} ${upcomingEvent.organizer.lastName || ""}`.trim()}
          </div>
        )}
      </div>
    </div>

    <button
      type="button"
      onClick={() => {
        setModoParticipante(true);
        setSelectedEvent(upcomingEvent);
        setShowEventForm(false);
        setActiveTab("events");
      }}
      style={{
        display:"block",
        width:"100%",
        minHeight:32,
        padding:"6px 10px",
        marginTop:12,
        borderRadius:9,
        border:"1px solid #83ffb4",
        background:"linear-gradient(180deg,#28e77c,#0caf50 48%,#067536)",
        boxShadow:"inset 0 2px 3px #ffffff66,0 3px 0 #034c25,0 0 9px #19df5944",
        color:"#fff",
        fontSize:15,
        fontWeight:900,
        textShadow:"0 1px 3px #064c24",
        cursor:"pointer"
      }}
    >
      Ver evento y sumarme
    </button>
</div>          )) : (
            <div style={{
              padding: "8px 12px",
              borderRadius: "9px",
              background: "#0a2a46",
              border: "1px solid #245b83",
              color: "#9fc9e8",
              fontSize: "11px",
              textAlign: "center",
            }}>
              No hay eventos disponibles para este grupo
            </div>
          )}
          </div>
        </div>

        <style>{`
          @keyframes viarankEventGlow {
            0%, 80%, 100% {
              box-shadow: 0 0 0 rgba(41,186,255,0);
            }
            87% {
              box-shadow: 0 0 7px rgba(41,186,255,.65);
            }
          }
          .viarank-event-join {
            animation: viarankEventGlow 3s ease-in-out infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .viarank-event-join {
              animation: none;
            }
          }
        `}</style>
          </>
        )}
        {activeTab === "ranking" && !showGroupAdministration ? (
          <section>
          <div style={{ marginBottom: "12px", minWidth: 0 }}>
            <ViaRankPublicidad
              sport={group.sport}
              user={null}
              returnGroupId={group.id}
              returnPeriod={period}
              returnSexFilter={sexFilter ?? undefined}
            />
          </div>
<style>{`
  .viarank-event-actions button {
    min-height: 28px !important;
    padding: 4px 5px !important;
    border-radius: 7px !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    line-height: 1.1 !important;
    box-shadow: inset 0 1px 1px rgba(255,255,255,.35), 0 2px 5px rgba(0,0,0,.3) !important;
  }
  .viarank-event-actions button:nth-child(1):not(:disabled) {
    background: linear-gradient(#168ef5,#0754a8) !important;
    border: 1px solid #42baff !important;
    color: white !important;
  }
  .viarank-event-actions button:nth-child(2):not(:disabled) {
    background: linear-gradient(#20d66d,#07853d) !important;
    border: 1px solid #6dffa1 !important;
    color: white !important;
  }
  .viarank-event-actions button:nth-child(3) {
    background: linear-gradient(#24b4ef,#08649d) !important;
    border: 1px solid #62d5ff !important;
    color: white !important;
  }
  .viarank-event-actions button:nth-child(4) {
    background: linear-gradient(#f34d55,#a71932) !important;
    border: 1px solid #ff8389 !important;
    color: white !important;
  }
  .viarank-event-actions button:disabled {
    opacity: .48 !important;
    cursor: not-allowed !important;
  }
`}</style>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "6px" }}>
            <div style={{ height: "1px", flex: 1, background: "#2da7e8" }} />
            <h2 style={{ margin: 0, fontSize: "18px", letterSpacing: "2px", color: "#a9ddff" }}>
              RANKING
            </h2>
            {historialDisponible && (
  <button
    type="button"
    onClick={() => {
      setHistorialRanking([]);
      setHistorialAbierto(!historialAbierto);
    }}
    style={{
      background: "linear-gradient(180deg,#36b7ff,#06458b)",
      border: "1px solid #56c7ff",
      borderRadius: "8px",
      padding: "5px 9px",
      color: "#fff",
      fontSize: "12px",
      fontWeight: 800,
      whiteSpace: "nowrap",
      boxShadow: "inset 0 1px 2px #ffffff55, 0 3px 0 #032c59"
    }}
  >
    {historialAbierto ? "Volver" : "Historial"}
  </button>
)}
<button
              type="button"
              title="Guardar ranking completo como JPG"
              aria-label="Exportar ranking JPG"
              disabled={rankingCargando || rankingVisible.length === 0}
              onClick={async () => {
                try {
                  await exportarRankingJpg(
                    group, rankingVisible, historialAbierto ? etiquetaHistorial : period, historialAbierto ? historialSexo : sexFilter, viarankHeaderLogo
                  );
                } catch (error) {
                  console.error(error);
                  alert("No se pudo exportar el ranking.");
                }
              }}
              style={{
                background: "linear-gradient(180deg, #36b7ff 0%, #0877ce 48%, #06458b 100%)",
                color: "#ffffff",
                border: "1px solid #56c7ff",
                borderRadius: "9px",
                padding: "6px 13px",
                fontSize: "13px",
                fontWeight: 900,
                letterSpacing: "0.5px",
                cursor: "pointer",
                boxShadow: "inset 0 2px 2px rgba(255,255,255,0.35), inset 0 -3px 3px rgba(0,0,0,0.3), 0 4px 0 #032c59, 0 6px 10px rgba(0,0,0,0.4)",
                textShadow: "0 1px 2px rgba(0,0,0,0.5)",
              }}
            >
              JPG
            </button>
              <button
                type="button"
                title="Ayuda sobre rankings y JPG"
                aria-label="Ayuda sobre rankings y JPG"
                onClick={() => window.alert(
                  "RANKINGS MENSUALES Y ANUALES\n\n" +
                  "Los rankings cierran a las 23:59:59 del ultimo dia del periodo, segun la hora argentina.\n\n" +
                  "Desde el 1 de enero de 2027, las actividades se computaran en el periodo en que ingresen a ViaRank.\n\n" +
                  "El historial permite consultar periodos anteriores con los datos disponibles y los integrantes actuales del grupo.\n\n" +
                  "Recorda sincronizar tus actividades antes del cierre.\n\n" +
                  "EXPORTAR RANKING EN JPG\n\n" +
                  "Este botón permite descargar una imagen con el ranking completo del grupo, incluyendo todos los atletas, sus posiciones y kilómetros.\n\n" +
                  "Podés compartirla por WhatsApp, Facebook u otras redes sociales.\n\n" +
                  ""
                )}
                style={{
                  width: "23px",
                  height: "23px",
                  borderRadius: "50%",
                  border: "1px solid #65caff",
                  background: "linear-gradient(180deg, #39baff, #07549c)",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 900,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "inset 0 1px 2px rgba(255,255,255,0.35), 0 2px 4px rgba(0,0,0,0.45)",
                  flexShrink: 0,
                }}
              >
                ?
              </button>
            <div style={{ height: "1px", flex: 1, background: "#2da7e8" }} />
          </div>

          {!historialAbierto && (<div style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "10px",
            marginBottom: "7px",
          }}>
            <select
              aria-label="Categoría del ranking"
              value={sexFilter}
              onChange={(e) => onSexFilterChange(e.target.value)}
              style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                width: "34%",
              }}
            >
              <option value="">General</option>
              <option value="FEMALE">Femenino</option>
              <option value="MALE">Masculino</option>
            </select>

            <select
              aria-label="Período del ranking"
              value={period}
              onChange={(e) => onPeriodChange(e.target.value)}
              style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                width: "34%",
              }}
            >
              <option value="week">Semana en curso</option>
              <option value="month">Mes en curso</option>
              <option value="year">Año en curso</option>
              <option value="total">Total</option>
            </select>
          </div>)}
          
{historialAbierto && (
  <div style={{
    display: "flex", flexWrap: "wrap",
    gap: "6px", marginBottom: "10px"
  }}>
    <select style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                flex: "1 1 auto", minWidth: 0,
              }} value={historialTipo}
      onChange={e => setHistorialTipo(e.target.value)}>
      <option value="month">Mensual</option>
      <option value="year">Anual</option>
    </select>
    {historialTipo === "month" && (
      <select style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                flex: "1 1 auto", minWidth: 0,
              }} value={historialMes}
        onChange={e => setHistorialMes(e.target.value)}>
        {mesesHistorial.map((mes, i) => (
          <option key={i} value={String(i + 1)}>{mes}</option>
        ))}
      </select>
    )}
    <select style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                flex: "1 1 auto", minWidth: 0,
              }} value={historialAnio}
      onChange={e => setHistorialAnio(e.target.value)}>
      {Array.from(
        { length: Math.max(1, new Date().getFullYear() - 2025) },
        (_, i) => 2026 + i
      ).map(anio => (
        <option key={anio} value={String(anio)}>{anio}</option>
      ))}
    </select>
    <select style={{
                background: "#0b2946",
                color: "#e5f6ff",
                border: "1px solid #3b9dd5",
                borderRadius: "9px",
                padding: "2px 9px",
                fontSize: "12px",
                fontWeight: 700,
                flex: "1 1 auto", minWidth: 0,
              }} value={historialSexo}
      onChange={e => setHistorialSexo(e.target.value)}>
      <option value="">General</option>
      <option value="FEMALE">Femenino</option>
      <option value="MALE">Masculino</option>
    </select>
  </div>
)}
{rankingCargando ? (
            <div style={{ ...card, padding: "18px" }}>Cargando ranking...</div>
          ) : rankingVisible.length === 0 ? (
            <div style={{ ...card, padding: "18px", color: "#9db6ce" }}>
              {historialAbierto ? (historialError || "No hay ranking histórico disponible.") : "Todavía no hay actividades para este período."}
            </div>
          ) : (
            <div data-viarank-ranking-list="true" style={{ display: "grid", gap: "5px" }}>
              {rankingVisible.map((athlete) => {
                const isOpen =
                  activityHistoryAthlete?.userId === athlete.userId;

                return (
                  <div
                    key={athlete.userId}
                    style={{
                      ...card,
                      border: "1px solid #1c527c",
                      overflow: "hidden",
                    }}
                  >
                    <button
                      onClick={() => onOpenAthlete(athlete)}
                      style={{
                        width: "100%",
                        border: 0,
                        background: "transparent",
                        padding: "2px 9px",
                        display: "grid",
                        gridTemplateColumns: "26px 36px 1fr auto 18px",
                        gap: "6px",
                        alignItems: "center",
                        color: "#fff",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ textAlign: "center", fontSize: "16px" }}>
                        {athlete.position === 1 ? "🥇" : athlete.position === 2 ? "🥈" : athlete.position === 3 ? "🥉" : athlete.position}
                      </strong>

                      {athlete.profilePicture ? (
                        <img
                          src={athlete.profilePicture}
                          alt=""
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            objectFit: "cover",
                            border: "2px solid #2878b7",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            background: "#173d61",
                            border: "2px solid #2878b7",
                          }}
                        />
                      )}

                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: "13px" }}>
                          {athlete.firstName} {athlete.lastName}
                        </strong>

                        {(athlete.hasOverlap || athlete.hasSpeedReview) && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              marginLeft: "7px",
                            }}
                          >
                            <span
                              title={
                                 athlete.hasOverlap && athlete.hasSpeedReview
                                   ? "Posible superposición y alerta de velocidad"
                                   : athlete.hasSpeedReview
                                     ? "Actividad pendiente de revisión por velocidad"
                                     : "Posible superposición de actividades"
                               }
                              style={{
                                display: "inline-flex",
                                width: "15px",
                                height: "9px",
                                borderRadius: "2px",
                                background: "#ffff00",
                                border: "1px solid #e1c900",
                                flexShrink: 0,
                              }}
                            />

                            {athlete.hasPendingVar && (
                              <strong
                                style={{
                                  color: "#ff3434",
                                  fontSize: "10px",
                                  animation: "viarankVarBlink 1s infinite",
                                }}
                              >
                                VAR
                              </strong>
                            )}
                          </span>
                        )}
                      </div>

                      <strong
                        style={{
                          color: "#fff",
                          fontSize: "14px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {athlete.distanceKm.toFixed(1)} km
                      </strong>

                      <strong style={{ fontSize: "20px" }}>
                        {isOpen ? "⌄" : "›"}
                      </strong>
                    </button>

                    {isOpen && (
                      <div
                        style={{
                          borderTop: "1px solid #1c527c",
                          padding: "4px 12px 10px",
                          background: "#081f38",
                        }}
                      >
                        {activityHistoryLoading ? (
                          <div
                            style={{
                              padding: "12px 0",
                              color: "#9db6ce",
                              fontSize: "12px",
                            }}
                          >
                            Cargando historial...
                          </div>
                        ) : activityHistory.length === 0 ? (
                          <div
                            style={{
                              padding: "12px 0",
                              color: "#9db6ce",
                              fontSize: "12px",
                            }}
                          >
                            No hay actividades registradas.
                          </div>
                        ) : (
                          activityHistory.map((activity) => (
                            <div
                              key={activity.id}
                              style={{
                                padding: "10px 0",
                                borderBottom:
                                  "1px solid rgba(56, 189, 248, 0.16)",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "7px",
                                }}
                              >
                                {canApplyPenalty && onResolveSpeedReview && activity.hasSpeedReview && activity.speedReviewId && (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
{activity.speedReview && (
      <div style={{
        flexBasis: "100%",
        color: "#ffe58a",
        fontSize: 11,
        lineHeight: 1.5
      }}>
        <strong>Alerta de velocidad VAR</strong>
        {activity.speedReview.reviewReason && (
          <div>
  {activity.speedReview.reviewReason === "BOTH"
    ? "Velocidad maxima y minima fuera de los limites"
    : activity.speedReview.reviewReason === "MIN_SPEED"
      ? "Velocidad inferior al minimo permitido"
      : activity.speedReview.reviewReason === "MAX_SPEED"
        ? "Velocidad superior al maximo permitido"
        : activity.speedReview.reviewReason}
</div>
        )}
        <div>
          Limite superior: {activity.speedReview.referenceSpeed ?? "-"} km/h
        </div>
        <div>
          Limite inferior: {activity.speedReview.referenceMinSpeed ?? "-"} km/h
        </div>
        <div>
          Tiempo permitido: {activity.speedReview.maximumMinutes} min
        </div>
        <div>
          Sobre el maximo: {(activity.speedReview.maxContinuousSeconds / 60).toFixed(1)} min
        </div>
        <div>
          Bajo el minimo: {((activity.speedReview.minContinuousSeconds ?? 0) / 60).toFixed(1)} min
        </div>
      </div>
    )}
    <button
      type="button"
      disabled={speedReviewBusy}
      onClick={(event) => {
        event.stopPropagation();
        void handleSpeedReview(activity.speedReviewId!, false);
      }}
      style={{
        background: "linear-gradient(#269c59, #146436)",
        color: "#fff", border: "1px solid #55c785",
        borderRadius: 6, padding: "5px 9px", fontSize: 11
      }}
    >
      Aceptar recorrido
    </button>
    <button
      type="button"
      disabled={speedReviewBusy}
      onClick={(event) => {
        event.stopPropagation();
        void handleSpeedReview(activity.speedReviewId!, true);
      }}
      style={{
        background: "linear-gradient(#d84545, #922323)",
        color: "#fff", border: "1px solid #ef7777",
        borderRadius: 6, padding: "5px 9px", fontSize: 11
      }}
    >
      Retirar recorrido
    </button>
  </div>
)}
{canApplyPenalty && activity.hasPendingVar && !!activity.pendingOverlapActivityIds?.length && (
                                  <input
                                    type="checkbox"
                                    checked={selectedPenaltyActivities.includes(activity.id)}
                                    onChange={() => togglePenaltyActivity(activity.id)}
                                    onClick={(event) => event.stopPropagation()}
                                    aria-label={"Seleccionar " + activity.name + " para penalización"}
                                    style={{
                                      width: "17px",
                                      height: "17px",
                                      margin: 0,
                                      cursor: "pointer",
                                      accentColor: "#ffcc00",
                                      flexShrink: 0,
                                    }}
                                  />
                                )}

                                <strong
                                  style={{
                                    color: "#fff",
                                    fontSize: "13px",
                                  }}
                                >
                                  {activity.name}
                                </strong>

                                {(activity.hasOverlap || activity.hasSpeedReview || activity.isPenalized) && (
                                  <button
                                    type="button"
                                    title={
                                      activity.isPenalized
                                        ? "Ver penalización aplicada"
                                        : activity.hasOverlap && activity.hasSpeedReview ? "Posible superposición y alerta de velocidad" : activity.hasSpeedReview ? "Actividad pendiente de revisión por velocidad" : "Actividad con posible superposición"
                                    }
                                    onClick={(event) => {
                                      event.stopPropagation();

                                      if (!activity.isPenalized || !activity.penalty) {
                                        return;
                                      }

                                      window.alert(
                                        "Regulación ViaRank · Rankings Deportivos\n\n" +
                                          "Penalización aplicada\n\n" +
                                          "Motivo: " + activity.penalty.reason + "\n" +
                                          "Actividad computada: 0,01 km\n" +
                                          "Aplicación: " +
                                          new Date(
                                            activity.penalty.appliedAt
                                          ).toLocaleString("es-AR")
                                      );
                                    }}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      width: "17px",
                                      height: "11px",
                                      padding: 0,
                                      borderRadius: "2px",
                                      background: "#ffff00",
                                      border: "1px solid #e1c900",
                                      color: "#282000",
                                      fontSize: "9px",
                                      lineHeight: 1,
                                      fontWeight: 900,
                                      flexShrink: 0,
                                      cursor:
                                        activity.isPenalized && activity.penalty
                                          ? "pointer"
                                          : "default",
                                    }}
                                  >
                                    {activity.isPenalized ? "?" : ""}
                                  </button>
                                )}
                              </div>

                              <div
                                style={{
                                  marginTop: "4px",
                                  color: "#9db6ce",
                                  fontSize: "12px",
                                }}
                              >
                                {new Date(activity.startDate).toLocaleString(
                                  "es-AR"
                                )}
                                {" · "}
                                {activity.distanceKm.toLocaleString("es-AR")} km
                                {" · "}
                                {Math.floor(activity.movingTime / 3600).toString().padStart(2, "0")}:{Math.floor((activity.movingTime % 3600) / 60).toString().padStart(2, "0")}:{Math.floor(activity.movingTime % 60).toString().padStart(2, "0")}
                                {" · "}
                                {activity.averageSpeed != null ? `${(activity.averageSpeed * 3.6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} km/h` : "Velocidad no disponible"}
                                {" · "}
                                {activity.source}
                              </div>
                            </div>
                          ))
                        )}

                        {canApplyPenalty &&
                          activityHistory.some((activity) => activity.hasPendingVar && !!activity.pendingOverlapActivityIds?.length) && (
                            <div
                              style={{
                                marginTop: "12px",
                                paddingTop: "12px",
                                borderTop: "1px solid rgba(56, 189, 248, 0.20)",
                              }}
                            >
                              <div
                                style={{
                                  color: "#9db6ce",
                                  fontSize: "11px",
                                  marginBottom: "8px",
                                }}
                              >
                                Seleccionadas: {selectedPenaltyActivities.length}
                              </div>

                              <button
                                type="button"
                                disabled={
                                  applyingPenalty ||
                                  selectedPenaltyActivities.length < 1
                                }
                                onClick={handleApplyPenalty}
                                style={{
                                  width: "100%",
                                  padding: "10px 12px",
                                  borderRadius: "9px",
                                  border: "1px solid #ff4d4d",
                                  background:
                                    selectedPenaltyActivities.length >= 1 &&
                                    !applyingPenalty
                                      ? "#a51f2b"
                                      : "#493039",
                                  color: "#fff",
                                  fontSize: "12px",
                                  fontWeight: 900,
                                  cursor:
                                    selectedPenaltyActivities.length >= 1 &&
                                    !applyingPenalty
                                      ? "pointer"
                                      : "not-allowed",
                                  opacity:
                                    selectedPenaltyActivities.length >= 1
                                      ? 1
                                      : 0.65,
                                }}
                              >
                                {applyingPenalty
                                  ? "APLICANDO PENALIZACIÓN..."
                                  : "APLICAR PENALIZACIÓN"}
                              </button>

                              {penaltyMessage && (
                                <div
                                  style={{
                                    marginTop: "8px",
                                    color: "#d7e7f5",
                                    fontSize: "11px",
                                    textAlign: "center",
                                  }}
                                >
                                  {penaltyMessage}
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
        ) : activeTab === "events" ? (
          <section>
            

            {eventsLoading ? (
              <div
                style={{
                  ...card,
                  padding: "18px",
                  textAlign: "center",
                  marginBottom: "12px",
                  color: "#9db6ce",
                }}
              >
                Cargando eventos...
              </div>
            ) : events.length === 0 ? (
              <div
                style={{
                  ...card,
                  padding: "18px",
                  textAlign: "center",
                  marginBottom: "12px",
                }}
              >
                <div style={{ color: "#ff8a00", fontSize: "26px", marginBottom: "8px" }}>
                  ●  ▣
                </div>
                <strong style={{ display: "block", fontSize: "15px" }}>
                  No hay próximos eventos
                </strong>
                <div style={{ color: "#8faac1", fontSize: "12px", marginTop: "5px" }}>
                  Cuando se programe una salida aparecerá aquí.
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "12px", marginBottom: "14px" }}>
                {selectedEvent ? (
  modoParticipante ? (
    <FichaSumarmeSalida
      event={selectedEvent}
      coverImage={sportCiclismo}
      weather={selectedEventWeather}      onBack={() => {
        setSelectedEvent(null);
        setModoParticipante(false);
        setShowEventForm(false);
      }}
    />
  ) : (
    <FichaInscripcionEvento
      event={selectedEvent}
      coverImage={sportCiclismo}
      onEdit={canCreateEvents ? () => startEditingEvent(selectedEvent) : undefined}
      onBack={() => {
        setSelectedEvent(null);
        setModoParticipante(false);
        setShowEventForm(false);
      }}
    />
  )
) : upcomingEvents.map((event) => (
                  <>










                  
<style>{`
@media (max-width: 600px) {
  .vr-evento-compacto {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 12px !important;
    min-width: 0 !important;
    overflow: hidden !important;
  }

  .vr-evento-foto-clima {
    display: flex !important;
    flex-direction: row !important;
    align-items: flex-start !important;
    width: 100% !important;
    gap: 12px !important;
  }

  .vr-evento-foto-clima > div {
    flex-shrink: 0;
  }

  .vr-evento-estado-info {
    display: grid !important;
    grid-template-columns: 34px minmax(0, 1fr) !important;
    gap: 10px !important;
    width: 100% !important;
    min-width: 0 !important;
  }

  .vr-evento-estado-info > div:nth-child(1) {
    grid-column: 1;
    grid-row: 1;
  }

  .vr-evento-estado-info > div:nth-child(2) {
    grid-column: 2;
    grid-row: 1;
  }

  .vr-evento-estado-info > div:nth-child(3) {
    grid-column: 1 / -1;
    grid-row: 2;
    min-width: 0 !important;
    width: 100%;
    overflow-wrap: anywhere;
  }
}
`}</style><style>{`
@media (max-width: 600px) {
  .vr-evento-compacto {
    padding: 9px !important;
    gap: 5px !important;
  }
  .vr-evento-foto-clima {
    display: flex !important;
    flex-direction: row !important;
    width: 100% !important;
    gap: 8px !important;
  }
  .vr-evento-foto-clima > div:first-child {
    width: 75px !important;
    height: 80px !important;
  }
  .vr-evento-foto-clima > div:nth-child(2) {
    width: 125px !important;
  }
  .vr-evento-estado-info {
    display: grid !important;
    grid-template-columns: 28px 115px minmax(0, 1fr) !important;
    gap: 5px !important;
    width: 100% !important;
  }
  .vr-evento-estado-info > div:nth-child(1) {
    grid-column: 1;
    grid-row: 1;
  }
  .vr-evento-estado-info > div:nth-child(2) {
    grid-column: 2;
    grid-row: 1;
  }
  .vr-evento-estado-info > div:nth-child(3) {
    grid-column: 3;
    grid-row: 1;
    min-width: 0 !important;
  }
  .vr-evento-datos-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 5px 9px !important;
  }
  .vr-evento-datos-compactos {
    margin-top: 0 !important;
    gap: 4px !important;
  }
}
`}</style><style>{`
@media (max-width: 600px) {
  .vr-evento-compacto {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 6px !important;
    padding: 9px !important;
  }

  .vr-evento-datos-superiores {
    grid-row: 1 !important;
    grid-column: 1 !important;
    margin-left: 215px !important;
    min-width: 0 !important;
    align-self: start !important;
  }

  .vr-evento-datos-superiores .vr-evento-datos-grid {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 4px !important;
    font-size: 11px !important;
  }

  .vr-evento-foto-clima {
    grid-row: 1 !important;
    grid-column: 1 !important;
    width: 205px !important;
    align-self: start !important;
  }

  .vr-evento-estado-info {
    grid-row: 2 !important;
    grid-column: 1 !important;
    margin-top: 0 !important;
  }
}
`}</style><div key={event.id} className="vr-evento-compacto" style={{
  background:"radial-gradient(ellipse at 95% 0%,#185887,#103a60 40%,#071b32)",
  border:"1px solid #148cff",
  borderRadius:16,
  padding:12,
  display:"grid",
  gap:10,
  minWidth:0,
  boxShadow:"0 0 18px rgba(20,140,255,.16)"
}}>
  <strong style={{
    color:"#ff981f",
    fontSize:19,
    fontWeight:900,
    overflowWrap:"anywhere"
  }}>
    {event.title}
  </strong>

  <div style={{
    display:"flex",
    flexWrap:"wrap",
    alignItems:"center",
    gap:"7px 18px",
    color:"#ffffff",
    fontSize:15,
    fontWeight:800
  }}>
    <span>📅 {new Date(event.eventDate.slice(0, 10) + "T12:00:00").toLocaleDateString("es-AR")}</span>
    <span>🕒 {event.departureTime} hs</span>
  </div>

  <div style={{display:"flex",justifyContent:"flex-start"}}>
    <EstadoEvento status={event.status} />
  </div>
<BotonesEvento
  canCreateEvents={canCreateEvents}
  publicationStatus={event.publicationStatus}
  onPublish={() => changeEventPublication(event)}
  onWhatsApp={() => {
    if (event.publicationStatus !== "PUBLISHED") return;
    const fecha = new Date(event.eventDate.slice(0, 10) + "T12:00:00").toLocaleDateString("es-AR");
    const mensaje = `🚴 ViaRank · ${group.name}\n${event.title}\n📅 ${fecha} · ${event.departureTime}\n📍 Encuentro: ${event.meetingPlace}${event.destination ? `\n🏁 Destino: ${event.destination}` : ""}\nAbrí ViaRank para consultar el evento y sumarte a la salida:\n${crearEnlaceInvitacion(event.id)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener,noreferrer");
  }}
  onDetails={() => { if (canCreateEvents) { setModoParticipante(false); startEditingEvent(event); } else { setModoParticipante(true); setSelectedEvent(event); setShowEventForm(false); } }}
  onDelete={() => deleteGroupEvent(event)}
/>
                  </div>
                  </>
                ))}
              </div>
            )}
            {canCreateEvents && !selectedEvent && (!showEventForm ? (
              <button
                onClick={startCreatingEvent}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "11px",
                  border: "1px solid #2584c5",
                  background: "#0f4774",
                  color: "#fff",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                + Crear evento
              </button>
            ) : editingEvent?.publicationStatus === "PUBLISHED" ? (
  <div style={{display:"grid",gap:12}}>
<EstadoEventoPublicado
    titulo={editingEvent.title}
    fecha={editingEvent.eventDate}
    hora={editingEvent.departureTime}
    destino={editingEvent.destination || ""}
    estado={eventStatus || "CONFIRMED"}
    guardando={savingEvent}
    error={eventValidation}
    onEstadoChange={setEventStatus}
    onGuardar={async () => {
      if (!editingEvent || savingEvent) return;
      try {
        setSavingEvent(true);
        setEventValidation("");
        const response = await fetch(
          `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(editingEvent.id)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}`,
            },
            body: JSON.stringify({ status: eventStatus || "CONFIRMED" }),
          }
        );
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "No se pudo guardar el estado.");
        setShowEventForm(false);
        setEditingEvent(null);
        await loadEvents();
      } catch (error) {
        setEventValidation(error instanceof Error ? error.message : "Error al guardar.");
      } finally {
        setSavingEvent(false);
      }
    }}
    onGuardarWhatsApp={async () => {
      if (!editingEvent || savingEvent) return;

      // Abrir la ventana durante el clic evita el bloqueo de ventanas emergentes.
      const whatsappWindow = window.open("about:blank", "_blank");

      try {
        setSavingEvent(true);
        setEventValidation("");

        const estadoSeleccionado = eventStatus || "CONFIRMED";

        const response = await fetch(
          `${apiUrl}/api/groups/${encodeURIComponent(group.id)}/events/${encodeURIComponent(editingEvent.id)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}`,
            },
            body: JSON.stringify({ status: estadoSeleccionado }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "No se pudo guardar el estado.");
        }

        const nombreEstado =
          estadoSeleccionado === "CONFIRMED" ? "CONFIRMADO" :
          estadoSeleccionado === "EVALUATING" ? "EN EVALUACIÓN" :
          "SUSPENDIDO";

        const simbolo =
          estadoSeleccionado === "CONFIRMED" ? "[CONFIRMADO]" :
          estadoSeleccionado === "EVALUATING" ? "[EN EVALUACION]" : "[SUSPENDIDO]";

        const fechaVisible = new Intl.DateTimeFormat("es-AR", {
          timeZone: "America/Argentina/Buenos_Aires",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(new Date(editingEvent.eventDate.slice(0, 10) + "T12:00:00"));

        const mensaje = [
          "ViaRank - Actualización de salida",
          "",
          `Grupo: ${group.name}`,
          `Evento: ${editingEvent.title}`,
          `Fecha: ${fechaVisible}`,
          `Hora: ${editingEvent.departureTime}`,
          `Destino: ${editingEvent.destination || "Sin destino"}`,
          "",
          `${simbolo} Estado: ${nombreEstado}`,
          "",
          `Abrí ViaRank para consultar el evento y sumarte a la salida:\n${crearEnlaceInvitacion(editingEvent.id)}`,
        ].join("\n");

        const url = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;

        if (whatsappWindow && !whatsappWindow.closed) {
          whatsappWindow.location.href = url;
        } else {
          window.open(url, "_blank", "noopener,noreferrer");
        }

        setShowEventForm(false);
        setEditingEvent(null);
        await loadEvents();
      } catch (error) {
        if (whatsappWindow && !whatsappWindow.closed) {
          whatsappWindow.close();
        }
        setEventValidation(
          error instanceof Error ? error.message : "Error al guardar."
        );
      } finally {
        setSavingEvent(false);
      }
    }}
    onCancelar={() => {
      setShowEventForm(false);
      setEditingEvent(null);
      setEventValidation("");
    }}
  />

  <div style={{
    display:"grid",
    gap:10,
    padding:14,
    border:"1px solid #2492d7",
    borderRadius:12,
    background:"linear-gradient(145deg,#0b3156,#09233e)"
  }}>
    <strong style={{color:"#8ce5ff"}}>
      Volver a difundir el evento
    </strong>

    <div style={{display:"flex",alignItems:"center",gap:8}}>
      <button type="button"
        disabled={savingEvent || compartiendoEvento}
        style={{
          flex:1,padding:12,borderRadius:8,
          background:"#12669c",color:"#fff",fontWeight:800
        }}
        onClick={()=>{
          if (!editingEvent) return;

          const estado = editingEvent.status || "CONFIRMED";

          if ((eventStatus || "CONFIRMED") !== estado) {
            window.alert("Guarda primero el nuevo estado del evento.");
            return;
          }

          const deportes = editingEvent.details?.sports?.length
            ? editingEvent.details.sports
            : group.sport && EVENT_SPORTS.some(s=>s===group.sport)
              ? [group.sport]
              : [];

          setFlyerEvento(""); setPasoDifusion(0);
          setRedesEvento({
            whatsapp:false,
            enlaceWhatsApp:crearEnlaceInvitacion(editingEvent.id),
            facebook:false,
            instagram:false,
            enlace:crearEnlaceInvitacion(editingEvent.id).split("?")[0],
            titulo:editingEvent.title,
            estado,
            datos:[
              ...(deportes.length ? [deportes.join(" / ")] : []),
              "Fecha: " + new Date(
                editingEvent.eventDate.slice(0,10) + "T12:00:00"
              ).toLocaleDateString("es-AR"),
              "Hora: " + editingEvent.departureTime,
              "Encuentro: " + editingEvent.meetingPlace,
              ...(editingEvent.destination
                ? ["Destino: " + editingEvent.destination] : []),
              ...((editingEvent.details?.returnDate || editingEvent.estimatedReturn)
  ? ["Regreso: " + [
      editingEvent.details?.returnDate?.slice(0,10).split("-").reverse().join("/"),
      editingEvent.estimatedReturn ? editingEvent.estimatedReturn + " hs." : ""
    ].filter(Boolean).join(" - ")]
  : [])
            ]
          });

          setShowEventForm(false);
          setEditingEvent(null);
        }}>
        Difundir evento
      </button>

      <button type="button"
        aria-label="Ayuda sobre volver a difundir"
        onClick={()=>window.alert(
          "Permite compartir nuevamente el evento existente, revisar su flyer y copiar su enlace sin duplicarlo ni modificar sus inscriptos."
        )}>
        ?
      </button>
    </div>

    <small style={{color:"#c9eaff"}}>
      Selecciona las redes donde deseas compartir el evento.
    </small>
  </div>
</div>
) : (<div className="viarank-event-form-luminous" style={{ ...card, padding: "12px", background: "radial-gradient(ellipse at 85% 0%,rgba(28,161,255,.20),transparent 45%),linear-gradient(145deg,#0b3156,#09233e)", border:"1px solid #2492d7", boxShadow:"0 8px 26px rgba(0,0,0,.25),inset 0 1px rgba(128,214,255,.20)" }}>
                <style>{`.vr-etiqueta-unificada {
  color: #c9eaff !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  font-family: Arial, sans-serif !important;
  letter-spacing: 0 !important;
}/* VIA RANK: ETIQUETAS UNIFICADAS */
.viarank-event-form-luminous label {
  font-size: 14px;
  font-weight: 700;
  color: #c9eaff;
}
.viarank-event-form-luminous label > span {
  font-weight: inherit;
}
.viarank-event-form-luminous input:focus, .viarank-event-form-luminous select:focus, .viarank-event-form-luminous textarea:focus {outline:2px solid #4cc9ff!important;outline-offset:1px} .viarank-event-form-luminous button {transition:filter .15s ease,box-shadow .15s ease} .viarank-event-form-luminous button:hover {filter:brightness(1.14);box-shadow:0 0 9px rgba(75,190,255,.2)} .viarank-event-form-luminous input[type=checkbox] {accent-color:#139af2} .viarank-event-form-luminous textarea {resize:vertical}
/* VIARANK_FORMULARIO_COMPACTO_V1 */

/* Etiquetas próximas a sus campos */
.viarank-event-form-luminous .vr-etiqueta-unificada {
  margin-bottom: 3px !important;
}

/* Menor separación entre controles consecutivos */
.viarank-event-form-luminous input:not([type="checkbox"]):not([type="radio"]),
.viarank-event-form-luminous select,
.viarank-event-form-luminous textarea {
  margin-top: 0 !important;
}

/* Compactar el bloque superior sin reducir controles */
.viarank-event-form-luminous div[style*="gap: 11px"],
.viarank-event-form-luminous div[style*="gap: 11"] {
  row-gap: 7px !important;
}

/* VIARANK_SELECTOR_HABITUAL_V1 */

/* Selector de salida habitual sin selección */
.viarank-event-form-luminous select:has(option[value=""]:checked) {
  background-color: #082b4c !important;
  color: #a9bfd2 !important;
  border-color: #315a79 !important;
  box-shadow: none !important;
}

/* Selector con una salida habitual elegida */
.viarank-event-form-luminous select:has(option:not([value=""]):checked) {
  background-color: #082b4c !important;
  color: #ffffff !important;
  border-color: #39a9ee !important;
  box-shadow: inset 0 0 3px rgba(110,210,255,.3) !important;
}

/* VIARANK_CAMPOS_OSCUROS_V1 */

/* Campos de escritura y selección */
.viarank-event-form-luminous input:not([type="checkbox"]):not([type="radio"]),
.viarank-event-form-luminous select,
.viarank-event-form-luminous textarea {
  background: #082b4c !important;
  background-color: #082b4c !important;
  color: #ffffff !important;
  border: 1px solid #2584c5 !important;
}

/* Textos orientativos */
.viarank-event-form-luminous input::placeholder,
.viarank-event-form-luminous textarea::placeholder {
  color: #a9bfd2 !important;
  opacity: 1 !important;
}

/* Calendario */
.viarank-event-form-luminous input[type="date"] {
  color-scheme: dark;
  color: #b9d0e3;
  font-size: 16px;
  font-weight: 400;
}

.viarank-event-form-luminous input[type="date"]::-webkit-datetime-edit {
  color: #b9d0e3;
  font-size: 16px;
  font-weight: 400;
}

/* Opciones desplegables */
.viarank-event-form-luminous select option {
  background: #082b4c;
  color: #ffffff;
}

/* VIARANK_FORMULARIO_COMPACTO_V2 */

/* Títulos próximos a sus campos */
.viarank-event-form-luminous .vr-etiqueta-unificada {
  margin-bottom: 4px !important;
  line-height: 1.25 !important;
}

/* Separación uniforme en los campos */
.viarank-event-form-luminous input:not([type="checkbox"]):not([type="radio"]),
.viarank-event-form-luminous select,
.viarank-event-form-luminous textarea {
  margin-top: 0 !important;
}

/* Mantener compactos los grupos de controles */
.viarank-event-form-luminous label {
  line-height: 1.25;
}

/* VIARANK_ALINEACION_EVENTOS_V1 */

/* Mantener los elementos dentro de sus recuadros */
.viarank-event-form-luminous,
.viarank-event-form-luminous * {
  box-sizing: border-box;
}

.viarank-event-form-luminous input:not([type="checkbox"]):not([type="radio"]),
.viarank-event-form-luminous select,
.viarank-event-form-luminous textarea {
  max-width: 100%;
  min-width: 0;
}

/* Permitir que las columnas se reduzcan en celulares */
.viarank-event-form-luminous div {
  min-width: 0;
}

/* Separación uniforme entre títulos y campos */
.viarank-event-form-luminous .vr-etiqueta-unificada {
  margin-bottom: 5px !important;
}

/* Conservar los signos de ayuda discretos */
.viarank-event-form-luminous button[aria-label^="Ayuda"] {
  flex-shrink: 0;
}

/* VIARANK_AYUDAS_DISCRETAS_V2 */
.viarank-event-form-luminous button[aria-label^="Ayuda"] {
  width: 16px !important;
  height: 16px !important;
  min-width: 16px !important;
  min-height: 16px !important;
  padding: 0 !important;
  margin-left: 5px !important;
  border-radius: 50% !important;
  border: 1px solid #63839a !important;
  background: #173b58 !important;
  color: #a6bdcd !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  line-height: 14px !important;
  box-shadow: none !important;
  vertical-align: middle !important;
  cursor: help !important;
}

.viarank-event-form-luminous button[aria-label^="Ayuda"]:hover {
  background: #214c70 !important;
  color: #d7e9f5 !important;
  box-shadow: none !important;
}`}</style>
                <div style={{marginBottom:12}}>
  <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:10,flexWrap:"wrap"}}>
  <strong style={{color:"#67caff",fontWeight:900,fontSize:21,textAlign:"center"}}>
    {editingEvent !== null ? "Editar evento" : "Crear evento nuevo"}
  </strong>
  {editingEvent !== null && (
    <button
      type="button"
      disabled={savingEvent}
      onClick={startCreatingEvent}
      style={{padding:"6px 10px",borderRadius:8,border:"1px solid #39b9f4",background:"#0b3156",color:"#ffffff",fontSize:12,fontWeight:800,cursor:"pointer"}}
    >
      + Crear evento
    </button>
  )}
</div>
</div>

                <div style={{ marginBottom:"14px",padding:14,border:"1px solid #2584c5",borderRadius:13,background:"linear-gradient(135deg,#0b3c68,#125b91 55%,#0b3356)",boxShadow:"inset 0 1px rgba(152,224,255,.25),0 4px 16px rgba(0,0,0,.14)" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "7px",
                    }}
                  >
                    <span className="vr-etiqueta-unificada" style={{ fontSize: "13px", fontWeight: 700, color: "#c9eaff" }}>
                      Elegir salida guardada
                    </span>
                    <button
                      type="button"
                      title="Recupera los datos de una salida habitual para crear un nuevo evento."
                      aria-label="Ayuda sobre salidas guardadas"
                      style={{
                        border: "1px solid #2584c5",
                        borderRadius: "50%",
                        background: "#123b60",
                        color: "#fff",
                        width: "22px",
                        height: "22px",
                        cursor: "help",
                      }}
                    >
                      ?
                    </button>
                  </div>
                  <select
                    defaultValue=""
                    disabled={templatesLoading || eventTemplates.length === 0}
                    onChange={(e) => {
                      const template = eventTemplates.find(
                        (item) => item.id === e.target.value
                      );

                      if (!template) return;

                      setEventTitle(template.title);
                      setMeetingPlace(template.meetingPlace || "");
                      setDestination(template.destination || "");
                      setDepartureTime(template.departureTime || "");
                      setEstimatedReturn(template.estimatedReturn || "");
                      setPlannedSpeed(template.plannedSpeed || "");
                      setEventRules(template.rules || "");
                    }}
                    style={{ ...eventInputStyle, width: "100%" }}
                  >
                    <option value="">
                      {templatesLoading
                        ? "Cargando salidas..."
                        : eventTemplates.length === 0
                          ? "Todavía no hay salidas guardadas"
                          : "Seleccionar salida habitual"}
                    </option>
                    {eventTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.title}
                      </option>
                    ))}
                  </select>
                </div>

                
                <div style={{ display:"grid",gap:"11px",padding:14,border:"1px solid #2584c5",borderRadius:13,background:"linear-gradient(135deg,#0b3c68,#125b91 55%,#0b3356)",boxShadow:"inset 0 1px rgba(152,224,255,.25),0 4px 16px rgba(0,0,0,.14)" }}>
                  <div className="vr-etiqueta-unificada" style={{ color: "#c9eaff", fontSize: "13px", fontWeight: 700, marginBottom:3 }}>Título de la salida <span style={{color:"#ff6464"}}>*</span> <button type="button" title="Elegí un nombre claro para identificar el evento." aria-label="Ayuda: Título de la salida *" onClick={() => window.alert("Elegí un nombre claro para identificar el evento.")} style={{marginLeft:"6px",width:"20px",height:"20px",borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:"12px",fontWeight:800,cursor:"pointer"}}>?</button></div>
                  <input
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="Título de la salida"
                    style={eventInputStyle}
                  />
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "9px",
                    }}
                  >
                    <div>
                      <div className="vr-etiqueta-unificada" style={{ color: "#c9eaff", fontSize: "13px", fontWeight: 700, marginBottom:3 }}>Fecha de salida <span style={{color:"#ff6464"}}>*</span> <button type="button" title="Día en que se realizará la salida." aria-label="Ayuda: Fecha de salida *" onClick={() => window.alert("Día en que se realizará la salida.")} style={{marginLeft:"6px",width:"20px",height:"20px",borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:"12px",fontWeight:800,cursor:"pointer"}}>?</button></div>
                      <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      style={eventInputStyle}
                    />
                    </div>
                    <div>
                      <div className="vr-etiqueta-unificada" style={{ color: "#c9eaff", fontSize: "13px", fontWeight: 700, marginBottom:3 }}>Hora de salida <span style={{color:"#ff6464"}}>*</span> <button type="button" title="Horario previsto para comenzar la actividad." aria-label="Ayuda: Hora de salida *" onClick={() => window.alert("Horario previsto para comenzar la actividad.")} style={{marginLeft:"6px",width:"20px",height:"20px",borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:"12px",fontWeight:800,cursor:"pointer"}}>?</button></div>
                      <EventTimeSelect value={departureTime} onChange={setDepartureTime} />
                    </div>
                  </div>

                  <div className="vr-etiqueta-unificada" style={{ color: "#c9eaff", fontSize: "13px", fontWeight: 700, marginBottom:3 }}>Lugar de encuentro <span style={{color:"#ff6464"}}>*</span> <button type="button" title="Indicá dónde deben reunirse los participantes." aria-label="Ayuda: Lugar de encuentro *" onClick={() => window.alert("Indicá dónde deben reunirse los participantes.")} style={{marginLeft:"6px",width:"20px",height:"20px",borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:"12px",fontWeight:800,cursor:"pointer"}}>?</button></div>

                  <input
                    value={meetingPlace}
                    onChange={(e) => setMeetingPlace(e.target.value)}
                    placeholder="Lugar de encuentro"
                    style={eventInputStyle}
                  />

                  {/* VIARANK_PRONOSTICO_ESPACIO_V1 */}
<div style={{display:"grid",gap:4,marginTop:7}}>
<div className="vr-etiqueta-unificada" style={{color:"#c9eaff",fontSize:13,fontWeight:700,marginBottom:3}}>Pronóstico para la salida</div>
<div style={{background:"linear-gradient(135deg,#0c385e,#104c78)",border:"1px solid #39a9ee",borderRadius:13,padding:14,display:"grid",gap:7}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:8}}>
                      <span title="Según ubicación del organizador" style={{fontSize:10,color:"#a9c5d9"}}>Ubicación del organizador ⓘ</span>
                    </div>
                    {eventWeatherLoading ? <span style={{fontSize:12,color:"#b9d0e3"}}>Consultando pronóstico...</span> : eventWeather ? (
                      <div style={{display:"flex",alignItems:"center",gap:10,justifyContent:"space-between"}}>
                        <EventWeatherIcon weatherCode={eventWeather.weatherCode} size={52}/>
                        <strong style={{fontSize:21,color:"#fff",whiteSpace:"nowrap"}}>{Math.round(eventWeather.temperature)} °C</strong>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"2px 12px",fontSize:11,color:"#d5e8f5",flex:1,minWidth:0}}>
                          <span>Lluvia: {eventWeather.precipitationProbability} %</span>
                          <span>Viento: {eventWeather.windSpeed} km/h</span>
                          <span>Precip.: {eventWeather.precipitation} mm</span>
                          <span>Ráfagas: {eventWeather.windGusts} km/h</span>
                        </div>
                      </div>
                    ) : <span style={{fontSize:12,color:"#b9d0e3"}}>{eventWeatherMessage || "Seleccioná fecha y hora para consultar el pronóstico."}</span>}
                  </div>
                  </div>
                  {/* VIARANK_BLOQUES_SUPERIORES_V2 */}

<div className="vr-etiqueta-unificada" style={{ color: "#c9eaff", fontSize: "13px", fontWeight: 700, marginTop:6, marginBottom:1 }}>Destino <span style={{color:"#ff6464"}}>*</span> <button type="button" title="Lugar al que se dirige el grupo." aria-label="Ayuda: Destino" onClick={() => window.alert("Lugar al que se dirige el grupo.")} style={{marginLeft:"6px",width:"20px",height:"20px",borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:"12px",fontWeight:800,cursor:"pointer"}}>?</button></div>

                  <input
                    value={destination}
                    maxLength={30}
                    onChange={(e) => setDestination(e.target.value.slice(0,30))}
                    placeholder="Destino"
                    style={eventInputStyle}
                  />
                  <div style={{
                    textAlign:"right",
                    color:"#a5dfff",
                    fontSize:11,
                    fontWeight:700
                  }}>
                    {destination.length}/30
                  </div>

                  <div>
                    <div className="vr-etiqueta-unificada" style={{color:"#c9eaff",fontSize:13,fontWeight:700,marginBottom:3}}>Regreso estimado</div>

                    <div style={{display:"grid",gap:7,minWidth:0}}>
  <label style={{fontSize:12,color:"#c9eaff"}}>
    Fecha de regreso (opcional)
    <input
      type="date"
      min={eventDate || undefined}
      value={eventReturnDate}
      onChange={e=>setEventReturnDate(e.target.value)}
      style={{...eventInputStyle,width:"100%",minWidth:0}}
    />
  </label>
  <label style={{fontSize:12,color:"#c9eaff"}}>
    Hora de regreso (opcional)
  </label>
  <EventTimeSelect value={estimatedReturn} onChange={setEstimatedReturn} />
</div>
                  </div>

                  


                  {/* VIARANK_EVENTOS_FORMULARIO_V2 */}
                  <section style={{display:"grid",gap:12,padding:10,border:"1px solid #2584c5",borderRadius:13,background:"linear-gradient(135deg,#0b3c68,#125b91 55%,#0b3356)",boxShadow:"inset 0 1px rgba(152,224,255,.25),0 4px 16px rgba(0,0,0,.14)"}}>
                    <div style={{display:"grid",gap:10,minWidth:0}}>
                      <strong style={{color:"#67caff",fontSize:13}}>Deportes del evento <span style={{color:"#ff6464"}}>*</span></strong>
                      <div style={{display:"flex",flexWrap:"wrap",gap:9}}>
                        {EVENT_SPORTS.map(sport => (
                          <label key={sport} style={{display:"flex",alignItems:"center",gap:5,color:"#fff",fontSize:12}}>
                            <input type="checkbox" checked={eventSports.includes(sport)}
                              onChange={e => { setEventSports(current =>
                                e.target.checked ? [...current, sport] : current.filter(s => s !== sport)
                              ); if (!editandoEquipamiento) {
                                const nuevosDeportes = e.target.checked
                                  ? [...eventSports, sport]
                                  : eventSports.filter(s => s !== sport);
                                setEventEquipmentText(obtenerEquipamientoDeportes(nuevosDeportes));
                              } }} />
                            {sport}
                          </label>
                        ))}
                      </div>
                      {(eventSports.includes("Triatlón") ? ["Natación","Ciclismo","Carrera",...eventSports.filter(s => s !== "Triatlón" && !["Natación","Ciclismo","Carrera"].includes(s))] : eventSports).map(sport => (
                        <div key={sport} style={{display:"grid",gap:8,padding:10,border:"1px solid #247fb7",borderRadius:9}}>
                          <strong style={{color:"#ffad43",fontSize:14}}>{sport}</strong>
                          {(EVENT_SPORT_FIELDS[sport] || []).map(field => (
                            <label key={field.key} style={{display:"grid",gap:5,color:"#cde8f8",fontSize:12}}>
                              {field.label}
                              <select
                                value={eventSportDetails[sport]?.[field.key] || ""}
                                onChange={e => setEventSportDetails(current => ({
                                  ...current,
                                  [sport]: {...current[sport], [field.key]: e.target.value}
                                }))}
                                style={eventInputStyle}
                              >
                                <option value="">Sin especificar</option>
                                {field.options.map(option => <option key={option}>{option}</option>)}
                              </select>
                            </label>
                          ))}
                        </div>
                      ))}
                    </div>
                    {eventSports.includes("Ciclismo") && (<>
                    <strong style={{fontSize:16,color:"#fff"}}>Recorrido y características</strong>
                    <label style={{fontSize:12,color:"#b9d0e3"}}>Descripción del recorrido
                      <textarea rows={3} value={eventRouteDescription} onChange={e=>setEventRouteDescription(e.target.value)} placeholder="Detalles de la ruta" style={{...eventInputStyle,width:"100%",marginTop:5}} />
                    </label>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
                      <label style={{fontSize:12,color:"#b9d0e3"}}>Distancia aproximada (km)
                        <input type="number" min="0" value={eventDistance} onChange={e=>setEventDistance(e.target.value)} style={{...eventInputStyle,width:"100%",marginTop:5}} />
                      </label>
                      <label style={{fontSize:12,color:"#b9d0e3",display:"flex",flexDirection:"column",justifyContent:"flex-end"}}>Desnivel (m)
                        <input type="number" min="0" value={eventElevation} onChange={e=>setEventElevation(e.target.value)} style={{...eventInputStyle,width:"100%",marginTop:5}} />
                      </label>
                    </div>
                    
                    <strong style={{fontSize:13,color:"#fff"}}>Tipos de bicicleta admitidos (solo para ciclismo)</strong>
                    <div style={{display:"flex",flexWrap:"wrap",gap:9}}>
                      {["Todas","Ruta","Gravel","MTB","Plegable","Eléctrica"].map(tipo=><label key={tipo} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:"#d5e8f5"}}><input type="checkbox" checked={eventBicycleTypes.includes(tipo)} onChange={e=>setEventBicycleTypes(actual=>tipo==="Todas"?(e.target.checked?["Todas"]:[]):(e.target.checked?[...actual.filter(x=>x!=="Todas"),tipo]:actual.filter(x=>x!==tipo)))}/>{tipo}</label>)}
                    </div>
                    </>)}
                  </section>
                  <section style={{display:"grid",gap:11,padding:14,border:"1px solid #2584c5",borderRadius:13,background:"linear-gradient(135deg,#0c385e,#104c78)",boxShadow:"inset 0 1px rgba(152,224,255,.2)"}}>
                    <strong style={{fontSize:16,color:"#fff"}}>Alimentación</strong>
                    <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
                      {["Desayuno","Almuerzo","Merienda","Cena"].map(comida=><label key={comida} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:"#d5e8f5"}}><input type="checkbox" checked={eventFood.includes(comida)} onChange={e=>setEventFood(actual=>e.target.checked?[...actual,comida]:actual.filter(x=>x!==comida))}/>{comida}</label>)}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>{eventFood.map(comida=><label key={comida} style={{fontSize:12,color:"#b9d0e3"}}>{comida} · horario<EventTimeSelect value={eventFoodTimes[comida]??""} onChange={hora=>setEventFoodTimes(actual=>({...actual,[comida]:hora}))}/></label>)}</div>
                    <div style={{display:"grid",gap:9}}>
  <strong style={{fontSize:13,color:"#d8efff"}}>Indicaciones sobre la vianda</strong>
  {([
    ["RECOMMENDED","Se recomienda llevar vianda"],
    ["NOT_PLANNED","En esta salida no está previsto llevar vianda"],
    ["OPTIONAL","Quien lo desee puede llevar vianda"]
  ] as const).map(([valor,texto])=>(
    <label key={valor} style={{display:"flex",alignItems:"center",gap:9,fontSize:12,color:"#d5e8f5",cursor:"pointer"}}>
      <input
        type="radio"
        name="viarank-vianda"
        checked={eventBringFoodOption===valor}
        onChange={()=>setEventBringFoodOption(valor)}
      />
      {texto}
    </label>
  ))}
</div>
                    <label style={{display:"grid",gap:5,fontSize:12,color:"#c9eaff"}}>
  Informacion adicional sobre alimentaci&oacute;n (opcional)
  <textarea
    rows={2}
    maxLength={3000}
    value={eventFoodNotes}
    onChange={e=>setEventFoodNotes(e.target.value)}
    style={{...eventInputStyle,width:"100%",resize:"vertical"}}
  />
</label>
<small style={{color:"#9fc6e4"}}>ViaBreak va a estar disponible pronto y te va a solucionar un gran problema.</small>
                  </section>
                  <section style={{display:"grid",gap:10,padding:14,border:"1px solid #2584c5",borderRadius:13,background:"linear-gradient(135deg,#0c385e,#104c78)",boxShadow:"inset 0 1px rgba(152,224,255,.2)"}}>
                    <strong style={{fontSize:16,color:"#fff"}}>Estado del evento <span style={{color:"#ff6464"}}>*</span></strong>
                    <div style={{display:"flex",alignItems:"center",gap:15}}>
                      <div style={{display:"grid",gap:7,padding:9,borderRadius:14,background:"#071d31"}}>
                        {([ ["CONFIRMED","#22c55e"], ["EVALUATING","#eab308"], ["SUSPENDED","#ef4444"] ] as const).map(([estado,color])=><span key={estado} style={{width:13,height:13,borderRadius:"50%",background:color,opacity:eventStatus===estado?1:0.2,boxShadow:eventStatus===estado?`0 0 12px ${color}`:"none"}}/>)}
                      </div>
                      <select value={eventStatus} onChange={e=>setEventStatus(e.target.value as typeof eventStatus)} style={{...eventInputStyle,flex:1}}><option value="">Elegir estado...</option><option value="CONFIRMED">Confirmado</option><option value="EVALUATING">En evaluación</option><option value="SUSPENDED">Suspendido</option></select>
                    </div>
                    <small style={{color:"#a9c5d9"}}>El estado se guardará al crear el evento.</small>
                  </section>
                  <section style={{display:"grid",gap:9,padding:12,border:"1px solid #2584c5",borderRadius:11,background:"linear-gradient(135deg,#0b3b63,#10517e)",boxShadow:"inset 0 1px rgba(152,224,255,.25)"}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}>
    <strong style={{fontSize:13,color:"#fff"}}>
      Equipamiento {eventSports.length ? `para ${eventSports.join(", ")}` : "del evento"}
    </strong>
    <div style={{display:"flex",alignItems:"center",gap:7}}>
      <button type="button"
        onClick={() => setEditandoEquipamiento(true)}
        style={{border:"1px solid #39a9ee",borderRadius:7,background:"#125486",color:"#fff",padding:"5px 8px",fontSize:12,cursor:"pointer"}}>
        ✏️ Editar
      </button>
      <button type="button"
        title="Ayuda sobre equipamiento"
        aria-label="Ayuda sobre equipamiento"
        onClick={() => window.alert("ViaRank propone automáticamente el equipamiento recomendado para los deportes seleccionados.\n\nCon ✏️ Editar, el administrador puede agregar, modificar o quitar elementos.\n\nEl equipamiento se guarda con cada evento.")}
        style={{width:21,height:21,borderRadius:"50%",border:"1px solid #4baef2",background:"#125486",color:"#fff",fontSize:12,fontWeight:800,cursor:"pointer"}}>
        ?
      </button>
    </div>
  </div>
  <small style={{color:"#b8e5ff"}}>
    Recomendaciones orientativas. El organizador determina el equipamiento de su salida.
  </small>
  <textarea
    rows={4}
    readOnly={!editandoEquipamiento}
    value={eventEquipmentText}
    onChange={e => setEventEquipmentText(e.target.value)}
    style={{...eventInputStyle,width:"100%",resize:"vertical"}}
  />
</section>
                  <section style={{display:"grid",gap:7,padding:12,border:"1px solid #2584c5",borderRadius:11,background:"linear-gradient(135deg,#0c385e,#104c78)"}}>
                    <strong style={{fontSize:13,color:"#fff"}}>Deslinde de responsabilidad</strong>
<small style={{color:"#b8e5ff",lineHeight:1.5}}>
  El deslinde de responsabilidad debe ser establecido por el organizador
  de cada evento, considerando el deporte, las características de la
  actividad, sus riesgos y la normativa aplicable. ViaRank proporciona
  únicamente el espacio para incorporarlo y no establece ni valida su contenido.
</small>
                    <textarea rows={3} value={eventDisclaimer} onChange={e=>setEventDisclaimer(e.target.value)} style={eventInputStyle}/>
                    
                  </section>
                  {/* VIARANK_ORIENTACIONES_APROBADAS */}
<section style={{
  display:"grid",
  gap:7,
  padding:12,
  border:"1px solid #2584c5",
  borderRadius:11,
  background:"linear-gradient(135deg,#0c385e,#104c78)"
}}>
  <strong style={{fontSize:13,color:"#fff"}}>
    Observaciones
  </strong>
  <small style={{color:"#b8e5ff",lineHeight:1.5}}>
    Agrega informacion adicional sobre el evento, alojamiento, reservas u otras indicaciones.
  </small>
<textarea
                    value={eventRules}
                    onChange={(e) => setEventRules(e.target.value)}
                    placeholder="Observaciones (opcional)"
                    rows={4}
                    style={{
                      ...eventInputStyle,
                      resize: "vertical",
                    }}
                  />
</section>

<style>{`
  .viarank-event-3d {

    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-align: center !important;

    border-radius: 12px !important;
    box-sizing: border-box !important;
    font-size: 14px !important;

    font-weight: 900 !important;
    text-shadow: 0 1px 2px rgba(0,0,0,.5);
    box-shadow: inset 0 2px 2px rgba(255,255,255,.3),
                inset 0 -4px 5px rgba(0,0,0,.25),
                0 5px 0 rgba(0,0,0,.3),
                0 9px 16px rgba(0,0,0,.25);
    transition: transform .12s, box-shadow .12s, filter .12s;
  
    height: 36px !important;
    min-height: 36px !important;
    padding: 1px 8px !important;
    line-height: 1.05 !important;
    box-sizing: border-box !important;
}
  .viarank-event-3d:hover:not(:disabled) {
    filter: brightness(1.13);
  }
  .viarank-event-3d:active:not(:disabled) {
    transform: translateY(4px);
    box-shadow: inset 0 2px 5px rgba(0,0,0,.3),
                0 1px 0 rgba(0,0,0,.3);
  }
  .viarank-event-3d:disabled {
    cursor: not-allowed;
  }
`}</style>
                  <style>{`
  .vr-boton-evento {
    width: 100% !important;

    box-sizing: border-box;
    display: flex !important;
    align-items: center;
    justify-content: center;

    border-radius: 13px !important;
    font-size: 13px !important;
    font-weight: 900 !important;

    text-align: center;
    color: #fff !important;
    text-shadow: 0 2px 2px rgba(0,0,0,.55);
    box-shadow:
      inset 0 3px 2px rgba(255,255,255,.45),
      inset 0 -6px 7px rgba(0,0,0,.35),
      0 5px 0 rgba(0,0,0,.5),
      0 9px 16px rgba(0,0,0,.35) !important;
    transition: transform .12s, filter .12s, box-shadow .12s;
  
    height: 36px !important;
    min-height: 36px !important;
    padding: 1px 8px !important;
    line-height: 1.05 !important;
    box-sizing: border-box !important;
}
  .vr-boton-evento:hover:not(:disabled) {
    filter: brightness(1.15);
  }
  .vr-boton-evento:active:not(:disabled) {
    transform: translateY(4px);
    box-shadow: inset 0 3px 5px rgba(0,0,0,.3),0 1px 0 rgba(0,0,0,.4) !important;
  }
  .vr-fila-boton {
    display: grid;
    grid-template-columns: minmax(0,1fr) 28px;
    gap: 8px;
    align-items: center;
  }
  .vr-ayuda-boton {
    width: 27px;
    height: 27px;
    border-radius: 50%;
    border: none;
    background: transparent;
    color: #ff981f;
    font-weight: 400;
    font-size: 19px;
    cursor: help;
    box-shadow: none;
  }
`}</style>
<div style={{
  display:"grid",
  gap:3,
  padding:"10px 0 5px",
  background:"radial-gradient(ellipse at 50% 42%,rgba(12,139,212,.30) 0%,rgba(6,86,145,.15) 45%,transparent 82%)"
}}>
  {eventValidation && (
    <div role="alert" style={{
      background:"#f97316",border:"1px solid #ffb347",
      borderRadius:8,padding:7,color:"#ffffff",fontSize:13,fontWeight:600,lineHeight:1.4
    }}>{eventValidation}</div>
  )}

  <div style={{fontSize:12,color:"#c9eaff",marginBottom:8}}><span style={{color:"#ff6464",fontWeight:700}}>*</span> Campos obligatorios</div>
  {([
    {
      label:"Guardar como borrador",
      checked:guardarBorradorNuevo,
      change:(v:boolean)=>{
        setGuardarBorradorNuevo(v);
        if(v) {
          setPublicarViaRankNuevo(false);
          setPublicarWhatsAppNuevo(false);
          setPublicarFacebookNuevo(false);
          setPublicarInstagramNuevo(false);
        } else {
          setPublicarViaRankNuevo(true);
        }
      },
      help:"Guarda el evento sin publicarlo. Los atletas no lo ven."
    },
    {
      label:"Generar plantilla de evento habitual",
      checked:generarPlantillaNueva,
      change:setGenerarPlantillaNueva,
      help:"Crea una plantilla reutilizable sin modificar eventos anteriores."
    },
    {
      label:"Publicar en ViaRank",
      checked:publicarViaRankNuevo,
      change:(v:boolean)=>{
        setPublicarViaRankNuevo(v);
        if(v) setGuardarBorradorNuevo(false);
        else {
          setPublicarWhatsAppNuevo(false);
          setPublicarFacebookNuevo(false);
          setPublicarInstagramNuevo(false);
        }
      },
      help:"Publica el evento dentro del grupo en ViaRank."
    },
    {
      label:"Publicar en WhatsApp",
      checked:publicarWhatsAppNuevo,
      change:(v:boolean)=>{
        setPublicarWhatsAppNuevo(v);
        if(v) {
          setPublicarViaRankNuevo(true);
          setGuardarBorradorNuevo(false);
        }
      },
      help:"Prepara el mensaje para compartir el evento por WhatsApp."
    },
    {
      label:"Publicar en Facebook",
      checked:publicarFacebookNuevo,
      change:(v:boolean)=>{
        setPublicarFacebookNuevo(v);
        if(v) {
          setPublicarViaRankNuevo(true);
          setGuardarBorradorNuevo(false);
        }
      },
      help:"Prepara el contenido para compartir el evento en Facebook."
    },
    {
      label:"Publicar en Instagram",
      checked:publicarInstagramNuevo,
      change:(v:boolean)=>{
        setPublicarInstagramNuevo(v);
        if(v) {
          setPublicarViaRankNuevo(true);
          setGuardarBorradorNuevo(false);
        }
      },
      help:"Prepara el contenido para compartir el evento en Instagram."
    }
  ] as const).map((opcion, indice)=>(
    <div key={opcion.label} onClick={()=>opcion.change(!opcion.checked)} style={{
          cursor:"pointer",
          touchAction:"manipulation",
      display:"flex",
      alignItems:"center",
      gap:8,
      minHeight:40,
      padding:"1px 3px",
      borderBottom:"1px solid rgba(69,195,255,.42)",
      background:indice%2===0
        ? "linear-gradient(90deg,rgba(20,120,180,.17),rgba(8,45,83,.04))"
        : "linear-gradient(90deg,rgba(8,51,91,.12),transparent)",
      boxShadow:"inset 0 1px 0 rgba(105,211,255,.04)"
    }}>
      <span style={{
        width:21,
        height:21,
        flexShrink:0,
        display:"flex",
        alignItems:"center",
        justifyContent:"center",
        border:"2px solid #f4fbff",
        borderRadius:5,
        background:opcion.checked
          ? "linear-gradient(145deg,#19caff,#086cbb)"
          : "linear-gradient(145deg,#092b48,#04172b)",
        boxShadow:opcion.checked
          ? "0 0 9px rgba(35,200,255,.5),inset 0 1px 2px rgba(255,255,255,.3)"
          : "inset 0 2px 4px rgba(0,0,0,.55)"
      }}>
        {opcion.checked && <span style={{color:"#fff",fontSize:16,fontWeight:900}}>✓</span>}
      </span>
      <input
        type="checkbox"
        checked={opcion.checked}
        onClick={e=>e.stopPropagation()}
        onChange={e=>opcion.change(e.target.checked)}
        aria-label={opcion.label}
        style={{
          position:"absolute",
          opacity:0,
          width:1,
          height:1
        }}
      />
      <span style={{
        flex:1,
        color:"#ffffff",
        fontSize:13,
        fontWeight:750,
        lineHeight:1.2,
        textShadow:"0 1px 2px rgba(0,0,0,.55)"
      }}>{opcion.label}</span>
      <button type="button"
        aria-label={"Ayuda: "+opcion.label}
        onClick={e=>{e.stopPropagation();window.alert(opcion.help);}}
        style={{
          flexShrink:0,
          width:25,height:25,
          borderRadius:"50%",
          border:"1px solid #34d5ff",
          background:"radial-gradient(circle at 35% 25%,#176d9d,#07395e)",
          color:"#83eaff",
          fontSize:17,
          fontWeight:900,
          cursor:"pointer",
          boxShadow:"0 0 8px rgba(29,189,255,.35),inset 0 1px 2px rgba(255,255,255,.15)"
        }}>?</button>
    </div>
  ))}

  <button
    className="viarank-event-3d vr-boton-evento"
    type="button"
    disabled={savingEvent || templatesLoading}
    onClick={async ()=>{
      if(!guardarBorradorNuevo && !publicarViaRankNuevo && !generarPlantillaNueva) {
        setEventValidation("Seleccioná una opción para guardar o publicar.");
        return;
      }
      if(generarPlantillaNueva) {
        await saveEventTemplate();
      }
      await saveEventWithPublication(
        guardarBorradorNuevo
          ? "DRAFT"
          : publicarWhatsAppNuevo ? "WHATSAPP" : "PUBLISHED"
      );
    }}
    style={{
      marginTop:15,
      padding:"12px 10px",
      borderRadius:10,
      border:"1px solid #68dcff",
      background:"linear-gradient(180deg,#29c5ec 0%,#087ba9 48%,#034c7b 100%)",
      color:"white",
      fontWeight:900,
      fontSize:14,
      textShadow:"0 2px 2px rgba(0,0,0,.7)",
      boxShadow:"inset 0 2px 3px rgba(255,255,255,.55),0 5px 8px rgba(0,0,0,.4),0 0 12px rgba(18,179,255,.22)"
    }}
  >
    {savingEvent || templatesLoading
      ? "Guardando..."
      : guardarBorradorNuevo
        ? "GUARDAR BORRADOR"
        : "PUBLICAR Y GUARDAR"}
  </button>
                    <button className="viarank-event-3d vr-boton-evento" type="button" disabled={savingEvent} onClick={() => { setEventValidation(""); setEventMessage(""); setShowEventForm(false); setEditingEvent(null); }} style={{ padding: "6.5px 10px", borderRadius: 8, border: "1px solid #315a79", background:"linear-gradient(180deg,#315a79,#0b2944)",color:"#ffffff",fontWeight:800 }}>Cancelar</button>
                  </div>
                </div>
              </div>
            ))}
            {redesEvento && activeTab === "events" && (
  <div style={{
    display:"grid",
    gap:10,
    padding:12,
    marginTop:10,
    border:"1px solid #2584c5",
    borderRadius:10,
    background:"#0b2944"
  }}>
    <strong style={{color:"#fff"}}>
      Compartir: {redesEvento.titulo}
    </strong>

    <div style={{display:"flex",gap:8,alignItems:"center"}}>
  <button type="button"
    disabled={compartiendoEvento}
    style={{flex:1,minHeight:36,padding:"7px 10px",borderRadius:8,border:"1px solid #79ddff",background:"linear-gradient(180deg,#249de9,#0753a0)",boxShadow:"inset 0 1px 2px #ffffff55,0 2px 5px #0005",color:"#fff",fontSize:13,fontWeight:800}}
    onClick={async ()=>{
      setCompartiendoEvento(true);
      setFlyerEvento(""); setPasoDifusion(0);
      try {
        const { generarFlyerEvento } = await import("../generarFlyerEvento");
        const imagen = await generarFlyerEvento({
          grupo: group.name,
          logoGrupo: group.imageUrl,
          titulo: redesEvento.titulo,
          estado: redesEvento.estado,
          datos: redesEvento.datos
        });
        setFlyerEvento(imagen);
      } catch {
        window.alert("No se pudo generar el flyer.");
      } finally {
        setCompartiendoEvento(false);
      }
    }}>
    {compartiendoEvento ? "Preparando..." : "Ver flyer"}
  </button>
  <button type="button"
    aria-label="Ayuda sobre vista previa"
    onClick={()=>window.alert("Permite revisar el JPG real antes de compartirlo.")}>
    ?
  </button>
</div>

{flyerEvento && (
  <img src={flyerEvento} alt="Vista previa del flyer"
    style={{width:"100%",maxWidth:540,margin:"auto",borderRadius:8}} />
)}

{[
  {clave:"whatsapp",nombre:"WhatsApp",ayuda:"Selecciona los contactos o grupos y envia el mensaje."},
  {clave:"facebook",nombre:"Facebook - Feed",ayuda:"Selecciona Facebook y publica en el Feed. Revisa que aparezca el enlace."},
  {clave:"instagram",nombre:"Instagram - Historias",ayuda:"Selecciona Historias. Agrega el sticker Enlace, pega el enlace copiado y comparte."}
].map(red=>(
  <div key={red.clave} style={{display:"flex",alignItems:"center",gap:8}}>
    <label style={{flex:1,display:"flex",alignItems:"center",gap:8,color:"#fff",fontSize:14}}>
      <input type="checkbox"
        disabled={compartiendoEvento}
        checked={Boolean(redesEvento[red.clave as "whatsapp"|"facebook"|"instagram"])}
        onChange={e=>{
          setPasoDifusion(0);
          setRedesEvento({...redesEvento,[red.clave]:e.target.checked});
        }}
      />
      {red.nombre}
    </label>
    <button type="button" aria-label={"Ayuda "+red.nombre}
      onClick={()=>window.alert(red.ayuda)}>?</button>
  </div>
))}

{(()=>{
  const pendientes = [
    ...(redesEvento.whatsapp ? ["WhatsApp"] : []),
    ...(redesEvento.facebook ? ["Facebook"] : []),
    ...(redesEvento.instagram ? ["Instagram"] : [])
  ];
  const red = pendientes[pasoDifusion];

  return (
    <>
      <button type="button"
        disabled={compartiendoEvento || !red}
        style={{
          minHeight:40,padding:"7px 10px",borderRadius:9,
          border:"1px solid #70ffad",
          background:"linear-gradient(180deg,#26b969,#08753b)",
          boxShadow:"inset 0 1px 3px #ffffff66,0 3px 6px #0005",
          color:"#fff",fontWeight:900,fontSize:14
        }}
        onClick={async ()=>{
          if (!red) return;
          setCompartiendoEvento(true);
          try {
            if (red === "WhatsApp") {
              const mensaje = [
                "ViaRank - " + group.name,
                redesEvento.titulo,
                ...redesEvento.datos,
                "",
                redesEvento.enlaceWhatsApp || redesEvento.enlace
              ].join("\n");

              const ventana = window.open(
                "https://wa.me/?text="+encodeURIComponent(mensaje),
                "_blank"
              );
              if (!ventana && !Capacitor.isNativePlatform()) {
                throw new Error("El navegador bloqueo WhatsApp.");
              }
            } else {
              let imagen = flyerEvento;

              if (!imagen) {
                const {generarFlyerEvento} = await import("../generarFlyerEvento");
                imagen = await generarFlyerEvento({
                  grupo:group.name,
                  logoGrupo:group.imageUrl,
                  titulo:redesEvento.titulo,
                  estado:redesEvento.estado,
                  datos:redesEvento.datos
                });
                setFlyerEvento(imagen);
              }

              try {
                await navigator.clipboard.writeText(redesEvento.enlace);
                if (red === "Instagram") {
                  window.alert("Enlace copiado. Pegalo en el sticker Enlace de tu historia.");
                }
              } catch {
                window.prompt("Copia el enlace del evento:",redesEvento.enlace);
              }

              await compartirImagenEvento(
                imagen,
                red === "Facebook" ? redesEvento.enlace : undefined
              );
            }

            setPasoDifusion(pasoDifusion+1);
          } catch {
            window.alert("No se pudo completar el paso. Puedes volver a intentarlo.");
          } finally {
            setCompartiendoEvento(false);
          }
        }}>
        {compartiendoEvento ? "Preparando..." :
          !pendientes.length ? "Difundir evento" :
          !red ? "Difusion preparada" :
          pasoDifusion === 0 ? "Difundir evento" :
          "Continuar con " + red}
      </button>

      {pendientes.length > 0 && !red && (
        <button type="button"
          onClick={()=>setPasoDifusion(0)}>
          Volver a difundir
        </button>
      )}
    </>
  );
})()}

<button type="button"
  disabled={compartiendoEvento}
  style={{minHeight:36,padding:7,borderRadius:8,
    background:"linear-gradient(180deg,#315a79,#0b2944)",
    color:"#fff",fontWeight:800}}
  onClick={()=>{setRedesEvento(null);setFlyerEvento("");setPasoDifusion(0);}}>
  Cerrar
</button>
</div>
)}
{eventMessage && (
              <div
                style={{
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "9px",
                  background: "#0b2944",
                  border: "1px solid #2584c5",
                  color: "#b9d9f2",
                  fontSize: "12px",
                  textAlign: "center",
                }}
              >
                {eventMessage}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}














































