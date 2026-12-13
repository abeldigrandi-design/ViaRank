import { HealthConnect, autorizarHealthConnect, obtenerAutorizacionHealthConnect, desconectarHealthConnect } from "../healthConnectSync";
import huaweiDeviceLogo from "../assets/devices/huawei.png";
import gloryfitproDeviceLogo from "../assets/devices/gloryfitpro.png";
import igpsportDeviceLogo from "../assets/devices/igpsport.png";
import zeppDeviceLogo from "../assets/devices/zepp.png";
import fitbitDeviceLogo from "../assets/devices/fitbit.png";
import corosDeviceLogo from "../assets/devices/coros.png";
import polarDeviceLogo from "../assets/devices/polar.png";
import suuntoDeviceLogo from "../assets/devices/suunto.png";
import honorDeviceLogo from "../assets/devices/honor.png";
import dafitDeviceLogo from "../assets/devices/da-fit.png";
import { useState } from "react";
import samsungLogo from "../assets/devices/samsung-health.png";
import xiaomiLogo from "../assets/devices/mi-fitness.png";
import { useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import viarankHeaderLogo from "../assets/viarank-header-logo-clean.png";
import healthConnectLogo from "../assets/health-connect-official.png";



export default function ValidateActivity() {
  const navigate = useNavigate();
  const location = useLocation();

async function requestHealthConnectPermissions() {
  if (Capacitor.getPlatform() !== "android") {
    alert("Health Connect requiere Android.");
    return;
  }

  const token = localStorage.getItem("viarank_auth_token");

  if (!token) {
    alert("Necesitas iniciar sesion en ViaRank.");
    return;
  }

  try {
    const respuesta = await fetch(
      "https://viarank.onrender.com/api/strava-status",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!respuesta.ok) {
      throw new Error("No se pudo verificar la cuenta");
    }

    const datos = await respuesta.json();
    const userId = datos.user?.id;

    if (typeof userId !== "string" || !userId.trim()) {
      throw new Error("Cuenta no disponible");
    }

    if (localStorage.getItem("viarank_auth_token") !== token) {
      throw new Error("La sesion ha cambiado");
    }

    if (obtenerAutorizacionHealthConnect(userId) !== null) {
      if (window.confirm(
        "Health Connect ya esta conectado.\n\n" +
        "Deseas desactivar la sincronizacion automatica?"
      )) {
        desconectarHealthConnect(userId);
        alert("Sincronizacion automatica desactivada.");
      }
      return;
    }

    const autorizado = window.confirm(
      "Conectar Health Connect\n\n" +
      "Autorizas a ViaRank a leer e importar tus nuevas " +
      "actividades deportivas de este telefono " +
      "en tu cuenta actual.\n\n" +
      "No se importara automaticamente el historial anterior.\n\n" +
      "Confirma que los datos deportivos de este telefono son tuyos."
    );

    if (!autorizado) return;

    await HealthConnect.requestHealthPermissions();

    const permisos = await HealthConnect.checkPermissions();

    if (!permisos.allGranted) {
      alert("Health Connect: faltan permisos.");
      return;
    }

    if (localStorage.getItem("viarank_auth_token") !== token) {
      throw new Error("La sesion ha cambiado");
    }

    autorizarHealthConnect(userId);

    alert(
      "Health Connect autorizado correctamente.\n\n" +
      "ViaRank sincronizara tus nuevas actividades " +
      "cuando ingreses a la aplicacion."
    );

  } catch (error) {
    alert("Error Health Connect: " + String(error));
  }
}

  const [selected, setSelected] = useState<string | null>(null);

  const [intervalsBusy, setIntervalsBusy] = useState(false);

  async function gestionarIGPSPORT() {
    if (intervalsBusy) return;

    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      alert("Necesitas iniciar sesion en ViaRank.");
      return;
    }

    setIntervalsBusy(true);

    try {
      const api = "https://viarank.onrender.com/api/intervals";

      async function consultar(ruta: string, method = "GET") {
        const respuesta = await fetch(api + ruta, {
          method,
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: AbortSignal.timeout(20000)
        });

        if (!respuesta.ok) {
          throw new Error("Servicio no disponible");
        }

        if (localStorage.getItem("viarank_auth_token") !== token) {
          throw new Error("La sesion ha cambiado");
        }

        return respuesta.json();
      }

      const estado = await consultar("/status");

      if (estado.connected === true) {
        if (window.confirm("iGPSPORT conectado. Deseas desconectarlo?")) {
          await consultar("/disconnect", "POST");
          alert("iGPSPORT desconectado.");
        }
        return;
      }

      if (estado.connected !== false) {
        throw new Error("Estado de conexion desconocido");
      }

      if (!window.confirm(
        "Vincula primero iGPSPORT con Intervals.icu. " +
        "Luego autoriza a ViaRank a consultar tus nuevas actividades."
      )) return;

      const datos = await consultar("/authorize", "POST");
      const url = new URL(datos.url);

      if (
        url.origin !== "https://intervals.icu" ||
        url.pathname !== "/oauth/authorize"
      ) {
        throw new Error("Direccion de autorizacion incorrecta");
      }

      if (Capacitor.isNativePlatform()) {
        const { Browser } = await import("@capacitor/browser");
        await Browser.open({ url: url.toString() });
      } else {
        window.location.assign(url.toString());
      }

    } catch {
      alert("No se pudo completar la conexion con iGPSPORT.");
    } finally {
      setIntervalsBusy(false);
    }
  }

  const devices = [
    { name: "Samsung Health", logo: samsungLogo },
    { name: "Mi Fitness", logo: xiaomiLogo },
    { name: "Amazfit / Zepp", logo: zeppDeviceLogo },
    { name: "Huawei Health", logo: huaweiDeviceLogo },
    { name: "Fitbit", logo: fitbitDeviceLogo },
    { name: "COROS", logo: corosDeviceLogo },
    { name: "Polar", logo: polarDeviceLogo },
    { name: "Suunto", logo: suuntoDeviceLogo },
    { name: "HONOR Health", logo: honorDeviceLogo },
    { name: "Da Fit", logo: dafitDeviceLogo },
    { name: "GloryFitPro", logo: gloryfitproDeviceLogo },
    { name: "Garmin" },
    { name: "iGPSPORT", logo: igpsportDeviceLogo },
    { name: "Health Connect", logo: healthConnectLogo },
  ];

  const healthSupported =
    selected === "Samsung Health" ||
    selected === "Mi Fitness" ||
    selected === "Health Connect";

  return (
    <main className="vr-device-page">
      <style>{`
        .vr-device-page{
          min-height:100dvh;
          box-sizing:border-box;
          padding:16px 15px 35px;
          color:#eef8ff;
          font-family:Arial,Helvetica,sans-serif;
          background:
            radial-gradient(ellipse at 90% 5%,#17649766,transparent 45%),
            radial-gradient(ellipse at 0% 65%,#007cb633,transparent 45%),
            linear-gradient(160deg,#06172e,#092a4c,#06182f);
        }
        .vr-device-wrap{max-width:620px;margin:auto}
        .vr-device-head{
          display:flex;align-items:center;
          justify-content:space-between;gap:12px;
        }
        .vr-device-logo{
          width:min(195px,53vw);height:50px;
          object-fit:contain;
        }
        .vr-device-title{
          text-align:center;color:#ff9a43;
          font-size:26px;margin:22px 0;
        }
        .vr-device-grid{
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:15px 12px;margin:20px 0 25px;
        }
        .vr-device-pill{
          display:flex;align-items:center;
          justify-content:center;gap:7px;
          width:100%;min-height:49px;
          padding:7px 9px;box-sizing:border-box;
          border:1px solid #ffffff;
          border-radius:30px;
          background:linear-gradient(180deg,#fff,#f4f7fa 48%,#dce5ed);
          box-shadow:inset 0 2px 2px #fff,
            inset 0 -2px 3px #9aaebd,
            0 5px 0 #758da3,0 9px 12px #0006;
          color:#18344d;font-size:13px;
          font-weight:800;cursor:pointer;
        }
        .vr-device-pill img{
          width:29px;height:29px;object-fit:contain;
          flex-shrink:0;border-radius:7px;
        }
        .vr-device-action{
          width:100%;padding:12px;
          border:1px solid #62c6f3;
          border-radius:15px;color:white;
          font-size:15px;font-weight:800;
          background:linear-gradient(#267eae,#103e68);
          box-shadow:inset 0 2px 2px #ffffff55,
            0 5px 0 #041a30,0 8px 12px #0006;
          cursor:pointer;
        }
        .vr-device-primary{
          background:linear-gradient(#25c77a,#08613c);
          border-color:#5be7a3;
          box-shadow:inset 0 2px 2px #ffffff66,
            0 5px 0 #033b24,0 8px 12px #0006;
        }
        .vr-device-back{
          width:auto;padding:7px 13px;
          font-size:13px;
        }
        .vr-device-pill:active,
        .vr-device-action:active{
          transform:translateY(3px);
          box-shadow:0 2px 3px #0005;
        }
        .vr-device-caption{
          text-align:center;color:#b7d8ec;
          font-size:13px;margin:16px 0;
        }
        .vr-device-detail{
          margin:20px 0;padding:20px;
          border:1px solid #3986b5;
          border-radius:20px;
          background:linear-gradient(145deg,#174b72,#09243e);
        }
        .vr-device-detail h2{
          color:#ffac64;margin:0 0 16px;
        }
        .vr-device-detail p{
          font-size:15px;line-height:1.6;
        }
        .vr-device-footer{
          display:grid;gap:15px;margin-top:24px;
        }
      `}</style>

      <div className="vr-device-wrap">
        <header className="vr-device-head">
          <img className="vr-device-logo"
            src={viarankHeaderLogo} alt="ViaRank" />
          <button className="vr-device-action vr-device-back"
            onClick={() => selected ? setSelected(null) :
              navigate("/", { state: {
                internalReturn: true,
                user: location.state?.user
              } })}>
            ← Volver
          </button>
        </header>

        <h1 className="vr-device-title">
          Conectar dispositivos
        </h1>

        {!selected ? (
          <>
            <button className="vr-device-action vr-device-primary"
              onClick={() => setSelected("ViaRank")}>
              Registrar con ViaRank
            </button>

            <p className="vr-device-caption">
              Elegí tu aplicación o dispositivo
            </p>

            <div className="vr-device-grid">
              {devices.map(device => (
                <button key={device.name}
                  className="vr-device-pill"
                  onClick={() => setSelected(device.name)}>
                  {device.logo && (
                    <img src={device.logo} alt="" />
                  )}
                  <span>{device.name}</span>
                </button>
              ))}
            </div>

            <div className="vr-device-footer">
              <button className="vr-device-action"
                onClick={() => setSelected("Otro dispositivo")}>
                Tengo otro dispositivo
              </button>
              <button className="vr-device-action"
                onClick={() => setSelected("Actividades anteriores")}>
                Validar actividades anteriores
              </button>
            </div>
          </>
        ) : (
          <section className="vr-device-detail">
            <h2>{selected}</h2>

            {selected === "ViaRank" ? (
              <p>
                Ingresá a tu deporte favorito y presioná
                el botón verde Registrar actividad.
                ViaRank utilizará el GPS de tu teléfono.
              </p>
            ) : selected === "Actividades anteriores" ? (
              <p>
                Consultá al administrador de tu grupo
                para solicitar la validación de tus
                actividades anteriores. Los kilómetros
                autorizados corresponden únicamente
                a ese grupo.
              </p>
            ) : selected === "Otro dispositivo" ? (
              <p>
                Consultá si la aplicación de tu dispositivo
                permite compartir entrenamientos con
                Health Connect.
              </p>
            ) : selected === "iGPSPORT" ? (
              <>
                <p>
                  Vinculá iGPSPORT con Intervals.icu para
                  sincronizar tus actividades con ViaRank.
                </p>
                <button
                  className="vr-device-action vr-device-primary"
                  onClick={gestionarIGPSPORT}
                  disabled
                >
                  Conectar iGPSPORT
                </button>
                <p className="vr-device-caption">
                  Conexión en preparación.
                </p>
              </>
            ) : healthSupported ? (
              <>
                {selected !== "Health Connect" && (
                  <p>
                    Buscá Health Connect en los ajustes
                    de {selected} y autorizá el intercambio
                    de entrenamientos y distancias.
                  </p>
                )}
                <p>
                  Permití que ViaRank consulte tus
                  actividades mediante Health Connect.
                </p>
                <button
                  className="vr-device-action vr-device-primary"
                  onClick={requestHealthConnectPermissions}>
                  Conectar
                </button>
                <p className="vr-device-caption">
                  Conexión en pruebas. Importación al
                  ranking todavía no habilitada.
                </p>
              </>
            ) : (
              <p>
                {selected === "Garmin" ||
                 selected === "iGPSPORT"
                  ? "Autorización pendiente."
                  : "Compatibilidad en evaluación."}
                {" "}La conexión todavía no está habilitada.
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}