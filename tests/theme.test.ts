import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/theme-toggle/gz-theme-toggle.js";
import type {
  GzThemeToggle,
  ThemeChangeDetail,
} from "../src/components/theme-toggle/gz-theme-toggle.js";
import { contrastRatio, parseHexColor, rgbToOklch } from "../src/theme/color.js";
import {
  getPrimaryColor,
  getResolvedTheme,
  getSurfaceTint,
  getTheme,
  initTheme,
  PRIMARY_COLOR_STORAGE_KEY,
  type PrimaryColorConfig,
  type ResolvedPrimaryPalette,
  type ResolvedSurfaceTint,
  type ResolvedTheme,
  resetPrimaryColor,
  resetSurfaceTint,
  resolvePrimaryPalette,
  resolveSurfaceTint,
  SURFACE_TINT_STORAGE_KEY,
  type SurfaceTintConfig,
  type SurfaceTintStrength,
  setPrimaryColor,
  setSurfaceTint,
  setTheme,
  subscribePrimaryColor,
  subscribeSurfaceTint,
  subscribeTheme,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from "../src/theme/theme.js";

function createMatchMediaMock(initialDark: boolean) {
  let matches = initialDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mql = {
    get matches() {
      return matches;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: vi.fn((type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (type === "change") {
        listeners.add(cb);
      }
    }),
    removeEventListener: vi.fn((type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (type === "change") {
        listeners.delete(cb);
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  const setDark = (nextDark: boolean) => {
    matches = nextDark;
    const event = { matches: nextDark, media: mql.media } as MediaQueryListEvent;
    for (const listener of [...listeners]) {
      listener(event);
    }
  };

  return { mql, setDark, listeners };
}

describe("theme controller", () => {
  let matchMediaController = createMatchMediaMock(false);

  beforeEach(() => {
    localStorage.clear();
    resetPrimaryColor();
    resetSurfaceTint();
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    matchMediaController = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => matchMediaController.mql),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to system mode and resolves light or dark from matchMedia", () => {
    expect(THEME_STORAGE_KEY).toBe("gz-theme");
    expect(getTheme()).toBe("system");
    expect(getResolvedTheme()).toBe("light");

    matchMediaController.setDark(true);
    expect(getResolvedTheme()).toBe("dark");
  });

  it("sets dark mode on root dataset, meta color-scheme, localStorage, and notifies subscribers", () => {
    const calls: Array<[ThemeMode, ResolvedTheme]> = [];
    const unsubscribe = subscribeTheme((mode, resolved) => {
      calls.push([mode, resolved]);
    });

    setTheme("dark");

    expect(document.documentElement.dataset.theme).toBe("dark");
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    expect(meta?.content).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(getTheme()).toBe("dark");
    expect(getResolvedTheme()).toBe("dark");
    expect(calls).toEqual([["dark", "dark"]]);

    unsubscribe();
    setTheme("light");
    expect(calls).toHaveLength(1);
  });

  it("removes data-theme and sets color-scheme to 'light dark' when returning to system mode", () => {
    setTheme("dark");
    setTheme("system");

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    expect(meta?.content).toBe("light dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
    expect(getTheme()).toBe("system");
  });

  it("restores persisted theme in initTheme, syncs cross-tab StorageEvent and OS changes, and cleans up on dispose", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    const calls: Array<[ThemeMode, ResolvedTheme]> = [];
    const unsubscribe = subscribeTheme((mode, resolved) => {
      calls.push([mode, resolved]);
    });

    const dispose = initTheme();

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')?.content).toBe(
      "dark",
    );

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: "light",
      }),
    );
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(getTheme()).toBe("light");
    expect(calls.at(-1)).toEqual(["light", "light"]);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: "system",
      }),
    );
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(calls.at(-1)).toEqual(["system", "light"]);

    matchMediaController.setDark(true);
    expect(calls.at(-1)).toEqual(["system", "dark"]);

    const countBeforeDispose = calls.length;
    dispose();

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: "dark",
      }),
    );
    matchMediaController.setDark(false);
    expect(calls.length).toBe(countBeforeDispose);
    expect(matchMediaController.listeners.size).toBe(0);

    unsubscribe();
  });
});

