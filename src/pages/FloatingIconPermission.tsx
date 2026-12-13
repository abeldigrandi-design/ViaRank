import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Capacitor, registerPlugin } from "@capacitor/core";
import viarankLogo from "../assets/viarank-header-logo-clean.png";

const FloatingIcon = registerPlugin<{
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
}>("FloatingIcon");

export default function FloatingIconPermission() {
  const navigate = useNavigate();
  const location = useLocation();
  const [abriendo, setAbriendo] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [fueAConfiguracion, setFueAConfiguracion] = useState(false);

  const volver = () => navigate("/registrar-actividad", {
    replace: true,
    state: { returnSport: location.state?.returnSport, user: location.state?.user },
  });

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) { volver(); return; }
    let activo = true;
    const comprobar = async () => {
      if (!fueAConfiguracion) return;
      try {
        const permiso = await FloatingIcon.checkPermission();
        if (!activo) return;
        if (permiso.granted) volver();
        else setMensaje("El permiso sigue desactivado. Podés volver a intentarlo o continuar sin el muñequito.");
      } catch (error) {
        console.warn("No se pudo verificar el permiso:", error);
      }
    };
    const onFocus = () => { void comprobar(); };
    const onVisible = () => { if (document.visibilityState === "visible") void comprobar(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      activo = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fueAConfiguracion]);

  const abrirConfiguracion = async () => {
    if (abriendo) return;
    setAbriendo(true);
    setMensaje("");
    try {
      const permiso = await FloatingIcon.checkPermission();
      if (permiso.granted) { volver(); return; }
      setFueAConfiguracion(true);
      await FloatingIcon.requestPermission();
    } catch (error) {
      console.warn("No se pudo abrir la configuración:", error);
      setMensaje("No se pudo abrir la configuración de Android. Podés continuar sin el muñequito.");
    } finally { setAbriendo(false); }
  };

  const continuarSinIcono = () => {
    sessionStorage.setItem("viarank_flotante_omitir", "1");
    volver();
  };

  return (
    <main style={{ minHeight: "100dvh", boxSizing: "border-box", background: "linear-gradient(160deg,#071426,#10375b 55%,#071426)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: "18px 20px" }}>
      <section style={{ width: "100%", maxWidth: 430, textAlign: "center" }}>
        <img src={viarankLogo} alt="ViaRank" style={{ width: 136, height: 46, objectFit: "contain", marginBottom: 8 }} />
        <h1 style={{ color: "#ff9c37", fontSize: "clamp(22px,5.5vw,28px)", lineHeight: 1.15, margin: "8px 0 15px" }}>¡Para que no te olvides de tu actividad!</h1>
        <p style={{ fontSize: 17, lineHeight: 1.4, margin: "0 0 10px" }}>ViaRank mostrará un pequeño <strong>deportista flotante</strong> aunque uses otras aplicaciones.</p>
        <p style={{ fontSize: 17, lineHeight: 1.4, margin: "0 0 10px" }}>Si pausás la actividad, <strong>parpadeará</strong> para recordarte que debés reanudarla. Tocándolo, volvés a ViaRank.</p>
        <div style={{ border: "1px solid #3aa9ff", borderRadius: 14, background: "#0a2847", padding: "12px 14px", margin: "12px 0" }}>
          <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 10 }}>Buscá ViaRank y encendé el interruptor:</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, borderRadius: 10, padding: "12px", background: "#173b5d" }}>
            <span style={{ fontSize: 20, fontWeight: 900 }}>ViaRank</span>
            <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span aria-hidden="true" style={{ fontSize: 25 }}>☝️</span>
              <span aria-label="Interruptor activado, ejemplo" role="img" style={{ display: "inline-flex", alignItems: "center", justifyContent: "flex-end", width: 52, height: 30, borderRadius: 20, background: "#2387ee", padding: 3, boxSizing: "border-box" }}><span style={{ width: 24, height: 24, borderRadius: "50%", background: "#fff" }} /></span>
            </span>
          </div>
          <div style={{ fontSize: 13, color: "#e2efff", marginTop: 7 }}>Ejemplo de cómo debe quedar autorizado.</div>
        </div>
        {mensaje && <p role="status" style={{ color: "#fff0b5", fontSize: 15 }}>{mensaje}</p>}
        <button type="button" disabled={abriendo} onClick={() => void abrirConfiguracion()} style={{ width: "100%", minHeight: 54, border: "1px solid #a5e6ff", borderRadius: 13, color: "#fff", fontSize: 18, fontWeight: 900, background: "linear-gradient(#65d4ff,#168cdb 45%,#07518f)", boxShadow: "0 5px 0 #06385d,0 8px 16px #0005", cursor: "pointer" }}>CONTINUAR</button>
        <button type="button" onClick={continuarSinIcono} style={{ marginTop: 17, padding: "10px 16px", border: "1px solid #8bc9f0", borderRadius: 10, color: "#fff", background: "#153d60", fontSize: 16, fontWeight: 700 }}>AHORA NO</button>
      </section>
    </main>
  );
}