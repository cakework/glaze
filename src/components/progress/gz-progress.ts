import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type ProgressSize = "sm" | "md";
export type ProgressVariant = "default" | "success" | "warning" | "danger";

export class GzProgress extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        width: 100%;
      }

      .progress {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-1_5);
        width: 100%;
      }

      .header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--gz-space-2);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        line-height: 1.4;
      }

      .label {
        color: var(--gz-fg-secondary);
        font-weight: 500;
      }

      .value {
        color: var(--gz-fg-muted);
        font-variant-numeric: tabular-nums;
      }

      .track {
        position: relative;
        width: 100%;
        height: 6px;
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-bg-surface);
        box-shadow: var(--gz-shadow-inset);
        overflow: hidden;
      }

      :host([size="sm"]) .track {
        height: 4px;
      }

      .fill {
        height: 100%;
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-accent);
        transition: width var(--gz-duration-base) var(--gz-ease-out);
      }

      :host([variant="success"]) .fill {
        background-color: var(--gz-success-fg);
      }

      :host([variant="warning"]) .fill {
        background-color: var(--gz-warning-fg);
      }

      :host([variant="danger"]) .fill {
        background-color: var(--gz-danger-solid);
      }

      :host([indeterminate]) .fill {
        width: 40%;
        transition: none;
      }

      @media (prefers-reduced-motion: no-preference) {
        :host([indeterminate]) .fill {
          animation: gz-progress-indeterminate 1.4s var(--gz-ease-in-out) infinite;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        :host([indeterminate]) .fill {
          animation: none;
        }
      }

      @keyframes gz-progress-indeterminate {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(350%);
        }
      }
    `,
  ];

  @property({ type: Number })
  value = 0;

  @property({ type: Number })
  max = 100;

  @property({ type: Boolean, reflect: true })
  indeterminate = false;

  @property({ type: String, reflect: true })
  size: ProgressSize = "md";

  @property({ type: String, reflect: true })
  variant: ProgressVariant = "default";

  @property({ type: String })
  label = "";

  @property({ type: Boolean, attribute: "show-value" })
  showValue = false;

  private get safeMax(): number {
    return Number.isFinite(this.max) && this.max > 0 ? this.max : 100;
  }

  private get clampedValue(): number {
    if (!Number.isFinite(this.value)) {
      return 0;
    }
    return Math.min(Math.max(this.value, 0), this.safeMax);
  }

  private get percent(): number {
    return (this.clampedValue / this.safeMax) * 100;
  }

  protected override render(): TemplateResult {
    const safeMax = this.safeMax;
    const clampedValue = this.clampedValue;
    const percent = this.percent;
    const showPercent = this.showValue && !this.indeterminate;
    const showHeader = this.label.length > 0 || showPercent;
    const fillStyle = this.indeterminate ? nothing : `width: ${percent}%`;

    return html`
      <div class="progress">
        ${
          showHeader
            ? html`
                <div class="header" part="header">
                  ${this.label ? html`<span class="label" part="label">${this.label}</span>` : nothing}
                  ${
                    showPercent
                      ? html`<span class="value" part="value">${Math.round(percent)}%</span>`
                      : nothing
                  }
                </div>
              `
            : nothing
        }
        <div
          class="track"
          part="track"
          role="progressbar"
          aria-label=${this.label || "Progress"}
          aria-valuemin="0"
          aria-valuemax=${String(safeMax)}
          aria-valuenow=${this.indeterminate ? nothing : String(clampedValue)}
        >
          <div class="fill" part="fill" style=${fillStyle}></div>
        </div>
      </div>
    `;
  }
}

defineElement("gz-progress", GzProgress);

declare global {
  interface HTMLElementTagNameMap {
    "gz-progress": GzProgress;
  }
}
