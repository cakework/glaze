export type Rgb = readonly [number, number, number];
export type Oklch = readonly [number, number, number];

export interface PrimaryShade {
  color: string;
  hover: string;
  fg: string;
  contrast: number;
}

export interface ResolvedPrimaryPalette {
  light: PrimaryShade;
  dark: PrimaryShade;
}

export type SurfaceTintStrength = "subtle" | "medium" | "strong";

export function isSurfaceTintStrength(value: unknown): value is SurfaceTintStrength {
  return value === "subtle" || value === "medium" || value === "strong";
}

export interface SurfaceTintShades {
  canvas: string;
  subtle: string;
  surface: string;
  elevated: string;
  hover: string;
  active: string;
  borderSubtle: string;
  borderDefault: string;
  borderStrong: string;
  borderControl: string;
  borderControlHover: string;
  contrast: number;
}

export interface ResolvedSurfaceTint {
  color: string;
  strength: SurfaceTintStrength;
  light: SurfaceTintShades;
  dark: SurfaceTintShades;
}

const WHITE_RGB: Rgb = [255, 255, 255];
const WHITE_HEX = "#ffffff";
const DARK_INK_RGB: Rgb = [17, 17, 19];
const DARK_INK_HEX = "#111113";
const LIGHT_INK_RGB: Rgb = [195, 196, 197];

const SURFACE_TINT_FACTORS: Record<SurfaceTintStrength, number> = {
  subtle: 1,
  medium: 1.75,
  strong: 2.5,
};

const SHORT_HEX_RE = /^#([0-9a-f]{3})$/i;
const FULL_HEX_RE = /^#([0-9a-f]{6})$/i;
const RGB_FUNC_RE = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i;

export function parseHexColor(input: string): Rgb | null {
  if (typeof input !== "string") {
    return null;
  }
  const trimmed = input.trim();

  const shortMatch = SHORT_HEX_RE.exec(trimmed);
  if (shortMatch) {
    const hex = shortMatch[1];
    return [
      Number.parseInt(hex[0] + hex[0], 16),
      Number.parseInt(hex[1] + hex[1], 16),
      Number.parseInt(hex[2] + hex[2], 16),
    ];
  }

  const fullMatch = FULL_HEX_RE.exec(trimmed);
  if (fullMatch) {
    const hex = fullMatch[1];
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ];
  }

  const rgbMatch = RGB_FUNC_RE.exec(trimmed);
  if (rgbMatch) {
    const r = Number.parseInt(rgbMatch[1], 10);
    const g = Number.parseInt(rgbMatch[2], 10);
    const b = Number.parseInt(rgbMatch[3], 10);
    if (r <= 255 && g <= 255 && b <= 255) {
      return [r, g, b];
    }
  }

  return null;
}

export function rgbToHex([r, g, b]: Rgb): string {
  const toByte = (value: number): string =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function srgbToLinear(channel: number): number {
  const s = Math.min(255, Math.max(0, channel)) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(linear: number): number {
  const clamped = Math.min(1, Math.max(0, linear));
  const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, s)) * 255);
}

export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickForegroundColor(bg: Rgb): { hex: string; contrast: number } {
  const whiteRatio = contrastRatio(bg, WHITE_RGB);
  const darkRatio = contrastRatio(bg, DARK_INK_RGB);
  if (whiteRatio >= darkRatio) {
    return {
      hex: WHITE_HEX,
      contrast: Math.round(whiteRatio * 100) / 100,
    };
  }
  return {
    hex: DARK_INK_HEX,
    contrast: Math.round(darkRatio * 100) / 100,
  };
}

export function rgbToOklch([r, g, b]: Rgb): Oklch {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const lCbrt = Math.cbrt(l);
  const mCbrt = Math.cbrt(m);
  const sCbrt = Math.cbrt(s);

  const L = 0.2104542553 * lCbrt + 0.793617785 * mCbrt - 0.0040720468 * sCbrt;
  const a = 1.9779984951 * lCbrt - 2.428592205 * mCbrt + 0.4505937099 * sCbrt;
  const bLab = 0.0259040371 * lCbrt + 0.7827717662 * mCbrt - 0.808675766 * sCbrt;

  const C = Math.hypot(a, bLab);
  const h = C < 1e-7 ? 0 : Math.atan2(bLab, a);
  return [L, C, h];
}

