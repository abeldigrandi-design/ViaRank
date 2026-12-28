export type ImageSport =
  | "RIDE" | "RUN" | "WALK" | "HIKE" | "SWIM"
  | "WHEELCHAIR" | "KAYAK" | "ROW" | "SAIL" | "WINDSURF";

export function normalizeText(value: string) {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\u00a0/g, " ");
}

export function parseImageActivity(
  raw: string,
  offsetMinutes = 180,
  now = new Date()
) {
  const text = normalizeText(raw);
  const reasons: string[] = [];

  const distances = [...text.matchAll(
    /(?<![\d.,])(\d+(?:[.,]\d+)?)\s*(km|mi)\b(?!\s*\/)/g
  )].map(m => {
    const value = Number(m[1].replace(",", "."));
    return value * (m[2] === "mi" ? 1609.344 : 1000);
  });

  const uniqueDistances = [...new Set(distances)];

  let distance = uniqueDistances.length === 1
    ? uniqueDistances[0]
    : null;



  const durations = [...text.matchAll(
    /\b(\d{1,3}):([0-5]\d):([0-5]\d)\b/g
  )].map(m =>
    Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
  );

  const uniqueDurations = [...new Set(durations)];

  const movingTime = uniqueDurations.length === 1
    ? uniqueDurations[0]
    : null;

  if (!movingTime || movingTime > 604800) {
    reasons.push("TIEMPO_NO_CONFIRMADO");
  }

  const sports: [ImageSport, RegExp][] = [
    ["RIDE", /\b(ciclismo|cycling|bicicleta|bike|biking|mtb)\b/],
    ["RUN", /\b(carrera|running|trote)\b/],
    ["WALK", /\b(caminata|walking)\b/],
    ["HIKE", /\b(senderismo|hiking|trekking)\b/],
    ["SWIM", /\b(natacion|swimming)\b/],
    ["WHEELCHAIR", /\b(silla de ruedas|wheelchair)\b/],
    ["KAYAK", /\bkayak\b/],
    ["ROW", /\b(remo|rowing)\b/],
    ["SAIL", /\b(vela|sailing)\b/],
    ["WINDSURF", /\bwindsurf\b/],
  ];

  const foundSports = sports.filter(s => s[1].test(text));

  const type = foundSports.length === 1
    ? foundSports[0][0]
    : null;

  if (!type) reasons.push("DEPORTE_NO_CONFIRMADO");

  // RECUPERACION_IGPSPORT
  // Solo variantes observadas y corroboradas por velocidad media.
  if (
    uniqueDistances.length === 0 &&
    type === "RIDE" &&
    movingTime && movingTime <= 604800 &&
    /\btiempo[.\s]+grabacion\b/.test(text) &&
    /\bvel[.\s]+med[.\s]+tot\b/.test(text)
  ) {
    const recovered = [...new Set(
      [...text.matchAll(
        /^[ \t]*igpsport[ \t]*\r?\n[ \t]*(\d{1,4}[.,]\d{1,3})[ \t]*(?:\.n|um)[ \t]*\r?$/gm
      )].map(m => Number(m[1].replace(",", ".")) * 1000)
    )];

    const speeds = [...new Set(
      [...text.matchAll(
        /(?<![\d.,])(\d+(?:[.,]\d+)?)\s*km\s*\/\s*h\b/g
      )].map(m => Number(m[1].replace(",", ".")))
    )];

    const maximums = [...new Set(
      [...text.matchAll(
        /\bvelocidad\s+max(?:ima)?\.?\s*(\d+(?:[.,]\d+)?)\s*km\s*\/\s*h\b/g
      )].map(m => Number(m[1].replace(",", ".")))
    )];

    const averages = speeds.filter(v => !maximums.includes(v));

    if (
      recovered.length === 1 &&
      maximums.length === 1 &&
      averages.length === 1 &&
      averages[0] > 0 &&
      averages[0] <= maximums[0] &&
      recovered[0] > 0 &&
      recovered[0] <= 2000000
    ) {
      const expected = recovered[0] / movingTime * 3.6;
      const tolerance = Math.max(0.12, averages[0] * 0.01);

      if (Math.abs(expected - averages[0]) <= tolerance) {
        distance = recovered[0];
      }
    }
  }

  if (distance === null || distance <= 0 || distance > 2000000) {
    reasons.push("DISTANCIA_NO_CONFIRMADA");
  }


  let startDate: string | null = null;
  let inferredYear = false;

  const numeric = text.match(
    /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})[\s,@]*(\d{1,2}):(\d{2})\b/
  );

  const months = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"
  ];

  const written = text.match(
    /\b(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\.?(?:\s+(20\d{2}))?\s*[@,]?\s*(\d{1,2}):(\d{2})\b/
  );

  let day = 0;
  let month = 0;
  let year = 0;
  let hour = 0;
  let minute = 0;

  if (numeric) {
    day = Number(numeric[1]);
    month = Number(numeric[2]);
    year = Number(numeric[3]);
    hour = Number(numeric[4]);
    minute = Number(numeric[5]);
  } else if (written) {
    day = Number(written[1]);
    month = months.indexOf(written[2]) + 1;
    year = written[3]
      ? Number(written[3])
      : new Date(now.getTime() - offsetMinutes * 60000).getUTCFullYear();

    hour = Number(written[4]);
    minute = Number(written[5]);

    inferredYear = !written[3];

    if (
      inferredYear &&
      Date.UTC(year, month - 1, day, hour, minute)
        + offsetMinutes * 60000 > now.getTime() + 600000
    ) {
      year--;
    }
  }

  if (year && month >= 1 && month <= 12
      && day >= 1 && day <= 31
      && hour <= 23 && minute <= 59) {

    const local = new Date(Date.UTC(
      year, month - 1, day, hour, minute
    ));

    if (
      local.getUTCFullYear() === year &&
      local.getUTCMonth() === month - 1 &&
      local.getUTCDate() === day
    ) {
      const date = new Date(
        local.getTime() + offsetMinutes * 60000
      );

      if (date.getTime() <= now.getTime() + 600000) {
        startDate = date.toISOString();
      }
    }
  }

  if (!startDate) reasons.push("FECHA_NO_CONFIRMADA");

  const averageSpeed =
    distance && movingTime ? distance / movingTime : null;

  if (averageSpeed !== null && averageSpeed * 3.6 > 300) {
    reasons.push("DATOS_REQUIEREN_REVISION");
  }

  return {
    type,
    distance,
    movingTime,
    startDate,
    inferredYear,
    averageSpeed,
    reasons,
  };
}