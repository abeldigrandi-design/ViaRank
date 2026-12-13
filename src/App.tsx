import { sincronizarHealthConnect } from "./healthConnectSync";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { checkViaRankUpdate, openViaRankGooglePlay, type ViaRankUpdateStatus } from "./services/viarankUpdate";
import SportPage from "./pages/SportPage";
import GroupPage from "./pages/GroupPage";
import SuperAdminPage from "./pages/SuperAdminPage";
import viarankHeaderLogo from "./assets/viarank-header-logo-clean.png";
import heroImage from "./assets/hero-sport.png";
import sportCiclismo from "./assets/sports/sport-ciclismo.png";
import sportCarrera from "./assets/sports/sport-carrera.png";
import sportNatacion from "./assets/sports/sport-natacion.png";
import sportSenderismo from "./assets/sports/sport-senderismo.png";
import sportCaminata from "./assets/sports/sport-caminata.png";
import sportSillaRuedas from "./assets/sports/sport-silla-ruedas.png";
import sportKayak from "./assets/sports/sport-kayak.png";
import sportRemo from "./assets/sports/sport-remo.png";
import sportVela from "./assets/sports/sport-vela.png";
import sportWindsurf from "./assets/sports/sport-windsurf.png";
const API_URL = import.meta.env.VITE_API_URL;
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
hasPendingVar?: boolean;
isPenalized?: boolean;
penalty?: {
  reason: string;
  rankingDistanceKm: number;
  appliedAt: string;
} | null;
};

type ActivityHistoryResponse = {
  success: boolean;
  count: number;
  activities: ActivityHistoryItem[];
};
type RankingResponse = {
  success: boolean;
  count: number;
  ranking: RankingAthlete[];
};
type SportGroup = {
  id: string;
  name: string;
  sport: string;
  joinCode: string;
  visibility: "PUBLIC" | "PRIVATE";
  isMember?: boolean;

  administrator: {
    id: string;
    firstName: string;
    lastName: string;
    profilePicture: string | null;
  };

  _count?: {
    members: number;
  };
};

type GroupsResponse = {
  success: boolean;
  count: number;
  groups: SportGroup[];
};
type GroupRankingResponse = {
  success: boolean;

  group: {
    id: string;
    name: string;
  description?: string | null;
  imageUrl?: string | null;
  coverImageUrl?: string | null;
    sport: string;
    canCreateEvents?: boolean;
    canManageVar?: boolean;
    joinCode: string;
  visibility: "PUBLIC" | "PRIVATE";
  isMember?: boolean;

    administrator: {
      id: string;
      firstName: string;
      lastName: string;
    };

    members: number;
  };

  count: number;
  ranking: RankingAthlete[];
};
type GroupMemberItem = {
  membershipId: string;
  joinedAt: string;
  canCreateEvents: boolean;
  isGroupAdmin: boolean;

  user: {
    id: string;
    firstName: string;
    lastName: string;
    profilePicture: string | null;
    role: string;
    isGroupAdministrator: boolean;
  };
};

type GroupMembersResponse = {
  success: boolean;
  count: number;
  members: GroupMemberItem[];
};
function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const internalReturn = Boolean(location.state?.internalReturn && location.state?.user);
  const publicidadReturnGroup = useRef<string | null>(
    location.state?.internalReturn
      ? location.state?.returnGroupId ?? null
      : null
  );
  /* VIARANK_UPDATE_INDICATOR */
  const [updateStatus, setUpdateStatus] = useState<ViaRankUpdateStatus>("current");
  const [updateNoticeOpen, setUpdateNoticeOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const check = async () => {
      const status = await checkViaRankUpdate();
      if (active) {
        setUpdateStatus(status);
        if (status === "current") setUpdateNoticeOpen(false);
      }
    };

    void check();

    const handleResume = () => {
      if (document.visibilityState === "visible") void check();
    };

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, []);
  const [connected, setConnected] = useState(false);
  const [user, setUser] = useState<any>(() => internalReturn ? location.state.user : null);
  const [sessionRestoring, setSessionRestoring] = useState(() => !internalReturn);
 const [emailFirstName, setEmailFirstName] = useState("");
const [emailLastName, setEmailLastName] = useState("");
const [emailAddress, setEmailAddress] = useState("");
const [emailSex, setEmailSex] = useState<"MALE" | "FEMALE" | "">("");
const [emailPin, setEmailPin] = useState("");
const [emailPinConfirm, setEmailPinConfirm] = useState("");
const [termsAccepted, setTermsAccepted] = useState(false);
const [showTerms, setShowTerms] = useState(false);
const [emailCode, setEmailCode] = useState("");
const [emailStep, setEmailStep] = useState<"request" | "verify">("request");
const [emailMode, setEmailMode] = useState<"register" | "login">("register");
const [authScreen, setAuthScreen] = useState<"welcome" | "register" | "login">("welcome");
const [emailLoading, setEmailLoading] = useState(false);
const [emailMessage, setEmailMessage] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
  const handleResize = () => {
    setIsMobile(window.innerWidth <= 768);
  };

  window.addEventListener("resize", handleResize);

  return () => {
    window.removeEventListener("resize", handleResize);
  };
}, []);
  const isSuperAdmin =
  user?.role === "SUPER_ADMIN";

function canManageGroup(
  group: SportGroup
) {
  if (!user?.id) {
    return false;
  }

  return (
    isSuperAdmin ||
    group.administrator.id === user.id
);
}
  const [, setRanking] = useState<
    RankingAthlete[]
  >([]);

  const [sport, setSport] = useState<string>(() => internalReturn ? location.state?.returnSport ?? "" : "");
  const [sportPage, setSportPage] = useState<string | null>(() => internalReturn ? location.state?.returnSport ?? null : null);
  const [showSuperAdmin, setShowSuperAdmin] = useState(false);
  const [myActivityBySport, setMyActivityBySport] = useState<Record<string, RankingAthlete>>({});
  const [period, setPeriod] = useState<string>(() => location.state?.internalReturn && location.state?.returnGroupId ? location.state?.returnPeriod ?? "month" : "month");
  const [menuOpen, setMenuOpen] = useState(false);

  const [, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
const [groups, setGroups] = useState<
  SportGroup[]
>([]);

const [groupsLoading, setGroupsLoading] =
  useState(false);
const groupsRequestId = useRef(0);
const groupRankingRequestId = useRef(0);
const invitationProcessingRef = useRef(false);
const [openingGroupId, setOpeningGroupId] = useState<string | null>(null);

const [groupSportFilter, setGroupSportFilter] =
  useState("");

const [joinCode, setJoinCode] =
  useState("");
const [selectedGroup, setSelectedGroup] =
  useState<GroupRankingResponse["group"] | null>(
    null
  );

const [groupRanking, setGroupRanking] =
  useState<RankingAthlete[]>([]);
const [activityHistory, setActivityHistory] =
  useState<ActivityHistoryItem[]>([]);

const [activityHistoryLoading, setActivityHistoryLoading] =
  useState(false);

const [activityHistoryAthlete, setActivityHistoryAthlete] =
  useState<RankingAthlete | null>(null);
const [groupRankingLoading, setGroupRankingLoading] =
  useState(false);
const [groupSexFilter, setGroupSexFilter] =
  useState(() => location.state?.internalReturn && location.state?.returnGroupId ? location.state?.returnSexFilter ?? ("") : (""));
const [newGroupName, setNewGroupName] =
  useState("");

const [newGroupSport, setNewGroupSport] =
  useState("RIDE");

const [newGroupVisibility, setNewGroupVisibility] =
  useState("PUBLIC");

const [creatingGroup, setCreatingGroup] =
  useState(false);
const [showCreateGroup, setShowCreateGroup] =
  useState(false);

useEffect(() => {
  const url = new URL(window.location.href);

  if (url.searchParams.get("vrCrearGrupoPublicidad") !== "1") {
    return;
  }

  setShowCreateGroup(true);
  url.searchParams.delete("vrCrearGrupoPublicidad");

  window.history.replaceState(
    window.history.state,
    "",
    url.pathname + url.search + url.hash
  );
}, []);
const [adminGroup, setAdminGroup] =
  useState<SportGroup | null>(null);

const [groupMembers, setGroupMembers] =
  useState<GroupMemberItem[]>([]);

const [groupMembersLoading, setGroupMembersLoading] =
  useState(false);
const [adminUsers, setAdminUsers] = useState<any[]>([]);

const [adminGroups, setAdminGroups] = useState<SportGroup[]>([]);
const [adminGroupsLoading, setAdminGroupsLoading] = useState(false);

const [adminUsersLoading, setAdminUsersLoading] =
  useState(false);
  /* =====================================================
     COMPROBAR CONEXIÓN CON STRAVA
  ===================================================== */
async function reenviarActividadesViaRunPendientes() {
  const clavePendientes = "viarank_pending_activities";

  try {
    const pendientes = JSON.parse(
      localStorage.getItem(clavePendientes) || "[]"
    );

    if (!Array.isArray(pendientes) || pendientes.length === 0) return;

    const token = localStorage.getItem("viarank_auth_token");
    if (!token) return;

    const siguenPendientes = [];

    for (const actividad of pendientes) {
      try {
        const respuesta = await fetch(`${API_URL}/api/activities/viarank`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(actividad),
        });

        if (!respuesta.ok) {
          siguenPendientes.push(actividad);
        }
      } catch {
        siguenPendientes.push(actividad);
      }
    }

    localStorage.setItem(
      clavePendientes,
      JSON.stringify(siguenPendientes)
    );
  } catch (error) {
    console.error("Error reenviando actividades ViaRun pendientes:", error);
  }
}

  useEffect(() => {
    reenviarActividadesViaRunPendientes();

    const alRecuperarConexion = () => {
      reenviarActividadesViaRunPendientes();
    };

    window.addEventListener("online", alRecuperarConexion);

    return () => {
      window.removeEventListener("online", alRecuperarConexion);
    };
  }, []);


