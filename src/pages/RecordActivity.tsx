import EventWeatherIcon from "../components/EventWeatherIcon";
import { getActivityWeather, type ActivityWeather } from "../services/activityWeather";
import viarankHeaderLogo from "../assets/viarank-header-logo-clean.png";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Geolocation } from "@capacitor/geolocation";
import { Capacitor, registerPlugin } from "@capacitor/core";
const API_URL = import.meta.env.VITE_API_URL;
const FloatingIcon = registerPlugin<{
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
  show(): Promise<{ requested: boolean }>;
  hide(): Promise<{ stopped: boolean }>;
}>("FloatingIcon");
const ActivityTracking = registerPlugin<{
  requestMotionPermission(): Promise<{ granted: boolean }>;
  requestActivityNotifications(): Promise<{ granted: boolean }>;
  startTracking(options: { sport: string }): Promise<{ started: boolean }>;
  pauseTracking(options: { refrigerio: boolean }): Promise<{ paused: boolean }>;
  resumeTracking(): Promise<{ resumed: boolean }>;
  recoverTracking(): Promise<{
    recovered: boolean;
    alreadyRunning: boolean;
  }>;
  getRoutePoints(): Promise<{ points: PuntoGPS[] }>;
getTrackingStatus(): Promise<{
  accuracy: number;
  trackingActivo: boolean;
  actividadPausada: boolean;
  pausaRefrigerio: boolean;
  recuperacionPendiente: boolean;
  sport: string;
  distance: number;
  startTime: number;
  movingTime: number;
  duration: number;
}>;
  stopTracking(): Promise<{
  stopped: boolean;
  distance: number;
  startTime: number;
  endTime: number;
  duration: number;
  movingTime: number;
}>;
}>("ActivityTracking");
type PuntoGPS = {
  latitude: number;
  longitude: number;
  timestamp: number;
};

function distanciaMetros(a: PuntoGPS, b: PuntoGPS) {
  const R = 6371000;
  const rad = (valor: number) => (valor * Math.PI) / 180;

  const lat1 = rad(a.latitude);
  const lat2 = rad(b.latitude);
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatearTiempo(segundos: number) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const segundosRestantes = segundos % 60;

  return [horas, minutos, segundosRestantes]
    .map((valor) => String(valor).padStart(2, "0"))
    .join(":");
}
type ActividadPendiente = {
  externalId: string;
  type: "RIDE" | "RUN" | "WALK" | "HIKE" | "SWIM" | "WHEELCHAIR" | "KAYAK" | "ROW" | "SAIL" | "WINDSURF";
  distance: number;
  movingTime: number;
  startDate: string;
  gpsPoints: PuntoGPS[];
};
function nombreDeporte(type: string) {
  const nombres: Record<string, string> = {
    RIDE: "ciclismo",
    RUN: "carrera",
    WALK: "caminata",
    HIKE: "senderismo",
    SWIM: "natación",
    WHEELCHAIR: "silla de ruedas",
    KAYAK: "kayak",
    ROW: "remo",
    SAIL: "vela",
    WINDSURF: "windsurf",
  };

  return nombres[type] || "actividad";
}

