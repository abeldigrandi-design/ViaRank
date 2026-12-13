import columbiaModelo1 from "../assets/publicidad/columbia-modelo-1.webp";
import columbiaModelo2 from "../assets/publicidad/columbia-modelo-2.webp";
import columbiaModelo3 from "../assets/publicidad/columbia-modelo-3.webp";
import esquies4 from "../assets/publicidad/esquies-4.webp";
import esquies5 from "../assets/publicidad/esquies-5.webp";
import esquies6 from "../assets/publicidad/esquies-6.webp";
import { useEffect, useState } from "react";
import luces from "../assets/publicidad/luces.webp";
import luces1 from "../assets/publicidad/luces-1.webp";
import luces2 from "../assets/publicidad/luces-2.webp";
import luces3 from "../assets/publicidad/luces-3.webp";
import luces4 from "../assets/publicidad/luces-4.webp";
import columbia from "../assets/publicidad/columbia.webp";
import esquies from "../assets/publicidad/esquies.webp";
import esquies1 from "../assets/publicidad/esquies-1.webp";
import esquies2 from "../assets/publicidad/esquies-2.webp";
import esquies3 from "../assets/publicidad/esquies-3.webp";
import productos from "../assets/publicidad/productos.webp";
import productosIzq from "../assets/publicidad/productos-izq.webp";
import productosDer from "../assets/publicidad/productos-der.webp";
import grupos from "../assets/publicidad/grupos.webp";
import gruposIzq from "../assets/publicidad/grupos-izq.webp";
import gruposDer from "../assets/publicidad/grupos-der.webp";
export const campaigns = [
 { titulo: "PUBLICITÁ ACÁ", categoria: "ESPACIO COMERCIAL", corto: "Tu marca en movimiento", destino: "/publicidad?tipo=comercial", fondo: productos, fotos: [productosIzq, productosDer] },
 { titulo: "ARMÁ TU GRUPO", categoria: "COMUNIDAD VIARANK", corto: "Compartí kilómetros", destino: "/publicidad?tipo=grupo", fondo: grupos, fotos: [gruposIzq, gruposDer] },

  {
    titulo: "LUCES LED",
    categoria: "CICLISMO",
    corto: "$5.000 EL PAR",
    destino: "/publicidad?tipo=luces",
    fondo: luces,
    fotos: [luces1, luces2, luces3, luces4],
  },
  {
    titulo: "CAMPERAS COLUMBIA",
    categoria: "INDUMENTARIA",
    corto: "Consultá modelos y talles",
    destino: "/publicidad?tipo=columbia",
    fondo: columbia, fotos: [columbiaModelo1, columbiaModelo2, columbiaModelo3],
  },
  {
    titulo: "ESQUÍES ADULTOS",
    categoria: "DEPORTES ACUÁTICOS",
    corto: "$380.000",
    destino: "/publicidad?tipo=esquies",
    fondo: esquies,
    fotos: [esquies1, esquies2, esquies3, esquies4, esquies5, esquies6],
  },
];
export function CampaignArt({campaign, compact = false}: {campaign: typeof campaigns[number]; compact?: boolean}) {
 if (compact) {
   return (
     <div className="vr-ad-compact-frame" aria-hidden="true">
       <ProductCarousel
         key={campaign.destino}
         fotos={campaign.fotos.length ? campaign.fotos : [campaign.fondo]}
         titulo={campaign.titulo}
         compact
       />
     </div>
   );
 }
 return <div className={`vr-ad-art ${compact ? "vr-ad-art-compact" : ""}`} aria-hidden="true">
   <img className="vr-ad-backdrop" src={campaign.fondo} alt="" />
   {(compact || campaigns.indexOf(campaign) >= 2) ? <ProductCarousel fotos={campaign.fotos} titulo={campaign.titulo} compact /> : campaign.fotos.map((foto, i) => <img key={foto} className={`vr-ad-photo vr-ad-photo-${i}`} src={foto} alt="" />)}
   {campaigns.indexOf(campaign) === 3 && (
  <ColumbiaModels imagen={campaign.fondo} compact />
)}
<div className="vr-ad-shade"/><div className="vr-ad-shine"/>
 </div>;
}


const photoPositions = new Map<string, number>();

export function ProductCarousel({
  fotos,
  titulo,
  compact = false
}: {
  fotos: string[];
  titulo: string;
  compact?: boolean;
}) {
  const [actual, setActual] = useState(() => compact ? (photoPositions.get(titulo) ?? 0) % Math.max(1, fotos.length) : 0);

  useEffect(() => {
    if (fotos.length < 2) return;

    const timer = window.setInterval(() => {
      setActual(i => (i + 1) % fotos.length);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [fotos]);

    useEffect(() => {
    if (compact && fotos.length > 0) {
      photoPositions.set(titulo, (actual + 1) % fotos.length);
    }
  }, [actual, compact, fotos.length, titulo]);

  if (!fotos.length) return null;

  if (compact) {
    return (
      <div className="vr-ad-single-photo">
        <img
          key={fotos[actual % fotos.length]}
          src={fotos[actual % fotos.length]}
          alt={titulo}
        />
      </div>
    );
  }

  return (
    <div className={`vr-product-carousel ${compact ? "vr-product-carousel-compact" : ""}`}>
      {fotos.map((foto, i) => (
        <img
          key={foto}
          src={foto}
          alt={titulo}
          className={i === actual ? "vr-product-visible" : ""}
          aria-hidden={i !== actual}
        />
      ))}
    </div>
  );
}

export function ColumbiaModels({
  imagen,
  compact = false
}: {
  imagen: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`vr-columbia-models ${compact ? "vr-columbia-compact" : ""}`}
      aria-label="Modelos de camperas Columbia"
    >
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className={`vr-columbia-model vr-columbia-model-${i}`}
          style={{ backgroundImage: `url("${imagen}")` }}
        />
      ))}
    </div>
  );
}