async function restoreSession() {
  const refreshToken =
    localStorage.getItem(
      "viarank_refresh_token"
    );

  if (!refreshToken) {
    await checkStrava();
    setSessionRestoring(false);
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/auth/refresh`,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          refreshToken,
        }),
      }
    );

    if (!response.ok) {
      localStorage.removeItem(
        "viarank_refresh_token"
      );

      await checkStrava();
      return;
    }

    const data =
      await response.json();

    localStorage.setItem(
      "viarank_auth_token",
      data.authToken
    );

    setUser(data.user);

    setSessionRestoring(false);

    void checkStrava();
  } catch (error) {
    console.error(
      "Error restaurando sesión:",
      error
    );

    await checkStrava();
  } finally {
    setSessionRestoring(false);
  }
}
 useEffect(() => {
  restoreSession();
}, []);

useEffect(() => {
  if (sessionRestoring || !user?.id) {
    return;
  }

  const sincronizar = () => {
    if (document.visibilityState !== "visible") return;

    void sincronizarHealthConnect(user.id).then(resultado => {
      if (resultado) {
        console.log("Health Connect: sincronizacion", resultado);
      }
    });
  };

  const temporizador = window.setTimeout(sincronizar, 3000);

  document.addEventListener("visibilitychange", sincronizar);

  return () => {
    window.clearTimeout(temporizador);
    document.removeEventListener("visibilitychange", sincronizar);
  };

}, [sessionRestoring, user?.id]);


  /* =====================================================
     CARGAR RANKING
  ===================================================== */
useEffect(() => {
  if (!connected) {
    return;
  }

  const syncStravaOnLogin = async () => {
    try {
      console.log(
        "Sincronizando Strava automáticamente..."
      );

      const authToken =
        localStorage.getItem(
          "viarank_auth_token"
        );

      if (!authToken) {
        return;
      }

      const response = await fetch(
        `${API_URL}/api/strava-activities/import`,
        {
          method: "POST",
          headers: {
            Authorization:
              `Bearer ${authToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(
          "Error en sincronización automática:",
          data
        );
        return;
      }

      console.log(
        "Sincronización automática completada:",
        data
      );

      await loadRanking();
      await loadGroups();
    } catch (error) {
      console.error(
        "Error sincronizando Strava automáticamente:",
        error
      );
    }
  };

  syncStravaOnLogin();
}, [connected]);
useEffect(() => {
  if (connected) {
    loadRanking();
    loadMyActivityBySport();
  }
}, [connected, sport, period]);

useEffect(() => {
  if (connected) {
    loadMyActivityBySport();

    if (isSuperAdmin) {
      loadAdminUsers();
    }
  }
}, [connected, sport, isSuperAdmin]);

useEffect(() => {
  if (user?.id && sport && !sessionRestoring) {
    void loadGroups(sport);
  }
}, [user?.id, sport, sessionRestoring, isSuperAdmin]);


useEffect(() => {
  if (sessionRestoring || !user?.id) return;

  const groupId = sessionStorage.getItem("viarank_invitation_group_id");
  const eventId = sessionStorage.getItem("viarank_invitation_event_id");

  if (!groupId) return;

  let cancelado = false;

  const abrirInvitacion = async () => {
    if (invitationProcessingRef.current) return;

    const token = localStorage.getItem("viarank_auth_token");
    if (!token) return;

    invitationProcessingRef.current = true;
    const codigo = sessionStorage.getItem("viarank_invitation_join_code");

    if (!eventId && !codigo?.trim()) {
      invitationProcessingRef.current = false;
      return;
    }

    if (!eventId && !window.confirm("¿Querés sumarte al grupo al que te invitaron?")) {
      sessionStorage.removeItem("viarank_invitation_group_id");
      sessionStorage.removeItem("viarank_invitation_join_code");
      invitationProcessingRef.current = false;
      return;
    }

    try {
      if (codigo?.trim()) {
        const respuestaIngreso = await fetch(
          `${API_URL}/api/groups/join`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              userId: user.id,
              joinCode: codigo.trim().toUpperCase(),
              expectedGroupId: groupId,
            }),
          }
        );

        if (cancelado) return;

        if (!respuestaIngreso.ok) {
          throw new Error("No se pudo validar el código de invitación");
        }

        await loadGroups();
      } else {
        const respuestaRanking = await fetch(
          `${API_URL}/api/groups/${encodeURIComponent(groupId)}/ranking`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (cancelado) return;

        if (!respuestaRanking.ok) {
          throw new Error("No se pudo acceder al grupo invitado");
        }
      }
      if (cancelado) return;

      const grupoAbierto = await loadGroupRanking(groupId);

      if (cancelado) return;

      if (!grupoAbierto) {
        throw new Error("No se pudo abrir el grupo de la invitación");
      }

      sessionStorage.removeItem("viarank_invitation_join_code");
    } catch (error) {
      if (cancelado) return;
      console.error("Error abriendo invitación:", error);
      alert("No se pudo abrir la invitación. Verificá que sea válida.");
    } finally {
      invitationProcessingRef.current = false;
    }
  };

  void abrirInvitacion();

  return () => {
    cancelado = true;
  };
}, [sessionRestoring, user?.id]);
useEffect(() => {
  if (selectedGroup) {
    loadGroupRanking(selectedGroup.id);
  }
}, [period, groupSexFilter]);

useEffect(() => {
  if (sessionRestoring || !user?.id) return;

  const groupId = publicidadReturnGroup.current;
  if (!groupId) return;

  publicidadReturnGroup.current = null;
  setOpeningGroupId(groupId);
  void loadGroupRanking(groupId);
}, [sessionRestoring, user?.id]);
  /* =====================================================
     ESTADO STRAVA
  ===================================================== */

  async function checkStrava() {
    try {
      setLoading(true);

      const authToken =
  localStorage.getItem(
    "viarank_auth_token"
  );

const response = await fetch(
  `${API_URL}/api/strava-status`,
  {
    headers: authToken
      ? {
          Authorization:
            `Bearer ${authToken}`,
        }
      : {},
  }
);

      const data = await response.json();

      console.log(
        "ESTADO STRAVA:",
        data
      );

      setConnected(Boolean(data.connected));
setUser(data.user || null);
    } catch (err) {
      console.error(
        "Error comprobando Strava:",
        err
      );

      setConnected(false);
    } finally {
      setLoading(false);
    }
  }
 async function requestEmailCode() {
  try {
    setEmailMessage("");

    if (emailMode === "register") {
      if (!termsAccepted) {
        setEmailMessage("Debés aceptar los Términos y Condiciones para crear tu cuenta.");
        return;
      }
      const firstName = emailFirstName.trim();
      const lastName = emailLastName.trim();
      const email = emailAddress.trim().toLowerCase();
      const pin = emailPin.trim();
      const pinConfirm = emailPinConfirm.trim();

      if (!firstName || !lastName || !email || !emailSex || !pin || !pinConfirm) {
        setEmailMessage(
          "Completá nombre, apellido, email, sexo y PIN."
        );
        return;
      }

      if (!/^\d{4}$/.test(pin)) {
        setEmailMessage("El PIN debe tener exactamente 4 números.");
        return;
      }

      if (pin !== pinConfirm) {
        setEmailMessage("Los dos PIN no coinciden.");
        return;
      }

      const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(email)) {
        setEmailMessage(
          "Revisá el email ingresado."
        );
        return;
      }

      const confirmado = window.confirm(
        `Revisá tus datos antes de crear la cuenta:\n\n` +
        `Nombre: ${firstName}\n` +
        `Apellido: ${lastName}\n` +
        `Email: ${email}\n` +
        `Sexo: ${emailSex === "FEMALE" ? "Femenino" : "Masculino"}\n\n` +
        `IMPORTANTE: revisá especialmente que tu email esté bien escrito.\n\n` +
        `¿Los datos son correctos?`
      );

      if (!confirmado) {
        return;
      }

      setEmailLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            sex: emailSex,
            pin,
            termsAccepted,
            isAdult: termsAccepted,
            termsAcceptedVersion: "2026-10-30",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setEmailMessage(
          data.error ||
            "No se pudo crear la cuenta"
        );
        return;
      }

      localStorage.setItem(
        "viarank_auth_token",
        data.authToken
      );

      localStorage.setItem(
        "viarank_refresh_token",
        data.refreshToken
      );

      setUser(data.user);
      setEmailMessage("");

      void checkStrava();
      return;
    }

    setEmailLoading(true);

    const response = await fetch(
      `${API_URL}/api/auth/request-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailAddress,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      setEmailMessage(
        data.error ||
          "No se pudo generar el código"
      );
      return;
    }

    setEmailStep("verify");
    setEmailMessage(
      "Código generado. Revisá el código de verificación."
    );
  } catch (error) {
    console.error(error);

    setEmailMessage(
      "No se pudo conectar con ViaRank"
    );
  } finally {
    setEmailLoading(false);
  }
}
  async function loginWithPin() {
    try {
      setEmailMessage("");

      const email = emailAddress.trim().toLowerCase();
      const pin = emailPin.trim();

      if (!email || !pin) {
        setEmailMessage("Ingresá tu email y PIN.");
        return;
      }

      if (!/^\d{4}$/.test(pin)) {
        setEmailMessage("El PIN debe tener exactamente 4 números.");
        return;
      }

      setEmailLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/login-pin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            pin,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setEmailMessage(
          data.error || "No se pudo ingresar"
        );
        return;
      }

      localStorage.setItem(
        "viarank_auth_token",
        data.authToken
      );

      localStorage.setItem(
        "viarank_refresh_token",
        data.refreshToken
      );

      setUser(data.user);
      setEmailMessage("");
      void checkStrava();
    } catch (error) {
      console.error(error);
      setEmailMessage("No se pudo conectar con ViaRank");
    } finally {
      setEmailLoading(false);
    }
  }

  async function verifyEmailCode() {
  try {
    setEmailLoading(true);
setEmailMessage("");

    const response = await fetch(
      `${API_URL}/api/auth/verify-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
       body: JSON.stringify({
  email: emailAddress,
  code: emailCode,
}),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      setEmailMessage(
        data.error || "No se pudo verificar el código"
      );
      return;
    }

    localStorage.setItem(
  "viarank_auth_token",
  data.authToken
);

localStorage.setItem(
  "viarank_refresh_token",
  data.refreshToken
);

setUser(data.user);

    setUser(data.user);
    await checkStrava();
    setEmailMessage("");
  } catch (error) {
    console.error(error);

    setEmailMessage(
  "No se pudo conectar con ViaRank"
);
  } finally {
    setEmailLoading(false);
  }
}
  /* =====================================================
     CARGAR RANKING
  ===================================================== */

  async function loadRanking() {
    try {
      setError("");

      const params = new URLSearchParams();

      if (sport) {
        params.set("sport", sport);
      }

      if (period) {
        params.set("period", period);
      }

      const url =
        `${API_URL}/api/ranking` +
        (params.toString()
          ? `?${params.toString()}`
          : "");

      console.log(
        "CARGANDO RANKING:",
        url
      );

      const response =
      await fetch(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
      });

      const data: RankingResponse =
        await response.json();

      console.log(
        "RANKING:",
        data
      );

      if (!response.ok) {
        throw new Error(
          "No se pudo cargar el ranking"
        );
      }

      setRanking(data.ranking || []);
    } catch (err) {
      console.error(
        "Error cargando ranking:",
        err
      );

      setError(
        "No se pudo cargar el ranking."
      );
    }
  }
