import { html, nothing, type TemplateResult } from "lit";
import {
  type BadgeVariant,
  getPrimaryColor,
  getSurfaceTint,
  type ResolvedPrimaryPalette,
  type ResolvedSurfaceTint,
  resolvePrimaryPalette,
  type TabsChangeDetail,
} from "../../src/index.js";
import { contrastRatio, parseHexColor, type Rgb } from "../../src/theme/color.js";
import type { FoundationPageId } from "../router.js";
import {
  formatContrastRatio,
  renderPrimaryPickerControls,
  renderSurfaceTintControls,
  resolveActiveSurfaceTint,
} from "./color-controls.js";
import { renderInlineToc, renderSnippet, type TocHeading } from "./introduction.js";

export {
  type ColorPreset,
  isPrimaryPresetActive,
  PRIMARY_PRESETS,
  renderPrimaryColorPopover,
} from "./color-controls.js";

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
      { token: "--gz-fg-emphasis", role: "Emphasis ink" },
      { token: "--gz-fg-primary", role: "Primary body ink" },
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
  const darkCanvas = mustParseHex(activeTintPalette?.dark.canvas ?? "#0b0e12");

  const lightAccent = mustParseHex(activePalette?.light.color ?? "#13161a");
  const lightAccentFg = mustParseHex(activePalette?.light.fg ?? "#ffffff");
  const darkAccent = mustParseHex(activePalette?.dark.color ?? "#e6e6e7");
  const darkAccentFg = mustParseHex(activePalette?.dark.fg ?? "#0b0e12");

  const lightAccentBg = mixSrgb(lightAccent, lightCanvas, 0.07);
  const lightAccentText = mixSrgb(lightAccent, [0, 0, 0], 0.82);
  const darkAccentBg = mixSrgb(darkAccent, darkCanvas, 0.13);
  const darkAccentText = mixSrgb(darkAccent, [255, 255, 255], 0.88);

  const lightBorderControl = mustParseHex(activeTintPalette?.light.borderControl ?? "#77797c");
  const darkBorderControl = mustParseHex(activeTintPalette?.dark.borderControl ?? "#717376");
  const lightBorderRatio = contrastRatio(lightBorderControl, lightCanvas);
  const darkBorderRatio = contrastRatio(darkBorderControl, darkCanvas);
  const borderPasses = lightBorderRatio >= 3 && darkBorderRatio >= 3;

  return [
    buildTextContrastRow(
      "--gz-fg-emphasis on --gz-bg-canvas",
      contrastRatio(mustParseHex("#0c0e11"), lightCanvas),
      contrastRatio(mustParseHex("#e6e6e7"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-fg-primary on --gz-bg-canvas",
      contrastRatio(mustParseHex("#1e2124"), lightCanvas),
      contrastRatio(mustParseHex("#c3c4c5"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-fg-secondary on --gz-bg-canvas",
      contrastRatio(mustParseHex("#525457"), lightCanvas),
      contrastRatio(mustParseHex("#a2a4a5"), darkCanvas),
    ),
    buildTextContrastRow(
      "--gz-fg-muted on --gz-bg-canvas",
      contrastRatio(mustParseHex("#65686b"), lightCanvas),
      contrastRatio(mustParseHex("#8b8c8f"), darkCanvas),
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
      contrastRatio(mustParseHex("#40d19b"), mixSrgb([0, 157, 140], darkCanvas, 0.14)),
    ),
    buildTextContrastRow(
      "--gz-warning-fg on --gz-warning-bg",
      contrastRatio(mustParseHex("#8a5300"), mustParseHex("#fef7e6")),
      contrastRatio(mustParseHex("#f4b85b"), mixSrgb([172, 143, 56], darkCanvas, 0.14)),
    ),
    buildTextContrastRow(
      "--gz-danger-fg on --gz-danger-bg",
      contrastRatio(mustParseHex("#b4232c"), mustParseHex("#fdf0f1")),
      contrastRatio(mustParseHex("#f97a8a"), mixSrgb([191, 84, 73], darkCanvas, 0.15)),
    ),
  ];
}

const TYPE_SCALE: ReadonlyArray<readonly [string, string, string, boolean]> = [
  ["--gz-text-3xl", "2.125rem (34px)", "Workspace configuration", true],
  ["--gz-text-2xl", "1.75rem (28px)", "Deployment history", true],
  ["--gz-text-xl", "1.375rem (22px)", "Webhook delivery", true],
  ["--gz-text-lg", "1.125rem (18px)", "Signing secret rotation", false],
  [
    "--gz-text-base",
    "1rem (16px)",
    "Body prose reads at 16px across light and dark canvases.",
    false,
  ],
  ["--gz-text-sm", "0.875rem (14px)", "Dense UI controls, table cells, and field labels.", false],
  ["--gz-text-xs", "0.8125rem (13px)", "Metadata timestamps, field hints, and badge text.", false],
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
  ["--gz-space-20", "5rem", "80px"],
  ["--gz-space-24", "6rem", "96px"],
  ["--gz-space-32", "8rem", "128px"],
];

const LAYOUT_RHYTHM: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-gutter", "clamp(1.25rem, 3vw, 2.5rem)", "Horizontal page padding across viewports"],
  ["--gz-container-gap", "clamp(1.25rem, 2.5vw, 2rem)", "Gap between grid columns and cards"],
  ["--gz-section-gap", "clamp(3.5rem, 6vw, 6rem)", "Vertical separation between major page bands"],
];

const CONTROL_HEIGHTS: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-control-sm", "1.875rem (30px)", "Compact buttons, inputs, and segmented controls"],
  ["--gz-control-md", "2.25rem (36px)", "Default interactive controls and tabs"],
  ["--gz-control-lg", "2.625rem (42px)", "Large buttons and taller form inputs"],
];

const RADII: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-radius-sm", "4px", "Checkboxes, inline tags, segmented items"],
  ["--gz-radius-md", "7px", "Buttons, inputs, tooltips, pagination"],
  ["--gz-radius-lg", "12px", "Cards, banners, dialogs, popovers, tables, toasts"],
  ["--gz-radius-full", "9999px", "Badges, switch tracks, circular thumbs"],
];