export default function RecordActivity() {
  const navigate = useNavigate();
  const location = useLocation();
const tiposDeporte = [
  "RIDE", "RUN", "WALK", "HIKE", "SWIM",
  "WHEELCHAIR", "KAYAK", "ROW", "SAIL", "WINDSURF"
] as const;

type TipoDeporte = (typeof tiposDeporte)[number];

const deporteOrigen = location.state?.returnSport;
const deporteInicial: TipoDeporte =
  tiposDeporte.includes(deporteOrigen as TipoDeporte)
    ? deporteOrigen as TipoDeporte
    : "RIDE";

const [deporte, setDeporte] = useState<TipoDeporte>(deporteInicial);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [pausada, setPausada] = useState(false);
  const [pausaRefrigerio, setPausaRefrigerio] = useState(false);
  const [elegirPausa, setElegirPausa] = useState(false);
  const [recuperacionPendiente, setRecuperacionPendiente] = useState(false);
  const [recuperando, setRecuperando] = useState(false);
  const [distancia, setDistancia] = useState(0);
  const [tiempo, setTiempo] = useState(0);
  const [mensaje, setMensaje] = useState(
  "Preparado para registrar una actividad."
);

  const watchId = useRef<string | null>(null);
  const ultimoPunto = useRef<PuntoGPS | null>(null);
  const puntosGPS = useRef<PuntoGPS[]>([]);
  const inicioWeb = useRef<number | null>(null);
  const distanciaWeb = useRef(0);
  const tiempoAcumuladoWeb = useRef(0);
  const inicioTramoWeb = useRef<number | null>(null);
  const pausadaWeb = useRef(false);
  const esNativo = Capacitor.isNativePlatform();

  const [clima, setClima] = useState<ActivityWeather | null>(null);
  const [climaError, setClimaError] = useState(false);
  const [climaActualizando, setClimaActualizando] = useState(false);

  const iconosDeporte: Record<TipoDeporte, string> = {
    RIDE: "🚴",
    RUN: "🏃",
    WALK: "🚶",
    HIKE: "🥾",
    SWIM: "🏊",
    WHEELCHAIR: "♿",
    KAYAK: "🛶",
    ROW: "🚣",
    SAIL: "⛵",
    WINDSURF: "🏄",
  };

  useEffect(() => {
    let cancelado = false;
    let consultando = false;
    let ultimaConsulta = 0;

    const actualizarClima = async () => {
      if (cancelado || consultando) return;

      consultando = true;
      ultimaConsulta = Date.now();
      setClimaActualizando(true);

      try {
        const posicion = await Geolocation.getCurrentPosition({
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 120000,
        });

        const resultado = await getActivityWeather(
          posicion.coords.latitude,
          posicion.coords.longitude
        );

        if (!cancelado) {
          setClima(resultado);
          setClimaError(false);
        }
      } catch (error) {
        console.warn("Clima no disponible:", error);
        if (!cancelado) setClimaError(true);
      } finally {
        consultando = false;
        if (!cancelado) setClimaActualizando(false);
      }
    };

    const consultarSiCorresponde = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - ultimaConsulta >= 600000
      ) {
        void actualizarClima();
      }
    };

    void actualizarClima();

    const intervalo = window.setInterval(
      consultarSiCorresponde,
      60000
    );

    document.addEventListener(
      "visibilitychange",
      consultarSiCorresponde
    );

    return () => {
      cancelado = true;
      window.clearInterval(intervalo);
      document.removeEventListener(
        "visibilitychange",
        consultarSiCorresponde
      );
    };
  }, [registrando]);
  // Recuperar una actividad GPS que sigue en curso.
  useEffect(() => {
    if (!esNativo) return;

    let cancelado = false;

    const recuperarActividad = async () => {
      try {
        const estado = await ActivityTracking.getTrackingStatus();

        if (!cancelado && estado.recuperacionPendiente && estado.startTime > 0) {
          setRecuperacionPendiente(true);
          setDistancia(estado.distance);
          setTiempo(estado.movingTime);
          setMensaje(
            "La actividad GPS se interrumpio. Tus datos estan conservados. No inicies otra actividad hasta recuperarla."
          );
        }

        if (!cancelado && estado.trackingActivo && estado.startTime > 0) {
          setRecuperacionPendiente(false);
          if (tiposDeporte.includes(estado.sport as TipoDeporte)) {
            setDeporte(estado.sport as TipoDeporte);
          }
          setDistancia(estado.distance);
          setTiempo(estado.movingTime);
          setRegistrando(true);
          setPausada(estado.actividadPausada);
          setPausaRefrigerio(estado.actividadPausada && estado.pausaRefrigerio);
          setMensaje(
            estado.actividadPausada
              ? "Actividad pausada recuperada."
              : "Actividad en curso recuperada."
          );
        }
      } catch (error) {
        console.warn("No se pudo consultar el estado GPS:", error);
      }
    };

    void recuperarActividad();

    return () => {
      cancelado = true;
    };
  }, [esNativo]);



