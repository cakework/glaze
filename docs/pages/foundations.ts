import { html, nothing, type TemplateResult } from "lit";
import {
  type BadgeVariant,
  getPrimaryColor,
  getSurfaceTint,
  type InputEventDetail,
  type PrimaryColorConfig,
  type ResolvedPrimaryPalette,
  type ResolvedSurfaceTint,
  resetPrimaryColor,
  resetSurfaceTint,
  resolvePrimaryPalette,
  resolveSurfaceTint,
  type SegmentedChangeDetail,
  type SurfaceTintConfig,
  type SurfaceTintStrength,
  type SwitchChangeDetail,
  setPrimaryColor,
  setSurfaceTint,
  type TabsChangeDetail,
} from "../../src/index.js";
import { contrastRatio, parseHexColor, type Rgb } from "../../src/theme/color.js";
import type { FoundationPageId } from "../router.js";
import { renderInlineToc, renderSnippet, type TocHeading } from "./introduction.js";

interface SwatchDef {
  readonly token: string;
  readonly role: string;
}

interface SwatchGroup {
  readonly label: string;
  readonly swatches: readonly SwatchDef[];
}

const NEUTRAL_SWATCH_GROUPS: readonly SwatchGroup[] = [
  {
    label: "Backgrounds",
    swatches: [
      { token: "--gz-bg-canvas", role: "Canvas" },
      { token: "--gz-bg-subtle", role: "Subtle surface" },
      { token: "--gz-bg-surface", role: "Control track" },
      { token: "--gz-bg-elevated", role: "Elevated surface" },
    ],
  },
  {
    label: "Ink",
    swatches: [
      { token: "--gz-fg-primary", role: "Primary ink" },
      { token: "--gz-fg-secondary", role: "Secondary ink" },
      { token: "--gz-fg-muted", role: "Muted ink" },
    ],
  },
  {
    label: "Accents",
    swatches: [
      { token: "--gz-ink-solid", role: "Monochrome solid fill" },
      { token: "--gz-accent", role: "Active primary accent" },
      { token: "--gz-accent-bg", role: "Accent tinted surface" },
      { token: "--gz-accent-border", role: "Accent tinted border" },
      { token: "--gz-accent-text", role: "Accent surface text" },
    ],
  },
  {
    label: "Borders",
    swatches: [
      { token: "--gz-border-subtle", role: "Subtle border" },
      { token: "--gz-border-default", role: "Default border" },
      { token: "--gz-border-control", role: "Control border" },
      { token: "--gz-border-strong", role: "Strong border" },
    ],
  },
];

const SEMANTIC_SWATCH_GROUPS: readonly SwatchGroup[] = [
  {
    label: "Success",
    swatches: [
      { token: "--gz-success-fg", role: "Foreground" },
      { token: "--gz-success-bg", role: "Surface" },
      { token: "--gz-success-border", role: "Border" },
    ],
  },
  {
    label: "Warning",
    swatches: [
      { token: "--gz-warning-fg", role: "Foreground" },
      { token: "--gz-warning-bg", role: "Surface" },
      { token: "--gz-warning-border", role: "Border" },
    ],
  },
  {
    label: "Danger",
    swatches: [
      { token: "--gz-danger-fg", role: "Foreground" },
      { token: "--gz-danger-bg", role: "Surface" },
      { token: "--gz-danger-border", role: "Border" },
      { token: "--gz-danger-solid", role: "Solid fill" },
    ],
  },
];

interface ContrastRow {
  readonly pair: string;
  readonly light: string;
  readonly dark: string;
  readonly grade: string;
  readonly variant: BadgeVariant;
}

function mustParseHex(hex: string): Rgb {
  return parseHexColor(hex) ?? [0, 0, 0];
}

function mixSrgb(a: Rgb, b: Rgb, weightA: number): Rgb {
  const weightB = 1 - weightA;
  return [
    a[0] * weightA + b[0] * weightB,
    a[1] * weightA + b[1] * weightB,
    a[2] * weightA + b[2] * weightB,
  ];
}

function classifyTextGrade(ratio: number): string {
  if (ratio >= 7) {
    return "AAA";
  }
  if (ratio >= 4.5) {
    return "AA";
  }
  if (ratio >= 3) {
    return "AA Large";
  }
  return "Fail";
}

function buildTextContrastRow(pair: string, lightRatio: number, darkRatio: number): ContrastRow {
  const lightGrade = classifyTextGrade(lightRatio);
  const darkGrade = classifyTextGrade(darkRatio);
  const grade = lightGrade === darkGrade ? lightGrade : `${lightGrade} / ${darkGrade}`;
  const minRatio = Math.min(lightRatio, darkRatio);
  const variant: BadgeVariant = minRatio >= 4.5 ? "success" : minRatio >= 3 ? "warning" : "danger";
  return {
    pair,
    light: formatContrastRatio(lightRatio),
    dark: formatContrastRatio(darkRatio),
    grade,
    variant,
  };
}

