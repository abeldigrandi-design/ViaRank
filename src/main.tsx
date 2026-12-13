import { createRoot } from "react-dom/client";
import { App as CapacitorApp } from "@capacitor/app";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";

import "./index.css";
import App from "./App";
import ExchangeToken from "./pages/ExchangeToken";
import SupportPrivacy from "./pages/SupportPrivacy";
import PublicidadViaRank from "./pages/PublicidadViaRank";
import AgendaDeportivaDetalle from "./pages/AgendaDeportivaDetalle";
import ValidateActivity from "./pages/ValidateActivity";
import RecordActivity from "./pages/RecordActivity";
import FloatingIconPermission from "./pages/FloatingIconPermission";
import ProfilePage from "./pages/ProfilePage";
import TravelCompanyPage from "./pages/TravelCompanyPage";
import TravelTripsPage from "./pages/TravelTripsPage";
import TravelTripPage from "./pages/TravelTripPage";
import TravelAccommodationPage from "./pages/TravelAccommodationPage";
let ultimoEnlaceProcesado = "";

function procesarEnlaceExterno(url: string) {
  if (url === ultimoEnlaceProcesado) return;

  try {
    const incomingUrl = new URL(url);

    if (
      incomingUrl.protocol === "https:" &&
      incomingUrl.hostname === "viarank.onrender.com" &&
      incomingUrl.pathname.startsWith("/invitacion/")
    ) {
      const partes = incomingUrl.pathname.split("/").filter(Boolean);

      if ((partes.length === 2 || partes.length === 3) && partes[0] === "invitacion") {
        const groupId = decodeURIComponent(partes[1]);
        const eventId = partes[2] ? decodeURIComponent(partes[2]) : "";
        const codigo = incomingUrl.searchParams.get("codigo") || "";

        if (groupId && (eventId || codigo.trim())) {
          sessionStorage.setItem("viarank_invitation_group_id", groupId);
          if (eventId) {
            sessionStorage.setItem("viarank_invitation_event_id", eventId);
          } else {
            sessionStorage.removeItem("viarank_invitation_event_id");
          }

          if (codigo) {
            sessionStorage.setItem("viarank_invitation_join_code", codigo);
          } else {
            sessionStorage.removeItem("viarank_invitation_join_code");
          }

          ultimoEnlaceProcesado = url;
          window.location.href = "/";
          return;
        }
      }
    }

    if (
      incomingUrl.host === "exchange_token" ||
      incomingUrl.pathname === "/exchange_token"
    ) {
      const code = incomingUrl.searchParams.get("code");

      if (code) {
        ultimoEnlaceProcesado = url;
        window.location.href =
          `/exchange_token?code=${encodeURIComponent(code)}`;
      }
    }
  } catch (error) {
    console.error("Error procesando enlace externo:", error);
  }
}

void CapacitorApp.addListener("appUrlOpen", ({ url }) => {
  sessionStorage.setItem("viarank_launch_url_consumida", url);
  procesarEnlaceExterno(url);
});

void CapacitorApp.getLaunchUrl()
  .then((resultado) => {
    if (resultado?.url) {
      if (sessionStorage.getItem("viarank_launch_url_consumida") !== resultado.url) {
        sessionStorage.setItem("viarank_launch_url_consumida", resultado.url);
        procesarEnlaceExterno(resultado.url);
      }
    }
  })
  .catch((error) => {
    console.error("Error consultando enlace inicial:", error);
  });
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/support" element={<SupportPrivacy />} />
      <Route path="/publicidad" element={<PublicidadViaRank />} />
      <Route path="/agenda-deportiva/:id" element={<AgendaDeportivaDetalle />} />
      <Route path="/registrar-actividad" element={<RecordActivity />} />
      <Route path="/permiso-icono-flotante" element={<FloatingIconPermission />} />
      <Route path="/mi-perfil" element={<ProfilePage />} />
      <Route path="/viajes/empresa" element={<TravelCompanyPage />} />
      <Route
        path="/viajes/empresa/:companyId/viajes"
        element={<TravelTripsPage />}
      />
      <Route
        path="/viajes/empresa/:companyId/viajes/:tripId"
        element={<TravelTripPage />}
      />
      <Route path="/viajes/empresa/:companyId/viajes/:tripId/alojamiento" element={<TravelAccommodationPage />} />
      <Route path="/viajes/empresa/:companyId/viajes/:tripId/informacion-general" element={<TravelTripPage />} />
<Route
  path="/validar-actividad"
  element={<ValidateActivity />}
/>
      <Route
        path="/exchange_token"
        element={<ExchangeToken />}
      />
    </Routes>
  </BrowserRouter>
);
