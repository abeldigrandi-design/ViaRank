import { parseImageActivity, normalizeText } from "./imageActivityParser.js";

type Owner = {
  firstName: string;
  lastName: string;
};

export function inspectImage(text: string, offset: number, user: Owner) {
  const parsed = parseImageActivity(text, offset);

  const compact = (value: string) =>
    normalizeText(value).replace(/[^a-z0-9]/g, "");

  const first = compact(user.firstName);
  const last = compact(user.lastName);
  const visible = compact(text);

  const ownerMatched = Boolean(
    first && last && (
      visible.includes(first + last) ||
      visible.includes(last + first)
    )
  );

  const reasons = [...parsed.reasons];

  if (!ownerMatched) {
    reasons.push("TITULAR_NO_CONFIRMADO");
  }

  const normalized = normalizeText(text);

  if (
    normalized.includes("validar actividad con ia") &&
    (normalized.includes("seleccionar imagen") ||
     normalized.includes("datos reconocidos"))
  ) {
    reasons.push("CAPTURA_DE_VIARANK");
  }

  return { ...parsed, ownerMatched, reasons };
}

export function inspectImageEvidence(
  text: string,
  secondText: string | null,
  offset: number,
  user: Owner,
  thirdText: string | null = null
) {
  const first = inspectImage(text, offset, user);

  if (thirdText) {
    return inspectThreeImages(
      text,
      secondText || "",
      thirdText,
      offset,
      user
    );
  }

  if (!secondText) {
    return {
      ...first,
      imageCount: 1,
      pairMatched: null as boolean | null
    };
  }

  const second = inspectImage(secondText, offset, user);

  const invalid = [
    "DISTANCIA_NO_CONFIRMADA",
    "TIEMPO_NO_CONFIRMADO",
    "DATOS_REQUIEREN_REVISION",
    "CAPTURA_DE_VIARANK"
  ];

  const distanceMatches =
    first.distance != null &&
    second.distance != null &&
    Math.abs(first.distance - second.distance) <= 10.01;

  const durationMatches =
    first.movingTime != null &&
    second.movingTime != null &&
    Math.abs(first.movingTime - second.movingTime) <= 2;

  const sportMatches =
    Boolean(first.type || second.type) &&
    (!first.type || !second.type || first.type === second.type);

  const dateMatches =
    !first.startDate || !second.startDate ||
    first.startDate === second.startDate;

  const pairMatched = Boolean(
    distanceMatches &&
    durationMatches &&
    sportMatches &&
    dateMatches &&
    !first.sportAmbiguous &&
    !second.sportAmbiguous &&
    !first.dateAmbiguous &&
    !second.dateAmbiguous &&
    ![...first.reasons, ...second.reasons].some(r => invalid.includes(r))
  );

  if (!pairMatched) {
    return {
      ...first,
      imageCount: 2,
      pairMatched: false,
      reasons: [...new Set([
        ...first.reasons,
        "CAPTURAS_NO_COINCIDEN"
      ])]
    };
  }

  const type = first.type || second.type;
  const distance = first.distance;
  const movingTime = first.movingTime;
  const startDate = first.startDate || second.startDate;

  const inferredYear =
    first.startDate && second.startDate
      ? first.inferredYear && second.inferredYear
      : first.startDate ? first.inferredYear : second.inferredYear;

  const ownerMatched = first.ownerMatched || second.ownerMatched;

  const reasons = [...new Set([
    ...first.reasons,
    ...second.reasons
  ])].filter(r => {
    if (r === "TITULAR_NO_CONFIRMADO" && ownerMatched) return false;
    if (r === "FECHA_NO_CONFIRMADA" && startDate) return false;
    if (r === "DEPORTE_NO_CONFIRMADO" && type) return false;
    return true;
  });

  return {
    type,
    distance,
    movingTime,
    startDate,
    inferredYear,
    averageSpeed: distance && movingTime ? distance / movingTime : null,
    sportAmbiguous: false,
    dateAmbiguous: false,
    ownerMatched,
    reasons,
    imageCount: 2,
    pairMatched: true
  };
}

function inspectThreeImages(
  text: string,
  secondText: string,
  thirdText: string,
  offset: number,
  user: Owner
) {
  const parts = [
    inspectImage(text, offset, user),
    inspectImage(secondText, offset, user),
    inspectImage(thirdText, offset, user)
  ];

  const first = parts[0];

  const invalid = [
    "DISTANCIA_NO_CONFIRMADA",
    "TIEMPO_NO_CONFIRMADO",
    "DATOS_REQUIEREN_REVISION",
    "CAPTURA_DE_VIARANK"
  ];

  const distances = parts.map(p => p.distance ?? 0);
  const durations = parts.map(p => p.movingTime ?? 0);

  const type = parts.find(p => p.type)?.type || null;
  const startDate = parts.find(p => p.startDate)?.startDate || null;

  const pairMatched = Boolean(
    parts.every(p => p.distance != null && p.movingTime != null) &&
    Math.max(...distances) - Math.min(...distances) <= 10.01 &&
    Math.max(...durations) - Math.min(...durations) <= 2 &&
    type &&
    new Set(parts.map(p => p.type).filter(Boolean)).size === 1 &&
    new Set(parts.map(p => p.startDate).filter(Boolean)).size <= 1 &&
    parts.every(p =>
      !p.sportAmbiguous &&
      !p.dateAmbiguous &&
      !p.reasons.some(reason => invalid.includes(reason))
    )
  );

  if (!pairMatched) {
    return {
      ...first,
      imageCount: 3,
      pairMatched: false,
      reasons: [...new Set([
        ...first.reasons,
        "CAPTURAS_NO_COINCIDEN"
      ])]
    };
  }

  const distance = first.distance;
  const movingTime = first.movingTime;
  const ownerMatched = parts.some(p => p.ownerMatched);

  const dated = parts.filter(p => p.startDate);

  const inferredYear =
    dated.length > 0 &&
    dated.every(p => p.inferredYear);

  const reasons = [...new Set(
    parts.flatMap(p => p.reasons)
  )].filter(reason => {
    if (reason === "TITULAR_NO_CONFIRMADO" && ownerMatched) return false;
    if (reason === "FECHA_NO_CONFIRMADA" && startDate) return false;
    if (reason === "DEPORTE_NO_CONFIRMADO" && type) return false;
    return true;
  });

  return {
    type,
    distance,
    movingTime,
    startDate,
    inferredYear,
    averageSpeed: distance && movingTime
      ? distance / movingTime : null,
    sportAmbiguous: false,
    dateAmbiguous: false,
    ownerMatched,
    reasons,
    imageCount: 3,
    pairMatched: true
  };
}