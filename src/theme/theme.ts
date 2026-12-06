import {
  type PrimaryShade,
  parseHexColor,
  type ResolvedPrimaryPalette,
  type ResolvedSurfaceTint,
  resolvePrimaryPalette,
  resolveSurfaceTint,
  rgbToHex,
  type SurfaceTintShades,
  type SurfaceTintStrength,
} from "./color.js";

export type {
  PrimaryShade,
  ResolvedPrimaryPalette,
  ResolvedSurfaceTint,
  SurfaceTintShades,
  SurfaceTintStrength,
};
export { resolvePrimaryPalette, resolveSurfaceTint };

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "gz-theme";
export const PRIMARY_COLOR_STORAGE_KEY = "gz-primary-color";
export const SURFACE_TINT_STORAGE_KEY = "gz-surface-tint";

export type PrimaryColorInput = string | { light: string; dark?: string } | null;

export interface PrimaryColorConfig {
  light: string;
  dark: string;
}

export type PrimaryColorListener = (
  config: PrimaryColorConfig | null,
  palette: ResolvedPrimaryPalette | null,
) => void;

export type SurfaceTintInput = string | { color: string; strength?: SurfaceTintStrength } | null;

export interface SurfaceTintConfig {
  color: string;
  strength: SurfaceTintStrength;
}

export type SurfaceTintListener = (
  config: SurfaceTintConfig | null,
  resolved: ResolvedSurfaceTint | null,
) => void;

type ThemeListener = (mode: ThemeMode, resolved: ResolvedTheme) => void;

const listeners = new Set<ThemeListener>();
const primaryListeners = new Set<PrimaryColorListener>();
const surfaceTintListeners = new Set<SurfaceTintListener>();

let memoryPrimaryConfig: PrimaryColorConfig | null = null;
let primaryStorageFallbackActive = false;

let memorySurfaceTintConfig: SurfaceTintConfig | null = null;
let surfaceTintStorageFallbackActive = false;

const PRIMARY_CSS_VARS = [
  "--gz-primary-light",
  "--gz-primary-hover-light",
  "--gz-primary-fg-light",
  "--gz-primary-dark",
  "--gz-primary-hover-dark",
  "--gz-primary-fg-dark",
] as const;

const SURFACE_TINT_CSS_VARS = [
  "--_gz-surface-canvas-light",
  "--_gz-surface-subtle-light",
  "--_gz-surface-surface-light",
  "--_gz-surface-elevated-light",
  "--_gz-surface-hover-light",
  "--_gz-surface-active-light",
  "--_gz-surface-border-subtle-light",
  "--_gz-surface-border-default-light",
  "--_gz-surface-border-strong-light",
  "--_gz-surface-border-control-light",
  "--_gz-surface-border-control-hover-light",
  "--_gz-surface-canvas-dark",
  "--_gz-surface-subtle-dark",
  "--_gz-surface-surface-dark",
  "--_gz-surface-elevated-dark",
  "--_gz-surface-hover-dark",
  "--_gz-surface-active-dark",
  "--_gz-surface-border-subtle-dark",
  "--_gz-surface-border-default-dark",
  "--_gz-surface-border-strong-dark",
  "--_gz-surface-border-control-dark",
  "--_gz-surface-border-control-hover-dark",
] as const;

function isSurfaceTintStrength(value: unknown): value is SurfaceTintStrength {
  return value === "subtle" || value === "medium" || value === "strong";
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

function readStoredTheme(): ThemeMode | null {
  try {
    if (typeof localStorage === "undefined") {
      return null;
    }
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(stored) ? stored : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(mode: ThemeMode): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
  }
}

function removeStoredTheme(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(THEME_STORAGE_KEY);
    }
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
  }
}

function parseStoredPrimaryColor(raw: string | null): PrimaryColorConfig | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    if (typeof record.light !== "string" || typeof record.dark !== "string") {
      return null;
    }
    const lightRgb = parseHexColor(record.light);
    const darkRgb = parseHexColor(record.dark);
    if (!lightRgb || !darkRgb) {
      return null;
    }
    return {
      light: rgbToHex(lightRgb),
      dark: rgbToHex(darkRgb),
    };
  } catch {
    return null;
  }
}

function readStoredPrimaryColor(): { ok: true; value: PrimaryColorConfig | null } | { ok: false } {
  try {
    if (typeof localStorage === "undefined") {
      return { ok: false };
    }
    return {
      ok: true,
      value: parseStoredPrimaryColor(localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY)),
    };
  } catch {
    return { ok: false };
  }
}

function writeStoredPrimaryColor(config: PrimaryColorConfig): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(PRIMARY_COLOR_STORAGE_KEY, JSON.stringify(config));
      return true;
    }
    return false;
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
    return false;
  }
}