describe("primary color controller", () => {
  let matchMediaController = createMatchMediaMock(false);

  beforeEach(() => {
    localStorage.clear();
    resetPrimaryColor();
    resetSurfaceTint();
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    matchMediaController = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => matchMediaController.mql),
    );
  });

  afterEach(() => {
    resetPrimaryColor();
    vi.unstubAllGlobals();
  });

  it("resolves accessible light and dark palettes across hex, shorthand, rgb, and explicit pairs", () => {
    const cobalt = resolvePrimaryPalette("#2563eb");
    expect(cobalt).not.toBeNull();
    expect(cobalt?.light.color).toBe("#2563eb");
    expect(cobalt?.light.fg).toBe("#ffffff");
    expect(cobalt?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(cobalt?.dark.color).not.toBe("#2563eb");
    expect(cobalt?.dark.contrast).toBeGreaterThanOrEqual(4.5);
    expect(cobalt?.light.hover).toMatch(/^#[0-9a-f]{6}$/);
    expect(cobalt?.dark.hover).toMatch(/^#[0-9a-f]{6}$/);

    const yellow = resolvePrimaryPalette("#facc15");
    expect(yellow).not.toBeNull();
    expect(yellow?.light.color).toBe("#facc15");
    expect(yellow?.light.fg).toBe("#111113");
    expect(yellow?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(yellow?.dark.color).toBe("#facc15");
    expect(yellow?.dark.fg).toBe("#111113");
    expect(yellow?.dark.contrast).toBeGreaterThanOrEqual(4.5);

    const crimson = resolvePrimaryPalette("#be123c");
    expect(crimson).not.toBeNull();
    expect(crimson?.light.color).toBe("#be123c");
    expect(crimson?.light.fg).toBe("#ffffff");
    expect(crimson?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(crimson?.dark.color).not.toBe("#be123c");
    expect(crimson?.dark.contrast).toBeGreaterThanOrEqual(4.5);

    const shorthand = resolvePrimaryPalette("#09f");
    expect(shorthand).not.toBeNull();
    expect(shorthand?.light.color).toBe("#0099ff");
    expect(shorthand?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(shorthand?.dark.contrast).toBeGreaterThanOrEqual(4.5);

    const rgbTeal = resolvePrimaryPalette("rgb(15, 118, 110)");
    expect(rgbTeal).not.toBeNull();
    expect(rgbTeal?.light.color).toBe("#0f766e");
    expect(rgbTeal?.light.fg).toBe("#ffffff");
    expect(rgbTeal?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(rgbTeal?.dark.color).not.toBe("#0f766e");
    expect(rgbTeal?.dark.contrast).toBeGreaterThanOrEqual(4.5);

    const explicit = resolvePrimaryPalette({ light: "#2563eb", dark: "#93c5fd" });
    expect(explicit).not.toBeNull();
    expect(explicit?.light.color).toBe("#2563eb");
    expect(explicit?.light.fg).toBe("#ffffff");
    expect(explicit?.dark.color).toBe("#93c5fd");
    expect(explicit?.dark.fg).toBe("#111113");
    expect(explicit?.light.contrast).toBeGreaterThanOrEqual(4.5);
    expect(explicit?.dark.contrast).toBeGreaterThanOrEqual(4.5);
  });

  it("returns null for invalid color inputs", () => {
    expect(resolvePrimaryPalette("")).toBeNull();
    expect(resolvePrimaryPalette("cobalt")).toBeNull();
    expect(resolvePrimaryPalette("#12345")).toBeNull();
    expect(resolvePrimaryPalette("#gggggg")).toBeNull();
    expect(resolvePrimaryPalette("rgb(256, 0, 0)")).toBeNull();
    expect(resolvePrimaryPalette({ light: "#2563eb", dark: "nope" })).toBeNull();
    expect(resolvePrimaryPalette({ light: "invalid" })).toBeNull();
  });

  it("applies and clears CSS custom properties, persists in localStorage, and notifies subscribers", () => {
    expect(PRIMARY_COLOR_STORAGE_KEY).toBe("gz-primary-color");
    expect(getPrimaryColor()).toBeNull();

    const calls: Array<[PrimaryColorConfig | null, ResolvedPrimaryPalette | null]> = [];
    const unsubscribe = subscribePrimaryColor((config, palette) => {
      calls.push([config, palette]);
    });

    const palette = setPrimaryColor("#2563eb");
    expect(palette).not.toBeNull();

    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue("--gz-primary-light")).toBe(palette?.light.color);
    expect(rootStyle.getPropertyValue("--gz-primary-hover-light")).toBe(palette?.light.hover);
    expect(rootStyle.getPropertyValue("--gz-primary-fg-light")).toBe(palette?.light.fg);
    expect(rootStyle.getPropertyValue("--gz-primary-dark")).toBe(palette?.dark.color);
    expect(rootStyle.getPropertyValue("--gz-primary-hover-dark")).toBe(palette?.dark.hover);
    expect(rootStyle.getPropertyValue("--gz-primary-fg-dark")).toBe(palette?.dark.fg);

    const expectedConfig = { light: palette?.light.color, dark: palette?.dark.color };
    expect(getPrimaryColor()).toEqual(expectedConfig);
    expect(JSON.parse(localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY) ?? "null")).toEqual(
      expectedConfig,
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual([expectedConfig, palette]);

    expect(setPrimaryColor("not-a-color")).toBeNull();
    expect(getPrimaryColor()).toEqual(expectedConfig);
    expect(calls).toHaveLength(1);

    resetPrimaryColor();
    expect(getPrimaryColor()).toBeNull();
    expect(localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY)).toBeNull();
    expect(rootStyle.getPropertyValue("--gz-primary-light")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-hover-light")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-fg-light")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-dark")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-hover-dark")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-fg-dark")).toBe("");
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual([null, null]);

    setPrimaryColor("#be123c");
    expect(setPrimaryColor(null)).toBeNull();
    expect(getPrimaryColor()).toBeNull();
    expect(calls).toHaveLength(4);

    unsubscribe();
    setPrimaryColor("#0f766e");
    expect(calls).toHaveLength(4);
  });

  it("restores persisted primary color in initTheme and syncs cross-tab StorageEvent changes", () => {
    const storedConfig: PrimaryColorConfig = { light: "#2563eb", dark: "#60a5fa" };
    localStorage.setItem(PRIMARY_COLOR_STORAGE_KEY, JSON.stringify(storedConfig));

    const themeCalls: Array<[ThemeMode, ResolvedTheme]> = [];
    const primaryCalls: Array<[PrimaryColorConfig | null, ResolvedPrimaryPalette | null]> = [];
    const unsubTheme = subscribeTheme((mode, resolved) => {
      themeCalls.push([mode, resolved]);
    });
    const unsubPrimary = subscribePrimaryColor((config, palette) => {
      primaryCalls.push([config, palette]);
    });

    const dispose = initTheme();

    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue("--gz-primary-light")).toBe("#2563eb");
    expect(rootStyle.getPropertyValue("--gz-primary-dark")).toBe("#60a5fa");
    expect(rootStyle.getPropertyValue("--gz-primary-fg-light")).toBe("#ffffff");
    expect(rootStyle.getPropertyValue("--gz-primary-fg-dark")).toBe("#111113");

    const nextConfig: PrimaryColorConfig = { light: "#be123c", dark: "#fb7185" };
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: PRIMARY_COLOR_STORAGE_KEY,
        newValue: JSON.stringify(nextConfig),
      }),
    );

    expect(rootStyle.getPropertyValue("--gz-primary-light")).toBe("#be123c");
    expect(rootStyle.getPropertyValue("--gz-primary-dark")).toBe("#fb7185");
    expect(getPrimaryColor()).toEqual(nextConfig);
    expect(primaryCalls).toHaveLength(1);
    expect(primaryCalls[0]?.[0]).toEqual(nextConfig);
    expect(themeCalls).toHaveLength(0);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: PRIMARY_COLOR_STORAGE_KEY,
        newValue: null,
      }),
    );

    expect(rootStyle.getPropertyValue("--gz-primary-light")).toBe("");
    expect(rootStyle.getPropertyValue("--gz-primary-dark")).toBe("");
    expect(getPrimaryColor()).toBeNull();
    expect(primaryCalls).toHaveLength(2);
    expect(primaryCalls[1]).toEqual([null, null]);

    dispose();
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: PRIMARY_COLOR_STORAGE_KEY,
        newValue: JSON.stringify(storedConfig),
      }),
    );
    expect(primaryCalls).toHaveLength(2);

    unsubTheme();
    unsubPrimary();
  });
});

