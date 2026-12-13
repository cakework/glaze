import { describe, expect, it } from "vitest";
import { type IconName, icons } from "../src/icons/icons.js";
import { reducedMotionStyles, sharedStyles } from "../src/styles/shared.js";

interface NodeFs {
  readFileSync(path: string, encoding: "utf8"): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

const fsSpecifier = "node:fs";
const pathSpecifier = "node:path";
const { readFileSync } = (await import(/* @vite-ignore */ fsSpecifier)) as NodeFs;
const { resolve } = (await import(/* @vite-ignore */ pathSpecifier)) as NodePath;

const testDir = (import.meta as { dirname?: string }).dirname ?? "tests";
const tokensCss = readFileSync(resolve(testDir, "../src/styles/tokens.css"), "utf8");
const fontsCss = readFileSync(resolve(testDir, "../src/styles/fonts.css"), "utf8");
const baseCss = readFileSync(resolve(testDir, "../src/styles/base.css"), "utf8");

type Rgb = readonly [number, number, number];

function parseHex(hex: string): Rgb {
  const clean = hex.trim().replace(/^#/, "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function parseRgba(value: string): readonly [number, number, number, number] {
  const match = value.match(/rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/i);
  if (!match) {
    throw new Error(`Unable to parse rgba value: ${value}`);
  }
  return [
    Number.parseFloat(match[1]),
    Number.parseFloat(match[2]),
    Number.parseFloat(match[3]),
    Number.parseFloat(match[4]),
  ];
}

function compositeOver(fg: string, bg: Rgb): Rgb {
  const trimmed = fg.trim();
  if (trimmed.startsWith("#")) {
    return parseHex(trimmed);
  }
  const [r, g, b, alpha] = parseRgba(trimmed);
  return [
    r * alpha + bg[0] * (1 - alpha),
    g * alpha + bg[1] * (1 - alpha),
    b * alpha + bg[2] * (1 - alpha),
  ];
}

function relativeLuminance([r, g, b]: Rgb): number {
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractBlock(css: string, marker: string): string {
  const start = css.indexOf(marker);
  if (start === -1) {
    throw new Error(`Block not found for marker: ${marker}`);
  }
  const braceStart = css.indexOf("{", start);
  let depth = 0;
  for (let i = braceStart; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}") depth--;
    if (depth === 0) {
      return css.slice(braceStart + 1, i);
    }
  }
  throw new Error(`Unclosed block for marker: ${marker}`);
}

function normalizeCssValue(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+,/g, ",");
}

function parseCustomProps(block: string): Record<string, string> {
  const props: Record<string, string> = {};
  const regex = /(--gz-[a-z0-9_-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null = regex.exec(block);
  while (match !== null) {
    props[match[1]] = normalizeCssValue(match[2]);
    match = regex.exec(block);
  }
  return props;
}

function splitLightDark(value: string): [string, string] {
  const normalized = normalizeCssValue(value);
  if (!normalized.toLowerCase().startsWith("light-dark(") || !normalized.endsWith(")")) {
    throw new Error(`Expected light-dark(...) value, got: ${value}`);
  }
  const inner = normalized.slice("light-dark(".length, -1);
  let depth = 0;
  let splitIndex = -1;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "(") {
      depth++;
    } else if (ch === ")") {
      depth--;
    } else if (ch === "," && depth === 0) {
      if (splitIndex !== -1) {
        throw new Error(`Multiple top-level commas in light-dark(): ${value}`);
      }
      splitIndex = i;
    }
  }
  if (depth !== 0 || splitIndex === -1) {
    throw new Error(`Malformed light-dark() value: ${value}`);
  }
  return [inner.slice(0, splitIndex).trim(), inner.slice(splitIndex + 1).trim()];
}

function parseColorThemeMaps(block: string): {
  light: Record<string, string>;
  dark: Record<string, string>;
  raw: Record<string, string>;
} {
  const raw = parseCustomProps(block);
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [token, value] of Object.entries(raw)) {
    if (value.toLowerCase().startsWith("light-dark(")) {
      const [lightValue, darkValue] = splitLightDark(value);
      light[token] = lightValue;
      dark[token] = darkValue;
    } else {
      light[token] = value;
      dark[token] = value;
    }
  }
  return { light, dark, raw };
}

function extractSurfaceFallback(value: string | undefined): string | undefined {
  if (!value) {
    return value;
  }
  let current = value.trim();
  const varPrefix = /^var\(\s*--_gz-[a-z0-9_-]+\s*,\s*([\s\S]+)\s*\)$/i;
  while (true) {
    const match = varPrefix.exec(current);
    if (!match) {
      return current;
    }
    current = match[1].trim();
  }
}

const COLOR_THEME_SELECTOR = ':root,\n[data-theme="light"],\n[data-theme="dark"] {';