function buildContrastRows(
  activePalette: ResolvedPrimaryPalette | null,
  activeTintPalette: ResolvedSurfaceTint | null,
): readonly ContrastRow[] {
  const lightCanvas = mustParseHex(activeTintPalette?.light.canvas ?? "#ffffff");
  const darkCanvas = mustParseHex(activeTintPalette?.dark.canvas ?? "#0b0b0d");

  const lightAccent = mustParseHex(activePalette?.light.color ?? "#141417");
  const lightAccentFg = mustParseHex(activePalette?.light.fg ?? "#ffffff");
  const darkAccent = mustParseHex(activePalette?.dark.color ?? "#efeff3");
  const darkAccentFg = mustParseHex(activePalette?.dark.fg ?? "#111113");

  const lightAccentBg = mixSrgb(lightAccent, lightCanvas, 0.07);
  const lightAccentText = mixSrgb(lightAccent, [0, 0, 0], 0.82);
  const darkAccentBg = mixSrgb(darkAccent, darkCanvas, 0.13);
  const darkAccentText = mixSrgb(darkAccent, [255, 255, 255], 0.88);

  const lightBorderControl = mustParseHex(activeTintPalette?.light.borderControl ?? "#7d7d8a");
  const darkBorderControl = mustParseHex(activeTintPalette?.dark.borderControl ?? "#767685");
  const lightBorderRatio = contrastRatio(lightBorderControl, lightCanvas);
  const darkBorderRatio = contrastRatio(darkBorderControl, darkCanvas);
  const borderPasses = lightBorderRatio >= 3 && darkBorderRatio >= 3;

  return [
    buildTextContrastRow(
      "--gz-fg-primary on --gz-bg-canvas",
      contrastRatio(mustParseHex("#111113"), lightCanvas),
      contrastRatio(mustParseHex("#f2f2f5"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-fg-secondary on --gz-bg-canvas",
      contrastRatio(mustParseHex("#52525b"), lightCanvas),
      contrastRatio(mustParseHex("#a0a0ac"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-fg-muted on --gz-bg-canvas",
      contrastRatio(mustParseHex("#60606b"), lightCanvas),
      contrastRatio(mustParseHex("#8e8e9b"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-accent-fg on --gz-accent",
      contrastRatio(lightAccentFg, lightAccent),
      contrastRatio(darkAccentFg, darkAccent),
    ),
    buildTextContrastRow(
      "--gz-accent-text on --gz-accent-bg",
      contrastRatio(lightAccentText, lightAccentBg),
      contrastRatio(darkAccentText, darkAccentBg),
    ),
    {
      pair: "--gz-border-control on --gz-bg-canvas",
      light: formatContrastRatio(lightBorderRatio),
      dark: formatContrastRatio(darkBorderRatio),
      grade: borderPasses ? "AA (UI)" : "Fail",
      variant: borderPasses ? "success" : "danger",
    },
    buildTextContrastRow(
      "--gz-success-fg on --gz-success-bg",
      contrastRatio(mustParseHex("#146c43"), mustParseHex("#ecf8f2")),
      contrastRatio(mustParseHex("#5ad19a"), mixSrgb([45, 190, 125], darkCanvas, 0.11)),
    ),
    buildTextContrastRow(
      "--gz-warning-fg on --gz-warning-bg",
      contrastRatio(mustParseHex("#8a5300"), mustParseHex("#fef7e6")),
      contrastRatio(mustParseHex("#efc05b"), mixSrgb([235, 178, 52], darkCanvas, 0.11)),
    ),
    buildTextContrastRow(
      "--gz-danger-fg on --gz-danger-bg",
      contrastRatio(mustParseHex("#b4232c"), mustParseHex("#fdf0f1")),
      contrastRatio(mustParseHex("#f57a82"), mixSrgb([229, 72, 85], darkCanvas, 0.12)),
    ),
  ];
}

const TYPE_SCALE: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-text-3xl", "2.125rem (34px)", "Workspace configuration"],
  ["--gz-text-2xl", "1.75rem (28px)", "Deployment history"],
  ["--gz-text-xl", "1.375rem (22px)", "Webhook delivery"],
  ["--gz-text-lg", "1.125rem (18px)", "Signing secret rotation"],
  ["--gz-text-base", "1rem (16px)", "Body prose reads at 16px across light and dark canvases."],
  ["--gz-text-sm", "0.875rem (14px)", "Dense UI controls, table cells, and field labels."],
  ["--gz-text-xs", "0.8125rem (13px)", "Metadata timestamps, field hints, and badge text."],
];

const SPACE_SCALE: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-space-1", "0.25rem", "4px"],
  ["--gz-space-1_5", "0.375rem", "6px"],
  ["--gz-space-2", "0.5rem", "8px"],
  ["--gz-space-2_5", "0.625rem", "10px"],
  ["--gz-space-3", "0.75rem", "12px"],
  ["--gz-space-4", "1rem", "16px"],
  ["--gz-space-5", "1.25rem", "20px"],
  ["--gz-space-6", "1.5rem", "24px"],
  ["--gz-space-8", "2rem", "32px"],
  ["--gz-space-10", "2.5rem", "40px"],
  ["--gz-space-12", "3rem", "48px"],
  ["--gz-space-16", "4rem", "64px"],
];

const CONTROL_HEIGHTS: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-control-sm", "1.875rem (30px)", "Compact buttons, inputs, and segmented controls"],
  ["--gz-control-md", "2.25rem (36px)", "Default interactive controls and tabs"],
  ["--gz-control-lg", "2.625rem (42px)", "Large buttons and taller form inputs"],
];

const RADII: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-radius-sm", "4px", "Checkboxes, inline tags, segmented items"],
  ["--gz-radius-md", "6px", "Buttons, inputs, tooltips, banners"],
  ["--gz-radius-lg", "10px", "Cards, dialogs, popovers, tables, toasts"],
  ["--gz-radius-full", "9999px", "Badges, switch tracks, circular thumbs"],
];

const MOTION_DURATIONS: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-duration-fast", "160ms", "Hover fills, focus rings, dismiss exits"],
  ["--gz-duration-base", "240ms", "Indicator slides, size morphs, popover open"],
  ["--gz-duration-slow", "320ms", "Dialog entry, checkmark draw, toast entrance"],
];

const MOTION_CURVES: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-ease-out", "cubic-bezier(0.16, 1, 0.3, 1)", "Entrances and state reveals"],
  ["--gz-ease-in", "cubic-bezier(0.55, 0, 1, 0.45)", "Quick exits and dismissals"],
  ["--gz-ease-in-out", "cubic-bezier(0.4, 0, 0.2, 1)", "Morphing sizes and sliding indicators"],
  ["--gz-ease-spring", "cubic-bezier(0.22, 1.15, 0.36, 1)", "Switch thumb and icon confirmations"],
];

const ELEVATIONS: ReadonlyArray<readonly [string, string]> = [
  [
    "--gz-shadow-xs",
    "1px drop shadow for secondary buttons, <kbd>, and active theme-toggle buttons (none in Dark mode)",
  ],
  ["--gz-shadow-sm", "Elevated cards and active segmented items"],
  ["--gz-shadow-md", "Floating overlays: dialogs, drawers, menus, popovers, tooltips, and toasts"],
];

const SCOPED_THEME_SNIPPET = `<section data-theme="dark">
  <gz-card variant="default">
    <span slot="header">Always dark surface</span>
    <p>Tokens inside this container use Dark theme values regardless of the page theme.</p>
  </gz-card>
</section>`;

const LAYOUT_SNIPPET = `.toolbar {
  display: flex;
  align-items: center;
  gap: var(--gz-space-3);
  padding: var(--gz-space-4);
}`;

const COLOR_PRESETS: ReadonlyArray<{
  readonly label: string;
  readonly value: string;
  readonly swatch: string;
}> = [
  { label: "Cobalt", value: "#2563eb", swatch: "#2563eb" },
  { label: "Teal", value: "#0f766e", swatch: "#0f766e" },
  { label: "Forest", value: "#15803d", swatch: "#15803d" },
  { label: "Indigo", value: "#4f46e5", swatch: "#4f46e5" },
  { label: "Crimson", value: "#be123c", swatch: "#be123c" },
  { label: "Amber", value: "#d97706", swatch: "#d97706" },
];

export interface PrimaryPreset {
  readonly label: string;
  readonly value: string | null;
  readonly swatch: string;
}

export const PRIMARY_PRESETS: readonly PrimaryPreset[] = [
  { label: "Monochrome", value: null, swatch: "#141417" },
  ...COLOR_PRESETS,
];

export interface SurfaceTintPreset {
  readonly label: string;
  readonly value: string | null;
  readonly swatch: string;
}

export const SURFACE_TINT_PRESETS: readonly SurfaceTintPreset[] = [
  { label: "Neutral", value: null, swatch: "#f1f1f4" },
  ...COLOR_PRESETS,
];

const PRIMARY_CSS_SNIPPET = `:root {
  --gz-primary: #2563eb;
  /* Optional overrides for dark mode and foreground text */
  --gz-primary-dark: #60a5fa;
  --gz-primary-fg: #ffffff;
}`;

const PRIMARY_JS_SNIPPET = `import { resetPrimaryColor, setPrimaryColor } from "@cakeworkco/glaze";

// Generate Light and Dark shades from one hex color
setPrimaryColor("#2563eb");

// Or specify separate Light and Dark shades
setPrimaryColor({ light: "#1d4ed8", dark: "#60a5fa" });

// Return to default monochrome
resetPrimaryColor();`;

