import {
  isSurfaceTintStrength,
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
export { isSurfaceTintStrength, resolvePrimaryPalette, resolveSurfaceTint };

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

type PersistedStoreListener<TConfig, TResolved> = (
  config: TConfig | null,
  resolved: TResolved | null,
) => void;

interface PersistedStoreOptions<TConfig, TResolved> {
  storageKey: string;
  parseStored(raw: string | null): TConfig | null;
  resolveConfig(config: TConfig | null): TResolved | null;
  normalizeStored?(parsed: TConfig, resolved: TResolved | null): TConfig | null;
  isEqual(a: TConfig | null, b: TConfig | null): boolean;
  applyToDocument(resolved: TResolved | null): void;
}

interface PersistedStore<TConfig, TResolved> {
  get(): TConfig | null;
  set(config: TConfig, resolved: TResolved | null): void;
  reset(): void;
  subscribe(listener: PersistedStoreListener<TConfig, TResolved>): () => void;
  restore(): void;
  reapply(): void;
  handleStorageEvent(event: StorageEvent): void;
}

function createPersistedStore<TConfig, TResolved>(
  options: PersistedStoreOptions<TConfig, TResolved>,
): PersistedStore<TConfig, TResolved> {
  const listeners = new Set<PersistedStoreListener<TConfig, TResolved>>();
  let memoryConfig: TConfig | null = null;
  let storageFallbackActive = false;

  const readStored = (): { ok: true; value: TConfig | null } | { ok: false } => {
    try {
      if (typeof localStorage === "undefined") {
        return { ok: false };
      }
      return {
        ok: true,
        value: options.parseStored(localStorage.getItem(options.storageKey)),
      };
    } catch {
      return { ok: false };
    }
  };

  const writeStored = (config: TConfig): boolean => {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(options.storageKey, JSON.stringify(config));
        return true;
      }
      return false;
    } catch {
      // Storage may be disabled in private or sandboxed contexts.
      return false;
    }
  };

  const removeStored = (): void => {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(options.storageKey);
      }
    } catch {
      // Storage may be disabled in private or sandboxed contexts.
    }
  };

  const notify = (config: TConfig | null, resolved: TResolved | null): void => {
    for (const listener of [...listeners]) {
      listener(config, resolved);
    }
  };

  const get = (): TConfig | null => {
    const stored = readStored();
    if (stored.ok && !storageFallbackActive) {
      return stored.value;
    }
    return memoryConfig;
  };

  return {
    get,
    set(config: TConfig, resolved: TResolved | null): void {
      memoryConfig = config;
      storageFallbackActive = !writeStored(config);
      options.applyToDocument(resolved);
      notify(config, resolved);
    },
    reset(): void {
      memoryConfig = null;
      storageFallbackActive = false;
      removeStored();
      options.applyToDocument(null);
      notify(null, null);
    },
    subscribe(listener: PersistedStoreListener<TConfig, TResolved>): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    restore(): void {
      options.applyToDocument(options.resolveConfig(get()));
    },
    reapply(): void {
      const current = get();
      const resolved = options.resolveConfig(current);
      options.applyToDocument(resolved);
      notify(current, resolved);
    },
    handleStorageEvent(event: StorageEvent): void {
      if (event.key !== options.storageKey && event.key !== null) {
        return;
      }
      const parsed = event.key === null ? null : options.parseStored(event.newValue);
      const resolved = options.resolveConfig(parsed);
      let nextConfig: TConfig | null = null;
      if (parsed) {
        if (options.normalizeStored) {
          nextConfig = options.normalizeStored(parsed, resolved);
        } else if (resolved) {
          nextConfig = parsed;
        }
      }
      const stored = readStored();
      if (!nextConfig) {
        memoryConfig = null;
        storageFallbackActive = false;
        if (stored.ok && stored.value !== null) {
          removeStored();
        }
        options.applyToDocument(null);
        notify(null, null);
        return;
      }
      memoryConfig = nextConfig;
      // Sync storage only when out of band (for example synthetic StorageEvents in tests);
      // real cross-tab events already have the updated localStorage value.
      if (!stored.ok || !options.isEqual(stored.value, nextConfig)) {
        storageFallbackActive = !writeStored(nextConfig);
      }
      options.applyToDocument(resolved);
      notify(nextConfig, resolved);
    },
  };
}

const listeners = new Set<ThemeListener>();

const PRIMARY_VAR_MAP: ReadonlyArray<
  readonly [cssVar: string, mode: "light" | "dark", key: Exclude<keyof PrimaryShade, "contrast">]
> = [
  ["--gz-primary-light", "light", "color"],
  ["--gz-primary-hover-light", "light", "hover"],
  ["--gz-primary-fg-light", "light", "fg"],
  ["--gz-primary-dark", "dark", "color"],
  ["--gz-primary-hover-dark", "dark", "hover"],
  ["--gz-primary-fg-dark", "dark", "fg"],
];

const SURFACE_TINT_VAR_MAP: ReadonlyArray<
  readonly [
    cssVar: string,
    mode: "light" | "dark",
    key: Exclude<keyof SurfaceTintShades, "contrast">,
  ]