const MOTION_DURATIONS: ReadonlyArray<readonly [string, string, string]> = [
  [
    "--gz-duration-press",
    "100ms",
    "Active press feedback on buttons, toggles, and dismiss controls",
  ],
  ["--gz-duration-fast", "160ms", "Hover fills, focus rings, dismiss exits"],
  ["--gz-duration-base", "240ms", "Indicator slides, size morphs, popover open"],
  ["--gz-duration-slow", "320ms", "Dialog entry, checkmark draw, toast entrance"],
];

const MOTION_CURVES: ReadonlyArray<readonly [string, string, string]> = [
  ["--gz-ease-out", "cubic-bezier(0.16, 1, 0.3, 1)", "Entrances, exits, and state reveals"],
  ["--gz-ease-drawer", "cubic-bezier(0.32, 0.72, 0, 1)", "Drawer and sheet slide entrance"],
  ["--gz-ease-in-out", "cubic-bezier(0.4, 0, 0.2, 1)", "Morphing sizes and sliding indicators"],
  ["--gz-ease-spring", "cubic-bezier(0.22, 1.15, 0.36, 1)", "Switch thumb and icon confirmations"],
  ["--gz-ease-in", "cubic-bezier(0.55, 0, 1, 0.45)", "Subtle departure curve (<= 150ms)"],
];

const ELEVATIONS: ReadonlyArray<readonly [string, string]> = [
  ["--gz-shadow-xs", "Subtle control elevation for secondary buttons, <kbd>, and active thumbs"],
  ["--gz-shadow-sm", "Elevated cards with a 1px translucent ring and ambient shadow"],
  ["--gz-shadow-md", "Floating overlays: dialogs, drawers, menus, popovers, tooltips, and toasts"],
  ["--gz-shadow-inset", "Subtle inner shadow for inputs, textareas, selects, and control tracks"],
];

