import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

function hasAssignedContent(slot: HTMLSlotElement | undefined): boolean {
  if (!slot) {
    return false;
  }
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
    return node.nodeType === Node.TEXT_NODE && (node.textContent?.trim().length ?? 0) > 0;
  });
}

export class GzEmptyState extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      .container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: var(--gz-space-3);
        padding: var(--gz-space-10) var(--gz-space-6);
        border: 1px solid var(--gz-border-subtle);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-subtle);
        color: var(--gz-fg-primary);
      }

      :host([compact]) .container {
        gap: var(--gz-space-2_5);
        padding: var(--gz-space-6) var(--gz-space-4);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--gz-space-10);
        height: var(--gz-space-10);
        border-radius: var(--gz-radius-lg);
        border: 1px solid var(--gz-border-subtle);
        background-color: var(--gz-bg-canvas);
        color: var(--gz-fg-secondary);
        flex-shrink: 0;
      }

      :host([compact]) .icon {
        width: var(--gz-control-md);
        height: var(--gz-control-md);
        border-radius: var(--gz-radius-md);
      }

      .heading {
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-base);
        font-weight: 600;
        line-height: 1.35;
        letter-spacing: -0.01em;
        color: var(--gz-fg-primary);
      }

      .description {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--gz-space-2);
        max-width: 36ch;
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        color: var(--gz-fg-secondary);
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: var(--gz-space-2);
        padding-top: var(--gz-space-1);
      }

      .icon[hidden],
      .description[hidden],
      .actions[hidden] {
        display: none;
      }
    `,
  ];

  @property({ type: String })
  heading = "";

  @property({ type: String })
  description = "";

  @property({ type: Boolean, reflect: true })
  compact = false;

  @query(".icon")
  private iconEl?: HTMLDivElement;

  @query(".description")
  private descriptionEl?: HTMLDivElement;

  @query(".actions")
  private actionsEl?: HTMLDivElement;

  @query('slot[name="icon"]')
  private iconSlot?: HTMLSlotElement;

  @query("slot:not([name])")
  private defaultSlot?: HTMLSlotElement;

  @query('slot[name="actions"]')
  private actionsSlot?: HTMLSlotElement;

  protected override updated(): void {
    this.syncSlotChrome();
  }

  private syncSlotChrome(): void {
    if (this.iconEl) {
      this.iconEl.hidden = !hasAssignedContent(this.iconSlot);
    }
    if (this.descriptionEl) {
      const hasDescription = this.description.trim().length > 0;
      this.descriptionEl.hidden = !hasDescription && !hasAssignedContent(this.defaultSlot);
    }
    if (this.actionsEl) {
      this.actionsEl.hidden = !hasAssignedContent(this.actionsSlot);
    }
  }

  private handleSlotChange(): void {
    this.syncSlotChrome();
  }

  protected override render(): TemplateResult {
    return html`
      <div class="container" part="container">
        <div class="icon" part="icon" hidden>
          <slot name="icon" @slotchange=${this.handleSlotChange}></slot>
        </div>
        ${this.heading ? html`<div class="heading" part="heading">${this.heading}</div>` : nothing}
        <div class="description" part="description" hidden>
          ${this.description ? html`<span>${this.description}</span>` : nothing}
          <slot @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div class="actions" part="actions" hidden>
          <slot name="actions" @slotchange=${this.handleSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement("gz-empty-state", GzEmptyState);

declare global {
  interface HTMLElementTagNameMap {
    "gz-empty-state": GzEmptyState;
  }
}