async function loadMyActivityBySport() {
  if (!user?.id) return;

  const sports = [
    "RIDE", "RUN", "SWIM", "HIKE", "WALK",
    "WHEELCHAIR", "KAYAK", "ROW", "SAIL", "WINDSURF"
  ];

  try {
    const results = await Promise.all(
      sports.map(async (sportType) => {
        const params = new URLSearchParams({
          sport: sportType,
          period,
        });

        const response = await fetch(
          `${API_URL}/api/ranking?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
            },
          }
        );

        if (!response.ok) return null;

        const data: RankingResponse = await response.json();
        const athlete = (data.ranking || []).find(
          (item) => item.userId === user.id
        );

        return athlete
          ? [sportType, athlete] as const
          : null;
      })
    );

    const bySport: Record<string, RankingAthlete> = {};

    results.forEach((result) => {
      if (result) {
        bySport[result[0]] = result[1];
      }
    });

    setMyActivityBySport(bySport);
  } catch (err) {
    console.error("Error cargando actividad por deporte:", err);
  }
}
/* =====================================================
   CARGAR GRUPOS
===================================================== */

async function loadGroups(selectedSport?: string) {
  const sportToLoad =
    selectedSport !== undefined
      ? selectedSport
      : sport;

  if (!sportToLoad) {
    return;
  }

  const requestId = ++groupsRequestId.current;

  try {
    setGroupsLoading(true);

    const params = new URLSearchParams();

params.set(
  "sport",
  sportToLoad
);

    const url =
      `${API_URL}/api/groups` +
      (params.toString()
        ? `?${params.toString()}`
        : "");

    const response =
      await fetch(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
      });

    const data: GroupsResponse =
      await response.json();

    if (!response.ok) {
      throw new Error(
        "No se pudieron cargar los grupos"
      );
    }

    if (requestId === groupsRequestId.current) {
      setGroups(
        data.groups || []
      );
    }
  } catch (err) {
    console.error(
      "Error cargando grupos:",
      err
    );
  } finally {
    if (requestId === groupsRequestId.current) {
      setGroupsLoading(false);
    }
  }
}
/* =====================================================
   CARGAR USUARIOS - SUPER_ADMIN
===================================================== */

async function loadAdminGroups() {
  try {
    setAdminGroupsLoading(true);

    const response = await fetch(
      `${API_URL}/api/groups`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
      }
    );

    const data: GroupsResponse = await response.json();

    if (!response.ok) {
      throw new Error(
        data && "error" in data
          ? String((data as any).error)
          : "No se pudieron cargar los grupos de administración"
      );
    }

    setAdminGroups(data.groups || []);
  } catch (err) {
    console.error("Error cargando grupos de administración:", err);
    setAdminGroups([]);
  } finally {
    setAdminGroupsLoading(false);
  }
}

async function loadAdminUsers() {
  if (!isSuperAdmin) {
    return;
  }

  try {
    setAdminUsersLoading(true);

    const response = await fetch(
      `${API_URL}/api/users`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem(
            "viarank_auth_token"
          )}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          "No se pudieron cargar los usuarios"
      );
    }

    setAdminUsers(
      Array.isArray(data) ? data : []
    );
  } catch (err) {
    console.error(
      "Error cargando usuarios:",
      err
    );
  } finally {
    setAdminUsersLoading(false);
  }
}
async function deleteAdminUser(
  userId: string,
  userName: string
) {
  if (
    !confirm(
      `¿Seguro que querés eliminar a ${userName}? Esta acción eliminará también sus actividades, membresías y grupos administrados.`
    )
  ) {
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/users/${userId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem(
            "viarank_auth_token"
          )}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          "No se pudo eliminar el usuario"
      );
    }

    alert(
      data.message ||
        "Usuario eliminado correctamente"
    );

    await loadAdminUsers();
  } catch (err) {
    console.error(
      "Error eliminando usuario:",
      err
    );

    alert(
      err instanceof Error
        ? err.message
        : "No se pudo eliminar el usuario"
    );
  }
}

/* =====================================================
   UNIRSE A GRUPO POR CÓDIGO
===================================================== */

async function joinGroup() {
  try {
    if (!user?.id) {
      alert(
        "No se pudo identificar al usuario."
      );
      return;
    }

    if (!joinCode.trim()) {
      alert(
        "Ingresá un código de grupo."
      );
      return;
    }

    const response =
      await fetch(
        `${API_URL}/api/groups/join`,
        {
          method: "POST",

         headers: {
  "Content-Type":
    "application/json",

  Authorization:
    `Bearer ${localStorage.getItem(
      "viarank_auth_token"
    )}`,
},

          body: JSON.stringify({
            userId:
              user.id,

            joinCode:
              joinCode
                .trim()
                .toUpperCase(),
          }),
        }
      );

    const data =
      await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          "No se pudo ingresar al grupo"
      );
    }

    alert(
      "Te uniste al grupo correctamente."
    );

    setJoinCode("");

    await loadGroups();
  } catch (err) {
    console.error(
      "Error uniéndose al grupo:",
      err
    );

    alert(
      "No se pudo ingresar al grupo."
    );
  }
}
const historialPeriodoRef = useRef<{
    period: string;
    year: string;
    month: string;
  } | null>(null);

async function loadActivityHistory(
  athlete: RankingAthlete
) {
  if (!selectedGroup) return;

  try {
    setActivityHistoryLoading(true);
    setActivityHistory([]);
    setActivityHistoryAthlete(athlete);
    setError("");

    const params = new URLSearchParams({
      userId: athlete.userId,
      groupId: selectedGroup.id,
      sport: selectedGroup.sport,
    });

    if (historialPeriodoRef.current) {
      const h = historialPeriodoRef.current;
      params.set("period", h.period);
      params.set("year", h.year);
      params.set("month", h.month);
    }

const response = await fetch(
      `${API_URL}/api/activities/history?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem(
            "viarank_auth_token"
          )}`,
        },
      }
    );

    const data: ActivityHistoryResponse =
      await response.json();

    if (!response.ok) {
      throw new Error(
        (data as any).error ||
          "No se pudo cargar el historial."
      );
    }

    setActivityHistory(data.activities || []);
  } catch (err) {
    console.error(
      "Error cargando historial de actividades:",
      err
    );
    setError(
      "No se pudo cargar el historial de actividades."
    );
  } finally {
    setActivityHistoryLoading(false);
  }
}
async function resolveSpeedReview(
  reviewId: string,
  withdraw: boolean
) {
  if (!selectedGroup) {
    throw new Error("No hay un grupo seleccionado.");
  }

  const response = await fetch(
    `${API_URL}/api/groups/${selectedGroup.id}/activity-reviews/${reviewId}/resolve`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`
      },
      body: JSON.stringify({ withdraw })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "No se pudo resolver la alerta.");
  }

  await loadGroupRanking(selectedGroup.id);

  if (activityHistoryAthlete) {
    await loadActivityHistory(activityHistoryAthlete);
  }
}

async function applyActivityPenalty(
  activityIds: string[],
  resolutionPairs: Array<{
    firstActivityId: string;
    secondActivityId: string;
  }>
) {
  if (!selectedGroup) {
    throw new Error("No hay un grupo seleccionado.");
  }

  const response = await fetch(
    `${API_URL}/api/groups/${selectedGroup.id}/activity-penalties`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization:
          "Bearer " + localStorage.getItem(
            "viarank_auth_token"
          ),
      },
      body: JSON.stringify({
        activityIds,
        resolutionPairs,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
        "No se pudo aplicar la penalización."
    );
  }

  await loadGroupRanking(selectedGroup.id);

  if (activityHistoryAthlete) {
    await loadActivityHistory(
      activityHistoryAthlete
    );
  }

  return data;
}

/* =====================================================
   CARGAR RANKING DEL GRUPO
===================================================== */

async function loadGroupRanking(
  groupId: string
) {
  const requestId = ++groupRankingRequestId.current;
  try {
    setGroupRankingLoading(true);
    setError("");

    const params =
      new URLSearchParams();

   if (period) {
  params.set(
    "period",
    period
  );
}

if (groupSexFilter) {
  params.set(
    "sex",
    groupSexFilter
  );
}


   const url =
      `${API_URL}/api/groups/${groupId}/ranking` +
      (params.toString()
        ? `?${params.toString()}`
        : "");

   const response =
  await fetch(url, {
    headers: {
      Authorization:
        `Bearer ${localStorage.getItem(
          "viarank_auth_token"
        )}`,
    },
  });

    const data: GroupRankingResponse =
      await response.json();

    if (!response.ok) {
      throw new Error(
        "No se pudo cargar el ranking del grupo"
      );
    }

    if (requestId !== groupRankingRequestId.current) return false;

    setSelectedGroup(
      data.group
    );
    setOpeningGroupId(null);

    if (sessionStorage.getItem("viarank_invitation_group_id") === groupId) {
      sessionStorage.removeItem("viarank_invitation_group_id");
    }

    setGroupRanking(
      data.ranking || []
    );
    return true;
  } catch (err) {
    if (requestId !== groupRankingRequestId.current) return false;
    setOpeningGroupId(null);
    console.error(
      "Error cargando ranking del grupo:",
      err
    );

    alert(
      "No se pudo cargar el ranking del grupo."
    );
    return false;
  } finally {
    if (requestId === groupRankingRequestId.current) {
      setGroupRankingLoading(false);
    }
  }
}
/* =====================================================
   CREAR GRUPO
===================================================== */

async function createGroup() {
  try {
    if (!user?.id) {
      alert(
        "No se pudo identificar al usuario."
      );
      return;
    }

    if (!newGroupName.trim()) {
      alert(
        "Ingresá un nombre para el grupo."
      );
      return;
    }

    setCreatingGroup(true);

    const response = await fetch(
      `${API_URL}/api/groups`,
      {
        method: "POST",

        headers: {
  "Content-Type":
    "application/json",

  Authorization:
    `Bearer ${localStorage.getItem(
      "viarank_auth_token"
    )}`,
},

        body: JSON.stringify({
          name:
            newGroupName.trim(),

          sport:
            newGroupSport,

          visibility:
            newGroupVisibility,

          administratorId:
            user.id,
        }),
      }
    );

    const data =
      await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          "No se pudo crear el grupo"
      );
    }

    setNewGroupName("");
    setNewGroupSport("RIDE");
    setNewGroupVisibility("PUBLIC");

    await loadGroups();

    alert(
      `Grupo creado correctamente.\nCódigo de ingreso: ${data.group.joinCode}`
    );
  } catch (err) {
    console.error(
      "Error creando grupo:",
      err
    );

    alert(
      "No se pudo crear el grupo."
    );
  } finally {
    setCreatingGroup(false);
  }
}
/* =====================================================
   ELIMINAR GRUPO
===================================================== */
async function deleteGroup(
  groupId: string,
  groupName: string
) {
  if (!user?.id) {
    return;
  }

  const confirmed =
    window.confirm(
      `¿Seguro que querés eliminar el grupo "${groupName}"?`
    );

  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/groups/${groupId}`,
      {
        method: "DELETE",

        headers: {
          "Content-Type":
            "application/json",

          Authorization:
            `Bearer ${localStorage.getItem(
              "viarank_auth_token"
            )}`,
        },

        body: JSON.stringify({
          administratorId:
            user.id,
        }),
      }
    );

    const data =
      await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          "No se pudo eliminar el grupo"
      );
    }

    await loadGroups();

    alert(
      "Grupo eliminado correctamente."
    );
  } catch (err) {
    console.error(
      "Error eliminando grupo:",
      err
    );

    alert(
      "No se pudo eliminar el grupo."
    );
  }
}
/* =====================================================
   CARGAR MIEMBROS DEL GRUPO
===================================================== */

async function loadGroupMembers(
  group: SportGroup
) {
  try {
    setGroupMembersLoading(true);
    setAdminGroup(group);

   const response = await fetch(
  `${API_URL}/api/groups/${group.id}/members`,
  {
    headers: {
      Authorization:
        `Bearer ${localStorage.getItem(
          "viarank_auth_token"
        )}`,
    },
  }
);

    const data: GroupMembersResponse =
      await response.json();

    if (!response.ok) {
      throw new Error(
        "No se pudieron cargar los miembros"
      );
    }

    setGroupMembers(
      data.members || []
    );
  } catch (err) {
    console.error(
      "Error cargando miembros:",
      err
    );

    alert(
      "No se pudieron cargar los miembros del grupo."
    );
  } finally {
    setGroupMembersLoading(false);
  }
}

/* =====================================================
   QUITAR MIEMBRO DEL GRUPO
===================================================== */

async function updateGroupAdminPermission(
  groupId: string,
  memberUserId: string,
  isGroupAdmin: boolean
): Promise<void> {
  const response = await fetch(
    `${API_URL}/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberUserId)}/admin-permission`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
      },
      body: JSON.stringify({ isGroupAdmin }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "No se pudo actualizar el administrador."
    );
  }

  setGroupMembers((previous) =>
    previous.map((member) =>
      member.user.id === memberUserId
        ? { ...member, isGroupAdmin }
        : member
    )
  );
}
async function removeGroupMember(
  memberUserId: string,
  memberName: string
): Promise<void> {
  if (!adminGroup || !user?.id) {
    throw new Error("No hay un grupo seleccionado.");
  }

  const response = await fetch(
    `${API_URL}/api/groups/${encodeURIComponent(adminGroup.id)}/members/${encodeURIComponent(memberUserId)}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || `No se pudo quitar a ${memberName} del grupo.`
    );
  }

  await loadGroupMembers(adminGroup);
  await loadGroups();
}
  /* =====================================================
     ACTUALIZAR ACTIVIDADES DESDE STRAVA
  ===================================================== */

  async function refreshActivities() {
    try {
      setRefreshing(true);
      setError("");

      console.log(
        "Actualizando actividades desde Strava..."
      );

      const response = await fetch(
        `${API_URL}/api/strava-activities/import`,
       {
  method: "POST",

  headers: {
    Authorization:
      `Bearer ${localStorage.getItem(
        "viarank_auth_token"
      )}`,
  },
}
      );

      const data = await response.json();

      console.log(
        "IMPORTACIÓN STRAVA:",
        data
      );

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudieron importar las actividades"
        );
      }

      alert(
        `Strava respondió correctamente.\n\nActividades encontradas: ${data.stravaActivities}\nActividades importadas: ${data.imported}`
      );

      await loadRanking();
    } catch (err) {
      console.error(
        "Error actualizando actividades:",
        err
      );

      alert(
        "No se pudieron actualizar las actividades desde Strava."
      );
    } finally {
      setRefreshing(false);
    }
  }

  /* =====================================================
     CERRAR SESIÓN
  ===================================================== */

  async function logout() {
const refreshToken =
  localStorage.getItem(
    "viarank_refresh_token"
  );

if (refreshToken) {
  try {
    await fetch(
      `${API_URL}/api/auth/logout`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refreshToken,
        }),
      }
    );
  } catch (error) {
    console.error(
      "Error cerrando sesión en el servidor:",
      error
    );
  }
}

    localStorage.removeItem(
  "viarank_auth_token"
);