const CHARACTER_PRESETS_SNIPPET = `:root {
  /* Override display headings without changing UI controls or body prose */
  --gz-font-display: "Custom Display", var(--gz-font-sans);
  --gz-heading-weight: 500;
}`;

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
let primaryPreviewTab = "overview";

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
  const activeTintPalette = resolveActiveSurfaceTint(getSurfaceTint(), activePrimary);
  const contrastRows = buildContrastRows(activePalette, activeTintPalette);

  return html`
    <article class="doc-article">
      <header class="page-header">
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/foundations/color">Foundations</gz-breadcrumb-item>
          <gz-breadcrumb-item current>Color and Themes</gz-breadcrumb-item>
        </gz-breadcrumb>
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
          ${renderPrimaryPickerControls("page", refresh)}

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
          ${renderSurfaceTintControls("page", refresh)}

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
    { id: "character-presets", label: "Character presets" },
    { id: "section-eyebrow", label: "Section eyebrow (.gz-eyebrow)" },
    { id: "prose-container", label: "Prose flow (.gz-prose)" },
  ];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/foundations/color">Foundations</gz-breadcrumb-item>
          <gz-breadcrumb-item current>Typography</gz-breadcrumb-item>
        </gz-breadcrumb>
        <h1>Typography</h1>
        <p class="lead">
          Self-hosted Geist Variable and Geist Mono Variable. Zero external font requests.
        </p>
      </header>

      ${renderInlineToc(headings, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="font-families">
        <h2 id="font-families">Self-hosted font families</h2>
        <div class="spec-ledger">
          <div class="spec-ledger-row">
            <div class="stack-sm">
              <span class="spec-ledger-title">Geist Variable</span>
              <span class="type-token">--gz-font-sans</span>
              <span class="type-token">--gz-font-display</span>
            </div>
            <div class="stack-sm">
              <span class="font-specimen-sample font-specimen-display">
                Clear headings, controls, and body prose
              </span>
              <p class="spec-ledger-copy">
                Default sans family across headings (<code>--gz-font-display</code> at
                <code>--gz-heading-weight: 600</code>), UI controls, navigation, tables, and body
                prose.
              </p>
            </div>
          </div>
          <div class="spec-ledger-row">
            <div class="stack-sm">
              <span class="spec-ledger-title">Geist Mono Variable</span>
              <span class="type-token">--gz-font-mono</span>
            </div>
            <div class="stack-sm">
              <span class="font-specimen-sample font-specimen-mono">
                sha256:9f84b2c7 · 142.8 ms · 2026-12-06T07:06:26Z
              </span>
              <p class="spec-ledger-copy">
                Variable monospace family with <code>tabular-nums</code> so code snippets, hashes,
                and numeric columns align.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="type-scale">
        <h2 id="type-scale">Fixed rem type scale</h2>
        <p class="muted">
          Rem sizes scale with the browser root font size. Display tiers
          (<code>--gz-text-xl</code> through <code>--gz-text-3xl</code>) use
          <code>--gz-font-display</code> at <code>--gz-heading-weight</code>. Body prose uses
          <code>line-height: 1.6</code>.
        </p>
        <div class="type-list">
          ${TYPE_SCALE.map(
            ([token, size, sample, isDisplay]) => html`
              <div class="type-row">
                <div class="stack-sm">
                  <span class="type-token">${token}</span>
                  <span class="small-muted">${size}</span>
                </div>
                <span
                  class=${isDisplay ? "type-sample-display" : nothing}
                  style=${`font-size: var(${token});${isDisplay ? "" : " line-height: 1.45;"}`}
                >
                  ${sample}
                </span>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="doc-section" aria-labelledby="character-presets">
        <h2 id="character-presets">Character presets</h2>
        <p class="muted">
          Display headings use <code>--gz-font-sans</code> by default. Override
          <code>--gz-font-display</code> and <code>--gz-heading-weight</code> in CSS to customize
          heading typography globally or inside a subtree without affecting UI controls.
        </p>
        ${renderSnippet(CHARACTER_PRESETS_SNIPPET, "Copy CSS", {
          label: "Heading font override",
          language: "css",
        })}
      </section>

      <section class="doc-section" aria-labelledby="section-eyebrow">
        <h2 id="section-eyebrow">Section eyebrow (.gz-eyebrow)</h2>
        <p class="muted">
          Add <code>.gz-eyebrow</code> (from <code>base.css</code>) above section headings for
          tracked uppercase monospace category labels.
        </p>
        <div class="stage-canvas">
          <div class="stack-sm">
            <span class="gz-eyebrow">01 / Architecture</span>
            <span style="font-size: var(--gz-text-xl); font-weight: var(--gz-heading-weight); color: var(--gz-fg-emphasis); letter-spacing: -0.02em;">
              Deterministic builds across regions
            </span>
          </div>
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
    { id: "layout-rhythm", label: "Layout rhythm" },
    { id: "control-heights", label: "Control heights" },
    { id: "radii", label: "Border radii" },
    { id: "zero-margin", label: "Zero-margin composition" },
  ];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/foundations/color">Foundations</gz-breadcrumb-item>
          <gz-breadcrumb-item current>Spacing and Layout</gz-breadcrumb-item>
        </gz-breadcrumb>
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

      <section class="doc-section" aria-labelledby="layout-rhythm">
        <h2 id="layout-rhythm">Layout rhythm</h2>
        <p class="muted">
          Responsive layout tokens separate macro page bands while keeping controls compact inside
          each group.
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
              ${LAYOUT_RHYTHM.map(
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
        <p class="muted">
          Set <code>data-corners="sharp"</code> (<code>1px</code> / <code>2px</code> /
          <code>3px</code>) or <code>data-corners="soft"</code> (<code>6px</code> /
          <code>10px</code> / <code>16px</code>) on <code>&lt;html&gt;</code> or any container to
          override the default scale without JavaScript.
        </p>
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
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/foundations/color">Foundations</gz-breadcrumb-item>
          <gz-breadcrumb-item current>Motion and Elevation</gz-breadcrumb-item>
        </gz-breadcrumb>
        <h1>Motion and Elevation</h1>
        <p class="lead">Three durations, five easing curves, and four shadows.</p>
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