const NON_COLOR_THEME_TOKENS = [
  "--gz-shadow-xs",
  "--gz-shadow-sm",
  "--gz-shadow-md",
  "--gz-shadow-inset",
  "--gz-shadow-solid",
  "--gz-shadow-solid-active",
  "--gz-glaze-sheen",
] as const;

const EXPECTED_LIGHT: Record<string, string> = {
  "--gz-bg-canvas": "#FFFFFF",
  "--gz-bg-subtle": "#F6F6F7",
  "--gz-bg-surface": "#ECEDEF",
  "--gz-bg-elevated": "#FFFFFF",
  "--gz-bg-hover": "rgba(12, 14, 17, 0.045)",
  "--gz-bg-active": "rgba(12, 14, 17, 0.08)",
  "--gz-shadow-color": "color-mix(in oklab, var(--gz-bg-surface) 18%, #0C0E11)",
  "--gz-scrim": "rgba(12, 14, 17, 0.44)",
  "--gz-fg-emphasis": "#0C0E11",
  "--gz-fg-primary": "#1E2124",
  "--gz-fg-secondary": "#525457",
  "--gz-fg-muted": "#65686B",
  "--gz-border-subtle": "rgba(12, 14, 17, 0.08)",
  "--gz-border-default": "rgba(12, 14, 17, 0.14)",
  "--gz-border-strong": "rgba(12, 14, 17, 0.24)",
  "--gz-border-control": "#77797C",
  "--gz-border-control-hover": "#525457",
  "--gz-ink-solid": "#13161A",
  "--gz-ink-solid-hover": "#26292E",
  "--gz-ink-solid-fg": "#FFFFFF",
  "--gz-shadow-xs":
    "inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 1px 2px color-mix(in oklab, var(--gz-shadow-color) 5%, transparent)",
  "--gz-shadow-sm":
    "inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 0 0 1px color-mix(in oklab, var(--gz-shadow-color) 7%, transparent), 0 1px 2px -0.5px color-mix(in oklab, var(--gz-shadow-color) 6%, transparent), 0 3px 6px -1px color-mix(in oklab, var(--gz-shadow-color) 4%, transparent)",
  "--gz-shadow-md":
    "inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 0 0 1px color-mix(in oklab, var(--gz-shadow-color) 7.5%, transparent), 0 4px 8px -2px color-mix(in oklab, var(--gz-shadow-color) 7%, transparent), 0 12px 24px -4px color-mix(in oklab, var(--gz-shadow-color) 10%, transparent), 0 24px 48px -12px color-mix(in oklab, var(--gz-shadow-color) 7%, transparent)",
  "--gz-shadow-inset":
    "inset 0 1px 1.5px color-mix(in oklab, var(--gz-shadow-color) 4.5%, transparent)",
  "--gz-shadow-solid":
    "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 1px 2px color-mix(in oklab, var(--gz-shadow-color) 10%, transparent)",
  "--gz-shadow-solid-active": "inset 0 1px 1.5px rgba(0, 0, 0, 0.14)",
  "--gz-glaze-sheen":
    "linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0) 100%)",
  "--gz-success-fg": "#146C43",
  "--gz-success-bg": "#ECF8F2",
  "--gz-success-border": "rgba(20, 108, 67, 0.2)",
  "--gz-warning-fg": "#8A5300",
  "--gz-warning-bg": "#FEF7E6",
  "--gz-warning-border": "rgba(138, 83, 0, 0.2)",
  "--gz-danger-fg": "#B4232C",
  "--gz-danger-bg": "#FDF0F1",
  "--gz-danger-border": "rgba(180, 35, 44, 0.22)",
  "--gz-danger-solid": "#C92A34",
  "--gz-danger-solid-hover": "#AD2029",
  "--gz-danger-solid-fg": "#FFFFFF",
};