function removeStoredPrimaryColor(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(PRIMARY_COLOR_STORAGE_KEY);
    }
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
  }
}

function applyPrimaryToDocument(palette: ResolvedPrimaryPalette | null): void {
  if (typeof document === "undefined") {
    return;
  }
  const style = document.documentElement.style;
  if (!palette) {
    for (const prop of PRIMARY_CSS_VARS) {
      style.removeProperty(prop);
    }
    return;
  }
  style.setProperty("--gz-primary-light", palette.light.color);
  style.setProperty("--gz-primary-hover-light", palette.light.hover);
  style.setProperty("--gz-primary-fg-light", palette.light.fg);
  style.setProperty("--gz-primary-dark", palette.dark.color);
  style.setProperty("--gz-primary-hover-dark", palette.dark.hover);
  style.setProperty("--gz-primary-fg-dark", palette.dark.fg);
}

function notifyPrimaryColor(
  config: PrimaryColorConfig | null,
  palette: ResolvedPrimaryPalette | null,
): void {
  for (const listener of [...primaryListeners]) {
    listener(config, palette);
  }
}

function parseStoredSurfaceTint(raw: string | null): SurfaceTintConfig | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    if (typeof record.color !== "string" || !isSurfaceTintStrength(record.strength)) {
      return null;
    }
    if (record.color === "primary") {
      return {
        color: "primary",
        strength: record.strength,
      };
    }
    const rgb = parseHexColor(record.color);
    if (!rgb) {
      return null;
    }
    return {
      color: rgbToHex(rgb),
      strength: record.strength,
    };
  } catch {
    return null;
  }
}

function readStoredSurfaceTint(): { ok: true; value: SurfaceTintConfig | null } | { ok: false } {
  try {
    if (typeof localStorage === "undefined") {
      return { ok: false };
    }
    return {
      ok: true,
      value: parseStoredSurfaceTint(localStorage.getItem(SURFACE_TINT_STORAGE_KEY)),
    };
  } catch {
    return { ok: false };
  }
}

function writeStoredSurfaceTint(config: SurfaceTintConfig): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SURFACE_TINT_STORAGE_KEY, JSON.stringify(config));
      return true;
    }
    return false;
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
    return false;
  }
}

function removeStoredSurfaceTint(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(SURFACE_TINT_STORAGE_KEY);
    }
  } catch {
    // Storage may be disabled in private or sandboxed contexts.
  }
}

function applySurfaceTintToDocument(resolved: ResolvedSurfaceTint | null): void {
  if (typeof document === "undefined") {
    return;
  }
  const style = document.documentElement.style;
  if (!resolved) {
    for (const prop of SURFACE_TINT_CSS_VARS) {
      style.removeProperty(prop);
    }
    return;
  }
  style.setProperty("--_gz-surface-canvas-light", resolved.light.canvas);
  style.setProperty("--_gz-surface-subtle-light", resolved.light.subtle);
  style.setProperty("--_gz-surface-surface-light", resolved.light.surface);
  style.setProperty("--_gz-surface-elevated-light", resolved.light.elevated);
  style.setProperty("--_gz-surface-hover-light", resolved.light.hover);
  style.setProperty("--_gz-surface-active-light", resolved.light.active);
  style.setProperty("--_gz-surface-border-subtle-light", resolved.light.borderSubtle);
  style.setProperty("--_gz-surface-border-default-light", resolved.light.borderDefault);
  style.setProperty("--_gz-surface-border-strong-light", resolved.light.borderStrong);
  style.setProperty("--_gz-surface-border-control-light", resolved.light.borderControl);
  style.setProperty("--_gz-surface-border-control-hover-light", resolved.light.borderControlHover);
  style.setProperty("--_gz-surface-canvas-dark", resolved.dark.canvas);
  style.setProperty("--_gz-surface-subtle-dark", resolved.dark.subtle);
  style.setProperty("--_gz-surface-surface-dark", resolved.dark.surface);
  style.setProperty("--_gz-surface-elevated-dark", resolved.dark.elevated);
  style.setProperty("--_gz-surface-hover-dark", resolved.dark.hover);
  style.setProperty("--_gz-surface-active-dark", resolved.dark.active);
  style.setProperty("--_gz-surface-border-subtle-dark", resolved.dark.borderSubtle);
  style.setProperty("--_gz-surface-border-default-dark", resolved.dark.borderDefault);
  style.setProperty("--_gz-surface-border-strong-dark", resolved.dark.borderStrong);
  style.setProperty("--_gz-surface-border-control-dark", resolved.dark.borderControl);
  style.setProperty("--_gz-surface-border-control-hover-dark", resolved.dark.borderControlHover);
}

