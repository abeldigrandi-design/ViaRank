import { useEffect, useState } from "react";
import AgendaDeportivaAdmin from "./AgendaDeportivaAdmin";

const API_URL = import.meta.env.VITE_API_URL;

type AdminUser = {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  role?: string;

  isActive?: boolean;};

type AdminGroup = {
  id: string;
  name: string;
  sport: string;
  joinCode: string;
  visibility: "PUBLIC" | "PRIVATE";
  activityControlSpeed?: number | null;
  activityControlMinSpeed?: number | null;
  activityControlMinutes?: number | null;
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

type GroupMember = {
  membershipId: string;
  joinedAt: string;
  canCreateEvents: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    profilePicture: string | null;
    role: string;
    isGroupAdministrator: boolean;
  };
};

type ActivityReview = {
  id: string;
  referenceSpeed: number;
  referenceMinSpeed: number | null;
  maximumMinutes: number;
  maxContinuousSeconds: number;
  minContinuousSeconds: number | null;
  reviewReason: string | null;
  needsReview: boolean;
  createdAt: string;
  activity: {
    id: string;
    source: string;
    type: string;
    name: string;
    distance: number;
    movingTime: number;
    startDate: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  };
};

type TravelCompanyApplication = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string | null;
  whatsapp?: string | null;
  city?: string | null;
  country?: string | null;
  website?: string | null;
  description?: string | null;
  status: "PENDING" | "CONTACTED" | "APPROVED" | "REJECTED";
  companyId?: string | null;
  createdAt: string;
  decidedAt?: string | null;
};

type Props = {
  onBack: () => void;
  user: AdminUser | null;
  groups: AdminGroup[];
  groupsLoading: boolean;
  adminUsers: AdminUser[];
  adminUsersLoading: boolean;
  groupMembers: GroupMember[];
  groupMembersLoading: boolean;
  onOpenGroup: (group: AdminGroup) => Promise<void>;
  onRemoveGroupMember: (userId: string, name: string) => Promise<void>;
};

const sportNames: Record<string, string> = {
  RIDE: "Ciclismo",
  RUN: "Carrera",
  SWIM: "Natación",
  HIKE: "Senderismo",
  WALK: "Caminata",
  WHEELCHAIR: "Silla de ruedas",
  KAYAK: "Kayak",
  ROW: "Remo",
  SAIL: "Vela",
  WINDSURF: "Windsurf",
};