function oklchToLinearRgb(L: number, C: number, h: number): Rgb {
  const a = C * Math.cos(h);
  const bLab = C * Math.sin(h);

  const lCbrt = L + 0.3963377774 * a + 0.2158037573 * bLab;
  const mCbrt = L - 0.1055613458 * a - 0.0638541728 * bLab;
  const sCbrt = L - 0.0894841775 * a - 1.291485548 * bLab;

  const l = lCbrt * lCbrt * lCbrt;
  const m = mCbrt * mCbrt * mCbrt;
  const s = sCbrt * sCbrt * sCbrt;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function isInLinearSrgbGamut([r, g, b]: Rgb): boolean {
  const epsilon = 1e-6;
  return (
    r >= -epsilon &&
    r <= 1 + epsilon &&
    g >= -epsilon &&
    g <= 1 + epsilon &&
    b >= -epsilon &&
    b <= 1 + epsilon
  );
}

export function oklchToRgbGamutMapped(L: number, C: number, h: number): Rgb {
  const clampedL = Math.min(1, Math.max(0, L));
  const clampedC = Math.max(0, C);

  const direct = oklchToLinearRgb(clampedL, clampedC, h);
  if (isInLinearSrgbGamut(direct)) {
    return [linearToSrgb(direct[0]), linearToSrgb(direct[1]), linearToSrgb(direct[2])];
  }

  let low = 0;
  let high = clampedC;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (isInLinearSrgbGamut(oklchToLinearRgb(clampedL, mid, h))) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const mapped = oklchToLinearRgb(clampedL, low, h);
  return [linearToSrgb(mapped[0]), linearToSrgb(mapped[1]), linearToSrgb(mapped[2])];
}

export function deriveHoverColor(rgb: Rgb, mode: "light" | "dark"): Rgb {
  const [L, C, h] = rgbToOklch(rgb);
  const nextL =
    mode === "light"
      ? L < 0.28
        ? Math.min(0.96, L + 0.08)
        : Math.max(0.12, L - 0.07)
      : L > 0.85
        ? Math.max(0.15, L - 0.07)
        : Math.min(0.95, L + 0.07);
  return oklchToRgbGamutMapped(nextL, C, h);
}

export function adaptForDarkMode(lightRgb: Rgb): Rgb {
  const [L, C, h] = rgbToOklch(lightRgb);
  if (L >= 0.62) {
    return lightRgb;
  }
  const liftedL = Math.min(0.74, Math.max(0.64, L + 0.16));
  return oklchToRgbGamutMapped(liftedL, C, h);
}

function buildShade(rgb: Rgb, mode: "light" | "dark"): PrimaryShade {
  const hoverRgb = deriveHoverColor(rgb, mode);
  const fg = pickForegroundColor(rgb);
  return {
    color: rgbToHex(rgb),
    hover: rgbToHex(hoverRgb),
    fg: fg.hex,
    contrast: fg.contrast,
  };
}

export function resolvePrimaryPalette(
  input: string | { light: string; dark?: string },
): ResolvedPrimaryPalette | null {
  const lightInput = typeof input === "string" ? input : input?.light;
  const darkInput = typeof input === "string" ? undefined : input?.dark;

  if (typeof lightInput !== "string") {
    return null;
  }

  const lightRgb = parseHexColor(lightInput);
  if (!lightRgb) {
    return null;
  }

  let darkRgb: Rgb;
  if (darkInput !== undefined) {
    const parsedDark = parseHexColor(darkInput);
    if (!parsedDark) {
      return null;
    }
    darkRgb = parsedDark;
  } else {
    darkRgb = adaptForDarkMode(lightRgb);
  }

  return {
    light: buildShade(lightRgb, "light"),
    dark: buildShade(darkRgb, "dark"),
  };
}

function formatRgba([r, g, b]: Rgb, alpha: number): string {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveSurfaceTint(
  input: string | { color: string; strength?: SurfaceTintStrength },
): ResolvedSurfaceTint | null {
  const colorInput = typeof input === "string" ? input : input?.color;
  const strengthInput = typeof input === "string" ? undefined : input?.strength;

  if (typeof colorInput !== "string") {
    return null;
  }

  let strength: SurfaceTintStrength;
  if (strengthInput === undefined) {
    strength = "subtle";
  } else if (isSurfaceTintStrength(strengthInput)) {
    strength = strengthInput;
  } else {
    return null;
  }

  const rgb = parseHexColor(colorInput);
  if (!rgb) {
    return null;
  }

  const [, sourceC, h] = rgbToOklch(rgb);
  const chromaScale = sourceC <= 0.01 ? 0 : Math.min(1, (sourceC - 0.01) / 0.05);
  const f = SURFACE_TINT_FACTORS[strength];
  const scaled = f * chromaScale;

  const lightCanvasRgb = oklchToRgbGamutMapped(1 - 0.008 * scaled, 0.006 * scaled, h);
  const lightSubtleRgb = oklchToRgbGamutMapped(0.978 - 0.004 * scaled, 0.01 * scaled, h);
  const lightSurfaceRgb = oklchToRgbGamutMapped(0.955 - 0.005 * scaled, 0.015 * scaled, h);
  const lightElevatedRgb = oklchToRgbGamutMapped(1 - 0.003 * scaled, 0.003 * scaled, h);
  const lightBorderInk = oklchToRgbGamutMapped(0.22, 0.03 * scaled, h);
  const lightBorderControlRgb = oklchToRgbGamutMapped(0.585, 0.028 * scaled, h);
  const lightBorderControlHoverRgb = oklchToRgbGamutMapped(0.44, 0.034 * scaled, h);

  const darkCanvasRgb = oklchToRgbGamutMapped(0.162 + 0.004 * scaled, 0.011 * scaled, h);
  const darkSubtleRgb = oklchToRgbGamutMapped(0.195 + 0.004 * scaled, 0.014 * scaled, h);
  const darkSurfaceRgb = oklchToRgbGamutMapped(0.218 + 0.004 * scaled, 0.017 * scaled, h);
  const darkElevatedRgb = oklchToRgbGamutMapped(0.247 + 0.004 * scaled, 0.02 * scaled, h);
  const darkBorderInk = oklchToRgbGamutMapped(0.88, 0.03 * scaled, h);
  const darkBorderControlRgb = oklchToRgbGamutMapped(0.575, 0.032 * scaled, h);
  const darkBorderControlHoverRgb = oklchToRgbGamutMapped(0.71, 0.034 * scaled, h);

  return {
    color: rgbToHex(rgb),
    strength,
    light: {
      canvas: rgbToHex(lightCanvasRgb),
      subtle: rgbToHex(lightSubtleRgb),
      surface: rgbToHex(lightSurfaceRgb),
      elevated: rgbToHex(lightElevatedRgb),
      hover: formatRgba(lightBorderInk, 0.05),
      active: formatRgba(lightBorderInk, 0.09),
      borderSubtle: formatRgba(lightBorderInk, 0.09),
      borderDefault: formatRgba(lightBorderInk, 0.15),
      borderStrong: formatRgba(lightBorderInk, 0.26),
      borderControl: rgbToHex(lightBorderControlRgb),
      borderControlHover: rgbToHex(lightBorderControlHoverRgb),
      contrast: Math.round(contrastRatio(DARK_INK_RGB, lightCanvasRgb) * 100) / 100,
    },
    dark: {
      canvas: rgbToHex(darkCanvasRgb),
      subtle: rgbToHex(darkSubtleRgb),
      surface: rgbToHex(darkSurfaceRgb),
      elevated: rgbToHex(darkElevatedRgb),
      hover: formatRgba(darkBorderInk, 0.06),
      active: formatRgba(darkBorderInk, 0.1),
      borderSubtle: formatRgba(darkBorderInk, 0.09),
      borderDefault: formatRgba(darkBorderInk, 0.15),
      borderStrong: formatRgba(darkBorderInk, 0.26),
      borderControl: rgbToHex(darkBorderControlRgb),
      borderControlHover: rgbToHex(darkBorderControlHoverRgb),
      contrast: Math.round(contrastRatio(LIGHT_INK_RGB, darkCanvasRgb) * 100) / 100,
    },
  };
}