localStorage.removeItem(
  "viarank_refresh_token"
);

    setConnected(false);
    setUser(null);
    setRanking([]);

    window.location.reload();
  }

  /* =====================================================
     FORMATEAR TIEMPO
  ===================================================== */

  function formatTime(
    seconds: number
  ) {
    const hours = Math.floor(
      seconds / 3600
    );

    const minutes = Math.floor(
      (seconds % 3600) / 60
    );

    if (hours > 0) {
      return `${hours} h ${minutes} min`;
    }

    return `${minutes} min`;
  }

  
  /* =====================================================
     DEPORTE
  ===================================================== */

  function sportName(
    value: string
  ) {
    switch (value) {
      case "RIDE":
        return "🚴 Ciclismo";

      case "RUN":
        return "🏃 Carrera";

      case "SWIM":
        return "🏊 Natación";

      case "HIKE":
        return "🥾 Senderismo";

      case "WALK":
        return "🚶 Caminata";

      case "KAYAK":
        return "🛶 Kayak";

      case "ROW":
        return "🚣 Remo";

      case "WHEELCHAIR":
        return "♿ Silla de ruedas";

      case "SAIL":
        return "⛵ Vela";

      case "WINDSURF":
        return "🏄 Windsurf";

      default:
        return "Todos los deportes";
    }
  }
  /* =====================================================
     LOADING
  ===================================================== */

  

  /* =====================================================
     PANTALLA SIN CONEXIÓN
  ===================================================== */

  if (sessionRestoring) {
    const deportesInicio = [
      ["Ciclismo", sportCiclismo],
      ["Carrera", sportCarrera],
      ["Natación", sportNatacion],
      ["Senderismo", sportSenderismo],
      ["Caminata", sportCaminata],
      ["Silla de ruedas", sportSillaRuedas],
      ["Kayak", sportKayak],
      ["Remo", sportRemo],
      ["Vela", sportVela],
      ["Windsurf", sportWindsurf],
    ];

    return (
      <div style={{
        ...styles.page,
        minHeight: "100dvh",
        padding: "20px 14px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "24px",
      }}>
        <img
          src={viarankHeaderLogo}
          alt="ViaRank"
          style={{ width: "min(290px, 75vw)", height: "auto" }}
        />

        <div style={{
          color: "#ffffff",
          textAlign: "center",
          fontSize: "clamp(24px, 5vw, 34px)",
          fontWeight: 900,
          lineHeight: 1.15,
        }}>
          Más que kilómetros,
          <div style={{ color: "#ff4f00" }}>una comunidad</div>
        </div>

        <div style={{
          width: "100%",
          maxWidth: "700px",
          display: "flex",
          gap: "9px",
          overflowX: "auto",
          padding: "8px 2px 14px",
        }}>
          {deportesInicio.map(([nombre, imagen]) => (
            <div key={nombre} style={{
              position: "relative",
              width: "85px",
              minWidth: "85px",
              height: "115px",
              borderRadius: "14px",
              overflow: "hidden",
              border: "2px solid rgba(255,255,255,0.65)",
            }}>
              <img
                src={imagen}
                alt={nombre}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              <div style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                padding: "7px 3px",
                boxSizing: "border-box",
                background: "linear-gradient(transparent 40%, rgba(0,0,0,0.85))",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 800,
                textAlign: "center",
              }}>
                {nombre}
              </div>
            </div>
          ))}
        </div>

        <style>{`
          @keyframes vrInicioGiro {
            to { transform: rotate(360deg); }
          }
        `}</style>
        <div aria-hidden="true" style={{
          width: "48px",
          height: "48px",
          border: "5px solid rgba(56,189,248,0.20)",
          borderTopColor: "#38bdf8",
          borderRadius: "50%",
          animation: "vrInicioGiro 0.85s linear infinite",
          flexShrink: 0,
        }} />
        <div role="status" style={{
          color: "#7dd3fc",
          fontSize: "14px",
          fontWeight: 600,
          textAlign: "center",
        }}>
          Preparando tu comunidad deportiva...
        </div>
      </div>
    );
  }
  if (!user) {
    return (
      <div
        style={{
          ...styles.page,
          minHeight: "100vh",
          backgroundImage: `
  radial-gradient(circle at 75% 20%, rgba(0, 119, 255, 0.32) 0%, transparent 38%),
  radial-gradient(circle at 15% 85%, rgba(255, 94, 0, 0.12) 0%, transparent 32%),
  linear-gradient(135deg, #050b18 0%, #081a35 48%, #06285a 100%)
`,
backgroundSize: "cover",
backgroundPosition: "center",
backgroundRepeat: "no-repeat",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            ...styles.loginCard,
            width: "100%",
            maxWidth: "620px",
            padding: "42px 32px",
            borderRadius: "28px",
            background: "rgba(10, 22, 40, 0.88)",
            border: "1px solid rgba(255, 255, 255, 0.16)",
            boxShadow: "0 24px 70px rgba(0, 0, 0, 0.35)",
            backdropFilter: "blur(10px)",
            textAlign: "center",
            boxSizing: "border-box",
          }}
        >
          <img
            src={viarankHeaderLogo}
            alt="ViaRank"
            style={{
              width: "min(330px, 82vw)",
              maxWidth: "100%",
              height: "auto",
              display: "block",
              margin: "0 auto 28px",
            }}
          />

          {authScreen === "welcome" ? (
            <>
              <h1
                style={{
                  margin: "0 0 12px",
                  color: "#ffffff",
                  fontSize: "clamp(28px, 5vw, 40px)",
                  lineHeight: 1.08,
                  fontWeight: 800,
                }}
              >
                Bienvenido a ViaRank
              </h1>

              <p
                style={{
                  margin: "0 auto 28px",
                  color: "#d5dbea",
                  fontSize: "17px",
                  lineHeight: 1.5,
                }}
              >
                Elegí cómo querés comenzar.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  maxWidth: "420px",
                  margin: "0 auto",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode("login");
                    setEmailStep("request");
                    setEmailMessage("");
                    setAuthScreen("login");
                  }}
                  style={{
                    padding: "16px 18px",
                    borderRadius: "12px",
                    border: "none",
                    background: "#38bdf8",
                    color: "#061426",
                    fontSize: "17px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Ingresar a tu cuenta
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmailMode("register");
                    setEmailStep("request");
                    setEmailMessage("");
                    setAuthScreen("register");
                  }}
                  style={{
                    padding: "16px 18px",
                    borderRadius: "12px",
                    border: "1px solid #38bdf8",
                    background: "#0f2f57",
                    color: "#ffffff",
                    fontSize: "17px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Crear tu cuenta
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setAuthScreen("welcome");
                  setEmailStep("request");
                  setEmailMessage("");
                }}
                style={{
                  display: "block",
                  margin: "0 0 18px",
                  padding: 0,
                  border: "none",
                  background: "transparent",
                  color: "#93c5fd",
                  fontSize: "15px",
                  cursor: "pointer",
                }}
              >
                ← Volver
              </button>

              <h1
                style={{
                  margin: "0 0 18px",
                  color: "#ffffff",
                  fontSize: "clamp(28px, 5vw, 40px)",
                  lineHeight: 1.08,
                  fontWeight: 800,
                }}
              >
                {authScreen === "register"
                  ? "Crear tu cuenta"
                  : "Ingresar a tu cuenta"}
              </h1>

                    {emailStep === "request" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                maxWidth: "420px",
                margin: "0 auto",
              }}
            >
              <p
                style={{
                  margin: "0 0 10px",
                  color: "#d5dbea",
                  fontSize: "17px",
                  lineHeight: 1.5,
                }}
              >
                {emailMode === "register" ? "Completá tus datos para crear tu cuenta." : "Ingresá con tu email y PIN."}
              </p>
              {emailMode === "register" && (
              <>
              <input
                type="text"
                autoComplete="off"
                placeholder="Nombre"
                value={emailFirstName}
onChange={(e) =>
  setEmailFirstName(e.target.value)
}
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  fontSize: "16px",
                   background: "#ffffff",

color: "#111827",
caretColor: "#111827",
                }}
              />

              <input
                type="text"
                autoComplete="off"
                placeholder="Apellido"
               value={emailLastName}
onChange={(e) =>
  setEmailLastName(e.target.value)
}
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  fontSize: "16px",
       background: "#ffffff",
color: "#111827",
caretColor: "#111827",
                }}
              />
          </>
           )}
             <input
  type="email"
  autoComplete="email"
