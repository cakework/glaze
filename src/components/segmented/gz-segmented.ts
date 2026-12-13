import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { SlidingIndicatorController } from "../../internal/sliding-indicator.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type SegmentedSize = "sm" | "md";

export interface SegmentedChangeDetail {
  value: string;
}

export class GzSegmentedItem extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        height: var(--gz-segmented-height, var(--gz-control-md));
        padding: 0 var(--gz-segmented-padding-x, var(--gz-space-3));
        border: 1px solid transparent;
        border-radius: var(--gz-segmented-inner-radius, var(--gz-radius-sm));
        background-color: transparent;
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-segmented-font-size, var(--gz-text-sm));
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        cursor: pointer;
        transition:
          color var(--gz-duration-fast) var(--gz-ease-out),
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        :host(:hover:not([disabled]):not([aria-disabled="true"]):not([selected])) {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }
      }

      :host(:active:not([disabled]):not([aria-disabled="true"]):not([selected])) {
        background-color: var(--gz-bg-active);
        color: var(--gz-fg-primary);
      }

      :host([selected]) {
        color: var(--gz-fg-emphasis);
        border-color: var(--gz-segmented-selected-border, var(--gz-border-default));
        background-color: var(--gz-segmented-selected-bg, var(--gz-bg-elevated));
        background-image: var(--gz-segmented-selected-gradient, var(--gz-surface-gradient));
        box-shadow: var(--gz-segmented-selected-shadow, var(--gz-shadow-xs));
      }

      :host(:focus-visible) {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      :host([disabled]),
      :host([aria-disabled="true"]) {
        opacity: var(--_gz-segmented-item-disabled-opacity, 0.5);
        cursor: not-allowed;
      }

      .label {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1_5);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true, attribute: "accessible-when-disabled" })
  accessibleWhenDisabled = false;

  @property({ type: Boolean, reflect: true })
  selected = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "radio");
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    const disabledChanged =
      changedProperties.has("disabled") && changedProperties.get("disabled") !== undefined;
    const accessibleChanged =
      changedProperties.has("accessibleWhenDisabled") &&
      changedProperties.get("accessibleWhenDisabled") !== undefined;
    const valueChanged =
      changedProperties.has("value") && changedProperties.get("value") !== undefined;
    if (disabledChanged || accessibleChanged || valueChanged) {
      const parent = this.closest("gz-segmented") as GzSegmented | null;
      parent?.syncItems();
    }
  }

  protected override render(): TemplateResult {
    return html`<span class="label" part="label"><slot></slot></span>`;
  }
}

