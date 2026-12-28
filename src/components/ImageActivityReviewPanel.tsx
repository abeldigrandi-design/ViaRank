import { useEffect, useState } from "react";

const API = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

type Item = {
  id: string;
  user?: { firstName: string; lastName: string };
  status?: string;
  parsed?: {
    type?: string;
    distance?: number;
    movingTime?: number;
    startDate?: string;
  };
};

const sports: Record<string, string> = {
  RIDE: "Ciclismo",
  RUN: "Carrera",
  WALK: "Caminata",
  HIKE: "Senderismo",
  SWIM: "Natación",
  KAYAK: "Kayak",
  ROW: "Remo",
  SAIL: "Vela",
  WINDSURF: "Windsurf",
  WHEELCHAIR: "Silla de ruedas"
};

async function api(path: string, body?: object) {
  const response = await fetch(`${API}/api/activities/image${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("viarank_auth_token") || ""}`
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    throw new Error("No se pudo completar la revisión.");
  }

  return response.json();
}

function localDate(value?: string) {
  const date = new Date(value || "");

  if (!Number.isFinite(date.getTime())) return "";

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16);
}

function duration(seconds?: number) {
  if (!seconds) return "";

  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60
  ].map(n => String(n).padStart(2, "0")).join(":");
}

export default function ImageActivityReviewPanel() {
  const [history, setHistory] = useState<Item[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [canChangeSport, setCanChangeSport] = useState(false);
  const [active, setActive] = useState<Item | null>(null);
  const [image, setImage] = useState("");
  const [image2, setImage2] = useState("");
  const [image3, setImage3] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setHistory(await api(""));
      const result = await api("/review");
      setAllowed(result.canReview);
      setCanChangeSport(result.canChangeSport);
      setItems(result.items || []);
    } catch {
      setMessage("No se pudo consultar el historial.");
    }
  }

  useEffect(() => {
    void load();

    const refresh = () => { void load(); };
    window.addEventListener("viarank-image-updated", refresh);

    return () => window.removeEventListener("viarank-image-updated", refresh);
  }, []);

  async function open(item: Item) {
    setBusy(true);
    setImage("");
    setImage2("");
    setImage3("");
    setMessage("");
    setActive(item);

    try {
      const result = await api(`/review/${encodeURIComponent(item.id)}?captures=3`);
      setImage(result.image);
      setImage2(result.image2 || "");
      setImage3(result.image3 || "");
    } catch {
      setMessage("No se pudo abrir la captura.");
      setActive(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{
      margin: "16px 0",
      padding: 12,
      background: "#102b46",
      borderRadius: 12,
    }}>

      <details>
        <summary>Mis registros con IA ({history.length})</summary>

        {history.map(item => (
          <p key={item.id}>
            {item.status === "APPROVED" ? "🟢" :
             item.status === "REJECTED" ? "🔴" : "🟡"}
            {" "}{sports[item.parsed?.type || ""] || "Actividad"}
            {" — "}{item.parsed?.distance != null
              ? `${(item.parsed.distance / 1000).toFixed(2)} km`
              : "Distancia pendiente"}
          </p>
        ))}
      </details>

      {allowed && (
        <details>
          <summary>Actividades pendientes de revisión ({items.length})</summary>

          {items.map(item => (
            <button
              key={item.id}
              disabled={busy}
              onClick={() => void open(item)}
              style={{ display: "block", margin: "10px 0", padding: 10 }}
            >
              🟡 {item.user?.firstName} {item.user?.lastName}
            </button>
          ))}

          {active && image && (
            <form
              key={active.id}
              onSubmit={async event => {
                event.preventDefault();

                const form = new FormData(event.currentTarget);
                const submitter = (event.nativeEvent as SubmitEvent).submitter;
                const decision =
                  submitter?.getAttribute("value") === "REJECT"
                    ? "REJECT" : "APPROVE";

                setBusy(true);
                setMessage("");

                try {
                  const body: Record<string, unknown> = {
                    decision,
                    supportsSecond: true,
                    supportsThird: true,
                    reason: form.get("reason") || ""
                  };

                  if (decision === "APPROVE") {
                    const time = String(form.get("duration") || "");
                    if (!/^\d{1,3}:[0-5]\d:[0-5]\d$/.test(time)) {
                      throw new Error("Ingresá el tiempo en formato HH:MM:SS.");
                    }

                    const [h, m, s] = time.split(":").map(Number);

                    body.type = form.get("type") || active.parsed?.type;
                    body.distance = Number(form.get("km")) * 1000;
                    body.movingTime = h * 3600 + m * 60 + s;
                    body.startDate = new Date(
                      String(form.get("date"))
                    ).toISOString();
                  }

                  await api(
                    `/review/${encodeURIComponent(active.id)}`,
                    body
                  );

                  setActive(null);
                  setImage("");
                  setImage2("");
                  setImage3("");
                  setMessage("Revisión guardada.");
                  await load();

                } catch (error) {
                  setMessage(error instanceof Error
                    ? error.message : "No se pudo guardar.");
                } finally {
                  setBusy(false);
                }
              }}
              style={{ display: "grid", gap: 10 }}
            >
              <div className="vr-review-evidence">
                <p>Captura 1</p>
                <img src={image} alt="Primera captura pendiente" />

                {image2 && (
                  <>
                    <p>Captura complementaria</p>
                    <img src={image2} alt="Segunda captura pendiente" />
                  </>
                )}

                {image3 && (
                  <>
                    <p>Tercera captura</p>
                    <img src={image3} alt="Tercera captura pendiente" />
                  </>
                )}
              </div>

              <label>Deporte
                <select
                  name="type"
                  disabled={!canChangeSport}
                  defaultValue={active.parsed?.type || ""}
                  required
                  style={{ width: "100%" }}
                >
                  <option value="">Seleccionar</option>
                  {Object.entries(sports).map(([key, name]) => (
                    <option key={key} value={key}>{name}</option>
                  ))}
                </select>
              </label>

              <label>Distancia (km)
                <input name="km" type="number" min="0.001" step="0.001"
                  defaultValue={active.parsed?.distance
                    ? active.parsed.distance / 1000 : ""}
                  required style={{ width: "100%" }}
                />
              </label>

              <label>Tiempo (HH:MM:SS)
                <input name="duration" placeholder="02:30:00"
                  defaultValue={duration(active.parsed?.movingTime)}
                  required style={{ width: "100%" }}
                />
              </label>

              <label>Fecha y hora
                <input name="date" type="datetime-local"
                  defaultValue={localDate(active.parsed?.startDate)}
                  required style={{ width: "100%" }}
                />
              </label>

              <label>Observaciones
                <input name="reason" maxLength={500}
                  style={{ width: "100%" }}
                />
              </label>

              <button disabled={busy} type="submit" value="APPROVE">
                🟢 Aprobar actividad
              </button>

              <button disabled={busy} type="submit" value="REJECT" formNoValidate>
                🔴 No aprobar
              </button>
            </form>
          )}
        </details>
      )}

      {message && <p>{message}</p>}
    </section>
  );
}