const EXPECTED_DARK: Record<string, string> = {
  "--gz-bg-canvas": "#0B0E12",
  "--gz-bg-subtle": "#131519",
  "--gz-bg-surface": "#181A1E",
  "--gz-bg-elevated": "#1F2124",
  "--gz-bg-hover": "rgba(220, 228, 242, 0.055)",
  "--gz-bg-active": "rgba(220, 228, 242, 0.09)",
  "--gz-shadow-color": "#000000",
  "--gz-scrim": "rgba(5, 7, 10, 0.62)",
  "--gz-fg-emphasis": "#E6E6E7",
  "--gz-fg-primary": "#C3C4C5",
  "--gz-fg-secondary": "#A2A4A5",
  "--gz-fg-muted": "#8B8C8F",
  "--gz-border-subtle": "rgba(220, 228, 242, 0.085)",
  "--gz-border-default": "rgba(220, 228, 242, 0.145)",
  "--gz-border-strong": "rgba(220, 228, 242, 0.24)",
  "--gz-border-control": "#717376",
  "--gz-border-control-hover": "#A2A4A5",
  "--gz-ink-solid": "#E6E6E7",
  "--gz-ink-solid-hover": "#FFFFFF",
  "--gz-ink-solid-fg": "#0B0E12",
  "--gz-shadow-xs": "inset 0 1px 0 rgba(255, 255, 255, 0.045), 0 1px 2px rgba(0, 0, 0, 0.34)",
  "--gz-shadow-sm":
    "inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 0 0 1px rgba(255, 255, 255, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.44), 0 4px 10px -2px rgba(0, 0, 0, 0.32)",
  "--gz-shadow-md":
    "inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.09), 0 8px 18px -4px rgba(0, 0, 0, 0.52), 0 20px 40px -10px rgba(0, 0, 0, 0.58)",
  "--gz-shadow-inset": "inset 0 1px 2px rgba(0, 0, 0, 0.28)",
  "--gz-shadow-solid": "inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 2px rgba(0, 0, 0, 0.34)",
  "--gz-shadow-solid-active": "inset 0 1px 1.5px rgba(0, 0, 0, 0.24)",
  "--gz-glaze-sheen":
    "linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 100%)",
  "--gz-success-fg": "#40D19B",
  "--gz-success-bg": "rgba(0, 157, 140, 0.14)",
  "--gz-success-border": "rgba(64, 209, 155, 0.24)",
  "--gz-warning-fg": "#F4B85B",
  "--gz-warning-bg": "rgba(172, 143, 56, 0.14)",
  "--gz-warning-border": "rgba(244, 184, 91, 0.24)",
  "--gz-danger-fg": "#F97A8A",
  "--gz-danger-bg": "rgba(191, 84, 73, 0.15)",
  "--gz-danger-border": "rgba(249, 122, 138, 0.26)",
  "--gz-danger-solid": "#D93843",
  "--gz-danger-solid-hover": "#E64B55",
  "--gz-danger-solid-fg": "#FFFFFF",
};

const EXPECTED_LIGHT_ACCENT_TOKENS: Record<string, string> = {
  "--gz-accent": "var(--_gz-p-light, var(--gz-ink-solid))",
  "--gz-accent-hover":
    "var(--gz-primary-hover-light, var(--gz-primary-hover, var(--_gz-p-light-hover, var(--gz-ink-solid-hover))))",
  "--gz-accent-fg": "var(--gz-primary-fg-light, var(--gz-primary-fg, var(--gz-ink-solid-fg)))",
  "--gz-accent-bg": "color-mix(in oklab, var(--gz-accent) 7%, var(--gz-bg-canvas))",
  "--gz-accent-border": "color-mix(in oklab, var(--gz-accent) 22%, transparent)",
  "--gz-accent-text": "color-mix(in oklab, var(--gz-accent) 82%, #000000)",
  "--gz-focus-ring": "color-mix(in oklab, var(--gz-accent) 28%, transparent)",
  "--gz-danger-focus-ring": "color-mix(in oklab, var(--gz-danger-fg) 28%, transparent)",
  "--gz-selection-bg": "color-mix(in oklab, var(--gz-accent) 14%, transparent)",
};

const EXPECTED_DARK_ACCENT_TOKENS: Record<string, string> = {
  "--gz-accent": "var(--_gz-p-dark, var(--gz-ink-solid))",
  "--gz-accent-hover":
    "var(--gz-primary-hover-dark, var(--gz-primary-hover, var(--_gz-p-dark-hover, var(--gz-ink-solid-hover))))",
  "--gz-accent-fg": "var(--gz-primary-fg-dark, var(--gz-primary-fg, var(--gz-ink-solid-fg)))",
  "--gz-accent-bg": "color-mix(in oklab, var(--gz-accent) 13%, var(--gz-bg-canvas))",
  "--gz-accent-border": "color-mix(in oklab, var(--gz-accent) 28%, transparent)",
  "--gz-accent-text": "color-mix(in oklab, var(--gz-accent) 88%, #ffffff)",
  "--gz-focus-ring": "color-mix(in oklab, var(--gz-accent) 28%, transparent)",
  "--gz-danger-focus-ring": "color-mix(in oklab, var(--gz-danger-fg) 28%, transparent)",
  "--gz-selection-bg": "color-mix(in oklab, var(--gz-accent) 14%, transparent)",
};