const SURFACE_TINT_CSS_SNIPPET = `:root {
  --gz-surface-tint: #2563eb;
  --gz-surface-tint-strength: 1;
}`;

const SURFACE_TINT_JS_SNIPPET = `import { resetSurfaceTint, setSurfaceTint } from "@cakeworkco/glaze";

// Subtle tint by default
setSurfaceTint("#2563eb");

// Follow the active primary color automatically
setSurfaceTint({ color: "primary", strength: "subtle" });

// Or specify a strength: "subtle", "medium", or "strong"
setSurfaceTint({ color: "#2563eb", strength: "medium" });

// Return to neutral surfaces
resetSurfaceTint();`;

let motionExpanded = false;
let primaryHexDraft = "";
let primaryHexDirty = false;
let primaryHexError = "";
let primaryPreviewTab = "overview";
let tintHexDraft = "";
let tintHexDirty = false;
let tintHexError = "";
let headerPrimaryDraft = "";
let headerPrimaryDirty = false;
let headerPrimaryError = "";
let headerTintDraft = "";
let headerTintDirty = false;
let headerTintError = "";

function isSurfaceTintStrength(value: string): value is SurfaceTintStrength {
  return value === "subtle" || value === "medium" || value === "strong";
}

function isSurfaceTintPresetActive(
  presetValue: string | null,
  activeTint: SurfaceTintConfig | null,
): boolean {
  if (presetValue === null) {
    return activeTint === null;
  }
  return activeTint !== null && activeTint.color.toLowerCase() === presetValue.toLowerCase();
}

export function isPrimaryPresetActive(
  preset: PrimaryPreset,
  activeConfig: PrimaryColorConfig | null,
  activePalette: ResolvedPrimaryPalette | null,
): boolean {
  if (preset.value === null) {
    return activeConfig === null;
  }
  if (activeConfig === null) {
    return false;
  }
  if (activeConfig.light.toLowerCase() === preset.value.toLowerCase()) {
    return true;
  }
  if (activePalette) {
    const presetPalette = resolvePrimaryPalette(preset.value);
    if (
      presetPalette &&
      presetPalette.light.color.toLowerCase() === activePalette.light.color.toLowerCase() &&
      presetPalette.dark.color.toLowerCase() === activePalette.dark.color.toLowerCase()
    ) {
      return true;
    }
  }
  return false;
}

function formatContrastRatio(contrast: number): string {
  return `${contrast.toFixed(1)}:1`;
}

function renderSwatch(swatch: SwatchDef): TemplateResult {
  return html`
    <div class="swatch">
      <span
        class="swatch-chip"
        style=${`background-color: var(${swatch.token});`}
        aria-hidden="true"
      ></span>
      <div class="swatch-meta">
        <span class="swatch-name">${swatch.token}</span>
        <span class="swatch-role">${swatch.role}</span>
      </div>
    </div>
  `;
}

function renderSwatchGroups(groups: readonly SwatchGroup[]): TemplateResult {
  return html`
    <div class="stack-lg">
      ${groups.map(
        (group) => html`
          <div class="stack">
            <h3>${group.label}</h3>
            <div class="grid-swatches">${group.swatches.map(renderSwatch)}</div>
          </div>
        `,
      )}
    </div>
  `;
}