export default function SuperAdminPage({
  onBack,
  user,
  groups,
  groupsLoading,
  adminUsers,
  adminUsersLoading,
  groupMembers,
  groupMembersLoading,
  onOpenGroup,
  onRemoveGroupMember,
}: Props) {
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const [agendaAbierta, setAgendaAbierta] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [updatingUsers, setUpdatingUsers] = useState(false);

  /* VIARANK_BULK_USER_STATUS_HANDLER */
  const changeSelectedUsersStatus = async (isActive: boolean) => {
    if (!isSuperAdmin || updatingUsers) return;

    const targets = adminUsers.filter(
      (candidate) =>
        selectedUsers.includes(candidate.id) &&
        candidate.role !== "SUPER_ADMIN" &&
        candidate.id !== user?.id
    );

    if (targets.length === 0) {
      window.alert("No hay usuarios habilitados para esta operación.");
      return;
    }

    const action = isActive ? "reactivar" : "desactivar";

    if (
      !window.confirm(
        `¿Querés ${action} ${targets.length} usuario(s)?`
      )
    ) {
      return;
    }

    setUpdatingUsers(true);

    try {
      const token = localStorage.getItem("viarank_auth_token");

      if (!token) {
        throw new Error("No se encontró la sesión.");
      }

      let completed = 0;
      const errors: string[] = [];

      for (const target of targets) {
        try {
          const response = await fetch(
            `${API_URL}/api/admin/users/${encodeURIComponent(target.id)}/status`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ isActive }),
            }
          );

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          completed++;
        } catch {
          errors.push(
            `${target.firstName ?? ""} ${target.lastName ?? ""}`.trim()
          );
        }
      }

      setSelectedUsers([]);

      window.alert(
        `${completed} usuario(s) procesados correctamente.` +
          (errors.length
            ? `\nNo se pudieron modificar: ${errors.join(", ")}`
            : "")
      );

      window.location.reload();
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Error al procesar usuarios."
      );
    } finally {
      setUpdatingUsers(false);
    }
  };
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [deletingGroups, setDeletingGroups] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<AdminGroup | null>(null);
  const [showAdminHelp, setShowAdminHelp] = useState(false);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [activityControlSpeed, setActivityControlSpeed] = useState("");
  const [activityControlMinSpeed, setActivityControlMinSpeed] = useState("");
  const [activityControlMinutes, setActivityControlMinutes] = useState("");
  const [savingActivityControl, setSavingActivityControl] = useState(false);
  const [activityControlMessage, setActivityControlMessage] = useState("");
  const [activityReviews, setActivityReviews] = useState<ActivityReview[]>([]);
  const [activityReviewsLoading, setActivityReviewsLoading] = useState(false);
  const [activityReviewsMessage, setActivityReviewsMessage] = useState("");
  const [travelApplications, setTravelApplications] = useState<TravelCompanyApplication[]>([]);
  const [travelApplicationsLoading, setTravelApplicationsLoading] = useState(false);
  const [travelApplicationsMessage, setTravelApplicationsMessage] = useState("");
  const [approvingTravelApplicationId, setApprovingTravelApplicationId] =
    useState<string | null>(null);
  const [travelActivationCode, setTravelActivationCode] = useState("");
  const [travelActivatedCompanyName, setTravelActivatedCompanyName] =
    useState("");

  useEffect(() => {
    if (isSuperAdmin) {
      void loadTravelCompanyApplications();
    }
  }, [isSuperAdmin]);

  const administeredGroups = groups
    .filter(
      (group) =>
        isSuperAdmin ||
        group.administrator.id === user?.id
    )
    .sort((a, b) =>
      a.name.localeCompare(b.name, "es", {
        sensitivity: "base",
      })
    );

  const sortedUsers = [...adminUsers].sort((a, b) => {
    const lastNameComparison = (a.lastName ?? "").localeCompare(
      b.lastName ?? "",
      "es",
      { sensitivity: "base" }
    );

    if (lastNameComparison !== 0) {
      return lastNameComparison;
    }

    return (a.firstName ?? "").localeCompare(
      b.firstName ?? "",
      "es",
      { sensitivity: "base" }
    );
  });

  function toggleGroupSelection(groupId: string) {
    setSelectedGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId]
    );
  }

  async function deleteSelectedGroups() {
    if (!isSuperAdmin || deletingGroups) return;

    const targets = administeredGroups.filter((group) =>
      selectedGroups.includes(group.id)
    );

    if (targets.length === 0) return;

    const names = targets.map((group) => group.name).join("\n");

    if (!window.confirm(
      `Vas a eliminar definitivamente ${targets.length} grupo(s):\n\n${names}\n\n¿Querés continuar?`
    )) return;

    const confirmation = window.prompt(
      "Para confirmar, escribí ELIMINAR:"
    );

    if (confirmation !== "ELIMINAR") return;

    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      window.alert("Tu sesión no está disponible.");
      return;
    }

    setDeletingGroups(true);

    const deleted: string[] = [];
    const errors: string[] = [];

    try {
      for (const group of targets) {
        try {
          const response = await fetch(
            `${API_URL}/api/groups/${encodeURIComponent(group.id)}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || "No se pudo eliminar");
          }

          deleted.push(group.name);
        } catch (error) {
          errors.push(
            `${group.name}: ${
              error instanceof Error ? error.message : "Error desconocido"
            }`
          );
        }
      }

      window.alert(
        `${deleted.length} grupo(s) eliminado(s).` +
        (errors.length
          ? `\n\nNo eliminados:\n${errors.join("\n")}`
          : "")
      );

      if (deleted.length > 0) {
        window.location.reload();
      }
    } finally {
      setDeletingGroups(false);
    }
  }
  function toggleUser(userId: string) {
    setSelectedUsers((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId]
    );
  }

  function groupsAdministeredBy(userId: string) {
    return groups
      .filter((group) => group.administrator.id === userId)
      .map((group) => group.name);
  }

  async function resolveActivityReview(groupId: string, reviewId: string) {
    const confirmed = window.confirm(
      "¿Resolver esta alerta de velocidad sin penalización?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/groups/${groupId}/activity-reviews/${reviewId}/resolve`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        window.alert(data.error || "No se pudo resolver la alerta.");
        return;
      }

      await loadActivityReviews(groupId);
    } catch (error) {
      console.error("Error resolviendo alerta:", error);
      window.alert("No se pudo resolver la alerta.");
    }
  }
  async function loadActivityReviews(groupId: string) {
    setActivityReviewsLoading(true);
    setActivityReviewsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/groups/${groupId}/activity-reviews`,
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
        setActivityReviews([]);
        setActivityReviewsMessage(
          data.error || "No se pudieron cargar las actividades para revisar."
        );
        return;
      }

      setActivityReviews(
        Array.isArray(data.reviews)
          ? data.reviews.filter(
              (review: ActivityReview) => review.needsReview
            )
          : []
      );
    } catch (error) {
      console.error(
        "Error cargando actividades para revisar:",
        error
      );
      setActivityReviews([]);
      setActivityReviewsMessage(
        "No se pudieron cargar las actividades para revisar."
      );
    } finally {
      setActivityReviewsLoading(false);
    }
  }

  const [removingGroupMembers, setRemovingGroupMembers] = useState(false);

  async function removeSelectedGroupMembers() {
    if (!selectedGroup || removingGroupMembers) return;

    const targets = groupMembers.filter(
      (member) =>
        selectedGroupMembers.includes(member.user.id) &&
        !member.user.isGroupAdministrator
    );

    if (targets.length === 0) {
      alert("No podés quitar al administrador principal del grupo.");
      return;
    }

    const names = targets.map(
      (member) => `${member.user.firstName} ${member.user.lastName}`
    );

    const confirmed = window.confirm(
      `¿Querés quitar del grupo "${selectedGroup.name}" a:\n\n` +
      names.join("\n") +
      "\n\nSus cuentas y actividades de ViaRank se conservarán."
    );

    if (!confirmed) return;

    setRemovingGroupMembers(true);

    try {
      for (const member of targets) {
        await onRemoveGroupMember(
          member.user.id,
          `${member.user.firstName} ${member.user.lastName}`
        );
      }

      setSelectedGroupMembers([]);
      await onOpenGroup(selectedGroup);
      alert("Integrantes quitados del grupo correctamente.");
    } catch (error) {
      console.error("Error quitando integrantes del grupo:", error);

      const mensaje =
        error instanceof Error
          ? error.message
          : "No se pudo completar la eliminación.";

      alert(
        "No se pudo completar la operación.\n\n" +
        mensaje +
        "\n\nRevisá la lista de integrantes antes de volver a intentar."
      );

      await onOpenGroup(selectedGroup).catch(console.error);
      setSelectedGroupMembers([]);
    } finally {
      setRemovingGroupMembers(false);
    }
  }
  async function openGroup(group: AdminGroup) {
    setSelectedGroup(group);
    setSelectedGroupMembers([]);
    setActivityControlSpeed(
      group.activityControlSpeed != null
        ? String(group.activityControlSpeed)
        : ""
    );
    setActivityControlMinSpeed(group.activityControlMinSpeed != null ? String(group.activityControlMinSpeed) : "");
    setActivityControlMinutes(
      group.activityControlMinutes != null
        ? String(group.activityControlMinutes)
        : ""
    );
    setActivityControlMessage("");
    await Promise.all([
      onOpenGroup(group),
      loadActivityReviews(group.id),
    ]);
  }

  function closeGroup() {
    setSelectedGroup(null);
    setSelectedGroupMembers([]);
    setActivityControlSpeed("");
    setActivityControlMinSpeed("");
    setActivityControlMinutes("");
    setActivityControlMessage("");
    setActivityReviews([]);
    setActivityReviewsMessage("");
  }

  async function saveActivityControl() {
    if (!selectedGroup) {
      return;
    }

    const speed =
      activityControlSpeed.trim() === ""
        ? null
        : Number(activityControlSpeed);

    const minSpeed = activityControlMinSpeed.trim() === "" ? null : Number(activityControlMinSpeed);

    if (
      minSpeed !== null &&
      (!Number.isFinite(minSpeed) || minSpeed < 0)
    ) {
      setActivityControlMessage("Ingresá una velocidad mínima válida.");
      return;
    }

    if (
      minSpeed !== null &&
      speed !== null &&
      minSpeed >= speed
    ) {
      setActivityControlMessage(
        "La velocidad mínima debe ser menor que la máxima."
      );
      return;
    }

    const minutes =
      activityControlMinutes.trim() === ""
        ? null
        : Number(activityControlMinutes);

    if (
      speed !== null &&
      (!Number.isFinite(speed) || speed < 0)
    ) {
      setActivityControlMessage(
        "Ingresá una velocidad válida."
      );
      return;
    }

    if (
      minutes !== null &&
      (!Number.isInteger(minutes) || minutes < 0)
    ) {
      setActivityControlMessage(
        "Ingresá un tiempo válido en minutos."
      );
      return;
    }

    setSavingActivityControl(true);
    setActivityControlMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/groups/${selectedGroup.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem(
              "viarank_auth_token"
            )}`,
          },
          body: JSON.stringify({
            activityControlSpeed: speed,
            activityControlMinSpeed: minSpeed,
            activityControlMinutes: minutes,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setActivityControlMessage(
          data.error ||
            "No se pudo guardar el control de actividad."
        );
        return;
      }

      setSelectedGroup((current) =>
        current
          ? {
              ...current,
              activityControlSpeed:
                data.group.activityControlSpeed,
              activityControlMinSpeed: data.group.activityControlMinSpeed,
              activityControlMinutes:
                data.group.activityControlMinutes,
            }
          : current
      );

      setActivityControlMessage("Guardado.");
    } catch (error) {
      console.error(
        "Error guardando control de actividad:",
        error
      );
      setActivityControlMessage(
        "No se pudo guardar el control de actividad."
      );
    } finally {
      setSavingActivityControl(false);
    }
  }

  function toggleGroupMember(userId: string) {
    setSelectedGroupMembers((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId]
    );
  }

  async function updateSelectedEventPermission(canCreateEvents: boolean) {
    if (!selectedGroup || !user?.id || selectedGroupMembers.length === 0) {
      return;
    }

    if (selectedGroup.administrator.id !== user.id) {
      alert("Solo el administrador del grupo puede cambiar esta autorización.");
      return;
    }

    const selectedMembers = groupMembers.filter(
      (member) =>
        selectedGroupMembers.includes(member.user.id) &&
        !member.user.isGroupAdministrator
    );

    if (selectedMembers.length === 0) {
      alert("Seleccioná al menos un atleta del grupo.");
      return;
    }

    try {
      const token = localStorage.getItem("viarank_auth_token");

      for (const member of selectedMembers) {
        const response = await fetch(
          `${API_URL}/api/groups/${selectedGroup.id}/members/${member.user.id}/event-permission`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ canCreateEvents }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "No se pudo actualizar la autorización de eventos"
          );
        }
      }

      setSelectedGroupMembers([]);
      await onOpenGroup(selectedGroup);

      alert(
        canCreateEvents
          ? "Autorización para crear eventos otorgada."
          : "Autorización para crear eventos quitada."
      );
    } catch (error) {
      console.error("Error actualizando autorización de eventos:", error);
      alert("No se pudo actualizar la autorización de eventos.");
    }
  }


  async function loadTravelCompanyApplications() {
    if (!isSuperAdmin) {
      return;
    }

    setTravelApplicationsLoading(true);
    setTravelApplicationsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/travel/company-applications`,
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
        setTravelApplications([]);
        setTravelApplicationsMessage(
          data.error ||
            "No se pudieron cargar las solicitudes de empresas."
        );
        return;
      }

      setTravelApplications(
        Array.isArray(data.applications)
          ? data.applications
          : []
      );
    } catch (error) {
      console.error(
        "Error cargando solicitudes de empresas:",
        error
      );
      setTravelApplications([]);
      setTravelApplicationsMessage(
        "No se pudieron cargar las solicitudes de empresas."
      );
    } finally {
      setTravelApplicationsLoading(false);
    }
  }

  async function approveTravelCompanyApplication(
    applicationId: string
  ) {
    if (!isSuperAdmin) {
      return;
    }

    setApprovingTravelApplicationId(applicationId);
    setTravelApplicationsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/travel/company-applications/${applicationId}/approve`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem(
              "viarank_auth_token"
            )}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setTravelApplicationsMessage(
          data.error ||
            "No se pudo aprobar la solicitud."
        );
        return;
      }

      setTravelActivationCode(
        data.company?.activationCode ?? ""
      );
      setTravelActivatedCompanyName(
        data.company?.name ?? ""
      );
      await loadTravelCompanyApplications();

      setTravelApplicationsMessage(
        `Empresa ${data.company?.name ?? ""} aprobada correctamente.`
      );
    } catch (error) {
      console.error(
        "Error aprobando solicitud de empresa:",
        error
      );
      setTravelApplicationsMessage(
        "No se pudo aprobar la solicitud."
      );
    } finally {
      setApprovingTravelApplicationId(null);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #0b3559 0%, #061a30 36%, #041426 100%)",
        color: "#f8fafc",
        padding: "14px 12px 80px",
        boxSizing: "border-box",
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: "620px",
          margin: "0 auto",
        }}
      >
        <button
          onClick={onBack}
          style={{
            border: "1px solid #148cff",
            background: "#071d38",
            color: "#ffffff",
            borderRadius: "10px",
            padding: "9px 14px",
            cursor: "pointer",
            fontWeight: 700,
            marginBottom: "16px",
          }}
        >
          ← Volver
        </button>

        <section
          style={{
            background:
              "linear-gradient(135deg, #071d38 0%, #0a2b50 55%, #0d3158 100%)",
            border: "1px solid #148cff",
            borderRadius: "18px",
            padding: "18px",
            boxShadow: "0 12px 30px rgba(0,0,0,0.30)",
            marginBottom: "14px",
          }}
        >
          <div
            style={{
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: 900,
              letterSpacing: "1.4px",
              marginBottom: "5px",
            }}
          >
            VIARANK
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: "26px",
              fontWeight: 900,
            }}
          >
            Administración
          </h1>

          <p
            style={{
              margin: "7px 0 0",
              color: "#b8c7da",
              lineHeight: 1.4,
              fontSize: "12px",
            }}
          >
            {isSuperAdmin
              ? "Administración general de ViaRank."
              : "Administración de tus grupos ViaRank."}
          </p>
        </section>

        <section
          style={{
            background: "#061a30",
            border: "1px solid rgba(20,140,255,0.55)",
            borderRadius: "16px",
            padding: "16px",
            marginBottom: "14px",
          }}
        >
          {selectedGroup ? (
            <>
              <button
                type="button"
                onClick={closeGroup}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#38bdf8",
                  padding: "0",
                  margin: "0 0 10px",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 800,
                }}
              >
                ← Volver a grupos
              </button>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "19px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {selectedGroup.name}
                  </h2>

                  <span
                    style={{
                      color: "#9fb5cc",
                      fontSize: "11px",
                    }}
                  >
                    {sportNames[selectedGroup.sport] ?? selectedGroup.sport}
                    {" · "}
                    {groupMembers.length} atletas
                  </span>
                </div>

                <span
                  style={{
                    color:
                      selectedGroupMembers.length > 0
                        ? "#38bdf8"
                        : "#9fb5cc",
                    background: "#082845",
                    border: "1px solid rgba(20,140,255,0.45)",
                    borderRadius: "8px",
                    padding: "5px 7px",
                    fontSize: "10px",
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  {selectedGroupMembers.length} seleccionados
                </span>
              </div>

                            {(isSuperAdmin || selectedGroup.administrator.id === user?.id) && (
                <div
                  style={{
                    marginBottom: "12px",
                    padding: "10px",
                    borderRadius: "9px",
                    background: "#082845",
                    border: "1px solid rgba(20,140,255,0.45)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#ffffff",
                      fontWeight: 800,
                      marginBottom: "8px",
                    }}
                  >
                    Sos administrador del grupo {selectedGroup.name}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAdminHelp((current) => !current)}
                    aria-expanded={showAdminHelp}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "transparent",
                      border: "none",
                      color: "#38bdf8",
                      padding: 0,
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: 700,
                      textAlign: "left",
                    }}
                  >
                    <span style={{ fontSize: "17px" }}>ⓘ</span>
                    ¿Qué podés hacer como administrador?
                    <span>{showAdminHelp ? "⌃" : "⌄"}</span>
                  </button>

                  {showAdminHelp && (
                    <div
                      style={{
                        marginTop: "10px",
                        fontSize: "12px",
                        lineHeight: 1.6,
                        color: "#dbeafe",
                      }}
                    >
                      <div>Podés eliminar una persona del grupo.</div>
                      <div>Podés nombrar un administrador.</div>
                      <div>Podés nombrar un colaborador.</div>

                      <div style={{ marginTop: "8px", fontWeight: 800 }}>
                        ¿Cómo se hace?
                      </div>

                      <div>
                        Seleccioná la casilla de verificación junto al nombre
                        del atleta y presioná el botón correspondiente.
                        ViaRank te pedirá confirmación antes de realizar
                        cualquier cambio.
                      </div>
                    </div>
                  )}
                </div>
              )}