function resolveSurfaceTintConfig(config: SurfaceTintConfig | null): ResolvedSurfaceTint | null {
  if (!config) {
    return null;
  }
  if (config.color === "primary") {
    const activePrimary = getPrimaryColor();
    return activePrimary
      ? resolveSurfaceTint({ color: activePrimary.light, strength: config.strength })
      : null;
  }
  return resolveSurfaceTint(config);
}

function syncPrimaryLinkedSurfaceTint(): void {
  const currentTint = getSurfaceTint();
  if (currentTint?.color !== "primary") {
    return;
  }
  const resolved = resolveSurfaceTintConfig(currentTint);
  applySurfaceTintToDocument(resolved);
  notifySurfaceTint(currentTint, resolved);
}

function notifySurfaceTint(
  config: SurfaceTintConfig | null,
  resolved: ResolvedSurfaceTint | null,
): void {
  for (const listener of [...surfaceTintListeners]) {
    listener(config, resolved);
  }
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function resolveMode(mode: ThemeMode): ResolvedTheme {
  return mode === "system" ? getSystemTheme() : mode;
}

function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  if (mode === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = mode;
  }

  const colorSchemeValue = mode === "system" ? "light dark" : mode;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta && document.head) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.append(meta);
  }
  if (meta) {
    meta.content = colorSchemeValue;
  }
}

function notify(mode: ThemeMode): void {
  const resolved = resolveMode(mode);
  for (const listener of [...listeners]) {
    listener(mode, resolved);
  }
}

export function getTheme(): ThemeMode {
  const stored = readStoredTheme();
  if (stored !== null) {
    return stored;
  }
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") {
      return attr;
    }
  }
  return "system";
}

export function getResolvedTheme(): ResolvedTheme {
  return resolveMode(getTheme());
}

export function setTheme(mode: ThemeMode): void {
  if (!isThemeMode(mode)) {
    return;
  }
  writeStoredTheme(mode);
  applyThemeToDocument(mode);
  notify(mode);
}

