import { css, html, LitElement, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { nextControlId } from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export interface AccordionToggleDetail {
  value: string;
  open: boolean;
}

export class GzAccordionItem extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      :host(:not(:first-of-type)) {
        border-top: 1px solid var(--gz-border-subtle);
      }

      .header {
        display: block;
      }

      .trigger {
        position: relative;
        z-index: 0;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--gz-space-3);
        width: 100%;
        padding: var(--gz-space-3) var(--gz-space-4);
        border: 0;
        background-color: transparent;
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1.4;
        text-align: left;
        cursor: pointer;
        user-select: none;
        transition: color var(--gz-duration-fast) var(--gz-ease-in-out);
      }

      .trigger::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        background: var(--gz-bg-hover);
        opacity: 0;
        pointer-events: none;
        transition: opacity var(--gz-duration-fast) var(--gz-ease-in-out);
      }

      :host([open]) .trigger::before {
        background: linear-gradient(
          to bottom,
          var(--gz-bg-hover) 0%,
          var(--gz-bg-hover) 55%,
          transparent 100%
        );
      }

      .trigger:hover:not(:disabled)::before {
        opacity: 1;
      }

      .trigger:active:not(:disabled)::before {
        background: var(--gz-bg-active);
        opacity: 1;
      }

      :host([open]) .trigger:active:not(:disabled)::before {
        background: linear-gradient(
          to bottom,
          var(--gz-bg-active) 0%,
          var(--gz-bg-active) 55%,
          transparent 100%
        );
      }

      .trigger:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: -2px;
        box-shadow: inset 0 0 0 3px var(--gz-focus-ring);
      }

      .trigger:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .heading-text {
        flex: 1 1 auto;
        min-width: 0;
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-height: 1.4em;
        height: 1lh;
        color: var(--gz-fg-muted);
        transform: rotate(0deg);
        transition:
          transform var(--gz-duration-base) var(--gz-ease-in-out),
          color var(--gz-duration-fast) var(--gz-ease-in-out);
      }

      .trigger:hover:not(:disabled) .icon {
        color: var(--gz-fg-primary);
      }

      :host([open]) .icon {
        transform: rotate(180deg);
      }

      .region {
        display: grid;
        grid-template-rows: 0fr;
        opacity: 0;
        visibility: hidden;
        transition:
          grid-template-rows var(--gz-duration-base) var(--gz-ease-in-out),
          opacity var(--gz-duration-base) var(--gz-ease-in-out),
          visibility 0ms linear var(--gz-duration-base);
      }

      :host([open]) .region {
        grid-template-rows: 1fr;
        opacity: 1;
        visibility: visible;
        transition:
          grid-template-rows var(--gz-duration-base) var(--gz-ease-in-out),
          opacity var(--gz-duration-base) var(--gz-ease-in-out),
          visibility 0ms linear 0ms;
      }

      @media (prefers-reduced-motion: reduce) {
        .region {
          transition-delay: 0ms !important;
        }
      }

      .region-inner {
        overflow: hidden;
        min-height: 0;
      }

      .content {
        padding: 0 var(--gz-space-4) var(--gz-space-4);
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.55;
      }
    `,
  ];

  readonly #itemId = nextControlId("gz-accordion-item");
  readonly #triggerId = `${this.#itemId}-trigger`;
  readonly #regionId = `${this.#itemId}-region`;

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: String })
  heading = "";

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @query(".trigger")
  private triggerEl?: HTMLButtonElement;

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("open") && this.open) {
      const parent = this.closest("gz-accordion") as GzAccordion | null;
      parent?.handleItemOpen(this);
    }
  }

  show(): void {
    if (this.disabled || this.open) {
      return;
    }
    this.open = true;
    const parent = this.closest("gz-accordion") as GzAccordion | null;
    parent?.handleItemOpen(this);
  }

  hide(): void {
    if (!this.open) {
      return;
    }
    this.open = false;
  }

  toggle(): void {
    if (this.disabled) {
      return;
    }
    if (this.open) {
      this.hide();
    } else {
      this.show();
    }
  }

  override focus(options?: FocusOptions): void {
    if (this.triggerEl) {
      this.triggerEl.focus(options);
      return;
    }
    super.focus(options);
  }

  private readonly handleTriggerClick = (): void => {
    if (this.disabled) {
      return;
    }
    const nextOpen = !this.open;
    this.open = nextOpen;
    if (nextOpen) {
      const parent = this.closest("gz-accordion") as GzAccordion | null;
      parent?.handleItemOpen(this);
    }
    this.dispatchEvent(
      new CustomEvent<AccordionToggleDetail>("gz-toggle", {
        detail: { value: this.value, open: this.open },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleTriggerKeyDown = (event: KeyboardEvent): void => {
    const parent = this.closest("gz-accordion") as GzAccordion | null;
    parent?.handleHeaderKeyDown(this, event);
  };

  protected override render(): TemplateResult {
    return html`
      <div class="header" part="header" role="heading" aria-level="3">
        <button
          id=${this.#triggerId}
          class="trigger"
          part="trigger"
          type="button"
          aria-expanded=${this.open ? "true" : "false"}
          aria-controls=${this.#regionId}
          ?disabled=${this.disabled}
          @click=${this.handleTriggerClick}
          @keydown=${this.handleTriggerKeyDown}
        >
          <span class="heading-text">
            <slot name="heading">${this.heading}</slot>
          </span>
          <span class="icon" part="icon" aria-hidden="true">${icons.chevronDown}</span>
        </button>
      </div>
      <div
        id=${this.#regionId}
        class="region"
        part="region"
        role="region"
        aria-labelledby=${this.#triggerId}
        aria-hidden=${this.open ? "false" : "true"}
        ?inert=${!this.open}
      >
        <div class="region-inner">
          <div class="content" part="content">
            <slot></slot>
          </div>
        </div>
      </div>
    `;
  }
}

export class GzAccordion extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      .accordion {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-canvas);
        overflow: hidden;
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  multiple = false;

  @query("slot")
  private slotEl?: HTMLSlotElement;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("keydown", this.handleKeyDown);
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.enforceSingleOpen();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("multiple") && !this.multiple) {
      this.enforceSingleOpen();
    }
  }

  private getItems(): GzAccordionItem[] {
    if (this.slotEl) {
      const assigned = this.slotEl
        .assignedElements({ flatten: true })
        .filter((el): el is GzAccordionItem => el instanceof GzAccordionItem);
      if (assigned.length > 0) {
        return assigned;
      }
    }
    return Array.from(this.children).filter(
      (el): el is GzAccordionItem => el instanceof GzAccordionItem,
    );
  }

  private enforceSingleOpen(keepItem?: GzAccordionItem): void {
    if (this.multiple) {
      return;
    }
    const items = this.getItems();
    const keeper = keepItem ?? items.find((item) => item.open);
    if (!keeper) {
      return;
    }
    for (const item of items) {
      if (item !== keeper && item.open) {
        item.open = false;
      }
    }
  }

  handleItemOpen(openedItem: GzAccordionItem): void {
    if (this.multiple) {
      return;
    }
    const items = this.getItems();
    if (!items.includes(openedItem)) {
      return;
    }
    this.enforceSingleOpen(openedItem);
  }

  handleHeaderKeyDown(sourceItem: GzAccordionItem, event: KeyboardEvent): void {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const enabledItems = this.getItems().filter((item) => !item.disabled);
    if (enabledItems.length === 0) {
      return;
    }

    const currentIndex = enabledItems.indexOf(sourceItem);
    if (currentIndex === -1) {
      return;
    }

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const nextIndex = (currentIndex + 1) % enabledItems.length;
        enabledItems[nextIndex].focus();
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        const prevIndex = (currentIndex - 1 + enabledItems.length) % enabledItems.length;
        enabledItems[prevIndex].focus();
        break;
      }
      case "Home": {
        event.preventDefault();
        enabledItems[0].focus();
        break;
      }
      case "End": {
        event.preventDefault();
        enabledItems[enabledItems.length - 1].focus();
        break;
      }
      default:
        break;
    }
  }

  private readonly handleSlotChange = (): void => {
    this.enforceSingleOpen();
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented) {
      return;
    }
    const origin = event.composedPath()[0];
    if (origin instanceof GzAccordionItem && this.getItems().includes(origin)) {
      this.handleHeaderKeyDown(origin, event);
    }
  };

  protected override render(): TemplateResult {
    return html`
      <div class="accordion" part="accordion">
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}

defineElement("gz-accordion-item", GzAccordionItem);
defineElement("gz-accordion", GzAccordion);

declare global {
  interface HTMLElementTagNameMap {
    "gz-accordion": GzAccordion;
    "gz-accordion-item": GzAccordionItem;
  }
}
