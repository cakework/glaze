import { css, html, LitElement, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { hasAssignedContent } from "../../internal/slot.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type CardVariant = "default" | "subtle" | "elevated" | "tinted";
export type CardPadding = "none" | "sm" | "md" | "lg";

export class GzCard extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        --gz-card-padding-x: var(--gz-space-5);
        --gz-card-padding-y: var(--gz-space-4);
        --gz-card-header-padding-y: var(--gz-space-2_5);
        --gz-card-header-min-height: calc(var(--gz-control-sm) + var(--gz-space-5) + 1px);
        --gz-card-body-padding: var(--gz-space-5);
      }

      :host([padding="none"]) {
        --gz-card-padding-x: 0;
        --gz-card-padding-y: 0;
        --gz-card-header-padding-y: 0;
        --gz-card-header-min-height: 0;
        --gz-card-body-padding: 0;
      }

      :host([padding="sm"]) {
        --gz-card-padding-x: var(--gz-space-3);
        --gz-card-padding-y: var(--gz-space-2_5);
        --gz-card-header-padding-y: var(--gz-space-1_5);
        --gz-card-header-min-height: calc(var(--gz-control-sm) + var(--gz-space-3) + 1px);
        --gz-card-body-padding: var(--gz-space-3);
      }

      :host([padding="lg"]) {
        --gz-card-padding-x: var(--gz-space-6);
        --gz-card-padding-y: var(--gz-space-5);
        --gz-card-header-padding-y: var(--gz-space-3);
        --gz-card-header-min-height: calc(var(--gz-control-sm) + var(--gz-space-6) + 1px);
        --gz-card-body-padding: var(--gz-space-6);
      }

      .card {
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: hidden;
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-elevated);
        border: 0;
        box-shadow: var(--gz-shadow-sm);
        color: var(--gz-fg-primary);
      }

      :host([variant="subtle"]) .card {
        background-color: var(--gz-bg-subtle);
        border: 1px solid var(--gz-border-subtle);
        box-shadow: none;
      }

      :host([variant="elevated"]) .card {
        background-color: var(--gz-bg-elevated);
        border: 0;
        box-shadow: var(--gz-shadow-md);
      }

      :host([variant="tinted"]) .card {
        background-color: var(--gz-accent-bg);
        border: 1px solid var(--gz-accent-border);
        box-shadow: none;
      }

      @media (forced-colors: active) {
        .card,
        :host([variant="elevated"]) .card {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--gz-space-3);
        min-height: var(--gz-card-header-min-height);
        padding: var(--gz-card-header-padding-y) var(--gz-card-padding-x);
        color: var(--gz-fg-emphasis);
        border-bottom: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
      }

      .body {
        flex: 1 0 auto;
        padding: var(--gz-card-body-padding);
      }

      .footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--gz-space-2);
        padding: var(--gz-card-padding-y) var(--gz-card-padding-x);
        border-top: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
      }

      .header[hidden],
      .footer[hidden] {
        display: none;
      }

      :host([variant="tinted"]) .header {
        border-bottom-color: var(--gz-accent-border);
      }

      :host([variant="tinted"]) .footer {
        border-top-color: var(--gz-accent-border);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  variant: CardVariant = "default";

  @property({ type: String, reflect: true })
  padding: CardPadding = "md";

  @query(".header")
  private headerEl?: HTMLDivElement;

  @query(".footer")
  private footerEl?: HTMLDivElement;

  @query('slot[name="header"]')
  private headerSlot?: HTMLSlotElement;

  @query('slot[name="footer"]')
  private footerSlot?: HTMLSlotElement;

  protected override firstUpdated(): void {
    this.syncSlotChrome();
  }

  private syncSlotChrome(): void {
    if (this.headerEl) {
      this.headerEl.hidden = !hasAssignedContent(this.headerSlot);
    }
    if (this.footerEl) {
      this.footerEl.hidden = !hasAssignedContent(this.footerSlot);
    }
  }

  private handleSlotChange(): void {
    this.syncSlotChrome();
  }

  protected override render(): TemplateResult {
    return html`
      <div class="card" part="card">
        <div class="header" part="header" hidden>
          <slot name="header" @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div class="body" part="body">
          <slot></slot>
        </div>
        <div class="footer" part="footer" hidden>
          <slot name="footer" @slotchange=${this.handleSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement("gz-card", GzCard);

declare global {
  interface HTMLElementTagNameMap {
    "gz-card": GzCard;
  }
}
