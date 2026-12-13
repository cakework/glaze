import { html, nothing, type TemplateResult } from "lit";
import {
  getPrimaryColor,
  getSurfaceTint,
  type InputEventDetail,
  isSurfaceTintStrength,
  type PrimaryColorConfig,
  type ResolvedPrimaryPalette,
  type ResolvedSurfaceTint,
  resetPrimaryColor,
  resetSurfaceTint,
  resolvePrimaryPalette,
  resolveSurfaceTint,
  type SegmentedChangeDetail,
  type SurfaceTintConfig,
  type SwitchChangeDetail,
  setPrimaryColor,
  setSurfaceTint,
} from "../../src/index.js";

export type ColorControlsMode = "page" | "popover";

export interface ColorPreset<T extends string | null = string | null> {
  readonly label: string;
  readonly value: T;
  readonly swatch: string;
}

const COLOR_PRESETS: readonly ColorPreset<string>[] = [
  { label: "Cobalt", value: "#2563eb", swatch: "#2563eb" },
  { label: "Emerald", value: "#10b981", swatch: "#10b981" },
  { label: "Teal", value: "#0f766e", swatch: "#0f766e" },
  { label: "Forest", value: "#15803d", swatch: "#15803d" },
  { label: "Indigo", value: "#4f46e5", swatch: "#4f46e5" },
  { label: "Crimson", value: "#be123c", swatch: "#be123c" },
  { label: "Amber", value: "#d97706", swatch: "#d97706" },
];

const SURFACE_TINT_PRESETS: readonly ColorPreset<string>[] = [
  { label: "Slate", value: "#475569", swatch: "#475569" },
  ...COLOR_PRESETS,
];

export const PRIMARY_PRESETS: readonly ColorPreset[] = [
  { label: "Monochrome", value: null, swatch: "#13161a" },
  ...COLOR_PRESETS,
];

const HEX6_PATTERN = /^#[0-9a-f]{6}$/i;
const HEX6_INPUT_PATTERN = /^#?[0-9a-f]{6}$/i;
const HEX_COMMIT_PATTERN = /^[0-9a-f]{3}([0-9a-f]{3})?$/i;
const INVALID_HEX_MESSAGE = "Enter a valid hex color such as #2563eb.";

interface HexDraft {
  value: string;
  dirty: boolean;
  error: string;
}

function createHexDraft(): HexDraft {
  return { value: "", dirty: false, error: "" };
}

function clearHexDraft(draft: HexDraft, value = ""): void {
  draft.value = value;
  draft.dirty = false;
  draft.error = "";
}

const primaryDrafts: Record<ColorControlsMode, HexDraft> = {
  page: createHexDraft(),
  popover: createHexDraft(),
};

const tintDrafts: Record<ColorControlsMode, HexDraft> = {
  page: createHexDraft(),
  popover: createHexDraft(),
};

function resolveNativeHex(candidates: readonly (string | undefined)[], fallback: string): string {
  for (const candidate of candidates) {
    if (candidate && HEX6_PATTERN.test(candidate)) {
      return candidate;
    }
  }
  return fallback;
}

function isSurfaceTintPresetActive(
  presetValue: string,
  activeTint: SurfaceTintConfig | null,
): boolean {
  return activeTint !== null && activeTint.color.toLowerCase() === presetValue.toLowerCase();
}

