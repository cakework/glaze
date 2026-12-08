import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { hasAssignedContent, hasMeaningfulNodes } from "../../internal/slot.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type DividerOrientation = "horizontal" | "vertical";

export class GzDivider extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        width: 100%;
      }

      :host([orientation="vertical"]) {
        display: inline-flex;
        width: auto;
        align-self: stretch;
        min-height: 1em;
      }

      .horizontal {
        display: flex;
        align-items: center;
        width: 100%;
        gap: var(--gz-space-3);
      }

      .line {
        flex: 1 1 0%;
        height: var(--gz-border-hairline, 1px);
        background-color: var(--gz-border-subtle);
        pointer-events: none;
      }

      .label {
        color: var(--gz-fg-muted);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 500;
        line-height: 1.3;
        white-space: nowrap;
      }

      .label[hidden] {
        display: none;
      }

      .vertical {
        width: var(--gz-border-hairline, 1px);
        align-self: stretch;
        min-height: 1em;
        background-color: var(--gz-border-subtle);
        pointer-events: none;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  orientation: DividerOrientation = "horizontal";

  @state()
  private hasLabel = false;

  @query("slot")
  private defaultSlot?: HTMLSlotElement;

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasLabel = hasMeaningfulNodes(this.childNodes);
  }

  private syncLabel(): void {
    if (!this.defaultSlot) {
      return;
    }
    this.hasLabel = hasAssignedContent(this.defaultSlot);
  }

  private handleSlotChange(): void {
    this.syncLabel();
  }

  protected override render(): TemplateResult {
    if (this.orientation === "vertical") {
      return html`
        <div
          class="vertical"
          part="line"
          role="separator"
          aria-orientation="vertical"
        ></div>
      `;
    }

    return html`
      <div class="horizontal" role="separator" aria-orientation="horizontal">
        <span class="line" part="line" aria-hidden="true"></span>
        <span class="label" part="label" ?hidden=${!this.hasLabel}>
          <slot @slotchange=${this.handleSlotChange}></slot>
        </span>
        ${this.hasLabel ? html`<span class="line" part="line" aria-hidden="true"></span>` : nothing}
      </div>
    `;
  }
}

defineElement("gz-divider", GzDivider);

declare global {
  interface HTMLElementTagNameMap {
    "gz-divider": GzDivider;
  }
}