useEffect(() => {
  if (!registrando) return;

  const intervalo = window.setInterval(async () => {
    if (esNativo) {
      if (document.visibilityState !== "visible") return;

      try {
        const estado = await ActivityTracking.getTrackingStatus();
        setPausada(estado.actividadPausada);
          setPausaRefrigerio(estado.actividadPausada && estado.pausaRefrigerio);
      setDistancia(estado.distance);
      setTiempo(estado.movingTime);
      if (estado.actividadPausada) {
        setMensaje(
          estado.pausaRefrigerio
            ? "Pausa por refrigerio. Reanudacion automatica."
            : "Pausa manual. Pulsa REANUDAR para continuar."
        );
      }
      if (!estado.actividadPausada && estado.trackingActivo && estado.accuracy >= 0) {
        setMensaje(`Registrando ${nombreDeporte(deporte)}. Precisión GPS: ${Math.round(estado.accuracy)} m`);
      }
          } catch (error) {
        console.warn("Estado GPS no disponible:", error);
      }
    } else if (inicioWeb.current !== null) {
      setDistancia(distanciaWeb.current);
      setTiempo(
        Math.max(
          0,
          Math.floor(
            (tiempoAcumuladoWeb.current +
              (inicioTramoWeb.current !== null && !pausadaWeb.current
                ? Date.now() - inicioTramoWeb.current
                : 0)) / 1000
          )
        )
      );
    }
  }, 1000);

  return () => window.clearInterval(intervalo);
}, [registrando, esNativo]);
  const recuperarActividad = async () => {
    if (!esNativo || !recuperacionPendiente || recuperando) return;

    setRecuperando(true);
    setMensaje("Solicitando recuperar la actividad GPS...");

    try {
      await ActivityTracking.recoverTracking();

      let recuperada = false;

      for (let intento = 0; intento < 8; intento++) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 500);
        });

        const estado = await ActivityTracking.getTrackingStatus();

        if (estado.trackingActivo && estado.startTime > 0) {
          setDistancia(estado.distance);
          setTiempo(estado.movingTime);
          setPausada(estado.actividadPausada);
          setPausaRefrigerio(estado.actividadPausada && estado.pausaRefrigerio);

          if (tiposDeporte.includes(estado.sport as TipoDeporte)) {
            setDeporte(estado.sport as TipoDeporte);
          }

          setRegistrando(true);
          setRecuperacionPendiente(false);

          setMensaje(
            estado.actividadPausada
              ? "Actividad GPS recuperada en pausa."
              : "Actividad GPS recuperada correctamente."
          );

          recuperada = true;
          break;
        }
      }

      if (!recuperada) {
        setMensaje(
          "Android todavia no confirmo la recuperacion. Los datos siguen protegidos."
        );
      }
    } catch (error) {
      console.error("Error recuperando actividad GPS:", error);
      setMensaje(
        "No se pudo reactivar el GPS. Los datos anteriores siguen protegidos."
      );
    } finally {
      setRecuperando(false);
    }
  };

  const iniciar = async () => {
    if (recuperacionPendiente) {
      setMensaje("Hay una actividad pendiente de recuperacion. Los datos estan protegidos.");
      return;
    }
    // El permiso se explica ANTES de iniciar el GPS; la actividad no se interrumpe.
    if (esNativo && sessionStorage.getItem("viarank_flotante_omitir") !== "1") {
      try {
        const permisoFlotante = await FloatingIcon.checkPermission();
        if (!permisoFlotante.granted) {
          navigate("/permiso-icono-flotante", {
            state: { returnSport: deporte, user: location.state?.user },
          });
          return;
        }
      } catch (errorPermiso) {
        console.warn("No se pudo comprobar el permiso flotante:", errorPermiso);
      }
    }
    try {
      if (esNativo) {
      const permisos = await Geolocation.requestPermissions();

      if (permisos.location !== "granted") {
        setMensaje("ViaRank necesita permiso de ubicación.");
        return;
      }
      }

      setDistancia(0);
      setTiempo(0);
      distanciaWeb.current = 0;
      inicioWeb.current = Date.now();
      inicioTramoWeb.current = Date.now();
      tiempoAcumuladoWeb.current = 0;
      pausadaWeb.current = false;
      setPausada(false);
      setPausaRefrigerio(false);
      ultimoPunto.current = null;
      puntosGPS.current = [];
      setRegistrando(true);
      setMensaje(`Registrando ${nombreDeporte(deporte)}...`);

      if (esNativo) {
        try {
          await ActivityTracking.requestActivityNotifications();
        } catch (errorAvisos) {
          console.warn("Avisos no disponibles:", errorAvisos);
        }

        try {
          await ActivityTracking.requestMotionPermission();
        } catch (errorMovimiento) {
          console.warn("Reconocimiento no disponible:", errorMovimiento);
        }

        await ActivityTracking.startTracking({ sport: deporte });

        // Icono flotante opcional: nunca debe interrumpir el GPS.
        try {
          const permisoFlotante = await FloatingIcon.checkPermission();

          if (permisoFlotante.granted) {
            await FloatingIcon.show();
          }
        } catch (errorFlotante) {
          console.warn("Icono flotante no disponible:", errorFlotante);
        }
      }
      if (!esNativo) watchId.current = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        },
        (posicion, error) => {
          if (error || !posicion) {
            return;
          }

          const nuevoPunto = {
            latitude: posicion.coords.latitude,
            longitude: posicion.coords.longitude,
            timestamp: posicion.timestamp,
          };

          if (ultimoPunto.current) {
            const metros = distanciaMetros(
              ultimoPunto.current,
              nuevoPunto
            );

            if (metros >= 2 && metros <= 100 && !esNativo && !pausadaWeb.current) {
              distanciaWeb.current += metros;
              setDistancia(distanciaWeb.current);
            }
          }

          if (!esNativo && pausadaWeb.current) {
            ultimoPunto.current = null;
            return;
          }

          puntosGPS.current.push(nuevoPunto);
          ultimoPunto.current = nuevoPunto;
        setMensaje(
          `Registrando ${nombreDeporte(deporte)}. Precisión GPS: ${Math.round(posicion.coords.accuracy)} m`
        );
      }
    );
                 
    } catch (error) {
      console.error(error);
      setRegistrando(false);
      setMensaje("No pudimos iniciar el GPS.");
    }
  };

  const pausarActividad = async (refrigerio = false) => {
    setElegirPausa(false);
    if (!registrando || pausada) return;

    try {
      if (esNativo) {
        await ActivityTracking.pauseTracking({ refrigerio });
      }
      else {
        if (inicioTramoWeb.current !== null) {
          tiempoAcumuladoWeb.current += Date.now() - inicioTramoWeb.current;
        }
        inicioTramoWeb.current = null;
        pausadaWeb.current = true;
        ultimoPunto.current = null;
      }

      setPausada(true);
      setPausaRefrigerio(refrigerio);
      setMensaje("Actividad pausada. No se suman kilómetros.");
    } catch (error) {
      console.error("Error al pausar actividad:", error);
      setMensaje("No se pudo pausar la actividad.");
    }
  };

  const reanudarActividad = async () => {
    if (!registrando || !pausada) return;

    try {
      if (esNativo) {
        await ActivityTracking.resumeTracking();
      }
      else {
        inicioTramoWeb.current = Date.now();
        pausadaWeb.current = false;
        ultimoPunto.current = null;
      }

      setPausada(false);
      setPausaRefrigerio(false);
      setMensaje("Actividad reanudada.");
    } catch (error) {
      console.error("Error al reanudar actividad:", error);
      setMensaje("No se pudo reanudar la actividad.");
    }
  };

   const finalizar = async () => {
    let resultado;

    try {
      if (esNativo) {
        resultado = await ActivityTracking.stopTracking();

        // Ocultar el icono flotante al finalizar el GPS.
        try {
          await FloatingIcon.hide();
        } catch (errorFlotante) {
          console.warn("No se pudo ocultar el icono flotante:", errorFlotante);
        }
      } else {
        const startTime = inicioWeb.current ?? Date.now();
        const endTime = Date.now();
        const movingTime = Math.max(
          0,
          Math.floor(
            (tiempoAcumuladoWeb.current +
              (inicioTramoWeb.current !== null && !pausadaWeb.current
                ? endTime - inicioTramoWeb.current
                : 0)) / 1000
          )
        );

        resultado = {
          stopped: true,
          distance: distanciaWeb.current,
          startTime,
          endTime,
          duration: movingTime,
          movingTime,
        };
      }

      if (watchId.current !== null) {
        await Geolocation.clearWatch({ id: watchId.current });
        watchId.current = null;
      }

      ultimoPunto.current = null;
      setRegistrando(false);
      // Recuperar las coordenadas conservadas por Android.
      if (esNativo) {
        try {
          const recorridoNativo = await ActivityTracking.getRoutePoints();
          if (recorridoNativo.points.length > 0) {
            puntosGPS.current = recorridoNativo.points;
          }
        } catch (errorRuta) {
          console.warn("No se pudo recuperar el recorrido GPS:", errorRuta);
        }
      }


      const actividad: ActividadPendiente = {
        externalId: `viarank-${resultado.startTime}`,
        type: deporte,
        distance: resultado.distance,
        movingTime: resultado.movingTime,
        startDate: new Date(resultado.startTime).toISOString(),
        gpsPoints: puntosGPS.current,
      };

      const clavePendientes = "viarank_pending_activities";

      const pendientesActuales: ActividadPendiente[] = JSON.parse(
        localStorage.getItem(clavePendientes) || "[]"
      );

      const pendientesSinDuplicar = pendientesActuales.filter(
        (item) => item.externalId !== actividad.externalId
      );

      localStorage.setItem(
        clavePendientes,
        JSON.stringify([...pendientesSinDuplicar, actividad])
      );

      const respuesta = await fetch(`${API_URL}/api/activities/viarank`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
        body: JSON.stringify(actividad),
      });

      if (!respuesta.ok) {
        throw new Error(`Error del servidor: ${respuesta.status}`);
      }

      const pendientesGuardados: ActividadPendiente[] = JSON.parse(
        localStorage.getItem(clavePendientes) || "[]"
      );

      localStorage.setItem(
        clavePendientes,
        JSON.stringify(
          pendientesGuardados.filter(
            (item) => item.externalId !== actividad.externalId
          )
        )
      );

      setDistancia(resultado.distance);
      setTiempo(resultado.movingTime);
      setMensaje("Actividad guardada correctamente.");
    } catch (error) {
      console.error("Error al finalizar actividad ViaRank:", error);

      if (watchId.current !== null) {
        try {
          await Geolocation.clearWatch({ id: watchId.current });
        } catch {}
        watchId.current = null;
      }

      ultimoPunto.current = null;
      setRegistrando(false);
      setMensaje(
        "La actividad quedó guardada en el teléfono y se enviará cuando haya conexión."
      );
    }
  };

  const velocidadPromedio = tiempo > 0 ? (distancia / tiempo) * 3.6 : 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#071426",
        color: "#f8fafc",
        padding: "10px 16px 16px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "520px", margin: "0 auto" }}>
        

        <div
  className="vr-encabezado-registro"
  style={{
    display: "grid",
    gridTemplateColumns: "1fr auto 1fr",
    alignItems: "center",
    gap: "8px",
    padding: "4px 0 9px",
    marginBottom: "8px",
    borderBottom: "1px solid rgba(20,140,255,.55)",
  }}
