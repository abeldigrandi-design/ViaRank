type Props = {
  activityControlSpeed: string;
  activityControlMinSpeed: string;
  activityControlMinutes: string;
  activityControlMessage: string;
  savingActivityControl: boolean;
  setActivityControlSpeed: (value: string) => void;
  setActivityControlMinSpeed: (value: string) => void;
  setActivityControlMinutes: (value: string) => void;
  setActivityControlMessage: (value: string) => void;
  saveActivityControl: () => Promise<void>;
};

export default function VarSpeedSettings({
  activityControlSpeed,
  activityControlMinSpeed,
  activityControlMinutes,
  activityControlMessage,
  savingActivityControl,
  setActivityControlSpeed,
  setActivityControlMinSpeed,
  setActivityControlMinutes,
  setActivityControlMessage,
  saveActivityControl,
}: Props) {
  return (
              <div
                style={{
                  marginBottom: "12px",
                  padding: "10px",
                  borderRadius: "9px",
                  border: "1px solid rgba(20,140,255,0.38)",
                  background: "#071f39",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#ffffff",
                    marginBottom: "8px",
                  }}
                >
                  Control de actividad
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Velocidad máxima
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={activityControlSpeed}
                        onChange={(e) => {
                          setActivityControlSpeed(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span
                        style={{
                          color: "#9fb5cc",
                          fontSize: "10px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        km/h
                      </span>
                    </div>
                  </label>

                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Velocidad mínima
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={activityControlMinSpeed}
                        onChange={(e) => {
                          setActivityControlMinSpeed(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span style={{ color: "#9fb5cc", fontSize: "10px", whiteSpace: "nowrap" }}>
                        km/h
                      </span>
                    </div>
                  </label>
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      color: "#9fb5cc",
                      fontSize: "10px",
                    }}
                  >
                    Tiempo de referencia
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        value={activityControlMinutes}
                        onChange={(e) => {
                          setActivityControlMinutes(e.target.value);
                          setActivityControlMessage("");
                        }}
                        style={{
                          width: "100%",
                          minWidth: 0,
                          boxSizing: "border-box",
                          border: "1px solid rgba(20,140,255,0.55)",
                          borderRadius: "7px",
                          background: "#082845",
                          color: "#ffffff",
                          padding: "6px 7px",
                          fontSize: "11px",
                          outline: "none",
                        }}
                      />
                      <span
                        style={{
                          color: "#9fb5cc",
                          fontSize: "10px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        min
                      </span>
                    </div>
                  </label>
                </div>

                <div
                  style={{
                    marginTop: "7px",
                    color: "#7892ad",
                    fontSize: "9px",
                    lineHeight: 1.3,
                  }}
                >
                  ViaRank marcará para revisión las actividades que superen
                  la velocidad de referencia durante más del tiempo máximo indicado.
                </div>

                <div
                  style={{
                    marginTop: "9px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void saveActivityControl()}
                    disabled={savingActivityControl}
                    style={{
                      border: "1px solid #148cff",
                      borderRadius: "7px",
                      background: savingActivityControl
                        ? "#123452"
                        : "#0b65b7",
                      color: "#ffffff",
                      padding: "6px 14px",
                      fontSize: "10px",
                      fontWeight: 800,
                      cursor: savingActivityControl
                        ? "default"
                        : "pointer",
                    }}
                  >
                    {savingActivityControl
                      ? "Guardando..."
                      : "Guardar"}
                  </button>

                  {activityControlMessage && (
                    <span
                      style={{
                        color:
                          activityControlMessage === "Guardado."
                            ? "#57d68d"
                            : "#ffb45c",
                        fontSize: "10px",
                        fontWeight: 700,
                      }}
                    >
                      {activityControlMessage}
                    </span>
                  )}
                </div>
              </div>
  );
}