export class GzSegmented extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        max-width: 100%;
        --gz-segmented-border: 1px;
        --gz-segmented-padding: calc(var(--gz-space-1) / 2);
        --gz-segmented-radius: var(--gz-radius-md);
        --gz-segmented-inner-radius: max(
          0px,
          calc(
            var(--gz-segmented-radius) - var(--gz-segmented-padding) - var(--gz-segmented-border)
          )
        );
        --gz-segmented-height: calc(
          var(--gz-control-md) - (var(--gz-segmented-padding) + var(--gz-segmented-border)) * 2
        );
        --gz-segmented-padding-x: var(--gz-space-3);
        --gz-segmented-font-size: var(--gz-text-sm);
      }

      :host([size="sm"]) {
        --gz-segmented-height: calc(
          var(--gz-control-sm) - (var(--gz-segmented-padding) + var(--gz-segmented-border)) * 2
        );
        --gz-segmented-padding-x: var(--gz-space-2_5);
        --gz-segmented-font-size: var(--gz-text-xs);
      }

      .group {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1);
        max-width: 100%;
        padding: var(--gz-segmented-padding);
        background-color: var(--gz-bg-surface);
        border: var(--gz-segmented-border) solid var(--gz-border-default);
        border-radius: var(--gz-segmented-radius);
        box-shadow: var(--gz-shadow-inset);
      }

      .group[data-has-indicator="true"] {
        --gz-segmented-selected-bg: transparent;
        --gz-segmented-selected-gradient: none;
        --gz-segmented-selected-border: transparent;
        --gz-segmented-selected-shadow: none;
      }

      .indicator {
        position: absolute;
        top: var(--gz-segmented-padding);
        bottom: var(--gz-segmented-padding);
        left: 0;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-segmented-inner-radius);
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

      :host([disabled]) .group {
        opacity: 0.5;
        --_gz-segmented-item-disabled-opacity: 1;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: String, reflect: true })
  size: SegmentedSize = "md";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: String })
  label = "";

  @query("slot")
  private slotEl?: HTMLSlotElement;

  @query(".group")
  private groupEl?: HTMLDivElement;

  @query(".indicator")
  private indicatorEl?: HTMLDivElement;

  private readonly indicator = new SlidingIndicatorController(this, {
    getContainer: () => this.groupEl,
    getIndicator: () => this.indicatorEl,
    getActiveElement: () => this.getItems().find((item) => item.value === this.value),
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.handleClick);
    this.addEventListener("keydown", this.handleKeyDown);
    if (this.hasUpdated) {
      this.indicator.observe();
      this.indicator.update({ forceSnap: true });
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.handleClick);
    this.removeEventListener("keydown", this.handleKeyDown);
    this.indicator.disconnect();
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.indicator.observe();
    this.syncItems(false);
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (
      changedProperties.has("value") ||
      changedProperties.has("disabled") ||
      changedProperties.has("size")
    ) {
      const valueChanged =
        changedProperties.has("value") && changedProperties.get("value") !== undefined;
      this.syncItems(valueChanged);
    }
  }

  private getItems(): GzSegmentedItem[] {
    if (this.slotEl) {
      return this.slotEl
        .assignedElements({ flatten: true })
        .filter((el): el is GzSegmentedItem => el instanceof GzSegmentedItem);
    }
    return Array.from(this.children).filter(
      (el): el is GzSegmentedItem => el instanceof GzSegmentedItem,
    );
  }

  syncItems(animate = false): void {
    const items = this.getItems();
    const selectedItem = items.find((item) => item.value === this.value);
    const tabbableItem = this.disabled
      ? undefined
      : selectedItem && (!selectedItem.disabled || selectedItem.accessibleWhenDisabled)
        ? selectedItem
        : (items.find((item) => !item.disabled) ??
          items.find((item) => item.accessibleWhenDisabled));

    for (const item of items) {
      const isSelected = item === selectedItem;
      const isDisabled = this.disabled || item.disabled;
      const isTabbable = item === tabbableItem;

      if (item.selected !== isSelected) {
        item.selected = isSelected;
      }
      item.setAttribute("role", "radio");
      item.setAttribute("aria-checked", isSelected ? "true" : "false");
      item.setAttribute("tabindex", isTabbable ? "0" : "-1");
      if (isDisabled) {
        item.setAttribute("aria-disabled", "true");
      } else {
        item.removeAttribute("aria-disabled");
      }
    }

    this.indicator.update({ activeElement: selectedItem ?? null, animate });
  }

  private handleSlotChange(): void {
    this.syncItems();
  }

  private findEventItem(event: Event): GzSegmentedItem | undefined {
    const items = this.getItems();
    for (const node of event.composedPath()) {
      if (node instanceof GzSegmentedItem && items.includes(node)) {
        return node;
      }
    }
    const target =
      event.target instanceof Element ? event.target.closest("gz-segmented-item") : null;
    if (target instanceof GzSegmentedItem && items.includes(target)) {
      return target;
    }
    return undefined;
  }

  private focusItem(item: GzSegmentedItem): void {
    for (const candidate of this.getItems()) {
      candidate.setAttribute("tabindex", candidate === item ? "0" : "-1");
    }
    item.focus();
    item.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  private selectItem(item: GzSegmentedItem, shouldFocus: boolean): void {
    if (this.disabled || item.disabled) {
      return;
    }

    const changed = this.value !== item.value;
    this.value = item.value;
    this.syncItems(changed);

    if (shouldFocus) {
      item.focus();
      item.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }

    if (changed) {
      this.dispatchEvent(
        new CustomEvent<SegmentedChangeDetail>("gz-change", {
          bubbles: true,
          composed: true,
          detail: { value: item.value },
        }),
      );
    }
  }

  private moveFocusTo(target: GzSegmentedItem): void {
    if (target.disabled) {
      this.focusItem(target);
    } else {
      this.selectItem(target, true);
    }
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const item = this.findEventItem(event);
    if (!item || this.disabled || item.disabled) {
      return;
    }
    this.selectItem(item, false);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (this.disabled) {
      return;
    }

    const navigableItems = this.getItems().filter(
      (item) => !item.disabled || item.accessibleWhenDisabled,
    );
    if (navigableItems.length === 0) {
      return;
    }

    const targetItem = this.findEventItem(event);
    const currentIndex =
      targetItem && navigableItems.includes(targetItem)
        ? navigableItems.indexOf(targetItem)
        : Math.max(
            0,
            navigableItems.findIndex((item) => item.value === this.value),
          );

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown": {
        event.preventDefault();
        const nextIndex = (currentIndex + 1) % navigableItems.length;
        this.moveFocusTo(navigableItems[nextIndex]);
        break;
      }
      case "ArrowLeft":
      case "ArrowUp": {
        event.preventDefault();
        const prevIndex = (currentIndex - 1 + navigableItems.length) % navigableItems.length;
        this.moveFocusTo(navigableItems[prevIndex]);
        break;
      }
      case "Home": {
        event.preventDefault();
        this.moveFocusTo(navigableItems[0]);
        break;
      }
      case "End": {
        event.preventDefault();
        this.moveFocusTo(navigableItems[navigableItems.length - 1]);
        break;
      }
      case " ":
      case "Enter": {
        event.preventDefault();
        if (targetItem && !targetItem.disabled) {
          this.selectItem(targetItem, true);
        }
        break;
      }
      default:
        break;
    }
  };

  protected override render(): TemplateResult {
    return html`
      <div
        class="group"
        part="group"
        role="radiogroup"
        aria-label=${this.label || nothing}
        aria-disabled=${this.disabled ? "true" : nothing}
      >
        <div class="indicator" part="indicator" aria-hidden="true"></div>
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}

defineElement("gz-segmented-item", GzSegmentedItem);
defineElement("gz-segmented", GzSegmented);

declare global {
  interface HTMLElementTagNameMap {
    "gz-segmented": GzSegmented;
    "gz-segmented-item": GzSegmentedItem;
  }
}
