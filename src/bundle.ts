import "./styles/tokens.css";
import "./styles/fonts.css";
import { toast } from "./components/toast/toast-controller.js";
import {
  getPrimaryColor,
  getResolvedTheme,
  getSurfaceTint,
  getTheme,
  initTheme,
  resetPrimaryColor,
  resetSurfaceTint,
  resolvePrimaryPalette,
  resolveSurfaceTint,
  setPrimaryColor,
  setSurfaceTint,
  setTheme,
  subscribePrimaryColor,
  subscribeSurfaceTint,
  subscribeTheme,
} from "./theme/theme.js";

export * from "./index.js";

export interface GlazeGlobal {
  setTheme: typeof setTheme;
  getTheme: typeof getTheme;
  getResolvedTheme: typeof getResolvedTheme;
  initTheme: typeof initTheme;
  subscribeTheme: typeof subscribeTheme;
  resolvePrimaryPalette: typeof resolvePrimaryPalette;
  getPrimaryColor: typeof getPrimaryColor;
  setPrimaryColor: typeof setPrimaryColor;
  resetPrimaryColor: typeof resetPrimaryColor;
  subscribePrimaryColor: typeof subscribePrimaryColor;
  resolveSurfaceTint: typeof resolveSurfaceTint;
  getSurfaceTint: typeof getSurfaceTint;
  setSurfaceTint: typeof setSurfaceTint;
  resetSurfaceTint: typeof resetSurfaceTint;
  subscribeSurfaceTint: typeof subscribeSurfaceTint;
  toast: typeof toast;
}

declare global {
  interface Window {
    Glaze?: GlazeGlobal;
  }
}

if (typeof window !== "undefined") {
  window.Glaze = {
    setTheme,
    getTheme,
    getResolvedTheme,
    initTheme,
    subscribeTheme,
    resolvePrimaryPalette,
    getPrimaryColor,
    setPrimaryColor,
    resetPrimaryColor,
    subscribePrimaryColor,
    resolveSurfaceTint,
    getSurfaceTint,
    setSurfaceTint,
    resetSurfaceTint,
    subscribeSurfaceTint,
    toast,
  };
}
