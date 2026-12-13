import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { CampaignArt, campaigns, ProductCarousel, ColumbiaModels } from "../components/ViaRankCampaignArt";
import logo from "../assets/viarank-header-logo-clean.png";
import "../components/ViaRankPublicidad.css";

export default function PublicidadViaRank() {
 const navigate = useNavigate();
 const location = useLocation();
 const [params] = useSearchParams();
 const esGrupo = params.get("tipo") === "grupo";
 const tipo = params.get("tipo");
 const indice = tipo === "luces" ? 2 : tipo === "columbia" ? 3 : tipo === "esquies" ? 4 : esGrupo ? 1 : 0;
 const a = campaigns[indice];

 if (indice >= 2) {
   const colores = ["red", "gold", "water"];
   const mensajes = [
     "Hola, vi las luces LED a $5.000 el par en ViaRank y quisiera comprarlas.",
     "Hola, vi las camperas Columbia en ViaRank y quisiera consultar modelos, talles y precios.",
     "Hola, vi los esquíes para adultos a $380.000 en ViaRank y quisiera recibir información."
   ];
   const descripciones = [
     "Luz delantera blanca y luz trasera roja. Recargables por USB.",
     "Consultá los modelos, colores y talles disponibles.",
     "Esquíes acuáticos para adultos. Consultá por el producto."
   ];

   return (
     <main className={`vr-ad-page vr-ad-${colores[indice - 2]}`}>
       <header className="vr-ad-header">
         <button type="button" onClick={() => navigate("/", {
           replace: true,
           state: {
             internalReturn: true,
             user: location.state?.user,
             returnSport: location.state?.returnSport, returnGroupId: location.state?.returnGroupId, returnPeriod: location.state?.returnPeriod, returnSexFilter: location.state?.returnSexFilter
           }
         })}>← Volver</button>
         <img src={logo} alt="ViaRank"/>
       </header>

       <img className="vr-ad-large-poster" src={a.fondo} alt={a.titulo}/>

       <div className="vr-ad-message">
         <h2>{a.titulo}</h2>
         <p>{descripciones[indice - 2]}</p>
         {indice !== 3 && <div className="vr-ad-large-price">{a.corto}</div>}
       </div>

       <button type="button" className="vr-ad-cta"
         onClick={() => window.open(
           "https://wa.me/5491144120882?text=" +
           encodeURIComponent(mensajes[indice - 2]),
           "_blank", "noopener,noreferrer"
         )}>
         CONSULTANOS POR WHATSAPP ›
       </button>

       {indice === 3 && <ColumbiaModels imagen={a.fondo}/>} 
       {a.fotos.length > 0 && (
         <div><ProductCarousel fotos={a.fotos} titulo={a.titulo}/><div className="vr-ad-gallery">
           {a.fotos.map((foto, i) => (
             <img key={foto} src={foto} alt={`${a.titulo} - ${i + 1}`}/>
           ))}
         </div></div>
       )}
     </main>
   );
 }
 const whatsapp = "https://wa.me/5491144120882?text=" + encodeURIComponent("Hola, vi la publicidad en ViaRank y quisiera recibir información para anunciar mi negocio.");
 const accion = () => { if (esGrupo) navigate("/?vrCrearGrupoPublicidad=1"); else window.open(whatsapp, "_blank", "noopener,noreferrer"); };
 return <main className={`vr-ad-page ${esGrupo ? "vr-ad-green" : "vr-ad-purple"}`}>
  <header className="vr-ad-header"><button type="button" onClick={() => navigate("/", { replace: true, state: { internalReturn: true, user: location.state?.user, returnSport: location.state?.returnSport, returnGroupId: location.state?.returnGroupId, returnPeriod: location.state?.returnPeriod, returnSexFilter: location.state?.returnSexFilter } })}>← Volver</button><img src={logo} alt="ViaRank"/></header>
  <section className="vr-ad-hero" key={a.destino}>
   <CampaignArt campaign={a}/>
   <div className="vr-ad-hero-copy"><small>{a.categoria}</small><h1>{esGrupo ? <>ARMÁ TU<br/><em>GRUPO</em></> : <>PUBLICITÁ<br/><em>ACÁ</em></>}</h1><p>{esGrupo ? "El deporte se disfruta más en equipo." : "Tu marca. Una comunidad que vive el deporte."}</p></div>
  </section>
  <div className="vr-ad-message"><h2>{esGrupo ? "Compartí la aventura" : "Poné tu negocio en movimiento"}</h2><p>{esGrupo ? "Reuní a tus amigos, compartí kilómetros y organizá nuevas salidas." : "Mostrá tus productos y servicios a una comunidad deportiva. Elegí los deportes de tu campaña."}</p></div>
  <div className="vr-ad-benefits">{(esGrupo ? ["Tu comunidad", "Rankings", "Encuentros"] : ["Tu marca", "Tus productos", "Tus deportes"]).map((s,i) => <span key={s}><b>{["✦","↗","◎"][i]}</b>{s}</span>)}</div>
  <button type="button" className={`vr-ad-cta ${esGrupo ? "vr-ad-cta-group" : ""}`} onClick={accion}>{esGrupo ? "CREAR MI GRUPO" : "CONSULTANOS POR WHATSAPP"} <span aria-hidden="true">›</span></button>
 </main>;
}