function renderColorPage(
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  const headings: readonly TocHeading[] = [
    { id: "surfaces-and-ink", label: "Surfaces, ink, and borders" },
    { id: "semantic-states", label: "Semantic feedback states" },
    { id: "contrast-ratios", label: "WCAG AA contrast ratios" },
    { id: "custom-primary-color", label: "Custom primary color" },
    { id: "surface-tint", label: "Surface tint" },
    { id: "scoped-themes", label: "Scoped Light and Dark subtrees" },
  ];

  const activePrimary = getPrimaryColor();
  const activePalette = activePrimary ? resolvePrimaryPalette(activePrimary) : null;
  const displayHex = primaryHexDirty ? primaryHexDraft : (activePrimary?.light ?? "");
  const nativeColorValue =
    activePrimary && /^#[0-9a-f]{6}$/i.test(activePrimary.light)
      ? activePrimary.light
      : activePalette && /^#[0-9a-f]{6}$/i.test(activePalette.light.color)
        ? activePalette.light.color
        : "#141417";

  const activeTint = getSurfaceTint();
  const activeTintPalette: ResolvedSurfaceTint | null = activeTint
    ? activeTint.color === "primary"
      ? activePrimary
        ? resolveSurfaceTint({ color: activePrimary.light, strength: activeTint.strength })
        : null
      : resolveSurfaceTint(activeTint)
    : null;
  const resolvedTintHex = activeTint && activeTint.color !== "primary" ? activeTint.color : "";
  const displayTintHex = tintHexDirty ? tintHexDraft : resolvedTintHex;
  const nativeTintColorValue =
    resolvedTintHex && /^#[0-9a-f]{6}$/i.test(resolvedTintHex) ? resolvedTintHex : "#2563eb";
  const contrastRows = buildContrastRows(activePalette, activeTintPalette);

  return html`
    <article class="doc-article">
      <header class="page-header">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/foundations/color">Foundations</a>
          <span aria-hidden="true">/</span>
          <span>Color and Themes</span>
        </nav>
        <h1>Color and Themes</h1>
        <p class="lead">
          Monochrome Light and Dark tokens by default, semantic tokens for status, and optional
          <code>--gz-primary</code> and <code>--gz-surface-tint</code> overrides.
        </p>
      </header>

      ${renderInlineToc(headings, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="surfaces-and-ink">
        <h2 id="surfaces-and-ink">Surfaces, ink, and borders</h2>
        <p class="muted">
          Defined in <code>tokens.css</code> and switch automatically between Light and Dark themes.
          Use these instead of raw hex colors.
        </p>
        ${renderSwatchGroups(NEUTRAL_SWATCH_GROUPS)}
      </section>

      <section class="doc-section" aria-labelledby="semantic-states">
        <h2 id="semantic-states">Semantic feedback states</h2>
        <p class="muted">Use only for status feedback and destructive actions.</p>
        ${renderSwatchGroups(SEMANTIC_SWATCH_GROUPS)}
      </section>

      <section class="doc-section" aria-labelledby="contrast-ratios">
        <h2 id="contrast-ratios">WCAG AA contrast ratios</h2>
        <p class="muted">
          Live WCAG 2.1 contrast for the active primary color and surface tint in both themes.
        </p>
        <gz-table>
          <table>
            <thead>
              <tr>
                <th scope="col">Token pair</th>
                <th scope="col">Light</th>
                <th scope="col">Dark</th>
                <th scope="col">WCAG level</th>
              </tr>
            </thead>
            <tbody>
              ${contrastRows.map(
                (row) => html`
                  <tr>
                    <td class="mono">${row.pair}</td>
                    <td class="mono">${row.light}</td>
                    <td class="mono">${row.dark}</td>
                    <td><gz-badge variant=${row.variant}>${row.grade}</gz-badge></td>
                  </tr>
                `,
              )}
            </tbody>
          </table>
        </gz-table>
      </section>

      <section class="doc-section" aria-labelledby="custom-primary-color">
        <h2 id="custom-primary-color">Custom primary color</h2>
        <p class="muted">Replace the default monochrome accent with a custom primary color.</p>
        <div class="stage">
          <div class="primary-preset-list" role="group" aria-label="Primary color presets">
            ${PRIMARY_PRESETS.map((preset) => {
              const pressed = isPrimaryPresetActive(preset, activePrimary, activePalette);
              return html`
                <button
                  type="button"
                  class="primary-preset-btn"
                  aria-pressed=${pressed ? "true" : "false"}
                  @click=${() => {
                    primaryHexDraft = "";
                    primaryHexDirty = false;
                    primaryHexError = "";
                    if (preset.value === null) {
                      resetPrimaryColor();
                    } else {
                      setPrimaryColor(preset.value);
                    }
                    refresh();
                  }}
                >
                  <span
                    class="primary-preset-dot"
                    style=${`background-color: ${preset.swatch};`}
                    aria-hidden="true"
                  ></span>
                  <span>${preset.label}</span>
                </button>
              `;
            })}
          </div>

          <div class="stack-sm">
            <div class="primary-picker-row">
              <input
                type="color"
                class="color-input-native"
                aria-label="Custom primary color picker"
                .value=${nativeColorValue}
                @input=${(event: Event) => {
                  const target = event.target as HTMLInputElement;
                  primaryHexDraft = target.value;
                  primaryHexDirty = false;
                  primaryHexError = "";
                  setPrimaryColor(target.value);
                  refresh();
                }}
              />
              <gz-input
                size="sm"
                class="primary-hex-input"
                aria-label="Custom primary hex color"
                placeholder="#2563eb"
                .value=${displayHex}
                @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                  const raw = event.detail.value.trim();
                  primaryHexDraft = event.detail.value;
                  primaryHexDirty = true;
                  primaryHexError = "";
                  if (raw === "") {
                    primaryHexDirty = false;
                    resetPrimaryColor();
                    refresh();
                    return;
                  }
                  if (/^#?[0-9a-f]{6}$/i.test(raw)) {
                    const normalized = raw.startsWith("#") ? raw : `#${raw}`;
                    setPrimaryColor(normalized);
                  }
                  refresh();
                }}
                @gz-change=${(event: CustomEvent<InputEventDetail>) => {
                  const raw = event.detail.value.trim();
                  if (raw === "") {
                    primaryHexDraft = "";
                    primaryHexDirty = false;
                    primaryHexError = "";
                    resetPrimaryColor();
                    refresh();
                    return;
                  }
                  const candidate = /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(raw) ? `#${raw}` : raw;
                  const resolved = setPrimaryColor(candidate);
                  if (resolved) {
                    primaryHexDraft = "";
                    primaryHexDirty = false;
                    primaryHexError = "";
                  } else {
                    primaryHexError = "Enter a valid hex color such as #2563eb.";
                  }
                  refresh();
                }}
              ></gz-input>
              <gz-button
                size="sm"
                variant="secondary"
                ?disabled=${activePrimary === null}
                @click=${() => {
                  primaryHexDraft = "";
                  primaryHexDirty = false;
                  primaryHexError = "";
                  resetPrimaryColor();
                  refresh();
                }}
              >
                Reset to monochrome
              </gz-button>
            </div>
            ${
              primaryHexError
                ? html`<span class="primary-hex-error" role="alert">${primaryHexError}</span>`
                : nothing
            }
          </div>

          <div class="primary-palette-readout" aria-live="polite">
            ${
              activePalette
                ? html`
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style=${`background-color: ${activePalette.light.color}; color: ${activePalette.light.fg};`}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="control-label">Light</span>
                      <span class="mono">${activePalette.light.color}</span>
                      <gz-badge variant=${activePalette.light.contrast >= 4.5 ? "success" : "warning"}>
                        ${formatContrastRatio(activePalette.light.contrast)}
                      </gz-badge>
                    </div>
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style=${`background-color: ${activePalette.dark.color}; color: ${activePalette.dark.fg};`}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="control-label">Dark</span>
                      <span class="mono">${activePalette.dark.color}</span>
                      <gz-badge variant=${activePalette.dark.contrast >= 4.5 ? "success" : "warning"}>
                        ${formatContrastRatio(activePalette.dark.contrast)}
                      </gz-badge>
                    </div>
                  `
                : html`
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style="background-color: var(--gz-ink-solid); color: var(--gz-ink-solid-fg);"
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="muted">
                        Default monochrome (<code>--gz-ink-solid</code>)
                      </span>
                    </div>
                  `
            }
          </div>

          <div class="primary-preview-panel">
            <div class="row">
              <gz-button size="sm">Save changes</gz-button>
              <gz-checkbox checked>Auto-deploy</gz-checkbox>
              <gz-switch checked>Live alerts</gz-switch>
              <div class="primary-preview-progress">
                <gz-progress value="68" label="Build progress" show-value></gz-progress>
              </div>
            </div>
            <gz-tabs
              .value=${primaryPreviewTab}
              label="Primary color preview"
              @gz-change=${(event: CustomEvent<TabsChangeDetail>) => {
                primaryPreviewTab = event.detail.value;
                refresh();
              }}
            >
              <gz-tab slot="tab" value="overview">Overview</gz-tab>
              <gz-tab slot="tab" value="metrics">Metrics</gz-tab>
              <gz-tab slot="tab" value="logs">Logs</gz-tab>
              <gz-tab-panel value="overview">
                <p class="small-muted">
                  Primary buttons, checkboxes, switches, radios, progress fills, and active
                  pagination read <code>--gz-accent</code>.
                </p>
              </gz-tab-panel>
              <gz-tab-panel value="metrics">
                <p class="small-muted">
                  <code>setPrimaryColor()</code> derives Light and Dark shades automatically for AA
                  contrast.
                </p>
              </gz-tab-panel>
              <gz-tab-panel value="logs">
                <p class="small-muted">
                  Focus outlines and text selection inherit <code>--gz-accent</code>.
                </p>
              </gz-tab-panel>
            </gz-tabs>
          </div>
        </div>

        ${renderSnippet(PRIMARY_CSS_SNIPPET, "Copy CSS", {
          label: "CSS custom properties",
          language: "css",
        })}
        ${renderSnippet(PRIMARY_JS_SNIPPET, "Copy JS", {
          label: "Theme API",
          language: "ts",
        })}
      </section>

      <section class="doc-section" aria-labelledby="surface-tint">
        <h2 id="surface-tint">Surface tint</h2>
        <p class="muted">
          Subtly tint neutral surfaces and borders with a separate hue, or use accent-tinted
          component variants.
        </p>
        <div class="stage">
          <div class="control-switches">
            <gz-switch
              ?checked=${activeTint !== null}
              @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                tintHexDraft = "";
                tintHexDirty = false;
                tintHexError = "";
                if (event.detail.checked) {
                  setSurfaceTint({ color: "primary", strength: "subtle" });
                } else {
                  resetSurfaceTint();
                }
                refresh();
              }}
            >
              Tint surfaces
            </gz-switch>
            ${
              activeTint
                ? html`
                    <gz-switch
                      ?checked=${activeTint.color === "primary"}
                      @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                        tintHexDraft = "";
                        tintHexDirty = false;
                        tintHexError = "";
                        if (event.detail.checked) {
                          setSurfaceTint({ color: "primary", strength: activeTint.strength });
                        } else {
                          setSurfaceTint({
                            color: activePrimary?.light ?? "#2563eb",
                            strength: activeTint.strength,
                          });
                        }
                        refresh();
                      }}
                    >
                      Follow primary
                    </gz-switch>
                  `
                : nothing
            }
          </div>

          ${
            activeTint
              ? html`
                  <div class="control-group">
                    <span class="control-label">Strength</span>
                    <gz-segmented
                      size="sm"
                      label="Surface tint strength"
                      .value=${activeTint.strength}
                      @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                        const nextStrength = event.detail.value;
                        if (isSurfaceTintStrength(nextStrength)) {
                          setSurfaceTint({ color: activeTint.color, strength: nextStrength });
                          refresh();
                        }
                      }}
                    >
                      <gz-segmented-item value="subtle">Subtle</gz-segmented-item>
                      <gz-segmented-item value="medium">Medium</gz-segmented-item>
                      <gz-segmented-item value="strong">Strong</gz-segmented-item>
                    </gz-segmented>
                  </div>

                  ${
                    activeTint.color !== "primary"
                      ? html`
                          <div
                            class="primary-preset-list"
                            role="group"
                            aria-label="Surface tint presets"
                          >
                            ${COLOR_PRESETS.map((preset) => {
                              const pressed = isSurfaceTintPresetActive(preset.value, activeTint);
                              return html`
                                <button
                                  type="button"
                                  class="primary-preset-btn"
                                  aria-pressed=${pressed ? "true" : "false"}
                                  @click=${() => {
                                    tintHexDraft = "";
                                    tintHexDirty = false;
                                    tintHexError = "";
                                    setSurfaceTint({
                                      color: preset.value,
                                      strength: activeTint.strength,
                                    });
                                    refresh();
                                  }}
                                >
                                  <span
                                    class="primary-preset-dot"
                                    style=${`background-color: ${preset.swatch};`}
                                    aria-hidden="true"
                                  ></span>
                                  <span>${preset.label}</span>
                                </button>
                              `;
                            })}
                          </div>

                          <div class="stack-sm">
                            <div class="primary-picker-row">
                              <input
                                type="color"
                                class="color-input-native"
                                aria-label="Custom surface tint color picker"
                                .value=${nativeTintColorValue}
                                @input=${(event: Event) => {
                                  const target = event.target as HTMLInputElement;
                                  tintHexDraft = target.value;
                                  tintHexDirty = false;
                                  tintHexError = "";
                                  setSurfaceTint({
                                    color: target.value,
                                    strength: activeTint.strength,
                                  });
                                  refresh();
                                }}
                              />
                              <gz-input
                                size="sm"
                                class="primary-hex-input"
                                aria-label="Custom surface tint hex color"
                                placeholder="#2563eb"
                                .value=${displayTintHex}
                                ?invalid=${tintHexError.length > 0}
                                @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                                  const raw = event.detail.value.trim();
                                  tintHexDraft = event.detail.value;
                                  tintHexDirty = true;
                                  tintHexError = "";
                                  if (/^#?[0-9a-f]{6}$/i.test(raw)) {
                                    const normalized = raw.startsWith("#") ? raw : `#${raw}`;
                                    setSurfaceTint({
                                      color: normalized,
                                      strength: activeTint.strength,
                                    });
                                  }
                                  refresh();
                                }}
                                @gz-change=${(event: CustomEvent<InputEventDetail>) => {
                                  const raw = event.detail.value.trim();
                                  if (raw === "") {
                                    tintHexDraft = "";
                                    tintHexDirty = false;
                                    tintHexError = "";
                                    resetSurfaceTint();
                                    refresh();
                                    return;
                                  }
                                  const candidate = /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(raw)
                                    ? `#${raw}`
                                    : raw;
                                  const resolved = setSurfaceTint({
                                    color: candidate,
                                    strength: activeTint.strength,
                                  });
                                  if (resolved) {
                                    tintHexDraft = "";
                                    tintHexDirty = false;
                                    tintHexError = "";
                                  } else {
                                    tintHexError = "Enter a valid hex color such as #2563eb.";
                                  }
                                  refresh();
                                }}
                              ></gz-input>
                            </div>
                            ${
                              tintHexError
                                ? html`<span class="primary-hex-error" role="alert"
                                    >${tintHexError}</span
                                  >`
                                : nothing
                            }
                          </div>
                        `
                      : nothing
                  }
                `
              : nothing
          }

          <div class="primary-palette-readout" aria-live="polite">
            ${
              activeTintPalette
                ? html`
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style=${`background-color: ${activeTintPalette.light.canvas}; color: #111113;`}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="control-label">Light</span>
                      <span class="mono">${activeTintPalette.light.canvas}</span>
                      <gz-badge
                        variant=${activeTintPalette.light.contrast >= 4.5 ? "success" : "warning"}
                      >
                        ${formatContrastRatio(activeTintPalette.light.contrast)}
                      </gz-badge>
                    </div>
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style=${`background-color: ${activeTintPalette.dark.canvas}; color: #f2f2f5;`}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="control-label">Dark</span>
                      <span class="mono">${activeTintPalette.dark.canvas}</span>
                      <gz-badge
                        variant=${activeTintPalette.dark.contrast >= 4.5 ? "success" : "warning"}
                      >
                        ${formatContrastRatio(activeTintPalette.dark.contrast)}
                      </gz-badge>
                    </div>
                  `
                : html`
                    <div class="primary-shade-item">
                      <span
                        class="primary-shade-chip"
                        style="background-color: var(--gz-bg-canvas); color: var(--gz-fg-primary);"
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span class="muted">
                        ${
                          activeTint?.color === "primary"
                            ? html`Following primary (monochrome)`
                            : html`Default neutral (<code>--gz-bg-canvas</code>)`
                        }
                      </span>
                    </div>
                  `
            }
          </div>

          <div class="primary-preview-panel">
            <div class="surface-tint-preview-grid">
              <gz-card variant="tinted" padding="sm">
                <span slot="header" class="card-title">Accent tinted card</span>
                <div class="stack-sm">
                  <div class="row">
                    <gz-badge variant="accent">Accent</gz-badge>
                  </div>
                  <p class="small-muted">
                    Reads <code>--gz-accent-bg</code> and <code>--gz-accent-border</code> from the
                    active primary color.
                  </p>
                </div>
              </gz-card>
              <gz-card variant="subtle" padding="sm">
                <span slot="header" class="card-title">Neutral subtle card</span>
                <p class="small-muted">
                  Reads <code>--gz-bg-subtle</code> and shifts with <code>--gz-surface-tint</code>.
                </p>
              </gz-card>
            </div>
            <gz-banner variant="accent" heading="Accent callout">
              Local accent surfaces use <code>--gz-accent-bg</code>,
              <code>--gz-accent-border</code>, and <code>--gz-accent-text</code>.
            </gz-banner>
          </div>
        </div>

        ${renderSnippet(SURFACE_TINT_CSS_SNIPPET, "Copy CSS", {
          label: "CSS custom properties",
          language: "css",
        })}
        ${renderSnippet(SURFACE_TINT_JS_SNIPPET, "Copy JS", {
          label: "Theme API",
          language: "ts",
        })}
      </section>

      <section class="doc-section" aria-labelledby="scoped-themes">
        <h2 id="scoped-themes">Scoped Light and Dark subtrees</h2>
        <p class="muted">
          Set <code>data-theme="light"</code> or <code>data-theme="dark"</code> on any container to
          override the theme without JavaScript.
        </p>
        <div class="theme-preview-split">
          <div class="theme-preview-surface" data-theme="light">
            <span class="card-title">Light surface</span>
            <p class="card-copy">
              Canvas <code>#ffffff</code>, primary ink <code>#111113</code>.
            </p>
            <div class="row">
              <gz-button size="sm">Deploy</gz-button>
              <gz-button size="sm" variant="secondary">Inspect</gz-button>
            </div>
          </div>
          <div class="theme-preview-surface" data-theme="dark">
            <span class="card-title">Dark surface</span>
            <p class="card-copy">
              Canvas <code>#0b0b0d</code>, primary ink <code>#f2f2f5</code>.
            </p>
            <div class="row">
              <gz-button size="sm">Deploy</gz-button>
              <gz-button size="sm" variant="secondary">Inspect</gz-button>
            </div>
          </div>
        </div>
        ${renderSnippet(SCOPED_THEME_SNIPPET)}
      </section>
    </article>
  `;
}