export function subscribeTheme(listener: ThemeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPrimaryColor(): PrimaryColorConfig | null {
  const stored = readStoredPrimaryColor();
  if (stored.ok && !primaryStorageFallbackActive) {
    return stored.value;
  }
  return memoryPrimaryConfig;
}

export function setPrimaryColor(input: PrimaryColorInput): ResolvedPrimaryPalette | null {
  if (input === null) {
    resetPrimaryColor();
    return null;
  }
  const palette = resolvePrimaryPalette(input);
  if (!palette) {
    return null;
  }
  const config: PrimaryColorConfig = {
    light: palette.light.color,
    dark: palette.dark.color,
  };
  memoryPrimaryConfig = config;
  primaryStorageFallbackActive = !writeStoredPrimaryColor(config);
  applyPrimaryToDocument(palette);
  notifyPrimaryColor(config, palette);
  syncPrimaryLinkedSurfaceTint();
  return palette;
}

export function resetPrimaryColor(): void {
  memoryPrimaryConfig = null;
  primaryStorageFallbackActive = false;
  removeStoredPrimaryColor();
  applyPrimaryToDocument(null);
  notifyPrimaryColor(null, null);
  syncPrimaryLinkedSurfaceTint();
}

export function subscribePrimaryColor(listener: PrimaryColorListener): () => void {
  primaryListeners.add(listener);
  return () => {
    primaryListeners.delete(listener);
  };
}

export function getSurfaceTint(): SurfaceTintConfig | null {
  const stored = readStoredSurfaceTint();
  if (stored.ok && !surfaceTintStorageFallbackActive) {
    return stored.value;
  }
  return memorySurfaceTintConfig;
}

export function setSurfaceTint(input: SurfaceTintInput): ResolvedSurfaceTint | null {
  if (input === null) {
    resetSurfaceTint();
    return null;
  }
  const rawColor = typeof input === "string" ? input : input?.color;
  const rawStrength = typeof input === "string" ? undefined : input?.strength;
  if (typeof rawColor === "string" && rawColor.trim().toLowerCase() === "primary") {
    if (rawStrength !== undefined && !isSurfaceTintStrength(rawStrength)) {
      return null;
    }
    const config: SurfaceTintConfig = {
      color: "primary",
      strength: rawStrength ?? "subtle",
    };
    const resolved = resolveSurfaceTintConfig(config);
    memorySurfaceTintConfig = config;
    surfaceTintStorageFallbackActive = !writeStoredSurfaceTint(config);
    applySurfaceTintToDocument(resolved);
    notifySurfaceTint(config, resolved);
    return resolved;
  }
  const resolved = resolveSurfaceTint(input);
  if (!resolved) {
    return null;
  }
  const config: SurfaceTintConfig = {
    color: resolved.color,
    strength: resolved.strength,
  };
  memorySurfaceTintConfig = config;
  surfaceTintStorageFallbackActive = !writeStoredSurfaceTint(config);
  applySurfaceTintToDocument(resolved);
  notifySurfaceTint(config, resolved);
  return resolved;
}

export function resetSurfaceTint(): void {
  memorySurfaceTintConfig = null;
  surfaceTintStorageFallbackActive = false;
  removeStoredSurfaceTint();
  applySurfaceTintToDocument(null);
  notifySurfaceTint(null, null);
}

export function subscribeSurfaceTint(listener: SurfaceTintListener): () => void {
  surfaceTintListeners.add(listener);
  return () => {
    surfaceTintListeners.delete(listener);
  };
}

export function initTheme(): () => void {
  applyThemeToDocument(getTheme());
  const initialPrimary = getPrimaryColor();
  applyPrimaryToDocument(initialPrimary ? resolvePrimaryPalette(initialPrimary) : null);
  const initialSurfaceTint = getSurfaceTint();
  applySurfaceTintToDocument(resolveSurfaceTintConfig(initialSurfaceTint));

  const mediaQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  const onMediaChange = (): void => {
    if (getTheme() === "system") {
      notify("system");
    }
  };

  const onStorage = (event: StorageEvent): void => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      const nextMode: ThemeMode = isThemeMode(event.newValue) ? event.newValue : "system";
      // Sync storage only when out of band (for example synthetic StorageEvents in tests);
      // real cross-tab events already have the updated localStorage value.
      if (event.newValue === null) {
        if (readStoredTheme() !== null) {
          removeStoredTheme();
        }
      } else if (isThemeMode(event.newValue) && readStoredTheme() !== nextMode) {
        writeStoredTheme(nextMode);
      }
      applyThemeToDocument(nextMode);
      notify(nextMode);
    }

    if (event.key === PRIMARY_COLOR_STORAGE_KEY || event.key === null) {
      const parsed = event.key === null ? null : parseStoredPrimaryColor(event.newValue);
      const palette = parsed ? resolvePrimaryPalette(parsed) : null;
      const stored = readStoredPrimaryColor();
      if (!parsed || !palette) {
        memoryPrimaryConfig = null;
        primaryStorageFallbackActive = false;
        if (stored.ok && stored.value !== null) {
          removeStoredPrimaryColor();
        }
        applyPrimaryToDocument(null);
        notifyPrimaryColor(null, null);
      } else {
        const nextConfig: PrimaryColorConfig = {
          light: palette.light.color,
          dark: palette.dark.color,
        };
        memoryPrimaryConfig = nextConfig;
        if (
          !stored.ok ||
          stored.value?.light !== nextConfig.light ||
          stored.value?.dark !== nextConfig.dark
        ) {
          primaryStorageFallbackActive = !writeStoredPrimaryColor(nextConfig);
        }
        applyPrimaryToDocument(palette);
        notifyPrimaryColor(nextConfig, palette);
      }
      if (event.key === PRIMARY_COLOR_STORAGE_KEY) {
        syncPrimaryLinkedSurfaceTint();
      }
    }

    if (event.key === SURFACE_TINT_STORAGE_KEY || event.key === null) {
      const parsed = event.key === null ? null : parseStoredSurfaceTint(event.newValue);
      const resolved = resolveSurfaceTintConfig(parsed);
      const stored = readStoredSurfaceTint();
      if (!parsed || (parsed.color !== "primary" && !resolved)) {
        memorySurfaceTintConfig = null;
        surfaceTintStorageFallbackActive = false;
        if (stored.ok && stored.value !== null) {
          removeStoredSurfaceTint();
        }
        applySurfaceTintToDocument(null);
        notifySurfaceTint(null, null);
      } else {
        const nextConfig: SurfaceTintConfig = {
          color: parsed.color === "primary" ? "primary" : (resolved?.color ?? parsed.color),
          strength: parsed.strength,
        };
        memorySurfaceTintConfig = nextConfig;
        if (
          !stored.ok ||
          stored.value?.color !== nextConfig.color ||
          stored.value?.strength !== nextConfig.strength
        ) {
          surfaceTintStorageFallbackActive = !writeStoredSurfaceTint(nextConfig);
        }
        applySurfaceTintToDocument(resolved);
        notifySurfaceTint(nextConfig, resolved);
      }
    }
  };

  mediaQuery?.addEventListener("change", onMediaChange);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  let disposed = false;
  return () => {
    if (disposed) {
      return;
    }
    disposed = true;
    mediaQuery?.removeEventListener("change", onMediaChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}