const EXPECTED_SCALE_TOKENS: Record<string, string> = {
  "--gz-heading-weight": "560",
  "--gz-text-xs": "0.8125rem",
  "--gz-text-sm": "0.875rem",
  "--gz-text-base": "1rem",
  "--gz-text-lg": "1.125rem",
  "--gz-text-xl": "1.375rem",
  "--gz-text-2xl": "1.75rem",
  "--gz-text-3xl": "2.125rem",
  "--gz-text-4xl": "2.75rem",
  "--gz-control-sm": "1.875rem",
  "--gz-control-md": "2.25rem",
  "--gz-control-lg": "2.625rem",
  "--gz-space-1": "0.25rem",
  "--gz-space-1_5": "0.375rem",
  "--gz-space-2": "0.5rem",
  "--gz-space-2_5": "0.625rem",
  "--gz-space-3": "0.75rem",
  "--gz-space-4": "1rem",
  "--gz-space-5": "1.25rem",
  "--gz-space-6": "1.5rem",
  "--gz-space-8": "2rem",
  "--gz-space-10": "2.5rem",
  "--gz-space-12": "3rem",
  "--gz-space-16": "4rem",
  "--gz-space-20": "5rem",
  "--gz-space-24": "6rem",
  "--gz-space-32": "8rem",
  "--gz-gutter": "clamp(1.25rem, 3vw, 2.5rem)",
  "--gz-container-gap": "clamp(1.25rem, 2.5vw, 2rem)",
  "--gz-section-gap": "clamp(3.5rem, 6vw, 6rem)",
  "--gz-radius-sm": "4px",
  "--gz-radius-md": "7px",
  "--gz-radius-lg": "12px",
  "--gz-radius-full": "9999px",
  "--gz-duration-press": "100ms",
  "--gz-duration-fast": "160ms",
  "--gz-duration-base": "240ms",
  "--gz-duration-slow": "320ms",
  "--gz-ease-out": "cubic-bezier(0.16, 1, 0.3, 1)",
  "--gz-ease-in": "cubic-bezier(0.55, 0, 1, 0.45)",
  "--gz-ease-in-out": "cubic-bezier(0.4, 0, 0.2, 1)",
  "--gz-ease-spring": "cubic-bezier(0.22, 1.15, 0.36, 1)",
};