function renderTypographyPage(routeHref: string, onJump: (id: string) => void): TemplateResult {
  const headings: readonly TocHeading[] = [
    { id: "font-families", label: "Self-hosted font families" },
    { id: "type-scale", label: "Fixed rem type scale" },
    { id: "prose-container", label: "Prose flow (.gz-prose)" },
  ];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/foundations/color">Foundations</a>
          <span aria-hidden="true">/</span>
          <span>Typography</span>
        </nav>
        <h1>Typography</h1>
        <p class="lead">
          Self-hosted Inter Variable and JetBrains Mono Variable. Zero external font requests.
        </p>
      </header>

      ${renderInlineToc(headings, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="font-families">
        <h2 id="font-families">Self-hosted font families</h2>
        <div class="grid-2">
          <gz-card variant="default">
            <span slot="header" class="card-title">Inter Variable</span>
            <div class="stack-sm">
              <span class="type-token">--gz-font-sans</span>
              <p class="card-copy">
                Default sans font. OpenType <code>cv02</code>, <code>cv03</code>,
                <code>cv04</code>, and <code>cv11</code> keep digits and single-story a distinct.
              </p>
            </div>
          </gz-card>
          <gz-card variant="default">
            <span slot="header" class="card-title">JetBrains Mono Variable</span>
            <div class="stack-sm">
              <span class="type-token">--gz-font-mono</span>
              <p class="mono card-copy">
                sha256:9f84b2c7 · 142.8 ms · 2026-12-06T07:06:26Z
              </p>
              <p class="card-copy">
                Monospace font with <code>tabular-nums</code> so numeric columns align.
              </p>
            </div>
          </gz-card>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="type-scale">
        <h2 id="type-scale">Fixed rem type scale</h2>
        <p class="muted">
          Rem sizes scale with the browser root font size. Headings use
          <code>line-height: 1.25</code> and body uses <code>1.6</code>.
        </p>
        <div class="type-list">
          ${TYPE_SCALE.map(
            ([token, size, sample]) => html`
              <div class="type-row">
                <div class="stack-sm">
                  <span class="type-token">${token}</span>
                  <span class="small-muted">${size}</span>
                </div>
                <span style=${`font-size: var(${token}); line-height: 1.35;`}>${sample}</span>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="doc-section" aria-labelledby="prose-container">
        <h2 id="prose-container">Prose flow (.gz-prose)</h2>
        <p class="muted">
          Add <code>.gz-prose</code> (from <code>base.css</code>) for a 68ch line width and vertical
          spacing. <code>base.css</code> also styles <code>&lt;kbd&gt;</code> globally.
        </p>
        <div class="stage-canvas">
          <div class="gz-prose">
            <h3>Webhook signature verification</h3>
            <p>
              Every outbound webhook includes an <code>X-Cakework-Signature-256</code> header
              computed with HMAC-SHA256. Verify the digest using a constant-time comparison before
              parsing the JSON payload.
            </p>
            <p>
              Press <kbd>⌘</kbd> <kbd>K</kbd> to search, <kbd>Shift</kbd> <kbd>P</kbd> to filter
              deliveries, or <kbd>Esc</kbd> to close the panel.
            </p>
            <blockquote>
              Rotate signing secrets before decommissioning a shared CI runner. Previous keys remain
              valid for 24 hours so in-flight deployments finish without errors.
            </blockquote>
          </div>
        </div>
      </section>
    </article>
  `;
}

function renderSpacingPage(routeHref: string, onJump: (id: string) => void): TemplateResult {
  const headings: readonly TocHeading[] = [
    { id: "spacing-scale", label: "4px spacing scale" },
    { id: "control-heights", label: "Control heights" },
    { id: "radii", label: "Border radii" },
    { id: "zero-margin", label: "Zero-margin composition" },
  ];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/foundations/color">Foundations</a>
          <span aria-hidden="true">/</span>
          <span>Spacing and Layout</span>
        </nav>
        <h1>Spacing and Layout</h1>
        <p class="lead">
          4px (<code>0.25rem</code>) scale with 6px and 10px half-steps. Components have zero
          external margins.
        </p>
      </header>

      ${renderInlineToc(headings, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="spacing-scale">
        <h2 id="spacing-scale">4px spacing scale</h2>
        <div class="stage">
          <div class="scale-list">
            ${SPACE_SCALE.map(
              ([token, rem, px]) => html`
                <div class="scale-row">
                  <span class="type-token">${token}</span>
                  <span class="type-token">${rem} (${px})</span>
                  <div class="scale-bar" style=${`width: var(${token});`}></div>
                </div>
              `,
            )}
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="control-heights">
        <h2 id="control-heights">Control heights</h2>
        <p class="muted">
          Buttons, inputs, selects, tabs, and segmented controls share these heights so inline rows
          align.
        </p>
        <gz-table>
          <table>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Value</th>
                <th scope="col">Usage</th>
              </tr>
            </thead>
            <tbody>
              ${CONTROL_HEIGHTS.map(
                ([token, value, usage]) => html`
                  <tr>
                    <td class="mono">${token}</td>
                    <td class="mono">${value}</td>
                    <td>${usage}</td>
                  </tr>
                `,
              )}
            </tbody>
          </table>
        </gz-table>
      </section>

      <section class="doc-section" aria-labelledby="radii">
        <h2 id="radii">Border radii</h2>
        <div class="radius-grid">
          ${RADII.map(
            ([token, value, note]) => html`
              <div class="radius-sample" style=${`border-radius: var(${token});`}>
                <span class="swatch-name">${token}</span>
                <span class="mono small-muted">${value}</span>
                <span class="swatch-role">${note}</span>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="doc-section" aria-labelledby="zero-margin">
        <h2 id="zero-margin">Zero-margin composition</h2>
        <div class="gz-prose">
          <p>
            Components own padding only. Space siblings from the parent with CSS <code>gap</code>
            and <code>--gz-space-*</code>.
          </p>
        </div>
        ${renderSnippet(LAYOUT_SNIPPET)}
      </section>
    </article>
  `;
}

function renderMotionPage(
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  const headings: readonly TocHeading[] = [
    { id: "durations-and-curves", label: "Durations and easing curves" },
    { id: "interactive-preview", label: "Interactive motion preview" },
    { id: "elevation", label: "Elevation scale" },
    { id: "reduced-motion", label: "Reduced motion" },
  ];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/foundations/color">Foundations</a>
          <span aria-hidden="true">/</span>
          <span>Motion and Elevation</span>
        </nav>
        <h1>Motion and Elevation</h1>
        <p class="lead">Three durations, four easing curves, and three shadows.</p>
      </header>

      ${renderInlineToc(headings, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="durations-and-curves">
        <h2 id="durations-and-curves">Durations and easing curves</h2>
        <gz-table>
          <table>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">Value</th>
                <th scope="col">Role</th>
              </tr>
            </thead>
            <tbody>
              ${MOTION_DURATIONS.map(
                ([token, value, role]) => html`
                  <tr>
                    <td class="mono">${token}</td>
                    <td class="mono">${value}</td>
                    <td>${role}</td>
                  </tr>
                `,
              )}
              ${MOTION_CURVES.map(
                ([token, value, role]) => html`
                  <tr>
                    <td class="mono">${token}</td>
                    <td class="mono">${value}</td>
                    <td>${role}</td>
                  </tr>
                `,
              )}
            </tbody>
          </table>
        </gz-table>
      </section>

      <section class="doc-section" aria-labelledby="interactive-preview">
        <h2 id="interactive-preview">Interactive motion preview</h2>
        <div class="stage">
          <div class="row">
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                motionExpanded = !motionExpanded;
                refresh();
              }}
            >
              ${motionExpanded ? "Reset motion tracks" : "Play motion tracks"}
            </gz-button>
          </div>
          <div class="stack">
            ${MOTION_CURVES.map(
              ([token, , role]) => html`
                <div class="motion-track-row">
                  <div class="stack-sm">
                    <span class="type-token">${token}</span>
                    <span class="small-muted">${role}</span>
                  </div>
                  <div class="motion-track" data-active=${motionExpanded ? "true" : "false"}>
                    <span
                      class="motion-puck"
                      style=${`transition-timing-function: var(${token});`}
                    ></span>
                  </div>
                </div>
              `,
            )}
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="elevation">
        <h2 id="elevation">Elevation scale</h2>
        <div class="grid-3">
          ${ELEVATIONS.map(
            ([token, description]) => html`
              <div class="elevation-card" style=${`box-shadow: var(${token});`}>
                <span class="swatch-name">${token}</span>
                <p class="card-copy">${description}</p>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="doc-section" aria-labelledby="reduced-motion">
        <h2 id="reduced-motion">Reduced motion</h2>
        <div class="gz-prose">
          <p>
            Under <code>prefers-reduced-motion: reduce</code>, CSS animations collapse to
            <code>0.01ms</code>, JS size and slide animations skip, and overlays fade in
            <code>100ms</code>.
          </p>
        </div>
      </section>
    </article>
  `;
}

export function renderPrimaryColorPopover(
  onRefresh: () => void,
  showLabel: boolean,
): TemplateResult {
  const activeConfig = getPrimaryColor();
  const activePalette = activeConfig ? resolvePrimaryPalette(activeConfig) : null;
  const matchedPreset = PRIMARY_PRESETS.find((preset) =>
    isPrimaryPresetActive(preset, activeConfig, activePalette),
  );
  const triggerLabel = matchedPreset ? matchedPreset.label : (activeConfig?.light ?? "Monochrome");
  const pickerHex = activeConfig?.light ?? "#141417";
  const hexValue = headerPrimaryDirty ? headerPrimaryDraft : (activeConfig?.light ?? "");
  const activeTint = getSurfaceTint();
  const matchedTintPreset =
    activeTint && activeTint.color !== "primary"
      ? COLOR_PRESETS.find((preset) => isSurfaceTintPresetActive(preset.value, activeTint))
      : undefined;
  const tintStatusLabel =
    activeTint === null
      ? "Neutral"
      : activeTint.color === "primary"
        ? activeConfig
          ? `Primary · ${activeTint.strength}`
          : "Primary (mono)"
        : `${matchedTintPreset ? matchedTintPreset.label : activeTint.color} · ${activeTint.strength}`;
  const headerTintColor = activeTint && activeTint.color !== "primary" ? activeTint.color : "";
  const headerTintPickerHex =
    headerTintColor && /^#[0-9a-f]{6}$/i.test(headerTintColor) ? headerTintColor : "#2563eb";
  const headerTintHexValue = headerTintDirty ? headerTintDraft : headerTintColor;

  return html`
    <gz-popover class="header-primary-popover" placement="bottom-end" offset="8">
      <button
        slot="trigger"
        type="button"
        class="header-primary-trigger"
        aria-label=${`Primary color: ${triggerLabel}`}
      >
        <span class="header-primary-swatch" aria-hidden="true"></span>
        ${showLabel ? html`<span class="header-primary-label">${triggerLabel}</span>` : nothing}
        <svg
          class="header-primary-chevron"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 6l4 4 4-4"></path>
        </svg>
      </button>

      <div class="header-primary-panel">
        <div class="row-between">
          <span class="header-primary-title">Primary color</span>
          <gz-button
            size="sm"
            variant="ghost"
            ?disabled=${activeConfig === null}
            @click=${() => {
              headerPrimaryDirty = false;
              headerPrimaryDraft = "";
              headerPrimaryError = "";
              resetPrimaryColor();
            }}
          >
            Reset
          </gz-button>
        </div>

        <div class="header-primary-presets" role="group" aria-label="Primary color presets">
          ${PRIMARY_PRESETS.map((preset) => {
            const active = isPrimaryPresetActive(preset, activeConfig, activePalette);
            return html`
              <button
                type="button"
                class="primary-preset-btn"
                aria-pressed=${active ? "true" : "false"}
                @click=${() => {
                  headerPrimaryDirty = false;
                  headerPrimaryDraft = preset.value ?? "";
                  headerPrimaryError = "";
                  if (preset.value === null) {
                    resetPrimaryColor();
                  } else {
                    setPrimaryColor(preset.value);
                  }
                }}
              >
                <span
                  class="primary-preset-dot"
                  style=${`background-color: ${preset.swatch};`}
                  aria-hidden="true"
                ></span>
                <span>${preset.label}</span>
              </button>
            `;
          })}
        </div>

        <div class="header-primary-custom">
          <input
            type="color"
            class="color-input-native"
            aria-label="Custom primary color picker"
            .value=${pickerHex}
            @input=${(event: Event) => {
              const target = event.target as HTMLInputElement;
              headerPrimaryDirty = false;
              headerPrimaryDraft = target.value;
              headerPrimaryError = "";
              setPrimaryColor(target.value);
            }}
          />
          <gz-input
            size="sm"
            class="header-primary-hex"
            aria-label="Custom primary hex color"
            placeholder="#2563eb"
            .value=${hexValue}
            ?invalid=${headerPrimaryError.length > 0}
            @gz-input=${(event: CustomEvent<InputEventDetail>) => {
              const raw = event.detail.value.trim();
              headerPrimaryDraft = event.detail.value;
              headerPrimaryDirty = true;
              if (raw === "") {
                headerPrimaryError = "";
                headerPrimaryDirty = false;
                resetPrimaryColor();
                return;
              }
              const parsed = resolvePrimaryPalette(raw);
              if (parsed) {
                headerPrimaryError = "";
                setPrimaryColor(raw);
              } else {
                headerPrimaryError = "Enter a valid hex color.";
                onRefresh();
              }
            }}
          ></gz-input>
        </div>

        ${
          headerPrimaryError
            ? html`<span class="primary-hex-error">${headerPrimaryError}</span>`
            : nothing
        }

        ${
          activePalette
            ? html`
                <div class="header-primary-readout">
                  <div class="header-primary-shade">
                    <span
                      class="primary-shade-chip"
                      style=${`background-color: ${activePalette.light.color}; color: ${activePalette.light.fg};`}
                      aria-hidden="true"
                      >Aa</span
                    >
                    <span class="mono">L ${activePalette.light.color}</span>
                    <span class="mono small-muted">${activePalette.light.contrast.toFixed(1)}:1</span>
                  </div>
                  <div class="header-primary-shade">
                    <span
                      class="primary-shade-chip"
                      style=${`background-color: ${activePalette.dark.color}; color: ${activePalette.dark.fg};`}
                      aria-hidden="true"
                      >Aa</span
                    >
                    <span class="mono">D ${activePalette.dark.color}</span>
                    <span class="mono small-muted">${activePalette.dark.contrast.toFixed(1)}:1</span>
                  </div>
                </div>
              `
            : html`<span class="small-muted">Default monochrome</span>`
        }

        <gz-divider></gz-divider>

        <div class="header-tint-section">
          <div class="row-between">
            <span class="header-primary-title">Surface tint</span>
            <span class="mono small-muted">${tintStatusLabel}</span>
          </div>

          <gz-switch
            ?checked=${activeTint !== null}
            @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
              headerTintDraft = "";
              headerTintDirty = false;
              headerTintError = "";
              if (event.detail.checked) {
                setSurfaceTint({ color: "primary", strength: "subtle" });
              } else {
                resetSurfaceTint();
              }
            }}
          >
            Tint surfaces
          </gz-switch>

          ${
            activeTint
              ? html`
                  <gz-switch
                    ?checked=${activeTint.color === "primary"}
                    @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                      headerTintDraft = "";
                      headerTintDirty = false;
                      headerTintError = "";
                      if (event.detail.checked) {
                        setSurfaceTint({ color: "primary", strength: activeTint.strength });
                      } else {
                        setSurfaceTint({
                          color: activeConfig?.light ?? "#2563eb",
                          strength: activeTint.strength,
                        });
                      }
                    }}
                  >
                    Follow primary
                  </gz-switch>

                  <gz-segmented
                    size="sm"
                    label="Surface tint strength"
                    .value=${activeTint.strength}
                    @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                      const nextStrength = event.detail.value;
                      if (isSurfaceTintStrength(nextStrength)) {
                        setSurfaceTint({ color: activeTint.color, strength: nextStrength });
                      }
                    }}
                  >
                    <gz-segmented-item value="subtle">Subtle</gz-segmented-item>
                    <gz-segmented-item value="medium">Medium</gz-segmented-item>
                    <gz-segmented-item value="strong">Strong</gz-segmented-item>
                  </gz-segmented>

                  ${
                    activeTint.color !== "primary"
                      ? html`
                          <div
                            class="header-primary-presets"
                            role="group"
                            aria-label="Surface tint presets"
                          >
                            ${COLOR_PRESETS.map((preset) => {
                              const active = isSurfaceTintPresetActive(preset.value, activeTint);
                              return html`
                                <button
                                  type="button"
                                  class="primary-preset-btn"
                                  aria-pressed=${active ? "true" : "false"}
                                  @click=${() => {
                                    headerTintDraft = "";
                                    headerTintDirty = false;
                                    headerTintError = "";
                                    setSurfaceTint({
                                      color: preset.value,
                                      strength: activeTint.strength,
                                    });
                                  }}
                                >
                                  <span
                                    class="primary-preset-dot"
                                    style=${`background-color: ${preset.swatch};`}
                                    aria-hidden="true"
                                  ></span>
                                  <span>${preset.label}</span>
                                </button>
                              `;
                            })}
                          </div>

                          <div class="header-primary-custom">
                            <input
                              type="color"
                              class="color-input-native"
                              aria-label="Custom surface tint color picker"
                              .value=${headerTintPickerHex}
                              @input=${(event: Event) => {
                                const target = event.target as HTMLInputElement;
                                headerTintDraft = target.value;
                                headerTintDirty = false;
                                headerTintError = "";
                                setSurfaceTint({
                                  color: target.value,
                                  strength: activeTint.strength,
                                });
                              }}
                            />
                            <gz-input
                              size="sm"
                              class="header-primary-hex"
                              aria-label="Custom surface tint hex color"
                              placeholder="#2563eb"
                              .value=${headerTintHexValue}
                              ?invalid=${headerTintError.length > 0}
                              @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                                const raw = event.detail.value.trim();
                                headerTintDraft = event.detail.value;
                                headerTintDirty = true;
                                headerTintError = "";
                                if (/^#?[0-9a-f]{6}$/i.test(raw)) {
                                  const normalized = raw.startsWith("#") ? raw : `#${raw}`;
                                  setSurfaceTint({
                                    color: normalized,
                                    strength: activeTint.strength,
                                  });
                                  return;
                                }
                                onRefresh();
                              }}
                              @gz-change=${(event: CustomEvent<InputEventDetail>) => {
                                const raw = event.detail.value.trim();
                                if (raw === "") {
                                  headerTintDraft = "";
                                  headerTintDirty = false;
                                  headerTintError = "";
                                  resetSurfaceTint();
                                  return;
                                }
                                const candidate = /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(raw)
                                  ? `#${raw}`
                                  : raw;
                                const resolved = setSurfaceTint({
                                  color: candidate,
                                  strength: activeTint.strength,
                                });
                                if (resolved) {
                                  headerTintDraft = "";
                                  headerTintDirty = false;
                                  headerTintError = "";
                                } else {
                                  headerTintError = "Enter a valid hex color such as #2563eb.";
                                }
                                onRefresh();
                              }}
                            ></gz-input>
                          </div>

                          ${
                            headerTintError
                              ? html`<span class="primary-hex-error" role="alert"
                                  >${headerTintError}</span
                                >`
                              : nothing
                          }
                        `
                      : nothing
                  }
                `
              : nothing
          }
        </div>
      </div>
    </gz-popover>
  `;
}

export function renderFoundationPage(
  page: FoundationPageId,
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  switch (page) {
    case "color":
      return renderColorPage(routeHref, onJump, refresh);
    case "typography":
      return renderTypographyPage(routeHref, onJump);
    case "spacing":
      return renderSpacingPage(routeHref, onJump);
    case "motion":
      return renderMotionPage(routeHref, onJump, refresh);
  }
}