describe("surface tint controller", () => {
  let matchMediaController = createMatchMediaMock(false);

  const SURFACE_TINT_VARS = [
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

  function chromaOf(hex: string): number {
    const rgb = parseHexColor(hex);
    if (!rgb) {
      throw new Error(`Invalid hex color: ${hex}`);
    }
    return rgbToOklch(rgb)[1];
  }

  function channelSpread(hex: string): number {
    const rgb = parseHexColor(hex);
    if (!rgb) {
      throw new Error(`Invalid hex color: ${hex}`);
    }
    return Math.max(...rgb) - Math.min(...rgb);
  }

  function expectSurfaceTintVarsMatch(resolved: ResolvedSurfaceTint): void {
    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue("--_gz-surface-canvas-light")).toBe(resolved.light.canvas);
    expect(rootStyle.getPropertyValue("--_gz-surface-subtle-light")).toBe(resolved.light.subtle);
    expect(rootStyle.getPropertyValue("--_gz-surface-surface-light")).toBe(resolved.light.surface);
    expect(rootStyle.getPropertyValue("--_gz-surface-elevated-light")).toBe(
      resolved.light.elevated,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-hover-light")).toBe(resolved.light.hover);
    expect(rootStyle.getPropertyValue("--_gz-surface-active-light")).toBe(resolved.light.active);
    expect(rootStyle.getPropertyValue("--_gz-surface-border-subtle-light")).toBe(
      resolved.light.borderSubtle,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-default-light")).toBe(
      resolved.light.borderDefault,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-strong-light")).toBe(
      resolved.light.borderStrong,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-control-light")).toBe(
      resolved.light.borderControl,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-control-hover-light")).toBe(
      resolved.light.borderControlHover,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-canvas-dark")).toBe(resolved.dark.canvas);
    expect(rootStyle.getPropertyValue("--_gz-surface-subtle-dark")).toBe(resolved.dark.subtle);
    expect(rootStyle.getPropertyValue("--_gz-surface-surface-dark")).toBe(resolved.dark.surface);
    expect(rootStyle.getPropertyValue("--_gz-surface-elevated-dark")).toBe(resolved.dark.elevated);
    expect(rootStyle.getPropertyValue("--_gz-surface-hover-dark")).toBe(resolved.dark.hover);
    expect(rootStyle.getPropertyValue("--_gz-surface-active-dark")).toBe(resolved.dark.active);
    expect(rootStyle.getPropertyValue("--_gz-surface-border-subtle-dark")).toBe(
      resolved.dark.borderSubtle,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-default-dark")).toBe(
      resolved.dark.borderDefault,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-strong-dark")).toBe(
      resolved.dark.borderStrong,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-control-dark")).toBe(
      resolved.dark.borderControl,
    );
    expect(rootStyle.getPropertyValue("--_gz-surface-border-control-hover-dark")).toBe(
      resolved.dark.borderControlHover,
    );
  }

  function expectSurfaceTintVarsCleared(): void {
    const rootStyle = document.documentElement.style;
    for (const prop of SURFACE_TINT_VARS) {
      expect(rootStyle.getPropertyValue(prop), prop).toBe("");
    }
  }

  beforeEach(() => {
    localStorage.clear();
    resetPrimaryColor();
    resetSurfaceTint();
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    matchMediaController = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => matchMediaController.mql),
    );
  });

  afterEach(() => {
    resetSurfaceTint();
    vi.unstubAllGlobals();
  });

  it("returns null for invalid color strings or invalid strength values", () => {
    expect(resolveSurfaceTint("")).toBeNull();
    expect(resolveSurfaceTint("cobalt")).toBeNull();
    expect(resolveSurfaceTint("#12345")).toBeNull();
    expect(resolveSurfaceTint("#gggggg")).toBeNull();
    expect(resolveSurfaceTint("rgb(256, 0, 0)")).toBeNull();
    expect(resolveSurfaceTint({ color: "invalid" })).toBeNull();
    expect(
      resolveSurfaceTint({ color: "#2563eb", strength: "extreme" as SurfaceTintStrength }),
    ).toBeNull();
    expect(
      resolveSurfaceTint({ color: "#2563eb", strength: "" as SurfaceTintStrength }),
    ).toBeNull();
  });

  it("defaults to subtle strength and increases chroma/shift cleanly for medium and strong", () => {
    const defaultTint = resolveSurfaceTint("#2563eb");
    const subtle = resolveSurfaceTint({ color: "#2563eb", strength: "subtle" });
    const medium = resolveSurfaceTint({ color: "#2563eb", strength: "medium" });
    const strong = resolveSurfaceTint({ color: "#2563eb", strength: "strong" });

    expect(defaultTint).not.toBeNull();
    expect(subtle).not.toBeNull();
    expect(medium).not.toBeNull();
    expect(strong).not.toBeNull();
    if (!defaultTint || !subtle || !medium || !strong) {
      return;
    }

    expect(defaultTint.color).toBe("#2563eb");
    expect(defaultTint.strength).toBe("subtle");
    expect(defaultTint).toEqual(subtle);

    for (const resolved of [subtle, medium, strong]) {
      expect(resolved.light.hover).toMatch(/^rgba\(\d+, \d+, \d+, 0\.05\)$/);
      expect(resolved.light.active).toMatch(/^rgba\(\d+, \d+, \d+, 0\.09\)$/);
      expect(resolved.dark.hover).toMatch(/^rgba\(\d+, \d+, \d+, 0\.06\)$/);
      expect(resolved.dark.active).toMatch(/^rgba\(\d+, \d+, \d+, 0\.1\)$/);
      for (const mode of ["light", "dark"] as const) {
        expect(resolved[mode].canvas).toMatch(/^#[0-9a-f]{6}$/);
        expect(resolved[mode].subtle).toMatch(/^#[0-9a-f]{6}$/);
        expect(resolved[mode].surface).toMatch(/^#[0-9a-f]{6}$/);
        expect(resolved[mode].elevated).toMatch(/^#[0-9a-f]{6}$/);
        expect(resolved[mode].borderSubtle).toMatch(/^rgba\(\d+, \d+, \d+, 0\.09\)$/);
        expect(resolved[mode].borderDefault).toMatch(/^rgba\(\d+, \d+, \d+, 0\.15\)$/);
        expect(resolved[mode].borderStrong).toMatch(/^rgba\(\d+, \d+, \d+, 0\.26\)$/);
        expect(resolved[mode].borderControl).toMatch(/^#[0-9a-f]{6}$/);
        expect(resolved[mode].borderControlHover).toMatch(/^#[0-9a-f]{6}$/);
      }
    }

    expect(chromaOf(subtle.light.canvas)).toBeLessThan(chromaOf(medium.light.canvas));
    expect(chromaOf(medium.light.canvas)).toBeLessThan(chromaOf(strong.light.canvas));
    expect(chromaOf(subtle.light.surface)).toBeLessThan(chromaOf(medium.light.surface));
    expect(chromaOf(medium.light.surface)).toBeLessThan(chromaOf(strong.light.surface));
    expect(chromaOf(subtle.light.borderControl)).toBeLessThan(chromaOf(medium.light.borderControl));
    expect(chromaOf(medium.light.borderControl)).toBeLessThan(chromaOf(strong.light.borderControl));
    expect(chromaOf(subtle.dark.canvas)).toBeLessThan(chromaOf(medium.dark.canvas));
    expect(chromaOf(medium.dark.canvas)).toBeLessThan(chromaOf(strong.dark.canvas));
    expect(chromaOf(subtle.dark.surface)).toBeLessThan(chromaOf(medium.dark.surface));
    expect(chromaOf(medium.dark.surface)).toBeLessThan(chromaOf(strong.dark.surface));
    expect(chromaOf(subtle.dark.borderControl)).toBeLessThan(chromaOf(medium.dark.borderControl));
    expect(chromaOf(medium.dark.borderControl)).toBeLessThan(chromaOf(strong.dark.borderControl));
  });

  it("maintains WCAG AAA (>= 7) light and dark canvas contrast against --gz-fg-primary across hues", () => {
    const lightFgPrimary = parseHexColor("#1e2124");
    const darkFgPrimary = parseHexColor("#c3c4c5");
    expect(lightFgPrimary).not.toBeNull();
    expect(darkFgPrimary).not.toBeNull();
    if (!lightFgPrimary || !darkFgPrimary) {
      return;
    }

    const hues = ["#2563eb", "#b45309", "#15803d", "#be123c", "#facc15"] as const;
    const strengths: readonly SurfaceTintStrength[] = ["subtle", "medium", "strong"];

    for (const hue of hues) {
      for (const strength of strengths) {
        const resolved = resolveSurfaceTint({ color: hue, strength });
        expect(resolved, `${hue} ${strength}`).not.toBeNull();
        if (!resolved) {
          continue;
        }
        const lightCanvas = parseHexColor(resolved.light.canvas);
        const darkCanvas = parseHexColor(resolved.dark.canvas);
        const lightBorderControl = parseHexColor(resolved.light.borderControl);
        const darkBorderControl = parseHexColor(resolved.dark.borderControl);
        expect(lightCanvas).not.toBeNull();
        expect(darkCanvas).not.toBeNull();
        expect(lightBorderControl).not.toBeNull();
        expect(darkBorderControl).not.toBeNull();
        if (!lightCanvas || !darkCanvas || !lightBorderControl || !darkBorderControl) {
          continue;
        }

        expect(resolved.light.contrast, `${hue} ${strength} light.contrast`).toBeGreaterThanOrEqual(
          7,
        );
        expect(resolved.dark.contrast, `${hue} ${strength} dark.contrast`).toBeGreaterThanOrEqual(
          7,
        );
        expect(
          contrastRatio(lightFgPrimary, lightCanvas),
          `${hue} ${strength} light canvas vs --gz-fg-primary`,
        ).toBeGreaterThanOrEqual(7);
        expect(
          contrastRatio(darkFgPrimary, darkCanvas),
          `${hue} ${strength} dark canvas vs --gz-fg-primary`,
        ).toBeGreaterThanOrEqual(7);
        expect(
          contrastRatio(lightBorderControl, lightCanvas),
          `${hue} ${strength} light borderControl vs canvas`,
        ).toBeGreaterThanOrEqual(3);
        expect(
          contrastRatio(darkBorderControl, darkCanvas),
          `${hue} ${strength} dark borderControl vs canvas`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("keeps achromatic inputs (#141417, #808080) neutral without hue artifacts", () => {
    const gray = resolveSurfaceTint({ color: "#808080", strength: "strong" });
    expect(gray).not.toBeNull();
    if (gray) {
      for (const hex of [
        gray.light.canvas,
        gray.light.subtle,
        gray.light.surface,
        gray.light.elevated,
        gray.light.borderControl,
        gray.light.borderControlHover,
        gray.dark.canvas,
        gray.dark.subtle,
        gray.dark.surface,
        gray.dark.elevated,
        gray.dark.borderControl,
        gray.dark.borderControlHover,
      ]) {
        expect(channelSpread(hex), `#808080 ${hex}`).toBe(0);
        expect(chromaOf(hex), `#808080 chroma ${hex}`).toBeLessThan(0.001);
      }
    }

    const ink = resolveSurfaceTint({ color: "#141417", strength: "strong" });
    const chromatic = resolveSurfaceTint({ color: "#2563eb", strength: "strong" });
    expect(ink).not.toBeNull();
    expect(chromatic).not.toBeNull();
    if (ink && chromatic) {
      for (const hex of [
        ink.light.canvas,
        ink.light.subtle,
        ink.light.surface,
        ink.light.elevated,
        ink.light.borderControl,
        ink.light.borderControlHover,
        ink.dark.canvas,
        ink.dark.subtle,
        ink.dark.surface,
        ink.dark.elevated,
        ink.dark.borderControl,
        ink.dark.borderControlHover,
      ]) {
        expect(chromaOf(hex), `#141417 chroma ${hex}`).toBeLessThan(0.006);
        expect(channelSpread(hex), `#141417 spread ${hex}`).toBeLessThanOrEqual(3);
      }
      expect(chromaOf(ink.light.surface)).toBeLessThan(chromaOf(chromatic.light.surface) / 4);
      expect(chromaOf(ink.dark.surface)).toBeLessThan(chromaOf(chromatic.dark.surface) / 4);
    }
  });

  it("sets and clears all 22 inline CSS variables, persists JSON in localStorage, and notifies subscribers", () => {
    expect(SURFACE_TINT_STORAGE_KEY).toBe("gz-surface-tint");
    expect(getSurfaceTint()).toBeNull();

    const calls: Array<[SurfaceTintConfig | null, ResolvedSurfaceTint | null]> = [];
    const unsubscribe = subscribeSurfaceTint((config, resolved) => {
      calls.push([config, resolved]);
    });

    const resolved = setSurfaceTint("#2563eb");
    expect(resolved).not.toBeNull();
    if (!resolved) {
      return;
    }

    expectSurfaceTintVarsMatch(resolved);
    const expectedConfig: SurfaceTintConfig = { color: "#2563eb", strength: "subtle" };
    expect(getSurfaceTint()).toEqual(expectedConfig);
    expect(JSON.parse(localStorage.getItem(SURFACE_TINT_STORAGE_KEY) ?? "null")).toEqual(
      expectedConfig,
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual([expectedConfig, resolved]);

    expect(setSurfaceTint("not-a-color")).toBeNull();
    expect(
      setSurfaceTint({ color: "#2563eb", strength: "invalid" as SurfaceTintStrength }),
    ).toBeNull();
    expect(getSurfaceTint()).toEqual(expectedConfig);
    expect(calls).toHaveLength(1);

    resetSurfaceTint();
    expect(getSurfaceTint()).toBeNull();
    expect(localStorage.getItem(SURFACE_TINT_STORAGE_KEY)).toBeNull();
    expectSurfaceTintVarsCleared();
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual([null, null]);

    const medium = setSurfaceTint({ color: "#be123c", strength: "medium" });
    expect(medium).not.toBeNull();
    if (medium) {
      expectSurfaceTintVarsMatch(medium);
    }
    expect(setSurfaceTint(null)).toBeNull();
    expect(getSurfaceTint()).toBeNull();
    expect(localStorage.getItem(SURFACE_TINT_STORAGE_KEY)).toBeNull();
    expectSurfaceTintVarsCleared();
    expect(calls).toHaveLength(4);
    expect(calls[3]).toEqual([null, null]);

    unsubscribe();
    setSurfaceTint("#15803d");
    expect(calls).toHaveLength(4);
  });

  it("restores persisted surface tint in initTheme and syncs cross-tab StorageEvent updates and removals", () => {
    const storedConfig: SurfaceTintConfig = { color: "#2563eb", strength: "medium" };
    localStorage.setItem(SURFACE_TINT_STORAGE_KEY, JSON.stringify(storedConfig));

    const themeCalls: Array<[ThemeMode, ResolvedTheme]> = [];
    const primaryCalls: Array<[PrimaryColorConfig | null, ResolvedPrimaryPalette | null]> = [];
    const surfaceTintCalls: Array<[SurfaceTintConfig | null, ResolvedSurfaceTint | null]> = [];
    const unsubTheme = subscribeTheme((mode, resolved) => {
      themeCalls.push([mode, resolved]);
    });
    const unsubPrimary = subscribePrimaryColor((config, palette) => {
      primaryCalls.push([config, palette]);
    });
    const unsubSurfaceTint = subscribeSurfaceTint((config, resolved) => {
      surfaceTintCalls.push([config, resolved]);
    });

    const dispose = initTheme();

    const initialResolved = resolveSurfaceTint(storedConfig);
    expect(initialResolved).not.toBeNull();
    if (initialResolved) {
      expectSurfaceTintVarsMatch(initialResolved);
    }

    const nextConfig: SurfaceTintConfig = { color: "#15803d", strength: "strong" };
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: SURFACE_TINT_STORAGE_KEY,
        newValue: JSON.stringify(nextConfig),
      }),
    );

    const nextResolved = resolveSurfaceTint(nextConfig);
    expect(nextResolved).not.toBeNull();
    if (nextResolved) {
      expectSurfaceTintVarsMatch(nextResolved);
    }
    expect(getSurfaceTint()).toEqual(nextConfig);
    expect(surfaceTintCalls).toHaveLength(1);
    expect(surfaceTintCalls[0]).toEqual([nextConfig, nextResolved]);
    expect(themeCalls).toHaveLength(0);
    expect(primaryCalls).toHaveLength(0);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: SURFACE_TINT_STORAGE_KEY,
        newValue: null,
      }),
    );

    expectSurfaceTintVarsCleared();
    expect(getSurfaceTint()).toBeNull();
    expect(surfaceTintCalls).toHaveLength(2);
    expect(surfaceTintCalls[1]).toEqual([null, null]);

    dispose();
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: SURFACE_TINT_STORAGE_KEY,
        newValue: JSON.stringify(storedConfig),
      }),
    );
    expect(surfaceTintCalls).toHaveLength(2);

    unsubTheme();
    unsubPrimary();
    unsubSurfaceTint();
  });

  it('tracks primary color changes dynamically when surface tint color is "primary"', () => {
    const updates: Array<[SurfaceTintConfig | null, ResolvedSurfaceTint | null]> = [];
    const unsubscribe = subscribeSurfaceTint((config, resolved) => {
      updates.push([config, resolved]);
    });

    const initialResolved = setSurfaceTint({ color: "primary", strength: "medium" });
    expect(initialResolved).toBeNull();
    expect(getSurfaceTint()).toEqual({ color: "primary", strength: "medium" });
    expectSurfaceTintVarsCleared();

    setPrimaryColor("#2563eb");
    const blueExpected = resolveSurfaceTint({ color: "#2563eb", strength: "medium" });
    expect(blueExpected).not.toBeNull();
    expect(document.documentElement.style.getPropertyValue("--_gz-surface-canvas-light")).toBe(
      blueExpected?.light.canvas,
    );
    expect(document.documentElement.style.getPropertyValue("--_gz-surface-canvas-dark")).toBe(
      blueExpected?.dark.canvas,
    );

    setPrimaryColor("#be123c");
    const crimsonExpected = resolveSurfaceTint({ color: "#be123c", strength: "medium" });
    expect(crimsonExpected).not.toBeNull();
    expect(document.documentElement.style.getPropertyValue("--_gz-surface-canvas-light")).toBe(
      crimsonExpected?.light.canvas,
    );
    expect(document.documentElement.style.getPropertyValue("--_gz-surface-canvas-dark")).toBe(
      crimsonExpected?.dark.canvas,
    );
    expect(updates.at(-1)?.[0]).toEqual({ color: "primary", strength: "medium" });
    expect(updates.at(-1)?.[1]?.color).toBe("#be123c");

    resetPrimaryColor();
    expect(getSurfaceTint()).toEqual({ color: "primary", strength: "medium" });
    expectSurfaceTintVarsCleared();
    expect(updates.at(-1)).toEqual([{ color: "primary", strength: "medium" }, null]);

    const dispose = initTheme();
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: PRIMARY_COLOR_STORAGE_KEY,
        newValue: JSON.stringify({ light: "#15803d", dark: "#4ade80" }),
      }),
    );
    const sageExpected = resolveSurfaceTint({ color: "#15803d", strength: "medium" });
    expect(document.documentElement.style.getPropertyValue("--_gz-surface-canvas-light")).toBe(
      sageExpected?.light.canvas,
    );

    dispose();
    unsubscribe();
  });
});

