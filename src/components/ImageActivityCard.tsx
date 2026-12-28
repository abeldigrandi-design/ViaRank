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
  const input2 = useRef<HTMLInputElement>(null);

  const [first, setFirst] = useState<Evidence | null>(null);
  const [second, setSecond] = useState<Evidence | null>(null);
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
    (second && preview?.pairMatched !== true)
  );

  async function readPrimary(file: File) {
    if (locked) return;

    setBusy(true);
    setConfirmed(false);
    setMessage("");

    try {
      const item = await readEvidence(
        file,
        new Date().getTimezoneOffset()
      );

      setFirst(item);
      setSecond(null);
      setPreview(item.preview);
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

  async function readSecondary(file: File) {
    if (!first || locked || sent) return;

    setBusy(true);
    setConfirmed(false);
    setMessage("");

    try {
      const item = await readEvidence(file, first.offsetMinutes);

      if (item.image === first.image) {
        throw new Error("Elegí una captura diferente de la misma actividad.");
      }

      if (!item.text.trim()) {
        throw new Error("No se pudo leer la segunda captura.");
      }

      const data: Preview = await request(
        "/api/activities/image/preview",
        {
          ocrText: first.text,
          ocrText2: item.text,
          offsetMinutes: first.offsetMinutes
        }
      );

      if (
        data.imageCount !== 2 ||
        typeof data.pairMatched !== "boolean"
      ) {
        throw new Error("La validación de dos capturas aún no está disponible.");
      }

      setSecond(item);
      setPreview(data);
      setSubmissionId(crypto.randomUUID());
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message : "No se pudo leer la segunda captura.");
    } finally {
      setBusy(false);
    }
  }

  function removeSecondary() {
    if (!first || locked || sent) return;

    setSecond(null);
    setPreview(first.preview);
    setConfirmed(false);
    setSubmissionId(crypto.randomUUID());
    setMessage("");
  }

  async function send() {
    if (!first || !confirmed || busy || sent || !preview) return;

    setBusy(true);
    setAttempted(true);
    setMessage("");

    try {
      const result = await request("/api/activities/image", {
        submissionId,
        image: first.image,
        ocrText: first.text,
        image2: second?.image,
        ocrText2: second?.text,
        offsetMinutes: first.offsetMinutes,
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
        " Reintentá el mismo envío o consultá tu historial antes de volver a cargarlo."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="vr-image-card">

      <p>
        Seleccioná una captura donde figuren tu nombre, fecha,
        distancia y tiempo.
        Si falta algún dato, podés agregar otra del mismo recorrido.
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
          if (file) void readPrimary(file);
        }}
      />

      <input
        ref={input2}
        hidden
        type="file"
        accept="image/*"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void readSecondary(file);
        }}
      />

      <button
        className="vr-image-wide"
        disabled={locked || !android}
        onClick={() => input.current?.click()}
      >
        {busy ? "Procesando..." :
          sent ? "Seleccionar otra actividad" :
          first ? "Cambiar captura" : "Seleccionar imagen"}
      </button>

      {first && (
        <div className="vr-image-previews"
          style={{
            gridTemplateColumns: second ? "1fr 1fr" : "1fr"
          }}
        >
          <div>
            <p>Captura 1</p>
            <img src={first.image} alt="Primera captura" />
          </div>

          {second && (
            <div>
              <p>Captura 2</p>
              <img src={second.image} alt="Segunda captura" />
            </div>
          )}
        </div>
      )}

      {first && pending && !second && !sent && (
        <>
          <button
            className="vr-image-wide"
            disabled={locked}
            onClick={() => input2.current?.click()}
          >
            + Agregar captura complementaria
          </button>

          <p className="vr-image-help">
            Mostrá los datos faltantes junto con la misma
            distancia y el mismo tiempo.
          </p>
        </>
      )}

      {second && !sent && (
        <div className="vr-image-actions">
          <button
            disabled={locked}
            onClick={() => input2.current?.click()}
          >
            Cambiar captura 2
          </button>

          <button disabled={locked} onClick={removeSecondary}>
            Quitar captura 2
          </button>
        </div>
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

          {second && (
            <p style={{
              color: preview?.pairMatched === true
                ? "#65e88a" : "#ffdf60"
            }}>
              {preview?.pairMatched === true
                ? "✓ Las capturas coinciden."
                : "Las capturas no coinciden. Comprobá que correspondan a la misma actividad."}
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

      {first && (
        <details className="vr-image-ocr">
          <summary>Ver texto leído por la IA</summary>

          <pre>{second ? "CAPTURA 1\n\n" : ""}{first.detail}</pre>

          {second && (
            <pre>{"CAPTURA 2\n\n"}{second.detail}</pre>
          )}
        </details>
      )}

      {message && <p role="status">{message}</p>}

    </section>
  );
}