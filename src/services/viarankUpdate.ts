import { Capacitor, registerPlugin } from "@capacitor/core";

interface ViaRankUpdatePlugin {
  openGooglePlay(): Promise<void>;
  checkForUpdate(): Promise<{
    available: boolean;
    availableVersionCode?: number;
    error?: string;
  }>;
}

const NativeUpdate = registerPlugin<ViaRankUpdatePlugin>("ViaRankUpdate");

export type ViaRankUpdateStatus = "current" | "available" | "unknown";

export async function checkViaRankUpdate(): Promise<ViaRankUpdateStatus> {
  if (Capacitor.getPlatform() !== "android") {
    return "current";
  }

  try {
    const result = await NativeUpdate.checkForUpdate();

    if (result.error) {
      console.warn("ViaRank: no se pudo comprobar la actualización");
      return "unknown";
    }

    return result.available === true ? "available" : "current";
  } catch (error) {
    console.warn("ViaRank: consulta de actualización no disponible", error);
    return "unknown";
  }
}
export const VIARANK_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.viarank.app";

export async function openViaRankGooglePlay(): Promise<void> {
  if (Capacitor.getPlatform() === "android") {
    await NativeUpdate.openGooglePlay();
    return;
  }

  const opened = window.open(VIARANK_PLAY_URL, "_blank", "noopener,noreferrer");

  if (!opened) {
    window.location.href = VIARANK_PLAY_URL;
  }
}