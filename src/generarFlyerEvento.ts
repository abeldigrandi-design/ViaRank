import logoViaRank from "./assets/viarank-header-logo-clean.png";
import { toJpeg } from "html-to-image";

export type DatosFlyerEvento = {
  grupo: string;
  logoGrupo?: string | null;
  titulo: string;
  estado: string;
  datos: string[];
};

export async function generarFlyerEvento(
  evento: DatosFlyerEvento
): Promise<string> {
  const tarjeta = document.createElement("div");

  Object.assign(tarjeta.style, {
    position: "fixed",
    left: "0px",
    top: "0",
    width: "540px",
    padding: "30px",
    boxSizing: "border-box",
    background: "linear-gradient(145deg,#176da5,#008ed0,#14578b)",
    color: "#ffffff",
    fontFamily: "Arial,sans-serif",
    textAlign: "center",
    overflowWrap: "anywhere",
    borderTop: "9px solid #00bfff",
    borderBottom: "9px solid #ff861c"
  });

  function texto(
    contenido: string,
    estilos: Partial<CSSStyleDeclaration>
  ) {
    const elemento = document.createElement("div");
    elemento.textContent = contenido;
    Object.assign(elemento.style, estilos);
    tarjeta.appendChild(elemento);
    return elemento;
  }

  async function agregarLogo(
    url: string,
    ancho: number,
    alto: number
  ) {
    const imagen = new Image();
    imagen.crossOrigin = "anonymous";
    imagen.src = url;
    await imagen.decode();

    Object.assign(imagen.style, {
      width: ancho + "px",
      height: alto + "px",
      objectFit: "contain",
      display: "block",
      margin: "0 auto 12px"
    });

    tarjeta.appendChild(imagen);
  }

  document.body.appendChild(tarjeta);

  try {
    if (evento.logoGrupo) {
      await agregarLogo(evento.logoGrupo, 190, 160);
    }

    texto(evento.grupo, {
      fontSize: "29px",
      fontWeight: "900",
      color: "#8ce5ff",
      marginBottom: "18px"
    });

    texto(evento.titulo, {
      fontSize: "42px",
      textShadow: "0 3px 12px #003b65",
      fontWeight: "900",
      lineHeight: "1.12",
      marginBottom: "20px"
    });

    const estado = evento.estado === "SUSPENDED"
      ? ["SUSPENDIDO", "#ff5364"]
      : evento.estado === "EVALUATING"
        ? ["EN EVALUACI\u00d3N", "#ffe05b"]
        : ["CONFIRMADO", "#65ff9b"];

    texto("\u25CF " + estado[0], {
              background: "#06243e",
        border: "2px solid " + estado[1],
        borderRadius: "12px",
        padding: "10px",
        textShadow: "0 1px 3px #000",
      color: estado[1],
      fontSize: "18px",
      fontWeight: "900",
      marginBottom: "20px"
    });

    evento.datos.filter(Boolean).forEach(dato => {
      const icono = dato.startsWith("Fecha:") ? "\u{1F4C5}" :
        dato.startsWith("Hora:") ? "\u{1F552}" :
        dato.startsWith("Encuentro:") ? "\u{1F4CD}" :
        dato.startsWith("Destino:") ? "\u{1F3C1}" :
        dato.startsWith("Regreso") ? "\u{1F3E0}" :
        "\u{1F3C5}";
      texto(icono + "  " + dato, {
        background: "linear-gradient(110deg,#12669c,#0b3459)",
        borderLeft: "5px solid #00d5ff",
        borderTop: "1px solid rgba(120,220,255,.45)",
        boxShadow: "0 3px 8px rgba(0,0,0,.18)",
        borderRadius: "10px",
        padding: "10px 12px",
        marginBottom: "7px",
        textAlign: "left",
        fontSize: "21px",
        fontWeight: "700"
      });
    });

    await agregarLogo(logoViaRank, 115, 45);

    texto(
      evento.estado === "SUSPENDED"
        ? "Consulta el estado en ViaRank"
        : "Sumate desde ViaRank",
      {
        fontSize: "17px",
        fontWeight: "900",
        color: "#ffffff",
        
        marginTop: "4px",
        marginBottom: "12px"
      }
    );

    

    return await toJpeg(tarjeta, {
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: "#06182e"
    });
  } finally {
    tarjeta.remove();
  }
}