placeholder="Email"
value={emailAddress}
onChange={(e) =>
  setEmailAddress(e.target.value)
}
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  fontSize: "16px",
                 background: "#ffffff",
color: "#111827",
caretColor: "#111827",
                }}
              />
{emailMode === "register" && (
<select
  value={emailSex}
  onChange={(e) =>
    setEmailSex(
      e.target.value as "MALE" | "FEMALE" | ""
    )
  }
  style={{
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    fontSize: "16px",
    width: "100%",
    boxSizing: "border-box",
    background: "#0f2f57",
color: "#ffffff",
  }}
>
  <option value="">Seleccioná sexo</option>
  <option value="FEMALE">Femenino</option>
  <option value="MALE">Masculino</option>
</select>
)}
{emailMode === "register" && (
  <>
    <input
      type="password"
      inputMode="numeric"
      autoComplete="new-password"
      maxLength={4}
      placeholder="PIN de 4 dígitos"
      value={emailPin}
      onChange={(e) =>
        setEmailPin(e.target.value.replace(/\D/g, "").slice(0, 4))
      }
      style={{
        padding: "14px 16px",
        borderRadius: "12px",
        border: "1px solid #cbd5e1",
        fontSize: "16px",
        background: "#ffffff",
        color: "#111827",
        caretColor: "#111827",
      }}
    />

    <input
      type="password"
      inputMode="numeric"
      autoComplete="new-password"
      maxLength={4}
      placeholder="Repetir PIN"
      value={emailPinConfirm}
      onChange={(e) =>
        setEmailPinConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))
      }
      style={{
        padding: "14px 16px",
        borderRadius: "12px",
        border: "1px solid #cbd5e1",
        fontSize: "16px",
        background: "#ffffff",
        color: "#111827",
        caretColor: "#111827",
      }}
    />
  </>
)}
{emailMode === "register" && (
  <div style={{
    padding: "16px",
    borderRadius: "14px",
    border: "1px solid #38bdf8",
    background: "#0b2949",
    color: "#ffffff",
    fontSize: "14px",
    lineHeight: 1.5
  }}>
    <div style={{ fontWeight: 700, marginBottom: "8px" }}>
      Términos y Condiciones de ViaRank
    </div>

    <button
      type="button"
      onClick={() => setShowTerms(!showTerms)}
      style={{
        background: "transparent",
        border: "none",
        color: "#7dd3fc",
        textDecoration: "underline",
        padding: 0,
        cursor: "pointer",
        fontWeight: 600
      }}
    >
      {showTerms ? "Ocultar términos" : "Leer términos completos"}
    </button>

    {showTerms && (
      <div style={{
        marginTop: "12px",
        padding: "12px",
        maxHeight: "240px",
        overflowY: "auto",
        background: "#061c33",
        borderRadius: "10px",
        whiteSpace: "pre-line"
      }}>
        {"VIARANK — TÉRMINOS Y CONDICIONES DE USO\nVersión: 30 de octubre de 2026 (2026-10-30)\n\n1. ACEPTACIÓN\nAl crear una cuenta, el usuario declara ser mayor de 18 años, haber leído y aceptado estos Términos y Condiciones y haber tomado conocimiento de la Política de Privacidad. ViaRank registra la fecha, hora y versión de la aceptación.\n\n2. DESCRIPCIÓN DEL SERVICIO\nViaRank permite registrar actividades deportivas, consultar rankings, integrar fuentes externas, participar en grupos y gestionar eventos. Sus funcionalidades pueden cambiar por razones técnicas, operativas o de seguridad.\n\n3. REGISTRO Y SEGURIDAD\nEl usuario debe proporcionar información veraz y proteger su PIN. No está permitido suplantar identidades, crear cuentas fraudulentas ni utilizar datos ajenos sin autorización.\n\n4. ACTIVIDADES DEPORTIVAS\nLas actividades pueden registrarse mediante ViaRank o importarse desde servicios compatibles. Las mediciones de GPS, distancia, velocidad, tiempo y elevación pueden contener errores. ViaRank no garantiza su precisión absoluta.\n\n5. RANKINGS Y GRUPOS\nLos rankings muestran resultados según los datos disponibles, el deporte, el grupo y el período seleccionado. No constituyen certificaciones oficiales. Cada grupo puede establecer normas compatibles con las condiciones de ViaRank.\n\n6. INTEGRIDAD DEPORTIVA\nViaRank podrá detectar actividades duplicadas, superpuestas o inconsistentes. Una advertencia no implica necesariamente fraude. Podrán aplicarse medidas proporcionadas, considerando posibles errores técnicos y mecanismos de revisión.\n\n7. SALUD Y SEGURIDAD\nLa actividad deportiva implica riesgos. Cada participante debe evaluar su condición física, utilizar equipamiento adecuado, respetar las normas de seguridad y solicitar orientación profesional cuando corresponda. ViaRank no presta servicios médicos.\n\n8. EVENTOS ORGANIZADOS POR TERCEROS\nViaRank proporciona herramientas para publicar eventos y gestionar inscripciones. Salvo indicación expresa en contrario, no organiza, dirige ni supervisa presencialmente los eventos creados por terceros. El organizador debe comunicar las condiciones del evento y cada participante debe evaluar los riesgos.\n\n9. CONDICIONES PARTICULARES DE EVENTOS\nLos organizadores podrán establecer condiciones específicas compatibles con la legislación aplicable. Cuando se requiera una aceptación adicional, esta deberá presentarse separadamente. Aceptar estos términos generales no implica aceptar automáticamente las condiciones de todos los eventos.\n\n10. CLIMA E INFORMACIÓN EXTERNA\nLos pronósticos, mapas y otros datos externos son orientativos y pueden cambiar. Los estados de los eventos reflejan la información comunicada por sus responsables y no garantizan la seguridad de la actividad.\n\n11. SERVICIOS DE TERCEROS\nLas conexiones con Strava y otros servicios dependen de sus permisos, condiciones y disponibilidad. ViaRank no controla el funcionamiento permanente de esas plataformas.\n\n12. PRIVACIDAD Y DATOS PERSONALES\nViaRank trata información necesaria para gestionar cuentas, actividades, rankings, grupos y eventos. Algunas funciones pueden utilizar datos de ubicación y recorridos. Las finalidades, condiciones y derechos correspondientes se describen en la Política de Privacidad de ViaRank.\n\n13. VISIBILIDAD DE INFORMACIÓN\nLa información compartida dentro de un grupo puede ser visible para otros integrantes según los permisos disponibles. Los administradores deben utilizar los datos de los participantes únicamente para fines legítimos de gestión.\n\n14. CONDUCTAS PROHIBIDAS\nSe prohíben la falsificación deliberada de actividades, la manipulación fraudulenta de rankings, la suplantación de identidad, el acoso, la publicación de información engañosa, el acceso no autorizado y las conductas contrarias a la ley.\n\n15. MODERACIÓN Y SUSPENSIÓN\nAnte incumplimientos, ViaRank podrá adoptar medidas razonables y proporcionales, incluidas advertencias, restricciones, suspensión o eliminación de cuentas, respetando los derechos de los usuarios.\n\n16. DISPONIBILIDAD\nViaRank procurará mantener sus servicios operativos, pero pueden existir interrupciones por mantenimiento, fallas técnicas, conectividad o servicios externos.\n\n17. RESPONSABILIDAD\nViaRank ofrece herramientas digitales y no garantiza resultados deportivos, ausencia de lesiones, exactitud absoluta de mediciones ni seguridad de eventos de terceros. Ninguna disposición limita responsabilidades que legalmente no puedan excluirse ni derechos irrenunciables.\n\n18. MODIFICACIONES\nViaRank podrá actualizar estos términos. Cada versión tendrá una identificación y fecha. Ante cambios relevantes, podrá informar a los usuarios y solicitar una nueva aceptación cuando corresponda.\n\n19. BAJA DE CUENTA Y DERECHOS\nLos usuarios podrán solicitar la baja de su cuenta y ejercer sus derechos sobre los datos personales conforme a la legislación aplicable y la Política de Privacidad, considerando las obligaciones legales de conservación.\n\n20. LEGISLACIÓN APLICABLE\nEstos términos se interpretarán conforme a la legislación aplicable en la República Argentina, sin perjuicio de las normas imperativas de protección de usuarios y consumidores.\n\n21. CONTACTO\nLas consultas sobre los términos, el servicio y los derechos de los usuarios podrán realizarse mediante los canales oficiales de contacto publicados por ViaRank."}
        <div style={{ marginTop: "14px" }}>
          <a
            href="/support"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#7dd3fc", textDecoration: "underline" }}
          >
            Consultar Política de Privacidad
          </a>
        </div>
      </div>
    )}
    <label style={{
      display: "flex",
      alignItems: "flex-start",
      gap: "10px",
      marginTop: "14px",
      cursor: "pointer"
    }}>
      <input
        type="checkbox"
        checked={termsAccepted}
        onChange={(e) => setTermsAccepted(e.target.checked)}
        style={{ width: "20px", height: "20px", flexShrink: 0 }}
      />
      <span>
        Declaro ser mayor de 18 años, haber leído y aceptado los Términos y
        Condiciones de ViaRank y haber tomado conocimiento de su Política
        de Privacidad.
      </span>
    </label>
  </div>
)}
{emailMode === "login" && (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "12px",
      width: "100%",
    }}
  >
    <input
      type="password"
      inputMode="numeric"
      autoComplete="current-password"
      maxLength={4}
      placeholder="PIN de 4 dígitos"
      value={emailPin}
      onChange={(e) =>
        setEmailPin(e.target.value.replace(/\D/g, "").slice(0, 4))
      }
      style={{
        padding: "14px 16px",
        borderRadius: "12px",
        border: "1px solid #cbd5e1",
        fontSize: "16px",
        background: "#ffffff",
        color: "#111827",
        caretColor: "#111827",
        flex: "1 1 auto",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    />

    <button
      type="button"
      onClick={requestEmailCode}
      disabled={emailLoading}
      style={{
        flex: "0 0 145px",
        padding: 0,
        border: "none",
        background: "transparent",
        color: "#38bdf8",
        fontSize: "13px",
        fontWeight: 700,
        lineHeight: 1.25,
        textAlign: "left",
        cursor: "pointer",
      }}
    >
      <span style={{ display: "block" }}>¿Todavía no tenés PIN?</span>
      <span style={{ display: "block" }}>Ingresá solo con tu email</span>
    </button>
  </div>
)}
              <button
                
                onClick={emailMode === "register" ? requestEmailCode : loginWithPin}