{selectedGroupMembers.length > 0 &&
                selectedGroup?.administrator.id === user?.id && (
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      marginBottom: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void updateSelectedEventPermission(true)}
                      style={{
                        border: "1px solid #148cff",
                        borderRadius: "7px",
                        background: "#0b65b7",
                        color: "#ffffff",
                        padding: "6px 9px",
                        fontSize: "10px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Autorizar eventos
                    </button>

                    <button
                      type="button"
                      onClick={() => void updateSelectedEventPermission(false)}
                      style={{
                        border: "1px solid rgba(255,180,92,0.65)",
                        borderRadius: "7px",
                        background: "#082845",
                        color: "#ffb45c",
                        padding: "6px 9px",
                        fontSize: "10px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Quitar autorización
                    </button>
                  </div>
                )}


              <div
                style={{
                  marginBottom: "12px",
                  padding: "10px",
                  borderRadius: "9px",
                  border: "1px solid rgba(20,140,255,0.38)",
                  background: "#071f39",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#ffffff",
                    marginBottom: "8px",
                  }}
                >
                  Control de actividad
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Velocidad máxima
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={activityControlSpeed}
                        onChange={(e) => {
                          setActivityControlSpeed(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span
                        style={{
                          color: "#9fb5cc",
                          fontSize: "10px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        km/h
                      </span>
                    </div>
                  </label>

                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Velocidad mínima
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={activityControlMinSpeed}
                        onChange={(e) => {
                          setActivityControlMinSpeed(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span style={{ color: "#9fb5cc", fontSize: "10px", whiteSpace: "nowrap" }}>
                        km/h
                      </span>
                    </div>
                  </label>
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Tiempo de referencia
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        value={activityControlMinutes}
                        onChange={(e) => {
                          setActivityControlMinutes(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span
                        style={{
                          color: "#9fb5cc",
                          fontSize: "10px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        min
                      </span>
                    </div>
                  </label>
                </div>

                <div
                  style={{
                    marginTop: "7px",
                    color: "#7892ad",
                    fontSize: "9px",
                    lineHeight: 1.3,
                  }}
                >
                  ViaRank marcará para revisión las actividades que superen
                  la velocidad de referencia durante más del tiempo máximo indicado.
                </div>

                <div
                  style={{
                    marginTop: "9px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void saveActivityControl()}
                    disabled={savingActivityControl}
                    style={{
                      border: "1px solid #148cff",
                      borderRadius: "7px",
                      background: savingActivityControl
                        ? "#123452"
                        : "#0b65b7",
                      color: "#ffffff",
                      padding: "6px 14px",
                      fontSize: "10px",
                      fontWeight: 800,
                      cursor: savingActivityControl
                        ? "default"
                        : "pointer",
                    }}
                  >
                    {savingActivityControl
                      ? "Guardando..."
                      : "Guardar"}
                  </button>

                  {activityControlMessage && (
                    <span
                      style={{
                        color:
                          activityControlMessage === "Guardado."
                            ? "#57d68d"
                            : "#ffb45c",
                        fontSize: "10px",
                        fontWeight: 700,
                      }}
                    >
                      {activityControlMessage}
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  marginBottom: "12px",
                  padding: "10px",
                  borderRadius: "9px",
                  border: "1px solid rgba(255,180,92,0.45)",
                  background: "#071f39",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#ffffff",
                    marginBottom: "8px",
                  }}
                >
                  Actividades para revisar
                </div>

                {activityReviewsLoading ? (
                  <div
                    style={{
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Cargando...
                  </div>
                ) : activityReviewsMessage ? (
                  <div
                    style={{
                      color: "#ffb45c",
                      fontSize: "10px",
                    }}
                  >
                    {activityReviewsMessage}
                  </div>
                ) : activityReviews.length === 0 ? (
                  <div
                    style={{
                      color: "#7892ad",
                      fontSize: "10px",
                    }}
                  >
                    No hay actividades para revisar.
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    {activityReviews.map((review) => (
                      <div
                        key={review.id}
                        style={{
                          padding: "8px",
                          borderRadius: "7px",
                          background: "#082845",
                          border: "1px solid rgba(255,180,92,0.35)",
                        }}
                      >
                        <div
                          style={{
                            color: "#ffffff",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          {review.activity.user.firstName}{" "}
                          {review.activity.user.lastName}
                        </div>

                        <div
                          style={{
                            color: "#9fb5cc",
                            fontSize: "10px",
                            marginTop: "3px",
                          }}
                        >
                          {review.activity.name} ·{" "}
                          {(review.activity.distance / 1000).toFixed(2)} km
                        </div>

                        <div
                          style={{
                            color: "#ffb45c",
                            fontSize: "10px",
                            marginTop: "3px",
                          }}
                        >
                          {(review.reviewReason === "MAX_SPEED" ||
                            review.reviewReason === "BOTH") && (
                            <div>
                              Velocidad máxima superada: {review.referenceSpeed} km/h
                              durante {review.maxContinuousSeconds} segundos.
                            </div>
                          )}
                          {(review.reviewReason === "MIN_SPEED" ||
                            review.reviewReason === "BOTH") && (
                            <div>
                              Velocidad inferior al mínimo de{" "}
                              {review.referenceMinSpeed} km/h durante{" "}
                              {review.minContinuousSeconds ?? 0} segundos.
                            </div>
                          )}
                          <div>
                            Tiempo de referencia: {review.maximumMinutes} minutos.
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            resolveActivityReview(selectedGroup.id, review.id)
                          }
                          style={{
                            marginTop: "8px",
                            padding: "7px 10px",
                            borderRadius: "6px",
                            border: "1px solid #29b67a",
                            background: "#123e35",
                            color: "#b9ffe1",
                            fontSize: "10px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Resolver sin penalización
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {groupMembersLoading ? (
                <p style={{ color: "#9fb5cc", margin: 0 }}>
                  Cargando atletas...
                </p>
              ) : groupMembers.length === 0 ? (
                <p style={{ color: "#9fb5cc", margin: 0 }}>
                  Este grupo no tiene atletas.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "3px",
                  }}
                >
                  {[...groupMembers]
                    .sort((a, b) => {
                      const lastName = a.user.lastName.localeCompare(
                        b.user.lastName,
                        "es",
                        { sensitivity: "base" }
                      );

                      if (lastName !== 0) return lastName;

                      return a.user.firstName.localeCompare(
                        b.user.firstName,
                        "es",
                        { sensitivity: "base" }
                      );
                    })
                    .map((member) => {
                      const selected = selectedGroupMembers.includes(
                        member.user.id
                      );


  return (
                        <label
                          key={member.membershipId}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "9px",
                            padding: "5px 7px",
                            borderRadius: "7px",
                            border: selected
                              ? "1px solid #148cff"
                              : "1px solid rgba(20,140,255,0.30)",
                            background: selected
                              ? "#0a3156"
                              : "#082845",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              toggleGroupMember(member.user.id)
                            }
                            style={{
                              width: "14px",
                              height: "14px",
                              margin: 0,
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                          />

                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              fontSize: "11px",
                            }}
                          >
                            <strong>
                              {member.user.lastName} {member.user.firstName}
                            </strong>

                            {member.user.isGroupAdministrator && (
                              <span
                                style={{
                                  color: "#38bdf8",
                                  fontWeight: 700,
                                }}
                              >
                                {" · Administrador"}
                              </span>
                            )}

                            {!member.user.isGroupAdministrator &&
                              member.canCreateEvents && (
                                <span
                                  style={{
                                    color: "#57d68d",
                                    fontWeight: 700,
                                  }}
                                >
                                  {" · Puede crear eventos"}
                                </span>
                              )}
                          </span>
                        </label>
                      );
                    })}
                </div>
              )}
                {/* VIARANK_BOTON_EXPULSION_DEBAJO_LISTA_V1 */}
                {selectedGroupMembers.length > 0 &&
                (isSuperAdmin || selectedGroup.administrator.id === user?.id) && (
                  <div style={{ marginBottom: "10px" }}>
                    <button
                      type="button"
                      disabled={removingGroupMembers}
                      onClick={() => void removeSelectedGroupMembers()}
                      style={{
                        border: "1px solid #ef4444",
                        borderRadius: "7px",
                        background: "#7f1d1d",
                        color: "#ffffff",
                        padding: "8px 12px",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: removingGroupMembers ? "wait" : "pointer",
                      }}
                    >
                      {removingGroupMembers
                        ? "Quitando integrantes..."
                        : "Eliminar del grupo"}
                    </button>
                  </div>
                )}
            </>
          ) : (
            <>
              <h2
                style={{
                  margin: "0 0 12px",
                  fontSize: "19px",
                }}
              >
                {isSuperAdmin
                  ? "Grupos de ViaRank"
                  : "Mis grupos administrados"}
              </h2>

              {groupsLoading ? (
                <p style={{ color: "#9fb5cc", margin: 0 }}>
                  Cargando grupos...
                </p>
              ) : administeredGroups.length === 0 ? (
                <p style={{ color: "#9fb5cc", margin: 0 }}>
                  No hay grupos para administrar.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "3px",
                  }}
                >
                  {isSuperAdmin && selectedGroups.length > 0 && (
                    <button
                      type="button"
                      disabled={deletingGroups}
                      onClick={() => void deleteSelectedGroups()}
                      style={{
                        alignSelf: "flex-start",
                        background: "#8b1e2d",
                        color: "#ffffff",
                        border: "1px solid #ef4444",
                        borderRadius: "7px",
                        padding: "7px 10px",
                        fontSize: "11px",
                        fontWeight: 800,
                        cursor: deletingGroups ? "default" : "pointer",
                        marginBottom: "8px",
                      }}
                    >
                      {deletingGroups
                        ? "Eliminando..."
                        : `Eliminar ${selectedGroups.length} seleccionado(s)`}
                    </button>
                  )}

                  {administeredGroups.map((group) => (
                    <div
                      key={group.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        minWidth: 0,
                      }}
                    >
                      {isSuperAdmin && (
                        <input
                          type="checkbox"
                          aria-label={`Seleccionar grupo ${group.name}`}
                          checked={selectedGroups.includes(group.id)}
                          disabled={deletingGroups}
                          onChange={() => toggleGroupSelection(group.id)}
                          style={{
                            width: "17px",
                            height: "17px",
                            flexShrink: 0,
                            accentColor: "#148cff",
                          }}
                        />
                      )}

                      <button
                        type="button"
                        onClick={() => void openGroup(group)}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "8px",
                          padding: "7px 8px",
                          borderRadius: "7px",
                          border: "1px solid rgba(20,140,255,0.48)",
                          background: "#082845",
                          color: "#ffffff",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span
                          style={{
                            flex: 1,
                            minWidth: 0,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            fontSize: "12px",
                          }}
                        >
                          <strong>{group.name}</strong>
                          <span style={{ color: "#9fb5cc" }}>
                            {" · "}
                            {sportNames[group.sport] ?? group.sport}
                            {" · "}
                            {group.visibility === "PUBLIC"
                              ? "Público"
                              : "Privado"}
                            {" · "}
                            {group._count?.members ?? 0} atletas
                          </span>
                        </span>

                        <span
                          style={{
                            color: "#38bdf8",
                            fontWeight: 900,
                            flexShrink: 0,
                          }}
                        >
                          ›
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {/* VIARANK_AGENDA_DEPORTIVA_ADMIN */}
        {isSuperAdmin && !selectedGroup && (
          <section
            style={{
              background: "#061a30",
              border: "1px solid rgba(20,140,255,0.55)",
              borderRadius: "16px",
              padding: "16px",
            }}
          >
            <h2 style={{ margin: "0 0 6px", fontSize: "19px" }}>
              Agenda deportiva
            </h2>

            <p style={{
              margin: "0 0 12px",
              color: "#9fb5cc",
              fontSize: "12px",
            }}>
              Administrar competencias, grandes acontecimientos deportivos,
              ferias y exposiciones.
            </p>

            <button
              type="button"
              onClick={() => setAgendaAbierta(valor => !valor)}
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: "10px",
                border: "1px solid #148cff",
                background: "linear-gradient(180deg, #1465a5, #073c72)",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "13px",
                cursor: "pointer",
                boxShadow: "0 3px 0 #052b51",
              }}
            >
              {agendaAbierta ? "Cerrar administración" : "Administrar Agenda deportiva"}
            </button>
            {agendaAbierta && <AgendaDeportivaAdmin />}

          </section>
        )}
        {isSuperAdmin && !selectedGroup && (
          <section
            style={{
              background: "#061a30",
              border: "1px solid rgba(20,140,255,0.55)",
              borderRadius: "16px",
              padding: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "12px",
                marginBottom: "14px",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: "0 0 4px",
                    fontSize: "19px",
                  }}
                >
                  ViaRank Viajes
                </h2>

                <div
                  style={{
                    color: "#9fb5cc",
                    fontSize: "12px",
                  }}
                >
                  Solicitudes de empresas organizadoras
                </div>
              </div>

              <button
                type="button"
                onClick={() => void loadTravelCompanyApplications()}
                disabled={travelApplicationsLoading}
                style={{
                  border: "1px solid rgba(56,189,248,0.55)",
                  borderRadius: "8px",
                  background: "#082845",
                  color: "#38bdf8",
                  padding: "6px 10px",
                  fontSize: "11px",
                  fontWeight: 800,
                  cursor: travelApplicationsLoading
                    ? "default"
                    : "pointer",
                  opacity: travelApplicationsLoading ? 0.65 : 1,
                }}
              >
                {travelApplicationsLoading ? "Cargando..." : "Actualizar"}
              </button>
            </div>

            {travelActivationCode && (
              <div
                style={{
                  marginBottom: "14px",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "1px solid rgba(87,214,141,0.65)",
                  background: "rgba(87,214,141,0.08)",
                }}
              >
                <div
                  style={{
                    color: "#57d68d",
                    fontSize: "12px",
                    fontWeight: 800,
                    marginBottom: "5px",
                  }}
                >
                  Empresa aprobada
                </div>

                <div
                  style={{
                    color: "#ffffff",
                    fontSize: "13px",
                    marginBottom: "8px",
                  }}
                >
                  {travelActivatedCompanyName}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <code
                    style={{
                      background: "#041426",
                      border: "1px solid rgba(87,214,141,0.45)",
                      borderRadius: "7px",
                      padding: "7px 9px",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 800,
                    }}
                  >
                    {travelActivationCode}
                  </code>

                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard.writeText(
                        travelActivationCode
                      )
                    }
                    style={{
                      border: "1px solid rgba(87,214,141,0.6)",
                      borderRadius: "7px",
                      background: "#0b3a2b",
                      color: "#8ff0b5",
                      padding: "7px 10px",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Copiar código
                  </button>
                </div>

                <div
                  style={{
                    color: "#9fb5cc",
                    fontSize: "11px",
                    marginTop: "7px",
                  }}
                >
                  Entregá este código al administrador de la empresa para
                  activar su acceso a ViaRank Viajes.
                </div>
              </div>
            )}

            {travelApplicationsMessage && (
              <div
                style={{
                  marginBottom: "12px",
                  color: "#9fb5cc",
                  fontSize: "12px",
                }}
              >
                {travelApplicationsMessage}
              </div>
            )}

            {travelApplicationsLoading &&
            travelApplications.length === 0 ? (
              <p style={{ color: "#9fb5cc", margin: 0, fontSize: "12px" }}>
                Cargando solicitudes...
              </p>
            ) : travelApplications.length === 0 ? (
              <p style={{ color: "#9fb5cc", margin: 0, fontSize: "12px" }}>
                No hay solicitudes de empresas.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                {travelApplications.map((application) => (
                  <div
                    key={application.id}
                    style={{
                      padding: "11px",
                      borderRadius: "10px",
                      border: "1px solid rgba(20,140,255,0.38)",
                      background: "#082845",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "10px",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            color: "#ffffff",
                            fontSize: "13px",
                            fontWeight: 800,
                          }}
                        >
                          {application.companyName}
                        </div>

                        <div
                          style={{
                            color: "#9fb5cc",
                            fontSize: "11px",
                            marginTop: "3px",
                          }}
                        >
                          {application.contactName}
                          {" · "}
                          {application.email}
                        </div>

                        {(application.whatsapp || application.phone) && (
                          <div
                            style={{
                              color: "#9fb5cc",
                              fontSize: "11px",
                              marginTop: "2px",
                            }}
                          >
                            Contacto:{" "}
                            {application.whatsapp || application.phone}
                          </div>
                        )}

                        {(application.city || application.country) && (
                          <div
                            style={{
                              color: "#9fb5cc",
                              fontSize: "11px",
                              marginTop: "2px",
                            }}
                          >
                            {[application.city, application.country]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}

                        {application.description && (
                          <div
                            style={{
                              color: "#c8d7e6",
                              fontSize: "11px",
                              marginTop: "6px",
                              lineHeight: 1.4,
                            }}
                          >
                            {application.description}
                          </div>
                        )}
                      </div>

                      <span
                        style={{
                          flexShrink: 0,
                          borderRadius: "999px",
                          padding: "4px 7px",
                          fontSize: "10px",
                          fontWeight: 800,
                          color:
                            application.status === "APPROVED"
                              ? "#8ff0b5"
                              : application.status === "REJECTED"
                                ? "#fda4af"
                                : "#fbbf24",
                          border:
                            application.status === "APPROVED"
                              ? "1px solid rgba(87,214,141,0.55)"
                              : application.status === "REJECTED"
                                ? "1px solid rgba(251,113,133,0.55)"
                                : "1px solid rgba(251,191,36,0.55)",
                        }}
                      >
                        {application.status === "PENDING"
                          ? "PENDIENTE"
                          : application.status === "CONTACTED"
                            ? "CONTACTADA"
                            : application.status === "APPROVED"
                              ? "APROBADA"
                              : "RECHAZADA"}
                      </span>
                    </div>

                    {(application.status === "PENDING" ||
                      application.status === "CONTACTED") && (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          marginTop: "10px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            void approveTravelCompanyApplication(
                              application.id
                            )
                          }
                          disabled={
                            approvingTravelApplicationId === application.id
                          }
                          style={{
                            border: "1px solid rgba(87,214,141,0.65)",
                            borderRadius: "8px",
                            background: "#0b3a2b",
                            color: "#8ff0b5",
                            padding: "7px 11px",
                            fontSize: "11px",
                            fontWeight: 900,
                            cursor:
                              approvingTravelApplicationId === application.id
                                ? "default"
                                : "pointer",
                            opacity:
                              approvingTravelApplicationId === application.id
                                ? 0.65
                                : 1,
                          }}
                        >
                          {approvingTravelApplicationId === application.id
                            ? "Aprobando..."
                            : "APROBAR"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {isSuperAdmin && !selectedGroup && (
          <section
            style={{
              background: "#061a30",
              border: "1px solid rgba(20,140,255,0.55)",
              borderRadius: "16px",
              padding: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "10px",
                marginBottom: "12px",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: "0 0 4px",
                    fontSize: "19px",
                  }}
                >
                  Usuarios de ViaRank
                </h2>

                <span
                  style={{
                    color: "#9fb5cc",
                    fontSize: "12px",
                  }}
                >
                  {adminUsersLoading
                    ? "Cargando usuarios..."
                    : `${sortedUsers.length} usuarios`}
                </span>
              </div>

              <span
                style={{
                  color:
                    selectedUsers.length > 0
                      ? "#38bdf8"
                      : "#9fb5cc",
                  background: "#082845",
                  border: "1px solid rgba(20,140,255,0.45)",
                  borderRadius: "8px",
                  padding: "6px 8px",
                  fontSize: "11px",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {selectedUsers.length} seleccionados
              </span>
            </div>

            {/* VIARANK_BULK_USER_DELETE */}
            {isSuperAdmin && selectedUsers.length > 0 && (
              <div style={{ marginBottom: "12px" }}>
                <button
                  type="button"
                  disabled={updatingUsers}
                  onClick={async () => {
                    const targets = adminUsers.filter(
                      (u) =>
                        selectedUsers.includes(u.id) &&
                        u.id !== user?.id &&
                        u.role !== "SUPER_ADMIN"
                    );

                    if (targets.length === 0) return;

                    const confirmation = window.prompt(
                      `Vas a eliminar definitivamente ${targets.length} usuario(s). Escribi ELIMINAR para confirmar:`
                    );

                    if (confirmation !== "ELIMINAR") return;

                    setUpdatingUsers(true);

                    try {
                      const errors: string[] = [];
                      let deleted = 0;

                      for (const target of targets) {
                        try {
                          const response = await fetch(
                            `${API_URL}/api/users/${encodeURIComponent(target.id)}`,
                            {
                              method: "DELETE",
                              headers: {
                                Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
                              },
                            }
                          );

                          const data = await response.json();

                          if (!response.ok) {
                            errors.push(`${target.firstName ?? ""} ${target.lastName ?? ""}: ${data.error ?? "Error"}`);
                          } else {
                            deleted++;
                          }
                        } catch {
                          errors.push(`${target.firstName ?? ""} ${target.lastName ?? ""}: Error de conexion`);
                        }
                      }

                      setSelectedUsers([]);

                      alert(
                        `${deleted} usuario(s) eliminado(s).` +
                        (errors.length ? `\n\nNo eliminados:\n${errors.join("\n")}` : "") +
                        "\n\nActualiza el panel para ver la lista."
                      );

                    } finally {
                      setUpdatingUsers(false);
                    }
                  }}
                  style={{
                    padding: "9px 14px",
                    background: "#b91c1c",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 800,
                    cursor: updatingUsers ? "default" : "pointer",
                  }}
                >
                  {updatingUsers ? "Eliminando..." : `ELIMINAR ${selectedUsers.length} SELECCIONADO(S)`}
                </button>
              </div>
            )}
{!adminUsersLoading && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                }}
              >
                {sortedUsers.map((adminUser) => {
                  const selected = selectedUsers.includes(adminUser.id);
                  const managedGroups =
                    groupsAdministeredBy(adminUser.id);

                  return (
                    <label
                      key={adminUser.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "11px",
                        padding: "4px 7px",
                        borderRadius: "7px",
                        border: selected
                          ? "1px solid #148cff"
                          : "1px solid rgba(20,140,255,0.30)",
                        background: selected
                          ? "#0a3156"
                          : "#082845",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={adminUser.role === "SUPER_ADMIN" || adminUser.id === user?.id}
                         checked={selected}
                        onChange={() => toggleUser(adminUser.id)}
                        style={{
                          width: "14px",
                          height: "14px",
                          marginTop: "1px",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      />

                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          fontSize: "11px",
                          lineHeight: 1.2,
                        }}
                      >
                        <strong style={{ color: "#ffffff" }}>
                          {adminUser.lastName ?? ""}{" "}
{adminUser.isActive === false && (
  <span
    style={{
      color: "#fca5a5",
      fontWeight: 800,
      marginLeft: "6px",
    }}
  >
    (DESACTIVADO)
  </span>
)}
                          {adminUser.firstName ?? ""}
                        </strong>

                        {adminUser.email && (
                          <span style={{ color: "#9fb5cc" }}>
                            {" · "}
                            {adminUser.email}
                          </span>
                        )}

                        {managedGroups.length > 0 && (
                          <span
                            style={{
                              color: "#38bdf8",
                              fontWeight: 700,
                            }}
                          >
                            {" · Administrador de: "}
                            {managedGroups.join(" · ")}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