export function isPrimaryPresetActive(
  preset: ColorPreset,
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

export function formatContrastRatio(contrast: number): string {
  return `${contrast.toFixed(1)}:1`;
}

export function resolveActiveSurfaceTint(
  activeTint: SurfaceTintConfig | null,
  activePrimary: PrimaryColorConfig | null,
): ResolvedSurfaceTint | null {
  if (!activeTint) {
    return null;
  }
  if (activeTint.color === "primary") {
    return activePrimary
      ? resolveSurfaceTint({ color: activePrimary.light, strength: activeTint.strength })
      : null;
  }
  return resolveSurfaceTint(activeTint);
}

function renderPresetGroup<T extends ColorPreset>(
  mode: ColorControlsMode,
  ariaLabel: string,
  presets: readonly T[],
  isActive: (preset: T) => boolean,
  onSelect: (preset: T) => void,
): TemplateResult {
  const listClass = mode === "popover" ? "header-primary-presets" : "primary-preset-list";
  return html`
    <div class=${listClass} role="group" aria-label=${ariaLabel}>
      ${presets.map((preset) => {
        const active = isActive(preset);
        return html`
          <gz-button
            size="sm"
            variant=${active ? "primary" : "secondary"}
            .pressed=${active}
            @click=${() => onSelect(preset)}
          >
            <span
              slot="prefix"
              class="primary-preset-dot"
              style=${`background-color: ${preset.swatch};`}
              aria-hidden="true"
            ></span>
            ${preset.label}
          </gz-button>
        `;
      })}
    </div>
  `;
}

interface HexPickerOptions {
  readonly mode: ColorControlsMode;
  readonly draft: HexDraft;
  readonly displayHex: string;
  readonly nativeColorValue: string;
  readonly pickerAriaLabel: string;
  readonly inputAriaLabel: string;
  readonly resetOnEmptyInput: boolean;
  readonly onApplyColor: (hex: string) => unknown;
  readonly onReset: () => void;
  readonly onRefresh: () => void;
  readonly trailing?: TemplateResult;
}

function renderHexPickerRow(options: HexPickerOptions): TemplateResult {
  const isPopover = options.mode === "popover";
  const row = html`
    <div class=${isPopover ? "header-primary-custom" : "primary-picker-row"}>
      <input
        type="color"
        class="color-input-native"
        aria-label=${options.pickerAriaLabel}
        .value=${options.nativeColorValue}
        @input=${(event: Event) => {
          const target = event.target as HTMLInputElement;
          clearHexDraft(options.draft, target.value);
          options.onApplyColor(target.value);
          options.onRefresh();
        }}
      />
      <gz-input
        size="sm"
        class=${isPopover ? "header-primary-hex" : "primary-hex-input"}
        aria-label=${options.inputAriaLabel}
        placeholder="#2563eb"
        .value=${options.displayHex}
        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
          const raw = event.detail.value.trim();
          options.draft.value = event.detail.value;
          options.draft.dirty = true;
          options.draft.error = "";
          if (raw === "" && options.resetOnEmptyInput) {
            options.draft.dirty = false;
            options.onReset();
            options.onRefresh();
            return;
          }
          if (HEX6_INPUT_PATTERN.test(raw)) {
            const normalized = raw.startsWith("#") ? raw : `#${raw}`;
            options.onApplyColor(normalized);
          }
          options.onRefresh();
        }}
        @gz-change=${(event: CustomEvent<InputEventDetail>) => {
          const raw = event.detail.value.trim();
          if (raw === "") {
            clearHexDraft(options.draft);
            options.onReset();
            options.onRefresh();
            return;
          }
          const candidate = HEX_COMMIT_PATTERN.test(raw) ? `#${raw}` : raw;
          const resolved = options.onApplyColor(candidate);
          if (resolved) {
            clearHexDraft(options.draft);
          } else {
            options.draft.error = INVALID_HEX_MESSAGE;
          }
          options.onRefresh();
        }}
      ></gz-input>
      ${options.trailing ?? nothing}
    </div>
  `;

  const error = options.draft.error
    ? html`<span class="primary-hex-error" role="alert">${options.draft.error}</span>`
    : nothing;

  return isPopover ? html`${row}${error}` : html`<div class="stack-sm">${row}${error}</div>`;
}

interface ShadeEntry {
  readonly label: string;
  readonly shortLabel: string;
  readonly bg: string;
  readonly fg: string;
  readonly contrast: number;
}

function renderPaletteReadout(
  mode: ColorControlsMode,
  shades: readonly ShadeEntry[] | null,
  fallback: TemplateResult,
): TemplateResult {
  if (mode === "popover") {
    if (!shades) {
      return fallback;
    }
    return html`
      <div class="header-primary-readout">
        ${shades.map(
          (shade) => html`
            <div class="header-primary-shade">
              <span
                class="primary-shade-chip"
                style=${`background-color: ${shade.bg}; color: ${shade.fg};`}
                aria-hidden="true"
                >Aa</span
              >
              <span class="mono">${shade.shortLabel} ${shade.bg}</span>
              <span class="mono small-muted">${formatContrastRatio(shade.contrast)}</span>
            </div>
          `,
        )}
      </div>
    `;
  }

  return html`
    <div class="primary-palette-readout" aria-live="polite">
      ${
        shades
          ? shades.map(
              (shade) => html`
                <div class="primary-shade-item">
                  <span
                    class="primary-shade-chip"
                    style=${`background-color: ${shade.bg}; color: ${shade.fg};`}
                    aria-hidden="true"
                  >
                    Aa
                  </span>
                  <span class="control-label">${shade.label}</span>
                  <span class="mono">${shade.bg}</span>
                  <gz-badge variant=${shade.contrast >= 4.5 ? "success" : "warning"}>
                    ${formatContrastRatio(shade.contrast)}
                  </gz-badge>
                </div>
              `,
            )
          : fallback
      }
    </div>
  `;
}

function formatTintStatusLabel(
  activeTint: SurfaceTintConfig | null,
  activePrimary: PrimaryColorConfig | null,
): string {
  if (activeTint === null) {
    return "Neutral";
  }
  if (activeTint.color === "primary") {
    return activePrimary ? `Primary · ${activeTint.strength}` : "Primary (mono)";
  }
  const matchedPreset = COLOR_PRESETS.find((preset) =>
    isSurfaceTintPresetActive(preset.value, activeTint),
  );
  return `${matchedPreset ? matchedPreset.label : activeTint.color} · ${activeTint.strength}`;
}

export function renderPrimaryPickerControls(
  mode: ColorControlsMode,
  onRefresh: () => void,
): TemplateResult {
  const activePrimary = getPrimaryColor();
  const activePalette = activePrimary ? resolvePrimaryPalette(activePrimary) : null;
  const draft = primaryDrafts[mode];
  const displayHex = draft.dirty ? draft.value : (activePrimary?.light ?? "");
  const nativeColorValue = resolveNativeHex(
    [activePrimary?.light, activePalette?.light.color],
    "#141417",
  );

  const handleReset = (): void => {
    clearHexDraft(draft);
    resetPrimaryColor();
    onRefresh();
  };

  const shades: readonly ShadeEntry[] | null = activePalette
    ? [
        {
          label: "Light",
          shortLabel: "L",
          bg: activePalette.light.color,
          fg: activePalette.light.fg,
          contrast: activePalette.light.contrast,
        },
        {
          label: "Dark",
          shortLabel: "D",
          bg: activePalette.dark.color,
          fg: activePalette.dark.fg,
          contrast: activePalette.dark.contrast,
        },
      ]
    : null;

  const readoutFallback =
    mode === "popover"
      ? html`<span class="small-muted">Default monochrome</span>`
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
        `;

  return html`
    ${
      mode === "popover"
        ? html`
            <div class="row-between">
              <span class="header-primary-title">Primary color</span>
              <gz-button
                size="sm"
                variant="ghost"
                ?disabled=${activePrimary === null}
                @click=${handleReset}
              >
                Reset
              </gz-button>
            </div>
          `
        : nothing
    }
    ${renderPresetGroup(
      mode,
      "Primary color presets",
      PRIMARY_PRESETS,
      (preset) => isPrimaryPresetActive(preset, activePrimary, activePalette),
      (preset) => {
        clearHexDraft(draft);
        if (preset.value === null) {
          resetPrimaryColor();
        } else {
          setPrimaryColor(preset.value);
        }
        onRefresh();
      },
    )}
    ${renderHexPickerRow({
      mode,
      draft,
      displayHex,
      nativeColorValue,
      pickerAriaLabel: "Custom primary color picker",
      inputAriaLabel: "Custom primary hex color",
      resetOnEmptyInput: true,
      onApplyColor: (hex) => setPrimaryColor(hex),
      onReset: resetPrimaryColor,
      onRefresh,
      trailing:
        mode === "page"
          ? html`
              <gz-button
                size="sm"
                variant="secondary"
                ?disabled=${activePrimary === null}
                @click=${handleReset}
              >
                Reset to monochrome
              </gz-button>
            `
          : undefined,
    })}
    ${renderPaletteReadout(mode, shades, readoutFallback)}
  `;
}