describe("design tokens (tokens.css)", () => {
  const css = tokensCss;

  it("defines exact Light defaults, typography, spacing, radii, and motion tokens across :root and the single light-dark() color block", () => {
    const rootBlock = extractBlock(css, ":root {");
    const rootProps = parseCustomProps(rootBlock);
    const colorBlock = extractBlock(css, COLOR_THEME_SELECTOR);
    const colorMaps = parseColorThemeMaps(colorBlock);
    const resolvedLight = { ...colorMaps.light, ...rootProps };

    expect(rootBlock).toContain("color-scheme: light dark;");
    for (const [token, value] of Object.entries(EXPECTED_LIGHT)) {
      expect(extractSurfaceFallback(resolvedLight[token])?.toLowerCase(), token).toBe(
        value.toLowerCase(),
      );
    }
    for (const [token, value] of Object.entries(EXPECTED_SCALE_TOKENS)) {
      expect(rootProps[token]?.toLowerCase(), token).toBe(value.toLowerCase());
    }
    expect(rootProps["--gz-font-sans"]).toContain('"Geist Variable"');
    expect(rootProps["--gz-font-display"]).toBe("var(--gz-font-sans)");
    expect(rootProps["--gz-font-mono"]).toContain('"Geist Mono Variable"');
  });

  it("defines themeable corner presets without a redundant sans typography preset", () => {
    const sharpProps = parseCustomProps(extractBlock(css, '[data-corners="sharp"] {'));
    expect(sharpProps).toEqual({
      "--gz-radius-sm": "1px",
      "--gz-radius-md": "2px",
      "--gz-radius-lg": "3px",
    });

    const softProps = parseCustomProps(extractBlock(css, '[data-corners="soft"] {'));
    expect(softProps).toEqual({
      "--gz-radius-sm": "6px",
      "--gz-radius-md": "10px",
      "--gz-radius-lg": "16px",
    });

    expect(css).not.toContain('[data-typography="sans"]');
  });

  it("defines Dark non-color tokens in @media (prefers-color-scheme: dark) and explicit [data-theme] subtree blocks without duplicating color tokens", () => {
    const colorBlock = extractBlock(css, COLOR_THEME_SELECTOR);
    const colorMaps = parseColorThemeMaps(colorBlock);
    const sortedNonColorTokens = [...NON_COLOR_THEME_TOKENS].sort();

    expect(css).toContain("@media (prefers-color-scheme: dark)");
    const mediaBlock = extractBlock(css, "@media (prefers-color-scheme: dark)");
    expect(mediaBlock).toContain(':root:not([data-theme="light"])');
    const mediaProps = parseCustomProps(mediaBlock);
    expect(Object.keys(mediaProps).sort()).toEqual(sortedNonColorTokens);
    const resolvedMediaDark = { ...colorMaps.dark, ...mediaProps };
    for (const [token, value] of Object.entries(EXPECTED_DARK)) {
      expect(
        extractSurfaceFallback(resolvedMediaDark[token])?.toLowerCase(),
        `media ${token}`,
      ).toBe(value.toLowerCase());
    }

    const lightBlock = extractBlock(css, '[data-theme="light"] {');
    expect(lightBlock).toContain("color-scheme: light;");
    const lightProps = parseCustomProps(lightBlock);
    expect(Object.keys(lightProps).sort()).toEqual(sortedNonColorTokens);
    const resolvedLightSubtree = { ...colorMaps.light, ...lightProps };
    for (const [token, value] of Object.entries(EXPECTED_LIGHT)) {
      expect(
        extractSurfaceFallback(resolvedLightSubtree[token])?.toLowerCase(),
        `light subtree ${token}`,
      ).toBe(value.toLowerCase());
    }

    const darkBlock = extractBlock(css, '[data-theme="dark"] {');
    expect(darkBlock).toContain("color-scheme: dark;");
    const darkProps = parseCustomProps(darkBlock);
    expect(Object.keys(darkProps).sort()).toEqual(sortedNonColorTokens);
    const resolvedDarkSubtree = { ...colorMaps.dark, ...darkProps };
    for (const [token, value] of Object.entries(EXPECTED_DARK)) {
      expect(
        extractSurfaceFallback(resolvedDarkSubtree[token])?.toLowerCase(),
        `dark subtree ${token}`,
      ).toBe(value.toLowerCase());
    }
  });

  it("defines all color tokens once in a single :root, [data-theme] light-dark() block", () => {
    expect(css).not.toContain("@supports (color: light-dark(white, black))");
    const colorBlock = extractBlock(css, COLOR_THEME_SELECTOR);
    expect(colorBlock).toContain("--gz-bg-canvas: light-dark(");
    expect(colorBlock).toContain("--gz-bg-hover: light-dark(");
    expect(colorBlock).toContain("--gz-bg-active: light-dark(");
    expect(colorBlock).toContain("--gz-fg-emphasis: light-dark(");
    expect(colorBlock).toContain("--gz-fg-primary: light-dark(");
    expect(colorBlock).toContain("--gz-border-control: light-dark(");
    expect(colorBlock).toContain("--gz-border-control-hover: light-dark(");
    expect(colorBlock).toContain("--gz-accent: light-dark(");
    expect(colorBlock).toContain("--gz-accent-hover: light-dark(");
    expect(colorBlock).toContain("--gz-accent-fg: light-dark(");
    expect(colorBlock).toContain("--gz-accent-bg: light-dark(");
    expect(colorBlock).toContain("--gz-accent-border: light-dark(");
    expect(colorBlock).toContain("--gz-accent-text: light-dark(");
    expect(colorBlock).toContain("caret-color: var(--gz-accent);");
    expect(colorBlock).toContain("scrollbar-color: var(--gz-border-strong) transparent;");
  });

  it("wires local accent tokens and surface tint fallback chains in the single light-dark() color block", () => {
    const colorBlock = extractBlock(css, COLOR_THEME_SELECTOR);
    const colorMaps = parseColorThemeMaps(colorBlock);

    expect(colorBlock).toContain("var(--gz-surface-tint-strength, 1)");
    expect(colorBlock).toContain("var(--gz-surface-tint-light, var(--gz-surface-tint))");
    expect(colorBlock).toContain("var(--gz-surface-tint-dark, var(--gz-surface-tint))");

    for (const [mode, props, expectedAccent] of [
      ["light", colorMaps.light, EXPECTED_LIGHT_ACCENT_TOKENS],
      ["dark", colorMaps.dark, EXPECTED_DARK_ACCENT_TOKENS],
    ] as const) {
      expect(props["--gz-bg-canvas"], `${mode} --gz-bg-canvas chain`).toContain(
        `--_gz-surface-canvas-${mode}`,
      );
      expect(props["--gz-bg-subtle"], `${mode} --gz-bg-subtle chain`).toContain(
        `--_gz-surface-subtle-${mode}`,
      );
      expect(props["--gz-bg-surface"], `${mode} --gz-bg-surface chain`).toContain(
        `--_gz-surface-surface-${mode}`,
      );
      expect(props["--gz-bg-elevated"], `${mode} --gz-bg-elevated chain`).toContain(
        `--_gz-surface-elevated-${mode}`,
      );
      expect(props["--gz-bg-hover"], `${mode} --gz-bg-hover chain`).toContain(
        `--_gz-surface-hover-${mode}`,
      );
      expect(props["--gz-bg-hover"], `${mode} --gz-bg-hover tint`).toContain(
        `--_gz-bg-hover-tint-${mode}`,
      );
      expect(props["--gz-bg-active"], `${mode} --gz-bg-active chain`).toContain(
        `--_gz-surface-active-${mode}`,
      );
      expect(props["--gz-bg-active"], `${mode} --gz-bg-active tint`).toContain(
        `--_gz-bg-active-tint-${mode}`,
      );
      expect(props["--gz-border-subtle"], `${mode} --gz-border-subtle chain`).toContain(
        `--_gz-surface-border-subtle-${mode}`,
      );
      expect(props["--gz-border-default"], `${mode} --gz-border-default chain`).toContain(
        `--_gz-surface-border-default-${mode}`,
      );
      expect(props["--gz-border-strong"], `${mode} --gz-border-strong chain`).toContain(
        `--_gz-surface-border-strong-${mode}`,
      );
      expect(props["--gz-border-control"], `${mode} --gz-border-control chain`).toContain(
        `--_gz-surface-border-control-${mode}`,
      );
      expect(props["--gz-border-control"], `${mode} --gz-border-control tint`).toContain(
        `--_gz-border-control-tint-${mode}`,
      );
      expect(
        props["--gz-border-control-hover"],
        `${mode} --gz-border-control-hover chain`,
      ).toContain(`--_gz-surface-border-control-hover-${mode}`);
      expect(
        props["--gz-border-control-hover"],
        `${mode} --gz-border-control-hover tint`,
      ).toContain(`--_gz-border-control-hover-tint-${mode}`);
      for (const [token, value] of Object.entries(expectedAccent)) {
        expect(props[token]?.toLowerCase(), `${mode} ${token}`).toBe(value.toLowerCase());
      }
    }

    expect(colorBlock).toContain("in oklab,");
    expect(colorBlock).not.toContain("in oklch,");
    expect(colorBlock).not.toContain("in srgb,");
    expect(colorMaps.raw["--gz-bg-hover"]?.toLowerCase()).toBe(
      "light-dark(var(--_gz-surface-hover-light, var(--_gz-bg-hover-tint-light, rgba(12, 14, 17, 0.045))), var(--_gz-surface-hover-dark, var(--_gz-bg-hover-tint-dark, rgba(220, 228, 242, 0.055))))",
    );
    expect(colorMaps.raw["--gz-bg-active"]?.toLowerCase()).toBe(
      "light-dark(var(--_gz-surface-active-light, var(--_gz-bg-active-tint-light, rgba(12, 14, 17, 0.08))), var(--_gz-surface-active-dark, var(--_gz-bg-active-tint-dark, rgba(220, 228, 242, 0.09))))",
    );
    expect(colorMaps.raw["--gz-border-control"]?.toLowerCase()).toBe(
      "light-dark(var(--_gz-surface-border-control-light, var(--_gz-border-control-tint-light, #77797c)), var(--_gz-surface-border-control-dark, var(--_gz-border-control-tint-dark, #717376)))",
    );
    expect(colorMaps.raw["--gz-border-control-hover"]?.toLowerCase()).toBe(
      "light-dark(var(--_gz-surface-border-control-hover-light, var(--_gz-border-control-hover-tint-light, #525457)), var(--_gz-surface-border-control-hover-dark, var(--_gz-border-control-hover-tint-dark, #a2a4a5)))",
    );
    expect(colorMaps.raw["--gz-accent-bg"]?.toLowerCase()).toBe(
      "light-dark(color-mix(in oklab, var(--gz-accent) 7%, var(--gz-bg-canvas)), color-mix(in oklab, var(--gz-accent) 13%, var(--gz-bg-canvas)))",
    );
    expect(colorMaps.raw["--gz-accent-border"]?.toLowerCase()).toBe(
      "light-dark(color-mix(in oklab, var(--gz-accent) 22%, transparent), color-mix(in oklab, var(--gz-accent) 28%, transparent))",
    );
    expect(colorMaps.raw["--gz-accent-text"]?.toLowerCase()).toBe(
      "light-dark(color-mix(in oklab, var(--gz-accent) 82%, #000000), color-mix(in oklab, var(--gz-accent) 88%, #ffffff))",
    );
  });

  it("defines browser surface rules and fail-open :not(:defined) FOUC guard", () => {
    expect(css).toContain("::selection");
    expect(css).toContain("caret-color: var(--gz-accent);");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("scrollbar-color:");
    expect(css).toContain("@supports not (scrollbar-color: auto)");
    expect(css).toContain("text-underline-offset: 0.16em;");
    expect(css).toContain(":not(:defined)");
    expect(css).toContain("gz-button");
    expect(css).toContain("gz-theme-toggle");
  });

  it("contains zero margin declarations", () => {
    expect(css).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
  });

  it("wires all six primary interactive components to --gz-accent with zero margin declarations", () => {
    const primaryComponentFiles = [
      { path: "../src/components/button/gz-button.ts", usesHoverAndFg: true },
      { path: "../src/components/checkbox/gz-checkbox.ts", usesHoverAndFg: true },
      { path: "../src/components/radio/gz-radio.ts", usesHoverAndFg: true },
      { path: "../src/components/switch/gz-switch.ts", usesHoverAndFg: true },
      { path: "../src/components/progress/gz-progress.ts", usesHoverAndFg: false },
      { path: "../src/components/pagination/gz-pagination.ts", usesHoverAndFg: true },
    ] as const;

    for (const component of primaryComponentFiles) {
      const source = readFileSync(resolve(testDir, component.path), "utf8");
      expect(source, `${component.path} margin check`).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
      expect(source, `${component.path} --gz-accent`).toContain("var(--gz-accent)");
      expect(source, `${component.path} no raw --gz-ink-solid`).not.toContain(
        "var(--gz-ink-solid)",
      );
      if (component.usesHoverAndFg) {
        expect(source, `${component.path} --gz-accent-hover`).toContain("var(--gz-accent-hover)");
        expect(source, `${component.path} --gz-accent-fg`).toContain("var(--gz-accent-fg)");
        expect(source, `${component.path} no raw --gz-ink-solid-hover`).not.toContain(
          "var(--gz-ink-solid-hover)",
        );
        expect(source, `${component.path} no raw --gz-ink-solid-fg`).not.toContain(
          "var(--gz-ink-solid-fg)",
        );
      }
    }
  });

  it("satisfies WCAG AA contrast (>= 4.5:1 text/semantic, >= 3.0:1 control border) in Light theme", () => {
    const surfaces = [
      "--gz-bg-canvas",
      "--gz-bg-subtle",
      "--gz-bg-surface",
      "--gz-bg-elevated",
    ] as const;
    const textTokens = [
      "--gz-fg-emphasis",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
    ] as const;

    for (const surface of surfaces) {
      const bg = parseHex(EXPECTED_LIGHT[surface]);
      for (const fgToken of textTokens) {
        const fg = parseHex(EXPECTED_LIGHT[fgToken]);
        const ratio = contrastRatio(fg, bg);
        expect(ratio, `Light ${fgToken} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
      const border = parseHex(EXPECTED_LIGHT["--gz-border-control"]);
      expect(
        contrastRatio(border, bg),
        `Light --gz-border-control on ${surface}`,
      ).toBeGreaterThanOrEqual(3.0);
    }

    expect(
      contrastRatio(
        parseHex(EXPECTED_LIGHT["--gz-success-fg"]),
        parseHex(EXPECTED_LIGHT["--gz-success-bg"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(
        parseHex(EXPECTED_LIGHT["--gz-warning-fg"]),
        parseHex(EXPECTED_LIGHT["--gz-warning-bg"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(
        parseHex(EXPECTED_LIGHT["--gz-danger-fg"]),
        parseHex(EXPECTED_LIGHT["--gz-danger-bg"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(
        parseHex(EXPECTED_LIGHT["--gz-danger-solid-fg"]),
        parseHex(EXPECTED_LIGHT["--gz-danger-solid"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(
        parseHex(EXPECTED_LIGHT["--gz-ink-solid-fg"]),
        parseHex(EXPECTED_LIGHT["--gz-ink-solid"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("satisfies WCAG AA contrast (>= 4.5:1 text/semantic, >= 3.0:1 control border) in Dark theme", () => {
    const surfaces = [
      "--gz-bg-canvas",
      "--gz-bg-subtle",
      "--gz-bg-surface",
      "--gz-bg-elevated",
    ] as const;
    const textTokens = [
      "--gz-fg-emphasis",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
    ] as const;

    for (const surface of surfaces) {
      const bg = parseHex(EXPECTED_DARK[surface]);
      for (const fgToken of textTokens) {
        const fg = parseHex(EXPECTED_DARK[fgToken]);
        const ratio = contrastRatio(fg, bg);
        expect(ratio, `Dark ${fgToken} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
      const border = parseHex(EXPECTED_DARK["--gz-border-control"]);
      expect(
        contrastRatio(border, bg),
        `Dark --gz-border-control on ${surface}`,
      ).toBeGreaterThanOrEqual(3.0);

      for (const semantic of ["success", "warning", "danger"] as const) {
        const fg = parseHex(EXPECTED_DARK[`--gz-${semantic}-fg`]);
        const blendedBg = compositeOver(EXPECTED_DARK[`--gz-${semantic}-bg`], bg);
        expect(
          contrastRatio(fg, blendedBg),
          `Dark ${semantic} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }

    expect(
      contrastRatio(
        parseHex(EXPECTED_DARK["--gz-danger-solid-fg"]),
        parseHex(EXPECTED_DARK["--gz-danger-solid"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(
        parseHex(EXPECTED_DARK["--gz-ink-solid-fg"]),
        parseHex(EXPECTED_DARK["--gz-ink-solid"]),
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("supports nested [data-theme='dark'] inside [data-theme='light'] without JavaScript", () => {
    document.head.innerHTML = "";
    document.body.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);

    const outer = document.createElement("div");
    outer.dataset.theme = "light";
    const inner = document.createElement("div");
    inner.dataset.theme = "dark";
    outer.append(inner);
    document.body.append(outer);

    expect(outer.matches('[data-theme="light"]')).toBe(true);
    expect(inner.matches('[data-theme="dark"]')).toBe(true);
    expect(inner.closest('[data-theme="light"]')).toBe(outer);

    const lightBlock = extractBlock(css, '[data-theme="light"] {');
    const darkBlock = extractBlock(css, '[data-theme="dark"] {');
    const colorBlock = extractBlock(css, COLOR_THEME_SELECTOR);
    const colorMaps = parseColorThemeMaps(colorBlock);
    const lightProps = { ...colorMaps.light, ...parseCustomProps(lightBlock) };
    const darkProps = { ...colorMaps.dark, ...parseCustomProps(darkBlock) };

    expect(lightBlock).toContain("color-scheme: light;");
    expect(darkBlock).toContain("color-scheme: dark;");
    expect(extractSurfaceFallback(lightProps["--gz-bg-canvas"])?.toLowerCase()).toBe("#ffffff");
    expect(extractSurfaceFallback(darkProps["--gz-bg-canvas"])?.toLowerCase()).toBe("#0b0e12");
    expect(lightProps["--gz-fg-emphasis"]?.toLowerCase()).toBe("#0c0e11");
    expect(darkProps["--gz-fg-emphasis"]?.toLowerCase()).toBe("#e6e6e7");
    expect(lightProps["--gz-fg-primary"]?.toLowerCase()).toBe("#1e2124");
    expect(darkProps["--gz-fg-primary"]?.toLowerCase()).toBe("#c3c4c5");
    expect(extractSurfaceFallback(lightProps["--gz-border-control"])?.toLowerCase()).toBe(
      "#77797c",
    );
    expect(extractSurfaceFallback(darkProps["--gz-border-control"])?.toLowerCase()).toBe("#717376");
    expect(lightProps["--gz-shadow-sm"]?.toLowerCase()).toBe(
      EXPECTED_LIGHT["--gz-shadow-sm"].toLowerCase(),
    );
    expect(darkProps["--gz-shadow-sm"]?.toLowerCase()).toBe(
      EXPECTED_DARK["--gz-shadow-sm"].toLowerCase(),
    );
  });
});

describe("fonts, base, shared styles, and icons", () => {
  it("loads self-hosted Geist fonts with zero external URLs", () => {
    expect(fontsCss).toContain("@fontsource-variable/geist");
    expect(fontsCss).toContain("@fontsource-variable/geist-mono");
    expect(fontsCss).not.toMatch(/https?:\/\//i);
  });

  it("defines base reset, unified display headings, and scoped .gz-prose rules", () => {
    expect(baseCss).toContain("box-sizing: border-box");
    expect(baseCss).toContain("var(--gz-bg-canvas)");
    expect(baseCss).toContain("var(--gz-fg-primary)");
    expect(baseCss).toContain("var(--gz-font-display)");
    expect(baseCss).toContain("var(--gz-heading-weight)");
    expect(baseCss).toContain("text-wrap: pretty");
    expect(baseCss).toContain(".gz-eyebrow");
    expect(baseCss).not.toContain('"cv02"');
    expect(baseCss).toContain(".gz-prose");
  });

  it("exports sharedStyles and reducedMotionStyles", () => {
    expect(sharedStyles.cssText).toContain(":host([hidden])");
    expect(sharedStyles.cssText).toContain("display: none !important");
    expect(sharedStyles.cssText).toContain("var(--gz-font-sans)");
    expect(sharedStyles.cssText).not.toContain('"cv02"');
    expect(reducedMotionStyles.cssText).toContain("prefers-reduced-motion: reduce");
  });

  it("exports all 20 icons as 16x16 stroke-1.6 inline SVGs", () => {
    const expectedNames: IconName[] = [
      "check",
      "minus",
      "chevronDown",
      "chevronLeft",
      "chevronRight",
      "copy",
      "close",
      "eye",
      "eyeOff",
      "moreHorizontal",
      "search",
      "menu",
      "info",
      "checkCircle",
      "alertTriangle",
      "alertCircle",
      "sun",
      "moon",
      "monitor",
      "spinner",
    ];
    expect(Object.keys(icons).sort()).toEqual([...expectedNames].sort());
    for (const name of expectedNames) {
      const markup = icons[name].strings.join("");
      expect(markup, name).toContain('viewBox="0 0 16 16"');
      expect(markup, name).toContain('stroke-width="1.6"');
    }
  });
});
