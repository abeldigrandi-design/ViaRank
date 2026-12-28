import { useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";

const ImageText = registerPlugin<{
  recognize(options: { base64: string }): Promise<{ text: string }>;
}>("ImageText");

const API = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

type Parsed = {
  type?: string | null;
  distance?: number | null;
  movingTime?: number | null;
  startDate?: string | null;
  inferredYear?: boolean;
  reasons?: string[];
};

type Preview = Parsed & {
  parsed?: Parsed;
  ownerMatched?: boolean;
  imageCount?: number;
  pairMatched?: boolean | null;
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
  WHEELCHAIR: "Silla de ruedas",
};

async function request(path: string, body: object) {
  const token = localStorage.getItem("viarank_auth_token");

  if (!token) throw new Error("Ingresá nuevamente a tu cuenta.");

  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => {
    throw new Error("El servidor no devolvió una respuesta válida. Intentá nuevamente.");
  });

  if (!response.ok) {
    throw new Error(data.error || "No se pudo completar la operación.");
  }

  return data;
}

async function prepareImage(file: File, forOcr = false, lower = false): Promise<string> {
  if (file.size > 20000000) {
    throw new Error("Seleccioná una imagen más pequeña.");
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("No se pudo preparar la imagen.");

    const sourceY = lower ? Math.floor(image.height * 0.45) : 0;
    const sourceHeight = image.height - sourceY;

    for (const max of [2400, 2000, 1600, 1200]) {
      const scale = Math.min(
        lower ? 2 : 1,
        max / Math.max(image.width, sourceHeight)
      );

      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        image, 0, sourceY, image.width, sourceHeight,
        0, 0, canvas.width, canvas.height
      );

      if (forOcr) {
        const png = canvas.toDataURL("image/png");
        if (png.length <= 5500000) return png;
      }

      for (const quality of (forOcr ? [0.98, 0.92, 0.82] : [0.92, 0.82, 0.72])) {
        const result = canvas.toDataURL("image/jpeg", quality);

        if (result.length <= (forOcr ? 5500000 : 790000)) return result;
      }
    }

    throw new Error("No se pudo reducir la imagen.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Evidence = {
  image: string;
  text: string;
  detail: string;
  preview: Preview;
  offsetMinutes: number;
};

async function readEvidence(
  file: File,
  offsetMinutes: number
): Promise<Evidence> {

  const image = await prepareImage(file);

  const analyze = (ocrText: string): Promise<Preview> =>
    request("/api/activities/image/preview", {
      ocrText,
      offsetMinutes
    });

      const original = await prepareImage(file, true);
      const result = await ImageText.recognize({ base64: original });

      let text = result.text || "";
      let detail = "LECTURA COMPLETA\n" + text;
      let data = await analyze(text);

      const first = data.parsed || data;
      const fields = ["type", "distance", "movingTime", "startDate"] as const;

      if (fields.some(key => first[key] == null) || data.ownerMatched !== true) {
        try {
          const enlarged = await prepareImage(file, true, true);
          const second = await ImageText.recognize({ base64: enlarged });
          const extra = second.text || "";

          detail += "\n\nLECTURA AMPLIADA\n" + extra;

          if (extra.trim() && extra !== text && text.length + extra.length < 15990) {
            const alternate = await analyze(extra);
            const next = alternate.parsed || alternate;

            const compatible = fields.every(key =>
              first[key] == null || next[key] == null ||
              first[key] === next[key]
            );

            const improves = fields.some(key =>
              first[key] == null && next[key] != null
            ) || (data.ownerMatched !== true && alternate.ownerMatched === true);

            if (compatible && improves) {
              const merged = text + "\n\n" + extra;
              const combined = await analyze(merged);
              const finalData = combined.parsed || combined;

              const preserves = fields.every(key =>
                first[key] == null || finalData[key] === first[key]
              );

              const better = fields.some(key =>
                first[key] == null && finalData[key] != null
              ) || (data.ownerMatched !== true && combined.ownerMatched === true);

              if (preserves && better &&
                  (data.ownerMatched !== true || combined.ownerMatched === true)) {
                text = merged;
                data = combined;
              }
            }
          }
        } catch {
          detail += "\n\nNo se pudo completar la lectura ampliada.";
        }
      }


  return {
    image,
    text,
    detail,
    preview: data,
    offsetMinutes
  };
}

export default function ImageActivityCard() {
  const input = useRef<HTMLInputElement>(null);
  const target = useRef(0);

  const [captures, setCaptures] = useState<Evidence[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [submissionId, setSubmissionId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");

  const android = Capacitor.getPlatform() === "android";
  const parsed = preview?.parsed || preview;
  const locked = busy || (attempted && !sent);

  const reasons = [
    ...(preview?.reasons || []),
    ...(parsed?.reasons || [])
  ];

  const pending = Boolean(
    reasons.length ||
    preview?.ownerMatched !== true ||
    !parsed?.type ||
    !parsed?.distance ||
    !parsed?.movingTime ||
    !parsed?.startDate ||
    (captures.length > 1 && preview?.pairMatched !== true)
  );

  function choose(index: number) {
    if (locked || !android) return;
    target.current = index;
    input.current?.click();
  }

  async function analyzeCaptures(items: Evidence[]): Promise<Preview> {
    if (items.length === 1) return items[0].preview;

    const result: Preview = await request(
      "/api/activities/image/preview",
      {
        ocrText: items[0].text,
        ocrText2: items[1]?.text,
        ocrText3: items[2]?.text,
        offsetMinutes: items[0].offsetMinutes
      }
    );

    if (
      result.imageCount !== items.length ||
      typeof result.pairMatched !== "boolean"
    ) {
      throw new Error("Esta cantidad de capturas aún no está disponible.");
    }

    return result;
  }

  async function readCapture(file: File, index: number) {
    if (locked || index < 0 || index > 2) return;

    if (index > 0 && (
      sent || !captures[0] || index > captures.length
    )) return;

    setBusy(true);
    setConfirmed(false);
    setMessage("");

    try {
      const offset = index === 0
        ? new Date().getTimezoneOffset()
        : captures[0].offsetMinutes;

      const item = await readEvidence(file, offset);

      if (index > 0 && !item.text.trim()) {
        throw new Error("No se pudo leer esta captura.");
      }

      const next = index === 0 ? [item] : [...captures];

      next[index] = item;

      if (new Set(next.map(e => e.image)).size !== next.length) {
        throw new Error("Elegí una captura diferente del mismo recorrido.");
      }

      const data = await analyzeCaptures(next);

      setCaptures(next);
      setPreview(data);
      setSubmissionId(crypto.randomUUID());
      setSent(false);
      setAttempted(false);
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message : "No se pudo leer la captura.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCapture(index: number) {
    if (locked || sent || index === 0) return;

    setBusy(true);
    setConfirmed(false);
    setMessage("");

    try {
      const next = captures.filter((_, i) => i !== index);
      const data = await analyzeCaptures(next);

      setCaptures(next);
      setPreview(data);
      setSubmissionId(crypto.randomUUID());
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message : "No se pudo quitar la captura.");
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (
      !captures[0] ||
      !confirmed ||
      busy ||
      sent ||
      !preview
    ) return;

    setBusy(true);
    setAttempted(true);
    setMessage("");

    try {
      const result = await request("/api/activities/image", {
        submissionId,
        image: captures[0].image,
        ocrText: captures[0].text,
        image2: captures[1]?.image,
        ocrText2: captures[1]?.text,
        image3: captures[2]?.image,
        ocrText3: captures[2]?.text,
        offsetMinutes: captures[0].offsetMinutes,
        confirmedStartDate: parsed?.startDate ?? null
      });

      setSent(true);
      window.dispatchEvent(new Event("viarank-image-updated"));

      setMessage(
        result.status === "APPROVED"
          ? "🟢 Actividad incorporada al ranking."
          : "🟡 Actividad enviada para revisión."
      );
    } catch (error) {
      setMessage(
        (error instanceof Error ? error.message : "Error de envío.") +
        " Reintentá el mismo envío o consultá tu historial."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="vr-image-card">

      <p>
        Seleccioná una captura donde figuren tu nombre, fecha,
        distancia y tiempo. Si faltan datos, podés agregar
        hasta dos capturas más de la misma actividad.
      </p>

      {!android && <p>Próximamente disponible para iPhone.</p>}

      <input
        ref={input}
        hidden
        type="file"
        accept="image/*"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void readCapture(file, target.current);
        }}
      />

      <button
        className="vr-image-wide"
        disabled={locked || !android}
        onClick={() => choose(0)}
      >
        {busy ? "Procesando..." :
          sent ? "Seleccionar otra actividad" :
          captures.length ? "Cambiar captura 1" : "Seleccionar imagen"}
      </button>

      {captures.length > 0 && (
        <div
          className="vr-image-previews"
          style={{
            gridTemplateColumns:
              `repeat(${captures.length}, minmax(0, 1fr))`
          }}
        >
          {captures.map((item, index) => (
            <div key={index}>
              <p>Captura {index + 1}</p>
              <img src={item.image} alt={`Captura ${index + 1}`} />
            </div>
          ))}
        </div>
      )}

      {!sent && captures.slice(1).map((_, index) => (
        <div className="vr-image-actions" key={index}>
          <button
            disabled={locked}
            onClick={() => choose(index + 1)}
          >
            Cambiar {index + 2}
          </button>

          <button
            disabled={locked}
            onClick={() => void removeCapture(index + 1)}
          >
            Quitar {index + 2}
          </button>
        </div>
      ))}

      {captures.length > 0 &&
       captures.length < 3 &&
       pending &&
       !sent && (
        <>
          <button
            className="vr-image-wide"
            disabled={locked}
            onClick={() => choose(captures.length)}
          >
            + Agregar captura {captures.length + 1}
          </button>

          <p className="vr-image-help">
            Mostrá los datos faltantes junto con la misma
            distancia y el mismo tiempo.
          </p>
        </>
      )}

      {parsed && (
        <div className="vr-image-data">

          <h3>Datos reconocidos</h3>

          <p>
            Deporte: {sports[parsed.type || ""] || "Sin identificar"}
          </p>

          <p>
            Distancia: {
              parsed.distance != null
                ? `${(parsed.distance / 1000).toFixed(2)} km`
                : "Sin identificar"
            }
          </p>

          <p>
            Tiempo: {
              parsed.movingTime != null
                ? `${Math.floor(parsed.movingTime / 3600)} h ${Math.floor(parsed.movingTime / 60) % 60} min ${parsed.movingTime % 60} s`
                : "Sin identificar"
            }
          </p>

          <p>
            Fecha: {
              parsed.startDate
                ? new Date(parsed.startDate).toLocaleString("es-AR")
                : "Sin identificar"
            }
          </p>

          <p style={{
            color: preview?.ownerMatched === true
              ? "#65e88a" : "#ffdf60"
          }}>
            Titular: {preview?.ownerMatched === true
              ? "Coincide con tu cuenta" : "No confirmado"}
          </p>

          {captures.length > 1 && (
            <p style={{
              color: preview?.pairMatched === true
                ? "#65e88a" : "#ffdf60"
            }}>
              {preview?.pairMatched === true
                ? `✓ Las ${captures.length} capturas coinciden.`
                : "Las capturas no coinciden. Revisá que correspondan a la misma actividad."}
            </p>
          )}

          {parsed.inferredYear && (
            <p>Comprobá especialmente el año de la actividad.</p>
          )}

          {pending && (
            <p style={{ color: "#ffdf60" }}>
              🟡 Hay datos que requieren revisión.
            </p>
          )}

          {!sent && (
            <>
              <label className="vr-image-consent">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={event => setConfirmed(event.target.checked)}
                />

                <span>
                  Confirmo que esta actividad me pertenece y revisé
                  los datos. Autorizo guardar las capturas y su lectura
                  para la validación.
                </span>
              </label>

              <p className="vr-image-help">
                Las capturas y el texto leído se eliminarán automáticamente
                a partir de los 30 días de resuelta la actividad.
              </p>

              <button
                className="vr-image-wide"
                disabled={!confirmed || busy}
                onClick={() => void send()}
              >
                {pending ? "Enviar para revisión" : "Confirmar actividad"}
              </button>
            </>
          )}

        </div>
      )}

      {captures.length > 0 && (
        <details className="vr-image-ocr">
          <summary>Ver texto leído por la IA</summary>

          {captures.map((item, index) => (
            <pre key={index}>
              {`CAPTURA ${index + 1}\n\n`}{item.detail}
            </pre>
          ))}
        </details>
      )}

      {message && <p role="status">{message}</p>}
    </section>
  );
}