import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CampaignArt, campaigns } from "./ViaRankCampaignArt";
import "./ViaRankPublicidad.css";

export default function ViaRankPublicidad({ sport, user, returnGroupId, returnPeriod, returnSexFilter }: { sport: string; user: unknown; returnGroupId?: string; returnPeriod?: string; returnSexFilter?: string }) {
  const [indice, setIndice] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setInterval(
      () => setIndice(i => (i + 1) % campaigns.length),
      6000
    );
    return () => window.clearInterval(timer);
  }, []);

  const a = campaigns[indice];
  const colores = ["purple", "green", "red", "gold", "water"];
  const frases = [
    ["Tu marca en movimiento", "Mostrá tus productos", "Llegá a más deportistas"],
    ["Compartí kilómetros", "Sumá amigos", "Creá tu comunidad"],
    ["Recargables por USB", "Luz blanca y roja", "Hacé que te vean"],
    ["Prepará tu aventura", "Elegí tu color", "Consultá modelos y talles"],
    ["Disfrutá el agua", "Esquíes para adultos", "Consultanos"]
  ];

  return (
    <button
      type="button"
      className={`vr-ad-banner vr-ad-${colores[indice]} vr-ad-product`}
      onClick={() => navigate(a.destino, { state: { user, returnSport: sport, returnGroupId, returnPeriod, returnSexFilter } })}
      aria-label={a.titulo + ". Conocé más"}
    >
      <CampaignArt key={indice} campaign={a} compact />
      <span className="vr-ad-banner-copy" key={indice}>
        <small>{a.categoria}</small>
        <strong>{a.titulo}</strong>
        {(indice === 2 || indice === 4) && (
          <b className="vr-ad-price">{a.corto}</b>
        )}
        <span className="vr-ad-rotating">
          {frases[indice].map((mensaje, i) => (
            <span key={mensaje} className={`vr-ad-phrase vr-ad-phrase-${i}`}>
              {mensaje}
            </span>
          ))}
        </span>
      </span>
      <span className="vr-ad-arrow" aria-hidden="true">›</span>
    </button>
  );
}