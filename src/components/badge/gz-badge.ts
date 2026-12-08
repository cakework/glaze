import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger";

export class GzBadge extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1_5);
        padding: calc(var(--gz-space-1) / 2) var(--gz-space-2_5);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-bg-subtle);
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        letter-spacing: normal;
        line-height: 1.25;
        white-space: nowrap;
      }

      :host([dot]) .badge {
        padding-inline-start: var(--gz-space-2);
        padding-inline-end: var(--gz-space-2_5);
      }

      :host([variant="accent"]) .badge {
        background-color: var(--gz-accent-bg);
        color: var(--gz-accent-text);
        border-color: var(--gz-accent-border);
      }

      :host([variant="success"]) .badge {
        background-color: var(--gz-success-bg);
        color: var(--gz-success-fg);
        border-color: var(--gz-success-border);
      }

      :host([variant="warning"]) .badge {
        background-color: var(--gz-warning-bg);
        color: var(--gz-warning-fg);
        border-color: var(--gz-warning-border);
      }

      :host([variant="danger"]) .badge {
        background-color: var(--gz-danger-bg);
        color: var(--gz-danger-fg);
        border-color: var(--gz-danger-border);
      }

      .dot {
        width: var(--gz-space-1_5);
        height: var(--gz-space-1_5);
        border-radius: var(--gz-radius-full);
        background-color: currentColor;
        pointer-events: none;
        flex-shrink: 0;
      }

      .label {
        display: inline-flex;
        align-items: center;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  variant: BadgeVariant = "neutral";

  @property({ type: Boolean, reflect: true })
  dot = false;

  protected override render(): TemplateResult {
    return html`
      <span class="badge" part="badge">
        ${this.dot ? html`<span class="dot" part="dot" aria-hidden="true"></span>` : nothing}
        <span class="label" part="label"><slot></slot></span>
      </span>
    `;
  }
}

defineElement("gz-badge", GzBadge);

declare global {
  interface HTMLElementTagNameMap {
    "gz-badge": GzBadge;
  }
}
