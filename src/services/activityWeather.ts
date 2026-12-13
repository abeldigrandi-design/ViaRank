export type ActivityWeather = {
  weatherCode: number;
  temperature: number;
  description: string;
  windSpeed: number;
  windGusts: number;
  windDirection: string;
  precipitationProbability: number | null;
  updatedAt: string;
};

function direccionViento(grados: number): string {
  const puntos = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return puntos[Math.round(((grados % 360) + 360) % 360 / 45) % 8];
}

function descripcionClima(codigo: number): string {
  if (codigo === 0) return "Despejado";
  if (codigo <= 2) return "Algo nublado";
  if (codigo === 3) return "Nublado";
  if (codigo <= 48) return "Niebla";
  if (codigo <= 67) return "Lluvia";
  if (codigo <= 77) return "Nieve";
  if (codigo <= 82) return "Chaparrones";
  if (codigo <= 86) return "Nieve";
  if (codigo >= 95) return "Tormenta";
  return "Variable";
}

export async function getActivityWeather(
  latitude: number,
  longitude: number
): Promise<ActivityWeather> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");

  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "weather_code",
      "wind_speed_10m",
      "wind_gusts_10m",
      "wind_direction_10m",
    ].join(",")
  );
  url.searchParams.set("hourly", "precipitation_probability");
  url.searchParams.set("forecast_hours", "2");
  url.searchParams.set("timezone", "auto");

  const respuesta = await fetch(url.toString());

  if (!respuesta.ok) {
    throw new Error("Error consultando Open-Meteo");
  }

  const datos = await respuesta.json();
  const actual = datos.current;

  if (
    !actual ||
    typeof actual.temperature_2m !== "number" ||
    typeof actual.weather_code !== "number" ||
    typeof actual.wind_speed_10m !== "number"
  ) {
    throw new Error("Datos meteorológicos incompletos");
  }

  const probabilidades = datos.hourly?.precipitation_probability;
  const probabilidad = Array.isArray(probabilidades)
    ? probabilidades[0]
    : null;

  return {
    weatherCode: actual.weather_code,
    temperature: actual.temperature_2m,
    description: descripcionClima(actual.weather_code),
    windSpeed: actual.wind_speed_10m,
    windGusts:
      typeof actual.wind_gusts_10m === "number"
        ? actual.wind_gusts_10m
        : 0,
    windDirection: direccionViento(
      typeof actual.wind_direction_10m === "number"
        ? actual.wind_direction_10m
        : 0
    ),
    precipitationProbability:
      typeof probabilidad === "number"
        ? probabilidad
        : null,
    updatedAt: new Date().toLocaleTimeString(
      "es-AR",
      { hour: "2-digit", minute: "2-digit" }
    ),
  };
}