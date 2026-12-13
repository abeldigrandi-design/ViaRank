import { useEffect, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import viarankHeaderLogo from "../assets/viarank-header-logo-clean.png";

import { Capacitor, registerPlugin } from "@capacitor/core";

type BatterySettings = {
  enabled: boolean;
  notifications: boolean;
  motion: boolean;
};

const BatteryTracking = registerPlugin<{
  getBatterySettings(): Promise<BatterySettings>;
  setBatteryAlerts(options: { enabled: boolean }): Promise<void>;
  openBatterySettings(): Promise<void>;
}>("ActivityTracking");

const API_URL = import.meta.env.VITE_API_URL;

type ProfileData = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  sex: "MALE" | "FEMALE" | null;
  profilePicture: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  hasPin: boolean;
};

const fieldStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 13px",
  borderRadius: "10px",
  border: "1px solid rgba(20,140,255,.55)",
  background: "#0a2947",
  color: "#ffffff",
  fontSize: "15px",
  outline: "none",
};

const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "6px",
  color: "#cfe6ff",
  fontSize: "13px",
  fontWeight: 700,
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [sex, setSex] = useState<"MALE" | "FEMALE" | "">("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [newPin, setNewPin] = useState("");
  const [repeatPin, setRepeatPin] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [battery, setBattery] =
    useState<BatterySettings | null>(null);

  const [batteryBusy, setBatteryBusy] = useState(false);

  const [batteryError, setBatteryError] = useState("");

  const nativeBattery = Capacitor.getPlatform() === "android";

  useEffect(() => {
    if (!nativeBattery) return;

    let active = true;

    const refresh = async () => {
      try {
        const settings = await BatteryTracking.getBatterySettings();
        if (active) {
          setBattery(settings);
          setBatteryError("");
        }
      } catch {
        if (active) {
          setBatteryError("No se pudo consultar la configuracion.");
        }
      }
    };

    const visible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };

    void refresh();

    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, [nativeBattery]);

  async function changeBatteryAlerts(enabled: boolean) {
    setBatteryBusy(true);
    setBatteryError("");

    try {
      await BatteryTracking.setBatteryAlerts({ enabled });
      setBattery(await BatteryTracking.getBatterySettings());
    } catch {
      setBatteryError("No se pudo guardar la preferencia.");
    } finally {
      setBatteryBusy(false);
    }
  }


  useEffect(() => {
    async function loadProfile() {
      const token = localStorage.getItem("viarank_auth_token");

      if (!token) {
        window.location.href = "/";
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "No se pudo cargar el perfil"
          );
        }

        setProfile(data);
        setFirstName(data.firstName || "");
        setLastName(data.lastName || "");
        setEmail(data.email || "");
        setSex(data.sex || "");
        setBirthDay(data.birthDay == null ? "" : String(data.birthDay));
        setBirthMonth(data.birthMonth == null ? "" : String(data.birthMonth));
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "No se pudo cargar el perfil"
        );
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  const [uploadingPicture, setUploadingPicture] = useState(false);

  async function changeProfilePicture(file: File) {
    if (!file.type.startsWith("image/")) {
      setMessage("Seleccioná una imagen válida.");
      return;
    }

    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      setMessage("Necesitás iniciar sesión.");
      return;
    }

    setUploadingPicture(true);
    setMessage("");

    try {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);

      let picture: string;

      try {
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("No se pudo abrir la imagen"));
          image.src = objectUrl;
        });

        const canvas = document.createElement("canvas");
        const maxSize = 500;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("No se pudo procesar la imagen");
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        picture = canvas.toDataURL("image/jpeg", 0.75);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }

      if (picture.length > 400000) {
        throw new Error("La imagen es demasiado grande");
      }

      const response = await fetch(`${API_URL}/api/profile/picture`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ picture }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo guardar la fotografía");
      }

      setProfile((current) =>
        current ? { ...current, profilePicture: data.profilePicture } : current
      );

      setMessage("Fotografía actualizada correctamente.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo cambiar la fotografía"
      );
    } finally {
      setUploadingPicture(false);
    }
  }
  async function saveProfile() {
    setMessage("");

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setMessage("Completá nombre, apellido y email.");
      return;
    }

    if (!sex) {
      setMessage("Seleccioná sexo.");
      return;
    }

    if (newPin || repeatPin) {
      if (!/^\d{4}$/.test(newPin)) {
        setMessage("El nuevo PIN debe tener exactamente 4 números.");
        return;
      }

      if (newPin !== repeatPin) {
        setMessage("Los PIN no coinciden.");
        return;
      }
    }

    const token = localStorage.getItem("viarank_auth_token");

    if (!token) {
      window.location.href = "/";
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          sex,
          newPin,
          birthDay: birthDay ? Number(birthDay) : null,
          birthMonth: birthMonth ? Number(birthMonth) : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "No se pudieron guardar los cambios"
        );
      }

      setProfile((current) =>
        current
          ? {
              ...current,
              ...data.user,
              hasPin: data.user.hasPin,
            }
          : current
      );

      setNewPin("");
      setRepeatPin("");
      setMessage("Cambios guardados correctamente.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudieron guardar los cambios"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background:
            "radial-gradient(circle at top, #0b3559 0%, #061a30 36%, #041426 100%)",
          color: "#ffffff",
          fontWeight: 800,
        }}
      >
        Cargando perfil...
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #0b3559 0%, #061a30 36%, #041426 100%)",
        color: "#f8fafc",
        padding: "12px 12px 50px",
        boxSizing: "border-box",
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: "620px",
          margin: "0 auto",
        }}
      >
        <header
          style={{
            height: "54px",
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <button
            onClick={() => navigate("/", { state: { internalReturn: true, returnSport: location.state?.returnSport, user: profile ? { ...location.state?.user, ...profile } : location.state?.user } })}
            style={{
              justifySelf: "start",
              border: 0,
              background: "transparent",
              color: "#e7f2ff",
              padding: 0,
              fontSize: "14px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ‹ Atrás
          </button>

          <img
            src={viarankHeaderLogo}
            alt="ViaRank"
            style={{
              width: "120px",
              height: "38px",
              objectFit: "contain",
              display: "block",
            }}
          />

          <div
            style={{
              justifySelf: "end",
              position: "relative",
              width: "43px",
              height: "43px",
            }}
          >
            <div
              style={{
                width: "43px",
                height: "43px",
                borderRadius: "50%",
                overflow: "hidden",
                border: "2px solid #1594ff",
                background: "#153d60",
                boxSizing: "border-box",
              }}
            >
              {profile?.profilePicture && (
                <img
                  src={profile.profilePicture}
                  alt=""
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              )}
            </div>

            <span
              style={{
                position: "absolute",
                right: "-1px",
                bottom: "1px",
                width: "11px",
                height: "11px",
                borderRadius: "50%",
                background: "#19df66",
                border: "2px solid #061a30",
              }}
            />
          </div>
        </header>

        <section
          style={{
            border: "1px solid rgba(20,140,255,.55)",
            borderRadius: "18px",
            background: "rgba(5,25,47,.88)",
            padding: "20px 16px",
            boxShadow: "0 15px 35px rgba(0,0,0,.25)",
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: "28px",
              fontWeight: 900,
            }}
          >
            Mi perfil
          </h1>

          <p
            style={{
              margin: "6px 0 20px",
              color: "#bcd3e9",
              fontSize: "14px",
            }}
          >
            Gestioná tu información personal y tu PIN de acceso.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <div
              style={{
                width: "116px",
                height: "116px",
                borderRadius: "50%",
                overflow: "hidden",
                border: "3px solid #1594ff",
                background: "#153d60",
                display: "grid",
                placeItems: "center",
                fontSize: "42px",
                fontWeight: 900,
              }}
            >
              {profile?.profilePicture ? (
                <img
                  src={profile.profilePicture}
                  alt="Foto de perfil"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                firstName.slice(0, 1).toUpperCase()
              )}
            </div>

            <label
              style={{
                marginTop: "10px",
                padding: "9px 20px",
                borderRadius: "999px",
                border: "1px solid #148cff",
                background: "transparent",
                color: "#8fcaff",
                fontWeight: 800,
                cursor: uploadingPicture ? "wait" : "pointer",
                opacity: uploadingPicture ? 0.65 : 1,
              }}
            >
              {uploadingPicture ? "Guardando foto..." : "Cambiar foto"}
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPicture}
                style={{ display: "none" }}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void changeProfilePicture(file);
                  event.target.value = "";
                }}
              />
            </label>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "14px",
            }}
          >
            <label>
              <span style={labelStyle}>Nombre</span>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                style={fieldStyle}
              />
            </label>

            <label>
              <span style={labelStyle}>Apellido</span>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                style={fieldStyle}
              />
            </label>
          </div>

          <label style={{ display: "block", marginTop: "14px" }}>
            <span style={labelStyle}>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={fieldStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: "14px" }}>
            <span style={labelStyle}>Sexo</span>
            <select
              value={sex}
              onChange={(e) =>
                setSex(e.target.value as "MALE" | "FEMALE")
              }
              style={fieldStyle}
            >
              <option value="">Seleccionar</option>
              <option value="FEMALE">Femenino</option>
              <option value="MALE">Masculino</option>
            </select>
          </label>

          <div
            style={{
              height: "1px",
              background: "rgba(20,140,255,.3)",
              margin: "22px 0",
            }}
          />

          <div style={{ marginTop: "20px", marginBottom: "20px" }}>
            <h2 style={{ fontSize: "19px", margin: "0 0 6px" }}>
              Cumpleaños
            </h2>
            <p style={{ color: "#9fb9d3", fontSize: "13px" }}>
              Opcional. No es necesario indicar el año de nacimiento.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <label>
                <span style={labelStyle}>Día</span>
                <select value={birthDay} onChange={(e) => setBirthDay(e.target.value)} style={fieldStyle}>
                  <option value="">Día</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </label>
              <label>
                <span style={labelStyle}>Mes</span>
                <select value={birthMonth} onChange={(e) => setBirthMonth(e.target.value)} style={fieldStyle}>
                  <option value="">Mes</option>
                  {[
                    "Enero", "Febrero", "Marzo", "Abril",
                    "Mayo", "Junio", "Julio", "Agosto",
                    "Septiembre", "Octubre", "Noviembre", "Diciembre"
                  ].map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <h2
            style={{
              margin: "0 0 5px",
              fontSize: "19px",
            }}
          >
            Cambiar PIN
          </h2>

          <p
            style={{
              margin: "0 0 14px",
              color: "#9fb9d3",
              fontSize: "13px",
            }}
          >
            {profile?.hasPin
              ? "Ingresá un nuevo PIN solo si querés cambiar el actual."
              : "Creá tu PIN personal de 4 dígitos."}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "14px",
            }}
          >
            <label>
              <span style={labelStyle}>Nuevo PIN</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) =>
                  setNewPin(e.target.value.replace(/\D/g, ""))
                }
                style={fieldStyle}
                placeholder="4 dígitos"
              />
            </label>

            <label>
              <span style={labelStyle}>Repetir PIN</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={repeatPin}
                onChange={(e) =>
                  setRepeatPin(e.target.value.replace(/\D/g, ""))
                }
                style={fieldStyle}
                placeholder="4 dígitos"
              />
            </label>
          </div>

          {nativeBattery && (
            <div style={{
              marginTop: "22px",
              padding: "14px",
              border: "1px solid rgba(20,140,255,.45)",
              borderRadius: "12px",
              background: "#0a2947"
            }}>
              <h2 style={{ fontSize: "19px", margin: "0 0 10px" }}>
                Ahorro de batería
              </h2>

              {battery && (
                <>
                  <label style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    fontSize: "14px",
                    fontWeight: 700
                  }}>
                    <input
                      type="checkbox"
                      checked={battery.enabled}
                      disabled={batteryBusy}
                      onChange={(e) =>
                        void changeBatteryAlerts(e.target.checked)}
                    />
                    Activar avisos con silbato
                  </label>
<button
  type="button"
  title="Avisos con silbato"
  aria-label="Ayuda: Avisos con silbato"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Después de aproximadamente 3 minutos de inactividad confirmada, ViaRank activa la pausa por refrigerio. Al confirmar 60 segundos de movimiento sostenido, reanuda automáticamente el registro e incorpora el recorrido GPS válido de ese período. Si los avisos están activados, escucharás el mismo silbato en ambos casos y ante un posible traslado en vehículo. Los avisos no aplican sanciones.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>

                  <p style={{ fontSize: "13px", color: "#bcd3e9" }}>
                    Avisos por inactividad prolongada o posible
                    traslado en un vehículo.
                  </p>

                  <div style={{ fontSize: "13px", lineHeight: 1.8 }}>
                    Notificaciones: <button
  type="button"
  title="Notificaciones"
  aria-label="Ayuda: Notificaciones"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Este permiso permite recibir los avisos de ViaRank aunque estes utilizando otra aplicacion o tengas la pantalla apagada. El sonido depende tambien de la configuracion de Android.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>{" "}
                    <strong style={{
                      color: battery.notifications ? "#19df66" : "#ffc94a"
                    }}>
                      {battery.notifications ? "Permitidas" : "No permitidas"}
                    </strong>
                    <br />
                    Reconocimiento de movimiento: <button
  type="button"
  title="Reconocimiento de movimiento"
  aria-label="Ayuda: Reconocimiento de movimiento"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Permite detectar posibles periodos de inactividad y traslados en vehiculos. Las detecciones pueden no ser exactas. No reemplaza al GPS ni modifica directamente tus kilometros.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>{" "}
                    <strong style={{
                      color: battery.motion ? "#19df66" : "#ffc94a"
                    }}>
                      {battery.motion ? "Permitido" : "No permitido"}
                    </strong>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  void BatteryTracking.openBatterySettings()
                    .catch(() => setBatteryError(
                      "No se pudo abrir la configuracion."));
                }}
                style={{
                  width: "100%",
                  marginTop: "12px",
                  padding: "10px",
                  borderRadius: "9px",
                  border: "1px solid #148cff",
                  background: "linear-gradient(#1765a0,#103c65)",
                  color: "#fff",
                  fontWeight: 800
                }}
              >
                Configurar permisos
              </button>
<button
  type="button"
  title="Configurar permisos"
  aria-label="Ayuda: Configurar permisos"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    window.alert("Abre la configuracion de ViaRank en Android. Desde alli podes habilitar las notificaciones y el permiso de actividad fisica si los rechazaste anteriormente.");
  }}
  style={{
    marginLeft: "6px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    border: "1px solid #4baef2",
    background: "#125486",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
    padding: 0
  }}
>?</button>

              {batteryError && (
                <p style={{ color: "#ffc94a", fontSize: "13px" }}>
                  {batteryError}
                </p>
              )}
            </div>
          )}

{message && (
            <div
              style={{
                marginTop: "16px",
                padding: "10px 12px",
                borderRadius: "9px",
                background: "rgba(20,140,255,.12)",
                color: "#cfe8ff",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              {message}
            </div>
          )}

          <button
            type="button"
            onClick={saveProfile}
            disabled={saving}
            style={{
              width: "100%",
              marginTop: "20px",
              padding: "13px",
              border: 0,
              borderRadius: "11px",
              background:
                "linear-gradient(90deg, #087dff, #148cff)",
              color: "#ffffff",
              fontSize: "15px",
              fontWeight: 900,
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </section>
      </main>
    </div>
  );
}
