import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { type IconName, icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { SlidingIndicatorController } from "../../internal/sliding-indicator.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";
import {
  getResolvedTheme,
  getTheme,
  type ResolvedTheme,
  setTheme,
  subscribeTheme,
  type ThemeMode,
} from "../../theme/theme.js";

export interface ThemeChangeDetail {
  mode: ThemeMode;
  resolved: ResolvedTheme;
}

interface ModeOption {
  readonly mode: ThemeMode;
  readonly label: string;
  readonly icon: IconName;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  { mode: "light", label: "Light", icon: "sun" },
  { mode: "dark", label: "Dark", icon: "moon" },
  { mode: "system", label: "System", icon: "monitor" },
];

export class GzThemeToggle extends LitElement {
  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        --gz-theme-toggle-border: 1px;
        --gz-theme-toggle-padding: calc(var(--gz-space-1) / 2);
        --gz-theme-toggle-radius: var(--gz-radius-md);
        --gz-theme-toggle-inner-radius: max(
          0px,
          calc(
            var(--gz-theme-toggle-radius) - var(--gz-theme-toggle-padding) -
              var(--gz-theme-toggle-border)
          )
        );
        --gz-theme-toggle-height: calc(
          var(--gz-control-md) - (var(--gz-theme-toggle-padding) + var(--gz-theme-toggle-border)) *
            2
        );
      }

      .group {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1);
        padding: var(--gz-theme-toggle-padding);
        background-color: var(--gz-bg-surface);
        border: var(--gz-theme-toggle-border) solid var(--gz-border-default);
        border-radius: var(--gz-theme-toggle-radius);
        box-shadow: var(--gz-shadow-inset);
      }

      .group[data-has-indicator="true"] {
        --gz-theme-toggle-active-bg: transparent;
        --gz-theme-toggle-active-gradient: none;
        --gz-theme-toggle-active-border: transparent;
        --gz-theme-toggle-active-shadow: none;
      }

      .indicator {
        position: absolute;
        top: var(--gz-theme-toggle-padding);
        bottom: var(--gz-theme-toggle-padding);
        left: 0;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-theme-toggle-inner-radius);
        background-color: var(--gz-bg-elevated);
        background-image: var(--gz-surface-gradient);
        box-shadow: var(--gz-shadow-xs);
        pointer-events: none;
        opacity: 0;
      }

      .group[data-animate="true"] .indicator {
        transition:
          transform var(--gz-duration-base) var(--gz-ease-in-out),
          width var(--gz-duration-base) var(--gz-ease-in-out);
      }

      .group[data-has-indicator="true"] .indicator {
        opacity: 1;
      }

      .option {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--gz-space-1_5);
        height: var(--gz-theme-toggle-height);
        min-width: var(--gz-theme-toggle-height);
        padding: 0 var(--gz-space-2);
        border: 1px solid transparent;
        border-radius: var(--gz-theme-toggle-inner-radius);
        background-color: transparent;
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .option:hover:not([aria-pressed="true"]) {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }
      }

      .option:active:not([aria-pressed="true"]) {
        background-color: var(--gz-bg-active);
        color: var(--gz-fg-primary);
      }

      .option[aria-pressed="true"] {
        background-color: var(--gz-theme-toggle-active-bg, var(--gz-bg-elevated));
        background-image: var(--gz-theme-toggle-active-gradient, var(--gz-surface-gradient));
        color: var(--gz-fg-emphasis);
        border-color: var(--gz-theme-toggle-active-border, var(--gz-border-default));
        box-shadow: var(--gz-theme-toggle-active-shadow, var(--gz-shadow-xs));
      }

      .option:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .label {
        display: inline-flex;
        align-items: center;
      }

      @media (prefers-reduced-motion: no-preference) {
        .group[data-animate="true"] .option[aria-pressed="true"] .icon {
          animation: gz-theme-icon-pop var(--gz-duration-slow) var(--gz-ease-spring);
        }

        .group[data-animate="true"] .option[data-mode="light"][aria-pressed="true"] .icon {
          animation: gz-theme-sun-pop var(--gz-duration-slow) var(--gz-ease-spring);
        }

        .group[data-animate="true"] .option[data-mode="dark"][aria-pressed="true"] .icon {
          animation: gz-theme-moon-pop var(--gz-duration-slow) var(--gz-ease-spring);
        }
      }

      @keyframes gz-theme-icon-pop {
        0% {
          transform: scale(0.88);
        }
        65% {
          transform: scale(1.06);
        }
        100% {
          transform: scale(1);
        }
      }

      @keyframes gz-theme-sun-pop {
        0% {
          transform: scale(0.88) rotate(-14deg);
        }
        65% {
          transform: scale(1.06) rotate(4deg);
        }
        100% {
          transform: scale(1) rotate(0deg);
        }
      }

      @keyframes gz-theme-moon-pop {
        0% {
          transform: scale(0.88) rotate(12deg);
        }
        65% {
          transform: scale(1.06) rotate(-10deg);
        }
        100% {
          transform: scale(1) rotate(0deg);
        }
      }
    `,
  ];

  @property({ type: String })
  label = "Theme";

  @property({ type: Boolean, attribute: "show-labels" })
  showLabels = false;

  @state()
  private mode: ThemeMode = getTheme();

  @query(".group")
  private groupEl?: HTMLDivElement;

  @query(".indicator")
  private indicatorEl?: HTMLSpanElement;

  private unsubscribe?: () => void;
  private readonly indicator = new SlidingIndicatorController(this, {
    getContainer: () => this.groupEl,
    getIndicator: () => this.indicatorEl,
    getActiveElement: () =>
      this.groupEl?.querySelector<HTMLButtonElement>(`button[data-mode="${this.mode}"]`),
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.mode = getTheme();
    this.unsubscribe = subscribeTheme((nextMode) => {
      this.mode = nextMode;
    });
    if (this.hasUpdated) {
      this.indicator.observe();
      this.indicator.update({ forceSnap: true });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.indicator.disconnect();
  }

  protected override firstUpdated(): void {
    this.indicator.observe();
    this.indicator.update({ forceSnap: true });
  }

  protected override updated(changedProperties: PropertyValues): void {
    if (changedProperties.has("mode") || changedProperties.has("showLabels")) {
      const modeChanged =
        changedProperties.has("mode") && changedProperties.get("mode") !== undefined;
      this.indicator.update({
        animate: modeChanged,
        forceSnap: changedProperties.has("showLabels") && !modeChanged,
      });
    }
  }

  private handleSelect(nextMode: ThemeMode): void {
    setTheme(nextMode);
    this.mode = nextMode;
    const resolved = getResolvedTheme();
    this.dispatchEvent(
      new CustomEvent<ThemeChangeDetail>("gz-theme-change", {
        bubbles: true,
        composed: true,
        detail: { mode: nextMode, resolved },
      }),
    );
  }

  protected override render(): TemplateResult {
    return html`
      <div class="group" part="group" role="group" aria-label=${this.label}>
        <span class="indicator" part="indicator" aria-hidden="true"></span>
        ${MODE_OPTIONS.map(
          (option) => html`
            <button
              class="option"
              part="option"
              type="button"
              data-mode=${option.mode}
              aria-label=${option.label}
              aria-pressed=${this.mode === option.mode ? "true" : "false"}
              title=${option.label}
              @click=${() => this.handleSelect(option.mode)}
            >
              <span class="icon">${icons[option.icon]}</span>
              ${this.showLabels ? html`<span class="label" part="label">${option.label}</span>` : nothing}
            </button>
          `,
        )}
      </div>
    `;
  }
}

defineElement("gz-theme-toggle", GzThemeToggle);

declare global {
  interface HTMLElementTagNameMap {
    "gz-theme-toggle": GzThemeToggle;
  }
}
