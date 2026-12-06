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

function parseCustomProps(block: string): Record<string, string> {
  const props: Record<string, string> = {};
  const regex = /(--gz-[a-z0-9_-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null = regex.exec(block);
  while (match !== null) {
    props[match[1]] = match[2].trim().replace(/\s+/g, " ");
    match = regex.exec(block);
  }
  return props;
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

const EXPECTED_LIGHT: Record<string, string> = {
  "--gz-bg-canvas": "#FFFFFF",
  "--gz-bg-subtle": "#F8F8F9",
  "--gz-bg-surface": "#F1F1F4",
  "--gz-bg-elevated": "#FFFFFF",
  "--gz-bg-hover": "rgba(17, 17, 19, 0.045)",
  "--gz-bg-active": "rgba(17, 17, 19, 0.08)",
  "--gz-fg-primary": "#111113",
  "--gz-fg-secondary": "#52525B",
  "--gz-fg-muted": "#60606B",
  "--gz-border-subtle": "rgba(17, 17, 19, 0.08)",
  "--gz-border-default": "rgba(17, 17, 19, 0.14)",
  "--gz-border-strong": "rgba(17, 17, 19, 0.24)",
  "--gz-border-control": "#7D7D8A",
  "--gz-border-control-hover": "#52525B",
  "--gz-ink-solid": "#141417",
  "--gz-ink-solid-hover": "#27272E",
  "--gz-ink-solid-fg": "#FFFFFF",
  "--gz-ink-rim": "inset 0 1px 0 rgba(255, 255, 255, 0.16)",
  "--gz-shadow-xs": "0 1px 1px rgba(17, 17, 19, 0.05)",
  "--gz-shadow-sm": "0 1px 2px rgba(17, 17, 19, 0.07), 0 0 0 1px rgba(17, 17, 19, 0.06)",
  "--gz-shadow-md": "0 8px 24px rgba(17, 17, 19, 0.12), 0 1px 2px rgba(17, 17, 19, 0.06)",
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
  "--gz-bg-canvas": "#0B0B0D",
  "--gz-bg-subtle": "#111114",
  "--gz-bg-surface": "#17171B",
  "--gz-bg-elevated": "#202026",
  "--gz-bg-hover": "rgba(255, 255, 255, 0.055)",
  "--gz-bg-active": "rgba(255, 255, 255, 0.09)",
  "--gz-fg-primary": "#F2F2F5",
  "--gz-fg-secondary": "#A0A0AC",
  "--gz-fg-muted": "#8E8E9B",
  "--gz-border-subtle": "rgba(255, 255, 255, 0.08)",
  "--gz-border-default": "rgba(255, 255, 255, 0.14)",
  "--gz-border-strong": "rgba(255, 255, 255, 0.24)",
  "--gz-border-control": "#767685",
  "--gz-border-control-hover": "#A0A0AC",
  "--gz-ink-solid": "#EFEFF3",
  "--gz-ink-solid-hover": "#FFFFFF",
  "--gz-ink-solid-fg": "#111113",
  "--gz-ink-rim": "none",
  "--gz-shadow-xs": "none",
  "--gz-shadow-sm": "0 1px 2px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.08)",
  "--gz-shadow-md": "0 12px 32px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.08)",
  "--gz-success-fg": "#5AD19A",
  "--gz-success-bg": "rgba(45, 190, 125, 0.11)",
  "--gz-success-border": "rgba(90, 209, 154, 0.22)",
  "--gz-warning-fg": "#EFC05B",
  "--gz-warning-bg": "rgba(235, 178, 52, 0.11)",
  "--gz-warning-border": "rgba(239, 192, 91, 0.22)",
  "--gz-danger-fg": "#F57A82",
  "--gz-danger-bg": "rgba(229, 72, 85, 0.12)",
  "--gz-danger-border": "rgba(245, 122, 130, 0.24)",
  "--gz-danger-solid": "#D93843",
  "--gz-danger-solid-hover": "#E64B55",
  "--gz-danger-solid-fg": "#FFFFFF",
};

const EXPECTED_SCALE_TOKENS: Record<string, string> = {
  "--gz-accent": "var(--_gz-p-light, var(--gz-ink-solid))",
  "--gz-accent-hover":
    "var( --gz-primary-hover-light, var(--gz-primary-hover, var(--_gz-p-light-hover, var(--gz-ink-solid-hover))) )",
  "--gz-accent-fg": "var(--gz-primary-fg-light, var(--gz-primary-fg, var(--gz-ink-solid-fg)))",
  "--gz-accent-bg": "color-mix(in srgb, var(--gz-accent) 7%, var(--gz-bg-canvas))",
  "--gz-accent-border": "color-mix(in srgb, var(--gz-accent) 22%, transparent)",
  "--gz-accent-text": "color-mix(in srgb, var(--gz-accent) 82%, #000000)",
  "--gz-focus-ring": "color-mix(in srgb, var(--gz-accent) 28%, transparent)",
  "--gz-selection-bg": "color-mix(in srgb, var(--gz-accent) 14%, transparent)",
  "--gz-text-xs": "0.8125rem",
  "--gz-text-sm": "0.875rem",
  "--gz-text-base": "1rem",
  "--gz-text-lg": "1.125rem",
  "--gz-text-xl": "1.375rem",
  "--gz-text-2xl": "1.75rem",
  "--gz-text-3xl": "2.125rem",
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
  "--gz-radius-sm": "4px",
  "--gz-radius-md": "6px",
  "--gz-radius-lg": "10px",
  "--gz-radius-full": "9999px",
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

  it("defines exact Light theme defaults, typography, spacing, radii, and motion tokens on :root", () => {
    const rootBlock = extractBlock(css, ":root {");
    const rootProps = parseCustomProps(rootBlock);

    expect(rootBlock).toContain("color-scheme: light dark;");
    for (const [token, value] of Object.entries(EXPECTED_LIGHT)) {
      expect(extractSurfaceFallback(rootProps[token])?.toLowerCase(), token).toBe(
        value.toLowerCase(),
      );
    }
    for (const [token, value] of Object.entries(EXPECTED_SCALE_TOKENS)) {
      expect(rootProps[token]?.toLowerCase(), token).toBe(value.toLowerCase());
    }
    expect(rootProps["--gz-font-sans"]).toContain('"Inter Variable"');
    expect(rootProps["--gz-font-mono"]).toContain('"JetBrains Mono Variable"');
  });

  it("defines exact Dark theme fallback in @media (prefers-color-scheme: dark) and explicit [data-theme] subtree blocks", () => {
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    const mediaBlock = extractBlock(css, "@media (prefers-color-scheme: dark)");
    expect(mediaBlock).toContain(':root:not([data-theme="light"])');
    const mediaProps = parseCustomProps(mediaBlock);
    for (const [token, value] of Object.entries(EXPECTED_DARK)) {
      expect(extractSurfaceFallback(mediaProps[token])?.toLowerCase(), `media ${token}`).toBe(
        value.toLowerCase(),
      );
    }

    const lightBlock = extractBlock(css, '[data-theme="light"] {');
    expect(lightBlock).toContain("color-scheme: light;");
    const lightProps = parseCustomProps(lightBlock);
    for (const [token, value] of Object.entries(EXPECTED_LIGHT)) {
      expect(
        extractSurfaceFallback(lightProps[token])?.toLowerCase(),
        `light subtree ${token}`,
      ).toBe(value.toLowerCase());
    }

    const darkBlock = extractBlock(css, '[data-theme="dark"] {');
    expect(darkBlock).toContain("color-scheme: dark;");
    const darkProps = parseCustomProps(darkBlock);
    for (const [token, value] of Object.entries(EXPECTED_DARK)) {
      expect(extractSurfaceFallback(darkProps[token])?.toLowerCase(), `dark subtree ${token}`).toBe(
        value.toLowerCase(),
      );
    }
  });

  it("defines progressive light-dark() pairs under @supports for :root and [data-theme] subtrees", () => {
    expect(css).toContain("@supports (color: light-dark(white, black))");
    const supportsBlock = extractBlock(css, "@supports (color: light-dark(white, black))");
    expect(supportsBlock).toContain(":root,");
    expect(supportsBlock).toContain('[data-theme="light"]');
    expect(supportsBlock).toContain('[data-theme="dark"]');
    expect(supportsBlock).toContain("light-dark(");
    expect(supportsBlock).toContain("--gz-bg-canvas: light-dark(");
    expect(supportsBlock).toContain("--gz-bg-hover: light-dark(");
    expect(supportsBlock).toContain("--gz-bg-active: light-dark(");
    expect(supportsBlock).toContain("--gz-fg-primary: light-dark(");
    expect(supportsBlock).toContain("--gz-border-control: light-dark(");
    expect(supportsBlock).toContain("--gz-border-control-hover: light-dark(");
    expect(supportsBlock).toContain("--gz-accent: light-dark(");
    expect(supportsBlock).toContain("--gz-accent-hover: light-dark(");
    expect(supportsBlock).toContain("--gz-accent-fg: light-dark(");
    expect(supportsBlock).toContain("--gz-accent-bg: light-dark(");
    expect(supportsBlock).toContain("--gz-accent-border: light-dark(");
    expect(supportsBlock).toContain("--gz-accent-text: light-dark(");
  });

  it("wires local accent surface tokens and surface tint tokens across :root, dark media, [data-theme], and @supports light-dark()", () => {
    const rootBlock = extractBlock(css, ":root {");
    const mediaBlock = extractBlock(css, "@media (prefers-color-scheme: dark)");
    const lightBlock = extractBlock(css, '[data-theme="light"] {');
    const darkBlock = extractBlock(css, '[data-theme="dark"] {');
    const supportsBlock = extractBlock(css, "@supports (color: light-dark(white, black))");

    const lightAccentTokens = {
      "--gz-accent-bg": "color-mix(in srgb, var(--gz-accent) 7%, var(--gz-bg-canvas))",
      "--gz-accent-border": "color-mix(in srgb, var(--gz-accent) 22%, transparent)",
      "--gz-accent-text": "color-mix(in srgb, var(--gz-accent) 82%, #000000)",
    };
    const darkAccentTokens = {
      "--gz-accent-bg": "color-mix(in srgb, var(--gz-accent) 13%, var(--gz-bg-canvas))",
      "--gz-accent-border": "color-mix(in srgb, var(--gz-accent) 28%, transparent)",
      "--gz-accent-text": "color-mix(in srgb, var(--gz-accent) 88%, #ffffff)",
    };

    for (const [label, block, expectedAccent, mode] of [
      [":root", rootBlock, lightAccentTokens, "light"],
      ["@media dark", mediaBlock, darkAccentTokens, "dark"],
      ['[data-theme="light"]', lightBlock, lightAccentTokens, "light"],
      ['[data-theme="dark"]', darkBlock, darkAccentTokens, "dark"],
    ] as const) {
      const props = parseCustomProps(block);
      expect(block, `${label} --gz-surface-tint-strength`).toContain(
        "var(--gz-surface-tint-strength, 1)",
      );
      expect(block, `${label} --gz-surface-tint`).toContain(
        `var(--gz-surface-tint-${mode}, var(--gz-surface-tint))`,
      );
      expect(props["--gz-bg-canvas"], `${label} --gz-bg-canvas chain`).toContain(
        `--_gz-surface-canvas-${mode}`,
      );
      expect(props["--gz-bg-subtle"], `${label} --gz-bg-subtle chain`).toContain(
        `--_gz-surface-subtle-${mode}`,
      );
      expect(props["--gz-bg-surface"], `${label} --gz-bg-surface chain`).toContain(
        `--_gz-surface-surface-${mode}`,
      );
      expect(props["--gz-bg-elevated"], `${label} --gz-bg-elevated chain`).toContain(
        `--_gz-surface-elevated-${mode}`,
      );
      expect(props["--gz-bg-hover"], `${label} --gz-bg-hover chain`).toContain(
        `--_gz-surface-hover-${mode}`,
      );
      expect(props["--gz-bg-hover"], `${label} --gz-bg-hover tint`).toContain(
        `--_gz-bg-hover-tint-${mode}`,
      );
      expect(props["--gz-bg-active"], `${label} --gz-bg-active chain`).toContain(
        `--_gz-surface-active-${mode}`,
      );
      expect(props["--gz-bg-active"], `${label} --gz-bg-active tint`).toContain(
        `--_gz-bg-active-tint-${mode}`,
      );
      expect(props["--gz-border-subtle"], `${label} --gz-border-subtle chain`).toContain(
        `--_gz-surface-border-subtle-${mode}`,
      );
      expect(props["--gz-border-default"], `${label} --gz-border-default chain`).toContain(
        `--_gz-surface-border-default-${mode}`,
      );
      expect(props["--gz-border-strong"], `${label} --gz-border-strong chain`).toContain(
        `--_gz-surface-border-strong-${mode}`,
      );
      expect(props["--gz-border-control"], `${label} --gz-border-control chain`).toContain(
        `--_gz-surface-border-control-${mode}`,
      );
      expect(props["--gz-border-control"], `${label} --gz-border-control tint`).toContain(
        `--_gz-border-control-tint-${mode}`,
      );
      expect(
        props["--gz-border-control-hover"],
        `${label} --gz-border-control-hover chain`,
      ).toContain(`--_gz-surface-border-control-hover-${mode}`);
      expect(
        props["--gz-border-control-hover"],
        `${label} --gz-border-control-hover tint`,
      ).toContain(`--_gz-border-control-hover-tint-${mode}`);
      for (const [token, value] of Object.entries(expectedAccent)) {
        expect(props[token]?.toLowerCase(), `${label} ${token}`).toBe(value.toLowerCase());
      }
    }

    expect(supportsBlock).toContain("var(--gz-surface-tint-strength, 1)");
    expect(supportsBlock).toContain("var(--gz-surface-tint-light, var(--gz-surface-tint))");
    expect(supportsBlock).toContain("var(--gz-surface-tint-dark, var(--gz-surface-tint))");
    expect(supportsBlock).toContain("--_gz-surface-canvas-light");
    expect(supportsBlock).toContain("--_gz-surface-canvas-dark");
    expect(supportsBlock).toContain("--_gz-surface-hover-light");
    expect(supportsBlock).toContain("--_gz-surface-hover-dark");
    expect(supportsBlock).toContain("--_gz-surface-active-light");
    expect(supportsBlock).toContain("--_gz-surface-active-dark");
    expect(supportsBlock).toContain("--_gz-surface-border-strong-light");
    expect(supportsBlock).toContain("--_gz-surface-border-strong-dark");
    expect(supportsBlock).toContain("--_gz-surface-border-control-light");
    expect(supportsBlock).toContain("--_gz-surface-border-control-dark");
    expect(supportsBlock).toContain("--_gz-surface-border-control-hover-light");
    expect(supportsBlock).toContain("--_gz-surface-border-control-hover-dark");
    const supportsProps = parseCustomProps(supportsBlock);
    expect(supportsProps["--gz-bg-hover"]?.toLowerCase()).toBe(
      "light-dark( var(--_gz-surface-hover-light, var(--_gz-bg-hover-tint-light, rgba(17, 17, 19, 0.045))), var(--_gz-surface-hover-dark, var(--_gz-bg-hover-tint-dark, rgba(255, 255, 255, 0.055))) )",
    );
    expect(supportsProps["--gz-bg-active"]?.toLowerCase()).toBe(
      "light-dark( var(--_gz-surface-active-light, var(--_gz-bg-active-tint-light, rgba(17, 17, 19, 0.08))), var(--_gz-surface-active-dark, var(--_gz-bg-active-tint-dark, rgba(255, 255, 255, 0.09))) )",
    );
    expect(supportsProps["--gz-border-control"]?.toLowerCase()).toBe(
      "light-dark( var(--_gz-surface-border-control-light, var(--_gz-border-control-tint-light, #7d7d8a)), var(--_gz-surface-border-control-dark, var(--_gz-border-control-tint-dark, #767685)) )",
    );
    expect(supportsProps["--gz-border-control-hover"]?.toLowerCase()).toBe(
      "light-dark( var( --_gz-surface-border-control-hover-light, var(--_gz-border-control-hover-tint-light, #52525b) ), var( --_gz-surface-border-control-hover-dark, var(--_gz-border-control-hover-tint-dark, #a0a0ac) ) )",
    );
    expect(supportsProps["--gz-accent-bg"]?.toLowerCase()).toBe(
      "light-dark( color-mix(in srgb, var(--gz-accent) 7%, var(--gz-bg-canvas)), color-mix(in srgb, var(--gz-accent) 13%, var(--gz-bg-canvas)) )",
    );
    expect(supportsProps["--gz-accent-border"]?.toLowerCase()).toBe(
      "light-dark( color-mix(in srgb, var(--gz-accent) 22%, transparent), color-mix(in srgb, var(--gz-accent) 28%, transparent) )",
    );
    expect(supportsProps["--gz-accent-text"]?.toLowerCase()).toBe(
      "light-dark( color-mix(in srgb, var(--gz-accent) 82%, #000000), color-mix(in srgb, var(--gz-accent) 88%, #ffffff) )",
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
    const textTokens = ["--gz-fg-primary", "--gz-fg-secondary", "--gz-fg-muted"] as const;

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
    const textTokens = ["--gz-fg-primary", "--gz-fg-secondary", "--gz-fg-muted"] as const;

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
    const lightProps = parseCustomProps(lightBlock);
    const darkProps = parseCustomProps(darkBlock);

    expect(extractSurfaceFallback(lightProps["--gz-bg-canvas"])?.toLowerCase()).toBe("#ffffff");
    expect(extractSurfaceFallback(darkProps["--gz-bg-canvas"])?.toLowerCase()).toBe("#0b0b0d");
    expect(lightProps["--gz-fg-primary"]?.toLowerCase()).toBe("#111113");
    expect(darkProps["--gz-fg-primary"]?.toLowerCase()).toBe("#f2f2f5");
    expect(extractSurfaceFallback(lightProps["--gz-border-control"])?.toLowerCase()).toBe(
      "#7d7d8a",
    );
    expect(extractSurfaceFallback(darkProps["--gz-border-control"])?.toLowerCase()).toBe("#767685");
  });
});

describe("fonts, base, shared styles, and icons", () => {
  it("loads self-hosted variable fonts with zero external URLs", () => {
    expect(fontsCss).toContain("@fontsource-variable/inter");
    expect(fontsCss).toContain("@fontsource-variable/jetbrains-mono");
    expect(fontsCss).not.toMatch(/https?:\/\//i);
  });

  it("defines base reset and scoped .gz-prose rules", () => {
    expect(baseCss).toContain("box-sizing: border-box");
    expect(baseCss).toContain("var(--gz-bg-canvas)");
    expect(baseCss).toContain("var(--gz-fg-primary)");
    expect(baseCss).toContain(".gz-prose");
  });

  it("exports sharedStyles and reducedMotionStyles", () => {
    expect(sharedStyles.cssText).toContain(":host([hidden])");
    expect(sharedStyles.cssText).toContain("display: none !important");
    expect(sharedStyles.cssText).toContain("var(--gz-font-sans)");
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