disabled={emailLoading || (emailMode === "register" && !termsAccepted)}
                style={{
                  padding: "14px 18px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "16px",

                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
               {emailLoading
  ? emailMode === "register"
    ? "Creando cuenta..."
    : "Ingresando..."
  : emailMode === "register"
    ? "Crear cuenta"
    : "Ingresar"}
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                maxWidth: "420px",
                margin: "0 auto",
              }}
            >
              <p
                style={{
                  margin: "0 0 10px",
                  color: "#d5dbea",
                  fontSize: "17px",
                }}
              >
                Ingresá el código de 6 dígitos.
              </p>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Código"
               value={emailCode}
onChange={(e) =>
  setEmailCode(e.target.value)
}
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  fontSize: "20px",
                  textAlign: "center",
                  letterSpacing: "6px",
                background: "#ffffff",
color: "#111827",
caretColor: "#111827",
                }}
              />

              <button
               onClick={verifyEmailCode}
disabled={emailLoading || (emailMode === "register" && !termsAccepted)}
                style={{
                  padding: "14px 18px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "16px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {emailLoading
  ? "Verificando..."
  : "Ingresar a ViaRank"}
              </button>
            </div>
          )}

       {emailMessage && (
            <p
              style={{
                margin: "14px 0",
                color: "#ffffff",
                fontSize: "14px",
              }}
            >
              {emailMessage}
            </p>
          )}
            </>
          )}

               </div>
      </div>
    );
  }
  async function createGroupEvent(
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
      details?: Record<string, unknown> | null;
      status?: string;
    }
  ) {
    const response = await fetch(
      `${API_URL}/api/groups/${groupId}/events`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
        body: JSON.stringify(eventData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No se pudo guardar el evento");
    }

    return data.event;
  }
  async function updateGroupProfile(
    groupId: string,
    profile: { description: string | null; imageUrl: string | null; coverImageUrl: string | null }
  ): Promise<void> {
    const response = await fetch(
      `${API_URL}/api/groups/${encodeURIComponent(groupId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
        },
        body: JSON.stringify(profile),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No se pudo actualizar el perfil del grupo");
    }

    setSelectedGroup((previous) =>
      previous?.id === groupId
        ? {
            ...previous,
            description: data.group.description,
            imageUrl: data.group.imageUrl,
            coverImageUrl: data.group.coverImageUrl,
          }
        : previous
    );
  }
  if (showSuperAdmin && isSuperAdmin) {
    return (
      <SuperAdminPage
        onBack={() => setShowSuperAdmin(false)}
        user={user}
        groups={adminGroups}
        groupsLoading={adminGroupsLoading}
        adminUsers={adminUsers}
        adminUsersLoading={adminUsersLoading}
        groupMembers={groupMembers}
        groupMembersLoading={groupMembersLoading}
        onOpenGroup={loadGroupMembers}
        onRemoveGroupMember={removeGroupMember}
      />
    );
  }
  if (openingGroupId && !selectedGroup) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #06182d, #103a63)",
        color: "#eaf5ff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        textAlign: "center",
        padding: 24
      }}>
        <div style={{ fontSize: 25, fontWeight: 900, color: "#ff8a00" }}>
          ViaRank
        </div>
        <div style={{ fontSize: 18, fontWeight: 700 }}>
          Abriendo grupo...
        </div>
        <div style={{ fontSize: 13, color: "#9bc9e9" }}>
          Cargando ranking y permisos
        </div>
        <button
          type="button"
          onClick={() => {
            groupRankingRequestId.current++;
            setOpeningGroupId(null);
            setGroupRankingLoading(false);
          }}
          style={{
            padding: "10px 22px",
            borderRadius: 10,
            border: "1px solid #278bd3",
            background: "#103e6c",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          Volver
        </button>
      </div>
    );
  }

  if (selectedGroup) {
    return (
      <GroupPage
        group={selectedGroup}
        ranking={groupRanking}
        loading={groupRankingLoading}
        period={period}
        sexFilter={groupSexFilter}
        profilePicture={user?.profilePicture}
        activityHistory={activityHistory}
        activityHistoryLoading={activityHistoryLoading}
        activityHistoryAthlete={activityHistoryAthlete}
        canApplyPenalty={user?.role === "SUPER_ADMIN" || selectedGroup.administrator.id === user?.id || selectedGroup.canManageVar === true}
        onApplyPenalty={applyActivityPenalty}
     onResolveSpeedReview={resolveSpeedReview}
        canCreateEvents={selectedGroup.canCreateEvents === true}
        isSuperAdmin={isSuperAdmin}
        currentUserId={user?.id ?? null}
        apiUrl={API_URL}
        invitationEventId={sessionStorage.getItem("viarank_invitation_event_id")}
        onUpdateGroupProfile={updateGroupProfile}
        onUpdateGroupAdminPermission={updateGroupAdminPermission}
        onCreateEvent={createGroupEvent}
        onPeriodChange={setPeriod}
        onSexFilterChange={setGroupSexFilter}
        onBack={() => {
          groupRankingRequestId.current++;
          setOpeningGroupId(null);
          setGroupRankingLoading(false);
          setSelectedGroup(null);
          setGroupRanking([]);
        }}
        onHistoryPeriodChange={(selection) => {
          historialPeriodoRef.current = selection;
          setActivityHistoryAthlete(null);
          setActivityHistory([]);
        }}
        onOpenAthlete={(athlete) => {
          if (activityHistoryAthlete?.userId === athlete.userId) {
            setActivityHistoryAthlete(null);
            setActivityHistory([]);
          } else {
            loadActivityHistory(athlete);
          }
        }}
      />
    );
  }

  if (sportPage) {
      const sportImages: Record<string, string> = {
        RIDE: sportCiclismo,
        RUN: sportCarrera,
        SWIM: sportNatacion,
        HIKE: sportSenderismo,
        WALK: sportCaminata,
        WHEELCHAIR: sportSillaRuedas,
        KAYAK: sportKayak,
        ROW: sportRemo,
        SAIL: sportVela,
        WINDSURF: sportWindsurf,
      };

      const cleanSportName = sportName(sportPage)
        .replace(/^[^\p{L}]+/u, "")
        .trim();

      return (
        <SportPage
          sport={sportPage}
          sportName={cleanSportName}
          sportImage={sportImages[sportPage]}
          athlete={myActivityBySport[sportPage]}
          groups={groups}
          groupsLoading={groupsLoading}
          period={period}
          profilePicture={user?.profilePicture}
          user={user}
          canAccessGroupAdmin={isSuperAdmin}
          isSuperAdmin={isSuperAdmin}
          onCreateGroup={() => {
            setSportPage(null);
            setSport("");
            setShowCreateGroup(true);
          }}
          onOpenAdmin={() => {
            void loadAdminGroups();
            setShowSuperAdmin(true);
          }}
          onLogout={logout}
          joinCode={joinCode}
          onPeriodChange={setPeriod}
          onJoinCodeChange={setJoinCode}
          onJoin={joinGroup}
          onBack={() => {
            setSportPage(null);
            setSport("");
          }}
          onOpenSport={(nextSport) => {
            setSport(nextSport);
            setSportPage(nextSport);
          }}
          onOpenGroup={(groupId) => {
            window.scrollTo(0, 0);
            setOpeningGroupId(groupId);
            setGroupRanking([]);
            void loadGroupRanking(groupId);
          }}
        />
      );
    }

  /* =====================================================
     PANTALLA PRINCIPAL
  ===================================================== */

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* HEADER */}

        <header
          style={{
            position: "relative",
            zIndex: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            padding: isMobile ? "12px 14px" : "14px 22px",
             marginBottom: isMobile ? "12px" : "22px",
            background: "#111827",
            borderRadius: "18px",
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.16)",
            flexWrap: "nowrap",
          }}
        >
          {/* LOGO */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <img
              src={viarankHeaderLogo}
              alt="ViaRank"
              style={{
                width: isMobile ? "190px" : "285px",
                height: isMobile ? "48px" : "58px",
                objectFit: "contain",
                objectPosition: "left center",
                display: "block",
              }}
            />
          </div>
          {/* ZONA DERECHA */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: isMobile ? "8px" : "12px",
              marginLeft: "auto",
              flex: "0 1 auto",
              minWidth: 0,
            }}
          >
            {/* ATLETA */}
            <div style={{ position: "relative", width: "48px", height: "48px", marginLeft: "auto", flexShrink: 0 }}>
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt="Perfil"
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "2px solid #1594ff",
                    boxSizing: "border-box",
                  }}
                />
              ) : (
                <div style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  background: "#374151",
                  border: "2px solid #1594ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  👤
                </div>
              )}
               <style>{`
                 @keyframes viarankUpdateBlink {
                   0%, 49% { opacity: 1; }
                   50%, 100% { opacity: 0; }
                 }
               `}</style>
               <span style={{
                 position: "absolute",
                 right: "-1px",
                 bottom: "1px",
                 width: "11px",
                 height: "11px",
                 borderRadius: "50%",
                 background: (updateStatus !== "current") ? "#ff3030" : "#19df66",
                 border: "2px solid #111827",
                 animation: (updateStatus !== "current")
                   ? "viarankUpdateBlink 2s steps(1, end) infinite"
                   : "none",
               }} />
               {updateStatus !== "current" && (
                 <div
                   style={{
                     position: "absolute",
                     right: "-16px",
                     bottom: "0px",
                     zIndex: 100,
                   }}
                   onMouseEnter={() => {
                     if (window.matchMedia("(hover: hover)").matches) {
                       setUpdateNoticeOpen(true);
                     }
                   }}
                   onMouseLeave={() => setUpdateNoticeOpen(false)}
                 >
                   <button
                     type="button"
                     aria-label="Información sobre actualización disponible"
                     onClick={() => setUpdateNoticeOpen((value) => !value)}
                     style={{
                       background: "transparent",
                       border: "none",
                       color: "#57d8ff",
                       fontSize: "16px",
                       fontWeight: 800,
                       cursor: "pointer",
                       padding: "10px",
                     }}
                   >
                     ?
                   </button>
                   {updateNoticeOpen && (
                     <div
                       role="dialog"
                       aria-label="Actualización disponible"
                       style={{
                         position: "absolute",
                         top: "26px",
                         right: "0",
                         width: "250px",
                         maxWidth: "calc(100vw - 24px)",
                         background: "#102b4b",
                         border: "1px solid #1594ff",
                         borderRadius: "12px",
                         padding: "14px",
                         boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                         color: "#ffffff",
                         fontSize: "13px",
                         lineHeight: 1.45,
                         zIndex: 1000,
                       }}
                     >
                       <strong style={{ color: "#57d8ff" }}>
                         Actualización disponible
                       </strong>
                       <p style={{ margin: "8px 0 12px" }}>
  {updateStatus === "available"
    ? "Hay una nueva versión de ViaRank disponible en Google Play."
    : "No pudimos comprobar si hay una actualización. Podés verificarlo en Google Play."}
</p>
                       <div style={{ display: "flex", gap: "8px" }}>
                         <button
                           type="button"
                           onClick={() => {
                             void openViaRankGooglePlay()
                               .then(() => setUpdateNoticeOpen(false))
                               .catch(() => {
                                 window.alert("No se pudo abrir Google Play. Intentá nuevamente.");
                               });
                           }}
                           style={{
                             background: "#0877d9",
                             color: "#fff",
                             border: "none",
                             borderRadius: "7px",
                             padding: "7px 10px",
                             cursor: "pointer",
                             fontWeight: 700,
                           }}
                         >
                           Actualizar
                         </button>
                         <button
                           type="button"
                           onClick={() => setUpdateNoticeOpen(false)}
                           style={{
                             background: "#29435d",
                             color: "#fff",
                             border: "none",
                             borderRadius: "7px",
                             padding: "7px 10px",
                             cursor: "pointer",
                           }}
                         >
                           Más tarde
                         </button>
                       </div>
                     </div>
                   )}
                 </div>
               )}
            </div>
            {/* MENU */}
            <div
              style={{
                position: "relative",
                flexShrink: 0,
                transform: "translateX(20px)",
              }}
            >
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Abrir menú"
                style={{
                  position: "relative",
                  zIndex: 102,
                  width: "40px",
                  height: "40px",
                  borderRadius: "0px",
                  border: "none",
                  background: "transparent",
                  color: "#20baff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  fontSize: "29px",
                  lineHeight: 1,
                }}
              >
                ⋮
              </button>

              {menuOpen && (
                <>
                  <div
                    onClick={() => setMenuOpen(false)}
                    style={{
                      position: "fixed",
                      inset: 0,
                      zIndex: 100,
                    }}
                  />

                  <div
                    style={{
  position: "absolute",
  right: 0,
  top: "46px",
  width: "176px",
  background: "#071d38",
  borderRadius: "14px",
  padding: "5px",
  boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
  border: "1px solid #148cff",
  zIndex: 103,
}}
                  >

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setShowCreateGroup(true);

                        window.setTimeout(() => {
                          document
                            .getElementById("mis-grupos-viarank")
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                        }, 100);
                      }}
                      style={{
                        width: "100%",
                        marginTop: "2px",
                        padding: "7px 10px",
                        border: "none",
                        background: "transparent",
                        borderRadius: "9px",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#f8fafc",
                      }}
                    >
                      Crear grupo
                    </button>

                                        <div
                      style={{
                        height: "1px",
                        background: "rgba(20,140,255,0.35)",
                        margin: "2px 7px",
                      }}
                    />
                  <button
  onClick={() => {
    setMenuOpen(false);
    navigate("/viajes/empresa", { state: { user } });
  }}
  style={{
    width: "100%",
    padding: "7px 10px",
    border: "none",
    background: "transparent",
    borderRadius: "9px",
    textAlign: "left",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: 600,
    color: "#f8fafc",
  }}
>
  ViaRank Viajes
</button>
<div
  style={{
    height: "1px",
    background: "rgba(20,140,255,0.35)",
    margin: "2px 7px",
  }}
/>
{isSuperAdmin && (
  <button
    onClick={() => {
      setMenuOpen(false);
      void loadAdminGroups();
      setShowSuperAdmin(true);
    }}
    style={{
      width: "100%",
      padding: "7px 10px",
      border: "none",
      background: "transparent",
      borderRadius: "7px",
      textAlign: "left",
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: 600,
      color: "#f8fafc",
    }}
  >
    Administración
  </button>
)}

<div style={{ height: "1px", background: "rgba(20,140,255,0.35)", margin: "2px 7px" }} />

                 
                 <button
  onClick={() => {
    setMenuOpen(false);
    navigate("/validar-actividad", { state: { user } });
  }}
  style={{
    width: "100%",
    padding: "7px 10px",
    border: "none",
    background: "transparent",
    borderRadius: "9px",
    textAlign: "left",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: 600,
    color: "#f8fafc",
  }}
>
  Conectar dispositivo
</button>

<div
  style={{
    height: "1px",
    background: "rgba(20,140,255,0.35)",
    margin: "2px 7px",
  }}
/>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/mi-perfil", { state: { user } });
                      }}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "none",
                        background: "transparent",
                        borderRadius: "9px",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#f8fafc",
                      }}
                    >
                      Mi perfil
                    </button>

                    <div
                      style={{
                        height: "1px",
                        background: "rgba(20,140,255,0.35)",
                        margin: "2px 7px",
                      }}
                    />

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/support", { state: { user } });
                      }}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "none",
                        background: "transparent",
                        borderRadius: "9px",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#f8fafc",
                      }}
                    >
                      Soporte y privacidad
                    </button>

                    <div
                      style={{
                        height: "1px",
                        background: "rgba(20,140,255,0.35)",
                        margin: "2px 7px",
                      }}
                    />

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      style={{
                        width: "100%",
                        marginTop: "2px",
                        padding: "7px 10px",
                        border: "none",
                        background: "transparent",
                        borderRadius: "9px",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#f8fafc",
                      }}
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* PORTADA VIARANK */}

        <section
          style={{
            position: "relative",
             minHeight: isMobile ? "calc(100dvh - 190px)" : "500px",
             marginBottom: isMobile ? "14px" : "26px",
            borderRadius: "22px",
            overflow: "hidden",
            backgroundImage: `linear-gradient(
              90deg,
              rgba(8, 18, 32, 0.84) 0%,
              rgba(8, 18, 32, 0.55) 42%,
              rgba(8, 18, 32, 0.12) 72%
            ), url(${heroImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            boxShadow: "0 12px 32px rgba(15, 23, 42, 0.18)",
          }}
        >
          {/* TEXTO PORTADA */}

          <div
            style={{
              position: "relative",
              zIndex: 2,
              padding: isMobile
                 ? "30px 24px 120px"
                : "72px 40px 165px",
              maxWidth: isMobile ? "100%" : "610px",
              color: "#ffffff",
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: isMobile ? "38px" : "54px",
                lineHeight: 0.98,
                fontWeight: 900,
                letterSpacing: "-2px",
              }}
            >
              Más que kilómetros,
              <br />
              <span style={{ color: "#ff4f00" }}>
                una comunidad
              </span>
            </h1>

            <p
              style={{
                margin: "18px 0 0",
                maxWidth: "470px",
                fontSize: isMobile ? "15px" : "17px",
                lineHeight: 1.45,
                color: "#e2e8f0",
                fontWeight: 500,
              }}
            >
              Rankings deportivos con actividades validadas.
              <br />
              Competí, entrená y superate.
            </p>

            <div
              style={{
                marginTop: "22px",
                fontSize: isMobile ? "18px" : "22px",
                fontStyle: "italic",
                color: "#ffffff",
                transform: "rotate(-4deg)",
                transformOrigin: "left center",
                display: "inline-block",
                opacity: 0.92,
              }}
            >
              El deporte
              <br />
              nos conecta
            </div>
          </div>

          {/* TARJETAS DEPORTES */}

          <div
            style={{
              position: "absolute",
              left: isMobile ? "14px" : "18px",
              right: isMobile ? "14px" : "18px",
              bottom: isMobile ? "14px" : "18px",
              display: "flex",
              gap: isMobile ? "7px" : "8px",
              overflowX: "auto",
              paddingBottom: "4px",
              zIndex: 3,
            }}
          >
            {[
              ["RIDE", "Ciclismo", "🚴", sportCiclismo],
              ["RUN", "Carrera", "🏃", sportCarrera],
              ["SWIM", "Natación", "🏊", sportNatacion],
              ["HIKE", "Senderismo", "🥾", sportSenderismo],
              ["WALK", "Caminata", "🚶", sportCaminata],
              ["WHEELCHAIR", "Silla de ruedas", "♿", sportSillaRuedas],
              ["KAYAK", "Kayak", "🛶", sportKayak],
              ["ROW", "Remo", "🚣", sportRemo],
              ["SAIL", "Vela", "⛵", sportVela],
              ["WINDSURF", "Windsurf", "🏄", sportWindsurf],
            ].map(([value, name, icon, image]) => (
              <button
                key={value}
                onClick={() => {
                  setSport(value);
                  setSportPage(value);
                }}
                style={{
                  width: isMobile ? "82px" : "94px",
                  minWidth: isMobile ? "82px" : "94px",
                  height: isMobile ? "115px" : "135px",
                  position: "relative",
                  borderRadius: "14px",
                  overflow: "hidden",
                  border:
                    sport === value
                      ? "3px solid #ff4f00"
                      : "2px solid rgba(255,255,255,0.75)",
                  background: "transparent",
                  color: "#ffffff",
                  cursor: "pointer",
                  flexShrink: 0,
                  padding: 0,
                  boxShadow: "0 5px 14px rgba(0,0,0,0.28)",
                }}
              >
                <img
                  src={image}
                  alt={name}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                    display: "block",
                    transform: "scale(1.25)",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, transparent 0%, transparent 50%, rgba(2,8,18,0.70) 100%)",
                    pointerEvents: "none",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: "7px 4px 8px",
                    fontSize:
                      name === "Silla de ruedas"
                        ? "10px"
                        : "11px",
                    lineHeight: 1.05,
                    fontWeight: 800,
                    textAlign: "center",
                    textShadow: "0 2px 3px rgba(0,0,0,0.9)",
                  }}
                >
                  {name}
                </div>
              </button>
            ))}
          </div>
        {showCreateGroup && (
          <div
            onClick={() => setShowCreateGroup(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(0,0,0,0.72)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "480px",
                background: "#071d38",
                border: "1px solid #148cff",
                borderRadius: "18px",
                padding: "22px",
                boxShadow: "0 20px 60px rgba(0,0,0,0.55)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "20px",
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    color: "#ffffff",
                    fontSize: "22px",
                    fontWeight: 900,
                  }}
                >
                  Crear grupo
                </h2>

                <button
                  onClick={() => setShowCreateGroup(false)}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#ffffff",
                    fontSize: "26px",
                    cursor: "pointer",
                  }}
                >
                  ×
                </button>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Nombre del grupo"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "13px",
                    borderRadius: "10px",
                    border: "1px solid #148cff",
                    background: "#0d3158",
                    color: "#ffffff",
                    fontSize: "15px",
                  }}
                />

                <select
                  value={newGroupSport}
                  onChange={(e) => setNewGroupSport(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "13px",
                    borderRadius: "10px",
                    border: "1px solid #148cff",
                    background: "#0d3158",
                    color: "#ffffff",
                    fontSize: "15px",
                  }}
                >
                  <option value="RIDE">Ciclismo</option>
                  <option value="RUN">Carrera</option>
                  <option value="SWIM">Natación</option>
                  <option value="HIKE">Senderismo</option>
                  <option value="WALK">Caminata</option>
                  <option value="WHEELCHAIR">Silla de ruedas</option>
                  <option value="KAYAK">Kayak</option>
                  <option value="ROW">Remo</option>
                  <option value="SAIL">Vela</option>
                  <option value="WINDSURF">Windsurf</option>
                </select>

                <select
                  value={newGroupVisibility}
                  onChange={(e) => setNewGroupVisibility(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "13px",
                    borderRadius: "10px",
                    border: "1px solid #148cff",
                    background: "#0d3158",
                    color: "#ffffff",
                    fontSize: "15px",
                  }}
                >
                  <option value="PUBLIC">Público</option>
                  <option value="PRIVATE">Privado</option>
                </select>

                <button
                  onClick={createGroup}
                  disabled={creatingGroup}
                  style={{
                    width: "100%",
                    padding: "14px",
                    marginTop: "4px",
                    border: "1px solid rgba(92,180,255,0.75)",
                    borderRadius: "11px",
                    background:
                      "linear-gradient(135deg,#087cff 0%,#1597ff 55%,#087cff 100%)",
                    color: "#ffffff",
                    fontSize: "16px",
                    fontWeight: 800,
                    cursor: creatingGroup ? "not-allowed" : "pointer",
                    opacity: creatingGroup ? 0.7 : 1,
                  }}
                >
                  {creatingGroup ? "Creando..." : "Crear grupo"}
                </button>
              </div>
            </div>
          </div>
        )}
        </section>
      </div>
    </div>
  );
}