> = [
  ["--_gz-surface-canvas-light", "light", "canvas"],
  ["--_gz-surface-subtle-light", "light", "subtle"],
  ["--_gz-surface-surface-light", "light", "surface"],
  ["--_gz-surface-elevated-light", "light", "elevated"],
  ["--_gz-surface-hover-light", "light", "hover"],
  ["--_gz-surface-active-light", "light", "active"],
  ["--_gz-surface-border-subtle-light", "light", "borderSubtle"],
  ["--_gz-surface-border-default-light", "light", "borderDefault"],
  ["--_gz-surface-border-strong-light", "light", "borderStrong"],
  ["--_gz-surface-border-control-light", "light", "borderControl"],
  ["--_gz-surface-border-control-hover-light", "light", "borderControlHover"],
  ["--_gz-surface-canvas-dark", "dark", "canvas"],
  ["--_gz-surface-subtle-dark", "dark", "subtle"],
  ["--_gz-surface-surface-dark", "dark", "surface"],
  ["--_gz-surface-elevated-dark", "dark", "elevated"],
  ["--_gz-surface-hover-dark", "dark", "hover"],
  ["--_gz-surface-active-dark", "dark", "active"],
  ["--_gz-surface-border-subtle-dark", "dark", "borderSubtle"],
  ["--_gz-surface-border-default-dark", "dark", "borderDefault"],
  ["--_gz-surface-border-strong-dark", "dark", "borderStrong"],
  ["--_gz-surface-border-control-dark", "dark", "borderControl"],
  ["--_gz-surface-border-control-hover-dark", "dark", "borderControlHover"],
];

function applyVarMap<TKey extends string>(
  varMap: ReadonlyArray<readonly [cssVar: string, mode: "light" | "dark", key: TKey]>,
  resolved: { light: Record<TKey, string>; dark: Record<TKey, string> } | null,
): void {
  if (typeof document === "undefined") {
    return;
  }
  const style = document.documentElement.style;
  for (const [cssVar, mode, key] of varMap) {
    if (!resolved) {
      style.removeProperty(cssVar);
    } else {
      style.setProperty(cssVar, resolved[mode][key]);
    }
  }
}

function parseJsonRecord(raw: string | null): Record<string, unknown> | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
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
  const record = parseJsonRecord(raw);
  if (!record || typeof record.light !== "string" || typeof record.dark !== "string") {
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
}

function parseStoredSurfaceTint(raw: string | null): SurfaceTintConfig | null {
  const record = parseJsonRecord(raw);
  if (!record || typeof record.color !== "string" || !isSurfaceTintStrength(record.strength)) {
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
}

function applyPrimaryToDocument(palette: ResolvedPrimaryPalette | null): void {
  applyVarMap(PRIMARY_VAR_MAP, palette);
}

function applySurfaceTintToDocument(resolved: ResolvedSurfaceTint | null): void {
  applyVarMap(SURFACE_TINT_VAR_MAP, resolved);
}

const primaryColorStore = createPersistedStore<PrimaryColorConfig, ResolvedPrimaryPalette>({
  storageKey: PRIMARY_COLOR_STORAGE_KEY,
  parseStored: parseStoredPrimaryColor,
  resolveConfig: (config) => (config ? resolvePrimaryPalette(config) : null),
  normalizeStored: (_parsed, palette) =>
    palette ? { light: palette.light.color, dark: palette.dark.color } : null,
  isEqual: (a, b) => a?.light === b?.light && a?.dark === b?.dark,
  applyToDocument: applyPrimaryToDocument,
});

function resolveSurfaceTintConfig(config: SurfaceTintConfig | null): ResolvedSurfaceTint | null {
  if (!config) {
    return null;
  }
  if (config.color === "primary") {
    const activePrimary = primaryColorStore.get();
    return activePrimary
      ? resolveSurfaceTint({ color: activePrimary.light, strength: config.strength })
      : null;
  }
  return resolveSurfaceTint(config);
}

const surfaceTintStore = createPersistedStore<SurfaceTintConfig, ResolvedSurfaceTint>({
  storageKey: SURFACE_TINT_STORAGE_KEY,
  parseStored: parseStoredSurfaceTint,
  resolveConfig: resolveSurfaceTintConfig,
  normalizeStored: (parsed, resolved) => {
    if (parsed.color === "primary") {
      return { color: "primary", strength: parsed.strength };
    }
    return resolved ? { color: resolved.color, strength: parsed.strength } : null;
  },
  isEqual: (a, b) => a?.color === b?.color && a?.strength === b?.strength,
  applyToDocument: applySurfaceTintToDocument,
});

function syncPrimaryLinkedSurfaceTint(): void {
  if (surfaceTintStore.get()?.color !== "primary") {
    return;
  }
  surfaceTintStore.reapply();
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
  return primaryColorStore.get();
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
  primaryColorStore.set(
    {
      light: palette.light.color,
      dark: palette.dark.color,
    },
    palette,
  );
  syncPrimaryLinkedSurfaceTint();
  return palette;
}

export function resetPrimaryColor(): void {
  primaryColorStore.reset();
  syncPrimaryLinkedSurfaceTint();
}

export function subscribePrimaryColor(listener: PrimaryColorListener): () => void {
  return primaryColorStore.subscribe(listener);
}

export function getSurfaceTint(): SurfaceTintConfig | null {
  return surfaceTintStore.get();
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
    surfaceTintStore.set(config, resolved);
    return resolved;
  }
  const resolved = resolveSurfaceTint(input);
  if (!resolved) {
    return null;
  }
  surfaceTintStore.set(
    {
      color: resolved.color,
      strength: resolved.strength,
    },
    resolved,
  );
  return resolved;
}

export function resetSurfaceTint(): void {
  surfaceTintStore.reset();
}

export function subscribeSurfaceTint(listener: SurfaceTintListener): () => void {
  return surfaceTintStore.subscribe(listener);
}

export function initTheme(): () => void {
  applyThemeToDocument(getTheme());
  primaryColorStore.restore();
  surfaceTintStore.restore();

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

    primaryColorStore.handleStorageEvent(event);
    if (event.key === PRIMARY_COLOR_STORAGE_KEY) {
      syncPrimaryLinkedSurfaceTint();
    }
    surfaceTintStore.handleStorageEvent(event);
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