export function renderSurfaceTintControls(
  mode: ColorControlsMode,
  onRefresh: () => void,
): TemplateResult {
  const activePrimary = getPrimaryColor();
  const activeTint = getSurfaceTint();
  const activeTintPalette = resolveActiveSurfaceTint(activeTint, activePrimary);
  const draft = tintDrafts[mode];
  const resolvedTintHex = activeTint && activeTint.color !== "primary" ? activeTint.color : "";
  const displayTintHex = draft.dirty ? draft.value : resolvedTintHex;
  const nativeTintColorValue = resolveNativeHex([resolvedTintHex], "#2563eb");

  const tintSwitch = html`
    <gz-switch
      ?checked=${activeTint !== null}
      @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
        clearHexDraft(draft);
        if (event.detail.checked) {
          setSurfaceTint({ color: "primary", strength: "subtle" });
        } else {
          resetSurfaceTint();
        }
        onRefresh();
      }}
    >
      Tint surfaces
    </gz-switch>
  `;

  const followPrimarySwitch = activeTint
    ? html`
        <gz-switch
          ?checked=${activeTint.color === "primary"}
          @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
            clearHexDraft(draft);
            if (event.detail.checked) {
              setSurfaceTint({ color: "primary", strength: activeTint.strength });
            } else {
              setSurfaceTint({
                color: activePrimary?.light ?? "#2563eb",
                strength: activeTint.strength,
              });
            }
            onRefresh();
          }}
        >
          Follow primary
        </gz-switch>
      `
    : nothing;

  const strengthSegmented = activeTint
    ? html`
        <gz-segmented
          size="sm"
          label="Surface tint strength"
          .value=${activeTint.strength}
          @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
            const nextStrength = event.detail.value;
            if (isSurfaceTintStrength(nextStrength)) {
              setSurfaceTint({ color: activeTint.color, strength: nextStrength });
              onRefresh();
            }
          }}
        >
          <gz-segmented-item value="subtle">Subtle</gz-segmented-item>
          <gz-segmented-item value="medium">Medium</gz-segmented-item>
          <gz-segmented-item value="strong">Strong</gz-segmented-item>
        </gz-segmented>
      `
    : nothing;

  const customTintControls =
    activeTint && activeTint.color !== "primary"
      ? html`
          ${renderPresetGroup(
            mode,
            "Surface tint presets",
            SURFACE_TINT_PRESETS,
            (preset) => isSurfaceTintPresetActive(preset.value, activeTint),
            (preset) => {
              clearHexDraft(draft);
              setSurfaceTint({
                color: preset.value,
                strength: activeTint.strength,
              });
              onRefresh();
            },
          )}
          ${renderHexPickerRow({
            mode,
            draft,
            displayHex: displayTintHex,
            nativeColorValue: nativeTintColorValue,
            pickerAriaLabel: "Custom surface tint color picker",
            inputAriaLabel: "Custom surface tint hex color",
            resetOnEmptyInput: false,
            onApplyColor: (hex) => setSurfaceTint({ color: hex, strength: activeTint.strength }),
            onReset: resetSurfaceTint,
            onRefresh,
          })}
        `
      : nothing;

  if (mode === "popover") {
    return html`
      <div class="row-between">
        <span class="header-primary-title">Surface tint</span>
        <span class="mono small-muted">${formatTintStatusLabel(activeTint, activePrimary)}</span>
      </div>
      ${tintSwitch}
      ${followPrimarySwitch}
      ${strengthSegmented}
      ${customTintControls}
    `;
  }

  const shades: readonly ShadeEntry[] | null = activeTintPalette
    ? [
        {
          label: "Light",
          shortLabel: "L",
          bg: activeTintPalette.light.canvas,
          fg: "#1e2124",
          contrast: activeTintPalette.light.contrast,
        },
        {
          label: "Dark",
          shortLabel: "D",
          bg: activeTintPalette.dark.canvas,
          fg: "#c3c4c5",
          contrast: activeTintPalette.dark.contrast,
        },
      ]
    : null;

  return html`
    <div class="control-switches">
      ${tintSwitch}
      ${followPrimarySwitch}
    </div>
    ${
      activeTint
        ? html`
            <div class="control-group">
              <span class="control-label">Strength</span>
              ${strengthSegmented}
            </div>
            ${customTintControls}
          `
        : nothing
    }
    ${renderPaletteReadout(
      "page",
      shades,
      html`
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
      `,
    )}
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

  return html`
    <gz-popover class="header-primary-popover" placement="bottom-end" offset="8">
      <gz-button
        slot="trigger"
        variant="secondary"
        size="md"
        label=${`Primary color: ${triggerLabel}`}
      >
        <span slot="prefix" class="header-primary-swatch" aria-hidden="true"></span>
        ${showLabel ? html`<span class="header-primary-label">${triggerLabel}</span>` : nothing}
        <svg
          slot="suffix"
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
      </gz-button>

      <div class="header-primary-panel">
        ${renderPrimaryPickerControls("popover", onRefresh)}
        <gz-divider></gz-divider>
        <div class="header-tint-section">
          ${renderSurfaceTintControls("popover", onRefresh)}
        </div>
      </div>
    </gz-popover>
  `;
}