/* =========================================================
   ESTILOS
========================================================= */

const styles: {
  [key: string]: React.CSSProperties;
} = {
 page: {
  minHeight: "100vh",
  background: "#071d38",
  fontFamily:
    "Arial, Helvetica, sans-serif",
  color: "#f8fafc",
},

  container: {
  maxWidth: "1100px",
  margin: "24px auto",
  padding: "30px 20px 50px",
  background: "#071a33",
  borderRadius: "24px",
  boxShadow: "0 20px 60px rgba(7, 26, 51, 0.18)",
},

  loadingPage: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    fontFamily:
      "Arial, Helvetica, sans-serif",
    background: "#f5f7fb",
  },

  loginCard: {
    width: "min(90%, 430px)",
    margin: "120px auto",
    padding: "45px 30px",
    background: "#ffffff",
    borderRadius: "22px",
    textAlign: "center",
    boxShadow:
      "0 15px 50px rgba(0,0,0,0.10)",
  },

  bigLogo: {
    fontSize: "60px",
    marginBottom: "10px",
  },

  logo: {
    fontSize: "30px",
    fontWeight: "800",
    letterSpacing: "-1px",
  },

  title: {
    fontSize: "42px",
    margin: "10px 0",
  },

  subtitle: {
    fontSize: "20px",
    color: "#667085",
    marginTop: "0",
  },

  description: {
    color: "#667085",
    lineHeight: 1.6,
    margin:
      "25px auto 30px",
    maxWidth: "330px",
  },

  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
    flexWrap: "wrap",
    marginBottom: "25px",
  },

  headerSubtitle: {
  color: "#667085",
  marginTop: "-2px",
  marginLeft: "62px",
  width: "148px",
  textAlign: "center",
  fontFamily: "Verdana, Arial, sans-serif",
  fontSize: "13px",
  letterSpacing: "-0.5px",
  transform: "scaleY(0.78)",
  transformOrigin: "center top",
  whiteSpace: "nowrap",
},

  userHeader: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },

  connected: {
    fontSize: "14px",
    fontWeight: "600",
  },

  logoutButton: {
    border: "none",
    background: "#ffffff",
    color: "#667085",
    padding: "9px 14px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  profileCard: {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
    boxShadow:
      "0 5px 25px rgba(0,0,0,0.06)",
    marginBottom: "20px",
  },

  profileInfo: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },

  profileImage: {
    width: "70px",
    height: "70px",
    borderRadius: "50%",
    objectFit: "cover",
  },

  profilePlaceholder: {
    width: "70px",
    height: "70px",
    borderRadius: "50%",
    background: "#eef2f7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "30px",
  },

  profileName: {
    margin: "0 0 5px",
    fontSize: "22px",
  },

  profileText: {
    margin: 0,
    color: "#667085",
  },

  refreshButton: {
    border: "none",
    background: "#111827",
    color: "#ffffff",
    padding: "12px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
  },

  filtersCard: {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "20px",
    display: "flex",
    gap: "20px",
    marginBottom: "30px",
    boxShadow:
      "0 5px 25px rgba(0,0,0,0.05)",
  },

  filterLabel: {
    margin:
      "0 0 7px",
    fontSize: "11px",
    fontWeight: "700",
    color: "#667085",
    letterSpacing: "1px",
  },

  select: {
    minWidth: "210px",
    padding: "11px 13px",
    border:
      "1px solid #d0d5dd",
    borderRadius: "9px",
    background: "#ffffff",
    fontSize: "14px",
    cursor: "pointer",
  },

  rankingTitleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "18px",
  },

  rankingTitle: {
    margin: 0,
    fontSize: "27px",
  },

  rankingSubtitle: {
    margin:
      "5px 0 0",
    color: "#667085",
  },

  countBadge: {
    background: "#ffffff",
    padding: "8px 13px",
    borderRadius: "20px",
    fontSize: "13px",
    color: "#667085",
    boxShadow:
      "0 3px 12px rgba(0,0,0,0.05)",
  },

  rankingList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  athleteCard: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "17px",
    display: "flex",
    alignItems: "center",
    gap: "17px",
    boxShadow:
      "0 4px 18px rgba(0,0,0,0.05)",
  },

  topAthlete: {
    boxShadow:
      "0 6px 25px rgba(0,0,0,0.09)",
  },

  position: {
    width: "50px",
    minWidth: "50px",
    textAlign: "center",
  },

  athleteImage: {
    width: "58px",
    height: "58px",
    borderRadius: "50%",
    objectFit: "cover",
  },

  athletePlaceholder: {
    width: "58px",
    height: "58px",
    borderRadius: "50%",
    background: "#eef2f7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "25px",
  },

  athleteMain: {
    flex: 1,
    minWidth: "180px",
  },

  athleteName: {
    margin: 0,
    fontSize: "18px",
  },

  athleteActivities: {
    margin:
      "5px 0 0",
    color: "#667085",
    fontSize: "13px",
  },

  stats: {
    display: "flex",
    gap: "25px",
    alignItems: "center",
  },

  stat: {
    display: "flex",
    flexDirection: "column",
    textAlign: "right",
  },

  statStrong: {},

  statSpan: {},

  error: {
    background: "#fff1f2",
    color: "#b42318",
    padding: "15px",
    borderRadius: "10px",
    marginBottom: "15px",
  },

  emptyCard: {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "50px 20px",
    textAlign: "center",
    boxShadow:
      "0 5px 20px rgba(0,0,0,0.05)",
  },

  emptyIcon: {
    fontSize: "45px",
  },

  footer: {
    marginTop: "45px",
    paddingTop: "25px",
    borderTop:
      "1px solid #dfe3e8",
    display: "flex",
    justifyContent: "space-between",
    color: "#667085",
    fontSize: "13px",
  },
};

export default App;