describe("gz-theme-toggle", () => {
  let matchMediaController = createMatchMediaMock(false);

  beforeEach(() => {
    localStorage.clear();
    resetPrimaryColor();
    resetSurfaceTint();
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    matchMediaController = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => matchMediaController.mql),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders three accessible mode buttons, updates aria-pressed, and dispatches gz-theme-change", async () => {
    const el = document.createElement("gz-theme-toggle") as GzThemeToggle;
    document.body.append(el);
    await el.updateComplete;

    const buttons = Array.from(el.shadowRoot?.querySelectorAll("button") ?? []);
    expect(buttons).toHaveLength(3);
    expect(buttons.map((b) => b.dataset.mode)).toEqual(["light", "dark", "system"]);

    const systemBtn = buttons.find((b) => b.dataset.mode === "system");
    const darkBtn = buttons.find((b) => b.dataset.mode === "dark");
    const lightBtn = buttons.find((b) => b.dataset.mode === "light");
    expect(systemBtn?.getAttribute("aria-pressed")).toBe("true");
    expect(darkBtn?.getAttribute("aria-pressed")).toBe("false");
    expect(lightBtn?.getAttribute("aria-pressed")).toBe("false");

    const received: ThemeChangeDetail[] = [];
    document.body.addEventListener("gz-theme-change", (event) => {
      const custom = event as CustomEvent<ThemeChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      received.push(custom.detail);
    });

    darkBtn?.click();
    await el.updateComplete;

    expect(darkBtn?.getAttribute("aria-pressed")).toBe("true");
    expect(systemBtn?.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(received).toEqual([{ mode: "dark", resolved: "dark" }]);

    setTheme("light");
    await el.updateComplete;
    expect(lightBtn?.getAttribute("aria-pressed")).toBe("true");
    expect(darkBtn?.getAttribute("aria-pressed")).toBe("false");
  });

  it("exposes part='label' when showLabels is true and positions the sliding indicator directly without extra updates or warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-theme-toggle") as GzThemeToggle;
    el.showLabels = true;
    document.body.append(el);
    await el.updateComplete;

    const labels = Array.from(el.shadowRoot?.querySelectorAll('[part="label"]') ?? []);
    expect(labels.map((node) => node.textContent?.trim())).toEqual(["Light", "Dark", "System"]);

    const group = el.shadowRoot?.querySelector<HTMLDivElement>(".group");
    const indicator = el.shadowRoot?.querySelector<HTMLSpanElement>(".indicator");
    const buttons = Array.from(el.shadowRoot?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    expect(group).not.toBeNull();
    expect(indicator).not.toBeNull();
    expect(group?.dataset.hasIndicator).toBe("false");

    const makeRect = (left: number, width: number): DOMRect =>
      ({
        left,
        width,
        right: left + width,
        top: 0,
        bottom: 30,
        height: 30,
        x: left,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    vi.spyOn(group as HTMLDivElement, "getBoundingClientRect").mockReturnValue(makeRect(10, 240));
    vi.spyOn(buttons[0], "getBoundingClientRect").mockReturnValue(makeRect(14, 68));
    vi.spyOn(buttons[1], "getBoundingClientRect").mockReturnValue(makeRect(86, 66));
    vi.spyOn(buttons[2], "getBoundingClientRect").mockReturnValue(makeRect(156, 84));

    let renderCount = 0;
    const origRender = Object.getPrototypeOf(el).render as () => unknown;
    vi.spyOn(el as unknown as { render: () => unknown }, "render").mockImplementation(function (
      this: GzThemeToggle,
    ) {
      renderCount += 1;
      return origRender.call(this);
    });

    buttons[1].click();
    await el.updateComplete;

    expect(group?.dataset.hasIndicator).toBe("true");
    expect(indicator?.style.transform).toBe("translateX(76px)");
    expect(indicator?.style.width).toBe("66px");
    expect(el.isUpdatePending).toBe(false);
    expect(renderCount).toBe(1);
    expect(warnSpy).not.toHaveBeenCalled();

    buttons[0].click();
    await el.updateComplete;

    expect(group?.dataset.hasIndicator).toBe("true");
    expect(indicator?.style.transform).toBe("translateX(4px)");
    expect(indicator?.style.width).toBe("68px");
    expect(el.isUpdatePending).toBe(false);
    expect(renderCount).toBe(2);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("contains zero margin rules and uses concentric padding for the indicator track", async () => {
    const Ctor = customElements.get("gz-theme-toggle") as unknown as {
      styles: Array<{ cssText: string }>;
    };
    const combined = Ctor.styles.map((s) => s.cssText).join("\n");
    expect(combined).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(combined).toContain("--gz-theme-toggle-padding: calc(var(--gz-space-1) / 2)");
    expect(combined).toContain("--gz-theme-toggle-inner-radius");
    expect(combined).toContain("border-radius: var(--gz-theme-toggle-inner-radius)");
    expect(combined).toContain("padding: var(--gz-theme-toggle-padding)");
    expect(combined).toContain("top: var(--gz-theme-toggle-padding)");
    expect(combined).toContain("bottom: var(--gz-theme-toggle-padding)");
  });
});
