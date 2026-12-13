import { useEffect, useState } from "react";

type Member = {
  userId: string;
  firstName: string;
  lastName: string;
};

type Props = {
  groupId: string;
  apiUrl: string;
  currentUserId: string | null;
  isSuperAdmin: boolean;
  isPrincipalAdministrator: boolean;
  onSaved?: () => void;
};

export default function GroupExternalKmForm({
  groupId,
  apiUrl,
  currentUserId,
  isSuperAdmin,
  isPrincipalAdministrator,
  onSaved,
}: Props) {
  const [members, setMembers] = useState<Member[]>([]);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [distanceKm, setDistanceKm] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [invalidField, setInvalidField] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setAuthorized(false);
      setMembers([]);
      setUserId("");

      try {
        const token = localStorage.getItem("viarank_auth_token");

        if (!token || !currentUserId) return;

        const response = await fetch(
          `${apiUrl}/api/groups/${encodeURIComponent(groupId)}/members`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        const rawMembers = Array.isArray(data.members)
          ? data.members
          : [];

        const normalized: Member[] = rawMembers.map(
          (member: any) => ({
            userId: member.user?.id || member.userId,
            firstName: member.user?.firstName || member.firstName || "",
            lastName: member.user?.lastName || member.lastName || "",
          })
        ).filter((member: Member) => Boolean(member.userId));

        const ownMembership = rawMembers.find(
          (member: any) =>
            (member.user?.id || member.userId) === currentUserId
        );

        const permitted =
          isSuperAdmin ||
          isPrincipalAdministrator ||
          ownMembership?.canValidateExternalKm === true;

        if (!cancelled) {
          setAuthorized(permitted);
          setMembers(normalized);
        }
      } catch {
        if (!cancelled) {
          setMessage("No se pudieron cargar los integrantes.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [groupId, apiUrl, currentUserId, isSuperAdmin, isPrincipalAdministrator]);

  async function submit(confirmOverlap = false) {
    if (saving) return;

    const km = Number(distanceKm.replace(",", "."));

    const timeIsComplete = (value: string) =>
      /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

    const fail = (field: string, text: string) => {
      setInvalidField(field);
      setMessage(text);
    };

    if (!userId) {
      fail("userId", "Seleccioná un atleta.");
      return;
    }

    if (!date) {
      fail("date", "Seleccioná una fecha.");
      return;
    }

    if (!timeIsComplete(startTime)) {
      fail("startTime", "Completá la hora de inicio, incluyendo los minutos (HH:MM).");
      return;
    }

    if (!timeIsComplete(endTime)) {
      fail("endTime", "Completá la hora de finalización, incluyendo los minutos (HH:MM).");
      return;
    }

    if (!distanceKm.trim() || !Number.isFinite(km) || km <= 0) {
      fail("distanceKm", "Ingresá una cantidad de kilómetros mayor que cero.");
      return;
    }

    setInvalidField("");

    const startDate = new Date(`${date}T${startTime}`);
    const endDate = new Date(`${date}T${endTime}`);

    if (endDate <= startDate) {
      setInvalidField("endTime");
      setMessage("La hora de finalización debe ser posterior a la de inicio.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `${apiUrl}/api/groups/${encodeURIComponent(groupId)}/external-activities`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("viarank_auth_token")}`,
          },
          body: JSON.stringify({
            userId,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            distanceKm: km,
            notes,
            confirmOverlap,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 409 && data.requiresConfirmation) {
        const confirmed = window.confirm(
          "Se detectaron actividades superpuestas.\n\n" +
          "¿Querés registrar igualmente estos kilómetros ADMIN?\n\n" +
          "Esta confirmación no modifica las penalizaciones del VAR."
        );

        if (confirmed) {
          setSaving(false);
          await submit(true);
        }

        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "No se pudo registrar la actividad.");
      }

      setMessage("Kilómetros ADMIN registrados correctamente.");
      setDistanceKm("");
      setNotes("");
      setStartTime("");
      setEndTime("");
      onSaved?.();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Error al registrar kilómetros."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading || !authorized) return null;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    minHeight: 38,
    padding: "8px",
    borderRadius: 8,
    border: "1px solid #3289c8",
    background: "#092a47",
    color: "#ffffff",
    fontSize: 13,
  };

  return (
    <section style={{
      marginBottom: 14,
      padding: 12,
      borderRadius: 12,
      border: "1px solid #168cff",
      background: "linear-gradient(135deg,#103b62,#08253f)",
      color: "#ffffff",
    }}>
      {/* VIARANK_ADMIN_COMPACTO_V1 */}
      {true && (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          <strong>Validar kilómetros externos</strong>
          <span style={{ color: "#b9dfff", fontSize: 12, lineHeight: 1.4 }}>
            <span style={{ color: "#ff7777" }}>*</span> Campos obligatorios.
            Completá las horas y los minutos (HH:MM).
          </span>

          <label>
            Atleta <span style={{ color: "#ff7777" }}>*</span>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              style={{ ...inputStyle, border: invalidField === "userId" ? "2px solid #ff6868" : inputStyle.border }}
            >
              <option value="">Seleccionar atleta</option>
              {members.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.firstName} {member.lastName}
                </option>
              ))}
            </select>
          </label>

          <label>
            Fecha <span style={{ color: "#ff7777" }}>*</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{ ...inputStyle, border: invalidField === "date" ? "2px solid #ff6868" : inputStyle.border }}
            />
          </label>

          <label>
            Hora de inicio <span style={{ color: "#ff7777" }}>*</span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              style={{ ...inputStyle, border: invalidField === "startTime" ? "2px solid #ff6868" : inputStyle.border }}
            />
          </label>

          <label>
            Hora de finalización <span style={{ color: "#ff7777" }}>*</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              style={{ ...inputStyle, border: invalidField === "endTime" ? "2px solid #ff6868" : inputStyle.border }}
            />
          </label>

          <label>
            Kilómetros <span style={{ color: "#ff7777" }}>*</span>
            <input
              type="text"
              inputMode="decimal"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              placeholder="Ejemplo: 25,5"
              style={{ ...inputStyle, border: invalidField === "distanceKm" ? "2px solid #ff6868" : inputStyle.border }}
            />
          </label>

          <label>
            Observaciones (opcional)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              style={inputStyle}
            />
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={() => void submit()}
            style={{
              minHeight: 25,
              padding: "5px 8px",
              borderRadius: 9,
              border: "1px solid #65d98b",
              background: "linear-gradient(180deg,#28ba66,#087c3e)",
              color: "#ffffff",
              fontWeight: 800,
              cursor: saving ? "wait" : "pointer",
            }}
          >
            {saving ? "Guardando..." : "Registrar kilómetros ADMIN"}
          </button>

          {message && (
            <p role="status" style={{ fontSize: 12, color: "#d8efff" }}>
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}