>
  <button
    type="button"
    onClick={() => navigate(-1)}
    style={{
      justifySelf: "start",
      border: 0,
      background: "transparent",
      color: "#36a9ff",
      fontSize: "15px",
      fontWeight: 800,
      cursor: "pointer",
      padding: "8px 0",
    }}
  >
    ‹ Atrás
  </button>

  <img
    src={viarankHeaderLogo}
    alt="ViaRank"
    style={{
      width: "120px",
      height: "38px",
      objectFit: "contain",
      display: "block",
    }}
  />

  <div
    style={{
      justifySelf: "end",
      position: "relative",
      width: "43px",
      height: "43px",
    }}
  >
    <div
      style={{
        width: "43px",
        height: "43px",
        borderRadius: "50%",
        overflow: "hidden",
        border: "2px solid #1594ff",
        background: "#153d60",
        boxSizing: "border-box",
      }}
    >
      {location.state?.user?.profilePicture && (
        <img
          src={location.state.user.profilePicture}
          alt="Atleta conectado"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
    </div>

    <span
      style={{
        position: "absolute",
        right: "-1px",
        bottom: "1px",
        width: "11px",
        height: "11px",
        borderRadius: "50%",
        background: "#19df66",
        border: "2px solid #061a30",
      }}
    />
  </div>
</div>


        <div
          style={{
            marginTop: "8px",
            padding: "6px 18px",
            border: "1px solid #148cff",
            borderRadius: "14px",
            background: "linear-gradient(135deg, #10375b, #071b30)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,.12)",
          }}
        >
          <div style={{ color: "#8acfff", fontSize: "12px", fontWeight: 700 }}>
  <style>{`
    @keyframes vrEstadoDestello {
      0%, 49.99% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
  `}</style>
  {registrando ? (
    <span style={{
      display: "inline-block",
      background: pausada ? "#facc15" : "#86efac",
      color: pausada ? "#171717" : "#14532d",
      fontSize: "11px",
      fontWeight: 800,
      lineHeight: "12px",
      padding: "1px 5px",
      borderRadius: "4px",
      whiteSpace: "nowrap",
      animation: "vrEstadoDestello 2s step-end infinite"
    }}>
      {pausada
        ? (pausaRefrigerio
          ? "PAUSA POR REFRIGERIO"
          : "PAUSA POR TRASLADO")
        : "REGISTRANDO ACTIVIDAD"}
    </span>
  ) : "REGISTRAR ACTIVIDAD"}
</div>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginTop: "5px",
          }}>
            <div style={{ fontSize: "23px", fontWeight: 900 }}>
              {nombreDeporte(deporte).charAt(0).toUpperCase() +
                nombreDeporte(deporte).slice(1)}
            </div>
            <span
              role="img"
              aria-label={`Deporte: ${nombreDeporte(deporte)}`}
              style={{ fontSize: "43px", lineHeight: 1 }}
            >
              {iconosDeporte[deporte]}
            </span>
          </div>
        </div>
        <div
          style={{
            marginTop: "12px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
          }}
        >
          <div
            style={{
              padding: "11px 8px",
              border: "1px solid #148cff",
              borderRadius: "16px",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#94a3b8", fontSize: "14px" }}>Tiempo</div>
            <div style={{ marginTop: "8px", fontSize: "26px", fontWeight: 800 }}>
              {formatearTiempo(tiempo)}
            </div>
          </div>

          <div
            style={{
              padding: "11px 8px",
              border: "1px solid #148cff",
              borderRadius: "16px",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#94a3b8", fontSize: "14px" }}>Distancia</div>
            <div style={{ marginTop: "8px", fontSize: "26px", fontWeight: 800 }}>
              {(distancia / 1000).toFixed(2)}
            </div>
            <div style={{ color: "#94a3b8", fontSize: "14px" }}>km</div>
          </div>

          <div
            style={{
              padding: "11px 8px",
              border: "1px solid #148cff",
              borderRadius: "16px",
              textAlign: "center",
            }}
          >
            <div style={{ color: "#94a3b8", fontSize: "14px" }}>Velocidad promedio</div>
            <div style={{ marginTop: "8px", fontSize: "26px", fontWeight: 800 }}>
              {velocidadPromedio.toFixed(1)}
            </div>
            <div style={{ color: "#94a3b8", fontSize: "14px" }}>km/h</div>
          </div>
          <div
            aria-label="Condiciones meteorológicas"
            style={{
              minHeight: "140px",
              padding: "8px",
              border: "1px solid #148cff",
              borderRadius: "16px",
              background: "linear-gradient(145deg, #15527d, #082b4d 65%, #061b32)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,.12)",
              color: "#fff",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: "3px",
              overflow: "hidden",
            }}
          >
            {clima ? (
              <>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "2px",
                }}>
                  <div style={{
                    width: "54px",
                    flex: "0 0 54px",
                    display: "flex",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    minWidth: 0,
                  }}>
                    <EventWeatherIcon
                      weatherCode={clima.weatherCode}
                      size={49}
                    />
                  </div>
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: "2px",
                    minWidth: 0,
                    flex: "1 1 auto",
                    fontSize: "18px",
                    fontWeight: 900,
                    whiteSpace: "nowrap",
                    textShadow: "0 2px 5px rgba(0,0,0,.3)",
                  }}>
                    <span style={{ color: "#ff4747", fontSize: "19px" }}>{"\uD83C\uDF21\uFE0F"}</span>
                    <span>{Math.round(clima.temperature)}°</span>
                  </div>
                </div>

                <div style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#d5efff",
                }}>
                  💨 {Math.round(clima.windSpeed)} km/h · {clima.windDirection}
                </div>

                <div style={{
                  fontSize: "11px",
                  color: "#d5efff",
                }}>
                  🌬️ Ráfagas {Math.round(clima.windGusts)} km/h
                </div>

                <div style={{
                  fontSize: "11px",
                  color: "#d5efff",
                }}>
                  💧 Lluvia {clima.precipitationProbability === null
                    ? "s/d"
                    : `${Math.round(clima.precipitationProbability)}%`}
                </div>

                <div style={{
                  fontSize: "9px",
                  color: "#9fc8e7",
                  marginTop: "2px",
                }}>
                  {climaError
                    ? `Último dato ${clima.updatedAt}`
                    : climaActualizando
                      ? "Actualizando..."
                      : `Actualizado ${clima.updatedAt}`}
                </div>
              </>
            ) : (
              <div style={{
                textAlign: "center",
                fontSize: "12px",
                color: "#cde9ff",
              }}>
                <div style={{ fontSize: "32px" }}>🌤️</div>
                {climaActualizando
                  ? "Consultando clima..."
                  : "Clima no disponible"}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: "16px" }}>
          {mensaje && mensaje !== "Preparado para registrar una actividad." && (
            <p style={{
              lineHeight: 1.4,
              color: "#cbd5e1",
              margin: "0 0 8px",
              fontSize: "13px",
            }}>
              {mensaje}
            </p>
          )}
        </div>

        {recuperacionPendiente && (
          <button
            type="button"
            onClick={() => void recuperarActividad()}
            disabled={recuperando}
            style={{
              width: "100%",
              minHeight: "54px",
              marginBottom: "14px",
              border: "1px solid #8bd8ff",
              borderRadius: "13px",
              background:
                "linear-gradient(180deg, #65d4ff 0%, #168cdb 35%, #07518f 100%)",
              boxShadow:
                "0 5px 0 #06385d, 0 8px 16px rgba(0,0,0,.3)",
              color: "#fff",
              fontSize: "16px",
              fontWeight: 900,
              cursor: recuperando ? "wait" : "pointer",
            }}
          >
            {recuperando ? "RECUPERANDO GPS..." : "RECUPERAR ACTIVIDAD"}
          </button>
        )}

        {!registrando ? (
          <>
            {!esNativo && (
              <div
                style={{
                  marginBottom: "16px",
                  padding: "14px 16px",
                  border: "1px solid #f59e0b",
                  borderRadius: "12px",
                  background: "rgba(245, 158, 11, 0.10)",
                  color: "#f8fafc",
                  fontSize: "14px",
                  lineHeight: 1.55,
                }}
              >
                <div
                  style={{
                    color: "#fbbf24",
                    fontWeight: 800,
                    marginBottom: "6px",
                  }}
                >
                  Registro desde la web
                </div>
                Momentáneamente, mientras completamos la habilitación de
                ViaRank para su distribución en Google Play, el registro
                desde la web requiere mantener la pantalla activa para
                registrar correctamente la distancia.
                <div style={{ marginTop: "8px", fontWeight: 700 }}>
                  Recomendamos no utilizar esta opción para actividades
                  prolongadas.
                </div>
                <div style={{ marginTop: "8px", color: "#cbd5e1" }}>
                  Próximamente, desde la app ViaRank para Android, podrás
                  registrar tu actividad con la pantalla apagada y reducir
                  el consumo de batería.
                </div>
              </div>
            )}
            <button
  onClick={iniciar}
  disabled={recuperacionPendiente}
  style={{
    width: "100%",
    height: "54px",
    padding: "0 12px",
    border: "1px solid #9bffc4",
    borderRadius: "13px",
    background: "linear-gradient(180deg, #6affae 0%, #18c86b 19%, #078b48 58%, #03512d 100%)",
    boxShadow: "0 5px 0 #003b22, 0 8px 16px rgba(0,0,0,.32), inset 0 2px 1px rgba(255,255,255,.55)",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 900,
    letterSpacing: ".4px",
    textShadow: "0 1px 2px rgba(0,0,0,.35)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    touchAction: "manipulation",
  }}
>
  <span aria-hidden="true" style={{ fontSize: "19px" }}>▶</span>
  <span>{recuperacionPendiente ? "ACTIVIDAD PENDIENTE" : "INICIAR ACTIVIDAD"}</span>
</button>

          </>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              width: "100%",
            }}
          >
            {elegirPausa && (
              <div style={{
                position: "fixed",
                inset: 0,
                zIndex: 9999,
                background: "rgba(0,0,0,.75)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px"
              }}>
                <div style={{
                  width: "100%",
                  maxWidth: "340px",
                  background: "#10243e",
                  border: "1px solid #53789c",
                  borderRadius: "16px",
                  padding: "18px",
                  display: "grid",
                  gap: "12px"
                }}>
                  <strong style={{ color: "#fff" }}>
                    Elegir tipo de pausa
                  </strong>
                  <button type="button"
                    onClick={() => void pausarActividad(true)}
                    style={{
                      background: "#f4c430",
                      color: "#27200b",
                      borderRadius: "10px",
                      padding: "12px",
                      fontWeight: 800
                    }}>
                    PAUSA POR REFRIGERIO
                  </button>
                  <span style={{ fontSize: "13px", color: "#cbd5e1" }}>
                    Ahorro de bateria y reanudacion automatica. <button
  type="button"
  title="Pausa por refrigerio"
  aria-label="Ayuda: Pausa por refrigerio"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Utilizala cuando te detengas a descansar o comer. ViaRank reduce la frecuencia de las consultas GPS e intenta reanudar el registro automaticamente al detectar movimiento suficiente. No emite sonido al reanudar. Tambien podes reanudar manualmente.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>
                  </span>
                  <button type="button"
                    onClick={() => void pausarActividad(false)}
                    style={{
                      background: "#f4c430",
                      color: "#27200b",
                      borderRadius: "10px",
                      padding: "12px",
                      fontWeight: 800
                    }}>
                    PAUSA POR TRASLADO
                  </button>
                  <span style={{ fontSize: "13px", color: "#cbd5e1" }}>
                    Reanudacion exclusivamente manual. <button
  type="button"
  title="Pausa por traslado"
  aria-label="Ayuda: Pausa por traslado"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Utilizala si interrumpis temporalmente tu actividad para viajar en tren, auto, camion u otro transporte. El GPS queda suspendido y no se suman kilometros. Para continuar debes pulsar REANUDAR. Si terminaste tu actividad deportiva, pulsa FINALIZAR.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>
                  </span>
                  <button type="button"
                    onClick={() => setElegirPausa(false)}
                    style={{ color: "#fff", padding: "8px" }}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
<button
              type="button"
              onClick={() => {
                if (pausada) {
                  void reanudarActividad();
                } else if (esNativo) {
                  setElegirPausa(true);
                } else {
                  void pausarActividad(false);
                }
              }}
              style={{
                minWidth: 0,
                height: "58px",
                border: pausada
                  ? "1px solid #9bffc4"
                  : "1px solid #ffe88a",
                borderRadius: "13px",
                background: pausada
                  ? "linear-gradient(180deg, #6affae 0%, #18c86b 22%, #078b48 65%, #03512d 100%)"
                  : "linear-gradient(180deg, #fff29a 0%, #f4c430 25%, #d99b0b 70%, #a66b00 100%)",
                boxShadow: pausada
                  ? "0 5px 0 #003b22, 0 8px 16px rgba(0,0,0,.32), inset 0 2px 1px rgba(255,255,255,.55)"
                  : "0 5px 0 #795000, 0 8px 16px rgba(0,0,0,.32), inset 0 2px 1px rgba(255,255,255,.65)",
                color: pausada ? "#ffffff" : "#27200b",
                fontSize: "16px",
                fontWeight: 900,
                cursor: "pointer",
                touchAction: "manipulation",
              }}
            >
              {pausada ? "▶ REANUDAR" : "Ⅱ PAUSAR"}
            </button>

            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "¿Querés finalizar y guardar esta actividad?"
                  )
                ) {
                  void finalizar();
                }
              }}
              style={{
                minWidth: 0,
                height: "58px",
                border: "1px solid #ffc0ba",
                borderRadius: "13px",
                background:
                  "linear-gradient(180deg, #ffaaa0 0%, #f34a48 19%, #c82030 58%, #870d1c 100%)",
                boxShadow:
                  "0 5px 0 #650915, 0 8px 16px rgba(0,0,0,.32), inset 0 2px 1px rgba(255,255,255,.5)",
                color: "#ffffff",
                fontSize: "15px",
                fontWeight: 900,
                cursor: "pointer",
                touchAction: "manipulation",
              }}
            >
              ■ FINALIZAR
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
