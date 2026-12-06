import { autoUpdate, computePosition, flip, offset, type Placement, shift } from "@floating-ui/dom";
import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { containsDeep, getDeepActiveElement, restoreFocus } from "../../internal/focus.js";
import { nextControlId } from "../../internal/form-control.js";
import {
  computeSafePolygon,
  isPointInPolygon,
  isPointInRect,
  type Point,
  type RectLike,
} from "../../internal/safe-polygon.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

const SAFE_POLYGON_IDLE_MS = 50;
const SAFE_POLYGON_BUFFER_PX = 6;
const SUBMENU_SIBLING_HIDE_MS = 150;
const SUBMENU_OUTSIDE_HIDE_MS = 300;

export type MenuItemVariant = "default" | "danger";

export interface MenuSelectDetail {
  value: string;
}

interface PopoverCapableElement extends HTMLElement {
  showPopover(): void;
  hidePopover(): void;
}

function supportsPopover(el: HTMLElement): el is PopoverCapableElement {
  return (
    typeof (el as Partial<PopoverCapableElement>).showPopover === "function" &&
    typeof (el as Partial<PopoverCapableElement>).hidePopover === "function"
  );
}

function isPopoverOpen(el: HTMLElement): boolean {
  try {
    return el.matches(":popover-open");
  } catch {
    return false;
  }
}

export class GzMenuItem extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        outline: none;
      }

      .item {
        display: flex;
        align-items: center;
        gap: var(--gz-space-2);
        min-height: var(--gz-control-sm);
        padding: var(--gz-space-1_5) var(--gz-space-2_5);
        border-radius: var(--gz-radius-md);
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 450;
        line-height: 1.35;
        user-select: none;
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out);
      }

      .label {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      ::slotted([slot="prefix"]) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: var(--gz-fg-secondary);
      }

      ::slotted([slot="suffix"]) {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        font-size: var(--gz-text-xs);
        color: var(--gz-fg-muted);
      }

      .submenu-arrow {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        color: var(--gz-fg-muted);
        flex-shrink: 0;
      }

      .submenu-arrow svg {
        width: 14px;
        height: 14px;
      }

      :host(:not([disabled]):focus) .item,
      :host(:not([disabled])[data-submenu-open="true"]) .item {
        background-color: var(--gz-bg-hover);
      }

      :host(:not([disabled]):active) .item {
        background-color: var(--gz-bg-active);
      }

      .item:focus {
        outline: none;
      }

      :host(:focus-visible) .item,
      .item:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: -2px;
      }

      :host([variant="danger"]) .item {
        color: var(--gz-danger-fg);
      }

      :host([variant="danger"]) ::slotted([slot="prefix"]) {
        color: var(--gz-danger-fg);
      }

      :host([variant="danger"]:not([disabled]):focus) .item,
      :host([variant="danger"]:not([disabled]):focus-visible) .item,
      :host([variant="danger"]:not([disabled])[data-submenu-open="true"]) .item {
        background-color: var(--gz-danger-bg);
        color: var(--gz-danger-fg);
      }

      :host([variant="danger"]:focus-visible) .item {
        outline-color: var(--gz-danger-fg);
      }

      :host([disabled]) .item {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true, attribute: "accessible-when-disabled" })
  accessibleWhenDisabled = false;

  @property({ type: String, reflect: true })
  variant: MenuItemVariant = "default";

  @property({
    attribute: "data-submenu",
    reflect: true,
    converter: {
      fromAttribute: (value: string | null): boolean => value !== null && value !== "false",
      toAttribute: (value: boolean): string | null => (value ? "true" : null),
    },
  })
  submenu = false;

  @query(".item")
  private itemEl?: HTMLDivElement;

  override focus(options?: FocusOptions): void {
    super.focus(options);
    if (
      this.disabled &&
      this.accessibleWhenDisabled &&
      this.ownerDocument?.activeElement !== this
    ) {
      this.itemEl?.focus(options);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "menuitem");
    }
    if (!this.hasAttribute("tabindex")) {
      this.setAttribute("tabindex", "-1");
    }
    this.syncAriaDisabled();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("disabled")) {
      this.syncAriaDisabled();
    }
  }

  private syncAriaDisabled(): void {
    if (this.disabled) {
      this.setAttribute("aria-disabled", "true");
    } else {
      this.removeAttribute("aria-disabled");
    }
  }

  protected override render(): TemplateResult {
    return html`
      <div
        class="item"
        part="item"
        tabindex=${this.disabled && this.accessibleWhenDisabled ? "-1" : nothing}
      >
        <slot name="prefix"></slot>
        <span class="label" part="label"><slot></slot></span>
        <slot name="suffix"></slot>
        ${
          this.submenu
            ? html`<span class="submenu-arrow" part="submenu-arrow" aria-hidden="true"
                >${icons.chevronRight}</span
              >`
            : nothing
        }
      </div>
    `;
  }
}

export class GzMenuDivider extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        padding: var(--gz-space-1) 0;
      }

      .line {
        height: 1px;
        background-color: var(--gz-border-subtle);
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "separator");
    }
  }

  protected override render(): TemplateResult {
    return html`<div class="line" part="line" aria-hidden="true"></div>`;
  }
}

export class GzMenu extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-block;
      }

      :host([data-submenu]) {
        display: block;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
      }

      :host([data-submenu]) .trigger,
      :host([data-submenu]) .trigger-wrap {
        display: block;
        width: 100%;
      }

      .panel {
        position: fixed;
        inset: auto;
        left: 0;
        top: 0;
        z-index: 50;
        display: none;
        flex-direction: column;
        min-width: 11rem;
        max-width: min(calc(100vw - var(--gz-space-8)), 20rem);
        padding: var(--gz-space-1);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-md);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        opacity: 0;
        transition-property: opacity, transform, display, overlay;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-in);
        transition-behavior: allow-discrete;
      }

      .panel:focus {
        outline: none;
      }

      .panel.is-open {
        display: flex;
        opacity: 1;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      .panel:popover-open {
        display: flex;
        opacity: 1;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      @starting-style {
        .panel:focus {
        outline: none;
      }

      .panel.is-open {
          opacity: 0;
        }

        .panel:popover-open {
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        .panel {
          transform: translateY(-4px) scale(0.97);
        }

        .panel:focus {
        outline: none;
      }

      .panel.is-open {
          transform: translateY(0) scale(1);
        }

        .panel:popover-open {
          transform: translateY(0) scale(1);
        }

        @starting-style {
          .panel:focus {
        outline: none;
      }

      .panel.is-open {
            transform: translateY(-4px) scale(0.97);
          }

          .panel:popover-open {
            transform: translateY(-4px) scale(0.97);
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .panel,
        .panel:focus {
        outline: none;
      }

      .panel.is-open {
          transition-duration: 100ms !important;
        }

        .panel:popover-open {
          transition-duration: 100ms !important;
        }
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String })
  placement: Placement = "bottom-start";

  @property({ type: Number })
  offset = 6;

  @property({ type: String })
  label = "";

  @query(".trigger")
  private triggerWrapEl?: HTMLDivElement;

  @query('slot[name="trigger"]')
  private triggerSlotEl?: HTMLSlotElement;

  @query("slot:not([name])")
  private defaultSlotEl?: HTMLSlotElement;

  @query(".panel")
  private panelEl?: HTMLDivElement;

  @state()
  private submenuMode = false;

  private readonly panelId = nextControlId("gz-menu-panel");
  private isPanelOpen = false;
  private hasExplicitPlacement = false;
  private hasExplicitOffset = false;
  private cleanupAutoUpdate?: () => void;
  private hasDocumentListeners = false;
  private suppressNextTriggerClick = false;
  private suppressResetTimer?: ReturnType<typeof setTimeout>;
  private hasPointerUpListeners = false;
  private closingFromOutsidePointer = false;
  private typeaheadBuffer = "";
  private typeaheadTimer?: ReturnType<typeof setTimeout>;
  private activeSubmenu: GzMenu | null = null;
  private safeOrigin: Point | null = null;
  private safeIdleTimer?: ReturnType<typeof setTimeout>;
  private submenuHideTimer?: ReturnType<typeof setTimeout>;
  private submenuHideDelayMs = 0;
  private lastPointerPos: Point | null = null;
  private safePendingItem: GzMenuItem | null = null;
  private hasSafePolygonDocListener = false;
  private lastHandledPointerEvent: Event | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.submenuMode = this.isSubmenu();
    if (this.submenuMode) {
      this.setAttribute("data-submenu", "true");
    } else {
      this.removeAttribute("data-submenu");
    }
    this.hasExplicitPlacement = this.hasAttribute("placement") || this.placement !== "bottom-start";
    this.hasExplicitOffset = this.hasAttribute("offset") || this.offset !== 6;
    this.syncTriggerAria();
    this.addEventListener("pointerdown", this.handleHostPointerDown, true);
    this.addEventListener("pointermove", this.handleHostPointerMove);
    this.addEventListener("mouseenter", this.handleHostMouseEnter, true);
    this.addEventListener("click", this.handleHostClick);
    this.addEventListener("keydown", this.handleHostKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("pointerdown", this.handleHostPointerDown, true);
    this.removeEventListener("pointermove", this.handleHostPointerMove);
    this.removeEventListener("mouseenter", this.handleHostMouseEnter, true);
    this.removeEventListener("click", this.handleHostClick);
    this.removeEventListener("keydown", this.handleHostKeyDown);
    this.clearSuppressTriggerClick();
    this.clearTypeahead();
    this.closeSubmenus();
    this.closingFromOutsidePointer = false;
    this.stopPositioning();
    this.removeDocumentListeners();
    if (this.panelEl) {
      this.panelEl.classList.remove("is-open");
      if (supportsPopover(this.panelEl) && isPopoverOpen(this.panelEl)) {
        try {
          this.panelEl.hidePopover();
        } catch {
          // Ignore disconnect-time top-layer errors
        }
      }
    }
    this.isPanelOpen = false;
    super.disconnectedCallback();
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("placement") && changedProperties.get("placement") !== undefined) {
      this.hasExplicitPlacement = true;
    }
    if (changedProperties.has("offset") && changedProperties.get("offset") !== undefined) {
      this.hasExplicitOffset = true;
    }
  }

  protected override firstUpdated(): void {
    this.syncTriggerAria();
    if (this.open) {
      this.openInternal(false, "none");
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("open")) {
      if (this.open && !this.isPanelOpen) {
        this.openInternal(true, "panel");
      } else if (!this.open && this.isPanelOpen) {
        this.closeInternal(true, true, false);
      }
      this.syncTriggerAria();
    } else if (
      this.isPanelOpen &&
      (changedProperties.has("placement") || changedProperties.has("offset"))
    ) {
      void this.updatePosition();
    }
  }

  show(): void {
    if (this.open && this.isPanelOpen) {
      return;
    }
    this.open = true;
    this.openInternal(true, "panel");
  }

  hide(): void {
    if (!this.open && !this.isPanelOpen) {
      return;
    }
    this.closeInternal(true, true, false);
  }

  toggle(): void {
    if (this.open) {
      this.hide();
    } else {
      this.show();
    }
  }

  getPanelRect(): RectLike | null {
    if (!this.isPanelOpen || !this.panelEl) {
      return null;
    }
    const rect = this.panelEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
    };
  }

  openFromParent(focusTarget: "first" | "last" | "none"): void {
    this.open = true;
    this.openInternal(true, focusTarget);
  }

  openFromHover(): void {
    if (this.open && this.isPanelOpen) {
      return;
    }
    this.open = true;
    this.openInternal(true, "none");
  }

  closeAllFromLeafSelect(shouldRestoreFocus = true): void {
    this.closeSubmenus();
    this.closeInternal(true, true, shouldRestoreFocus);
  }

  private getParentMenu(): GzMenu | null {
    const parent = this.parentElement?.closest("gz-menu");
    return parent && parent !== this ? (parent as GzMenu) : null;
  }

  private isSubmenu(): boolean {
    return this.getParentMenu() !== null;
  }

  private getRootMenu(): GzMenu {
    let current: GzMenu = this;
    while (true) {
      const parent = current.getParentMenu();
      if (!parent) {
        return current;
      }
      current = parent;
    }
  }

  private getEffectivePlacement(): Placement {
    if (this.hasExplicitPlacement || this.hasAttribute("placement")) {
      return this.placement;
    }
    return this.isSubmenu() ? "right-start" : this.placement;
  }

  private getEffectiveOffset(): number {
    if (this.hasExplicitOffset || this.hasAttribute("offset")) {
      return this.offset;
    }
    return this.isSubmenu() ? 4 : this.offset;
  }

  private getTriggerElement(): HTMLElement | null {
    const assigned = this.triggerSlotEl?.assignedElements({ flatten: true }) ?? [];
    for (const el of assigned) {
      if (el instanceof HTMLElement) {
        return el;
      }
    }
    return this.triggerWrapEl ?? null;
  }

  private getSlottedTrigger(): HTMLElement | null {
    const assigned = this.triggerSlotEl?.assignedElements({ flatten: true });
    if (assigned && assigned.length > 0) {
      return assigned.find((el): el is HTMLElement => el instanceof HTMLElement) ?? null;
    }
    for (const child of Array.from(this.children)) {
      if (child instanceof HTMLElement && child.getAttribute("slot") === "trigger") {
        return child;
      }
    }
    return null;
  }

  private getSubmenuTriggerItem(): GzMenuItem | null {
    const trigger = this.getSlottedTrigger();
    return trigger && trigger.localName === "gz-menu-item" ? (trigger as GzMenuItem) : null;
  }

  private syncTriggerAria(): void {
    const trigger = this.getSlottedTrigger();
    if (!trigger) {
      return;
    }
    trigger.setAttribute("aria-expanded", this.open ? "true" : "false");
    trigger.setAttribute("aria-haspopup", "menu");
    if (this.isSubmenu()) {
      trigger.setAttribute("data-submenu", "true");
      trigger.setAttribute("data-submenu-open", this.open ? "true" : "false");
    } else {
      trigger.removeAttribute("data-submenu");
      trigger.removeAttribute("data-submenu-open");
    }
  }

  private focusTrigger(): void {
    restoreFocus(this.getSlottedTrigger());
  }

  private getDirectDefaultElements(): Element[] {
    if (this.defaultSlotEl) {
      return this.defaultSlotEl.assignedElements({ flatten: true });
    }
    return Array.from(this.children).filter((el) => el.getAttribute("slot") !== "trigger");
  }

  private getChildSubmenus(): GzMenu[] {
    const submenus: GzMenu[] = [];
    const collect = (elements: Iterable<Element>): void => {
      for (const el of elements) {
        if (el.localName === "gz-menu") {
          submenus.push(el as GzMenu);
        } else if (el.localName !== "gz-menu-item") {
          collect(Array.from(el.children));
        }
      }
    };
    collect(this.getDirectDefaultElements());
    return submenus;
  }

  private getChildSubmenuForItem(item: GzMenuItem): GzMenu | null {
    for (const submenu of this.getChildSubmenus()) {
      if (submenu.getSubmenuTriggerItem() === item) {
        return submenu;
      }
    }
    return null;
  }

  private getOpenChildSubmenu(): GzMenu | null {
    if (this.activeSubmenu?.isPanelOpen) {
      return this.activeSubmenu;
    }
    return this.getChildSubmenus().find((submenu) => submenu.isPanelOpen) ?? null;
  }

  private getMenuItems(): GzMenuItem[] {
    const items: GzMenuItem[] = [];
    const collect = (elements: Iterable<Element>): void => {
      for (const el of elements) {
        if (el.localName === "gz-menu-item") {
          items.push(el as GzMenuItem);
        } else if (el.localName === "gz-menu") {
          const triggerItem = (el as GzMenu).getSubmenuTriggerItem();
          if (triggerItem) {
            items.push(triggerItem);
          }
        } else {
          collect(Array.from(el.children));
        }
      }
    };
    collect(this.getDirectDefaultElements());
    return items;
  }

  private isItemDisabled(item: GzMenuItem): boolean {
    return item.disabled || item.getAttribute("aria-disabled") === "true";
  }

  private getNavigableItems(): GzMenuItem[] {
    return this.getMenuItems().filter((item) => {
      if (item.hidden) {
        return false;
      }
      return !this.isItemDisabled(item) || item.accessibleWhenDisabled;
    });
  }

  private focusItem(item: GzMenuItem | undefined): void {
    if (!item?.isConnected || typeof item.focus !== "function") {
      return;
    }
    try {
      item.focus({ preventScroll: true });
    } catch {
      item.focus();
    }
  }

  private focusPanel(): void {
    const panel = this.panelEl;
    if (!panel?.isConnected || typeof panel.focus !== "function") {
      return;
    }
    try {
      panel.focus({ preventScroll: true });
    } catch {
      panel.focus();
    }
  }

  private clearTypeahead(): void {
    this.typeaheadBuffer = "";
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
      this.typeaheadTimer = undefined;
    }
  }

  private openInternal(emitEvent: boolean, focusTarget: "first" | "last" | "panel" | "none"): void {
    const panel = this.panelEl;
    if (!panel || !this.isConnected) {
      return;
    }

    const wasOpen = this.isPanelOpen;
    this.closingFromOutsidePointer = false;
    this.clearTypeahead();
    this.isPanelOpen = true;
    panel.classList.add("is-open");

    if (supportsPopover(panel) && !isPopoverOpen(panel)) {
      try {
        panel.showPopover();
      } catch {
        // Fallback to .is-open fixed positioning when native popover throws
      }
    }

    this.startPositioning();
    this.addDocumentListeners();
    this.syncTriggerAria();

    if (this.isSubmenu()) {
      this.getParentMenu()?.handleChildSubmenuOpened(this);
    }

    if (focusTarget === "first" || focusTarget === "last") {
      const navigable = this.getNavigableItems();
      if (navigable.length > 0) {
        const target = focusTarget === "last" ? navigable[navigable.length - 1] : navigable[0];
        this.focusItem(target);
      } else {
        this.focusPanel();
      }
    } else if (focusTarget === "panel") {
      this.focusPanel();
    }

    if (emitEvent && !wasOpen) {
      this.dispatchEvent(
        new CustomEvent("gz-open", {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  private closeInternal(
    hideNative: boolean,
    emitEvent: boolean,
    shouldRestoreFocus: boolean,
  ): void {
    const panel = this.panelEl;
    const wasOpen = this.isPanelOpen || this.open;
    this.isPanelOpen = false;
    this.closingFromOutsidePointer = false;
    this.clearTypeahead();
    this.closeSubmenus();
    this.stopPositioning();
    this.removeDocumentListeners();

    if (panel) {
      panel.classList.remove("is-open");
      if (hideNative && supportsPopover(panel) && isPopoverOpen(panel)) {
        try {
          panel.hidePopover();
        } catch {
          // Ignore native popover hide errors
        }
      }
    }

    this.open = false;
    this.syncTriggerAria();

    if (this.isSubmenu()) {
      this.getParentMenu()?.handleChildSubmenuClosed(this);
    }

    if (shouldRestoreFocus) {
      this.focusTrigger();
    }

    if (emitEvent && wasOpen) {
      this.dispatchEvent(
        new CustomEvent("gz-close", {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  private closeAll(shouldRestoreFocus: boolean): void {
    this.closeSubmenus();
    this.closeInternal(true, true, shouldRestoreFocus);
  }

  private closeSubmenus(): void {
    this.clearSafePolygon();
    const active = this.activeSubmenu;
    this.activeSubmenu = null;
    if (active && (active.open || active.isPanelOpen)) {
      active.closeInternal(true, true, false);
    }
    for (const submenu of this.getChildSubmenus()) {
      if (submenu !== active && (submenu.open || submenu.isPanelOpen)) {
        submenu.closeInternal(true, true, false);
      }
    }
  }

  private closeActiveSubmenu(): void {
    this.clearSafePolygon();
    const active = this.activeSubmenu;
    this.activeSubmenu = null;
    if (active && (active.open || active.isPanelOpen)) {
      active.closeInternal(true, true, false);
    }
  }

  private openChildSubmenu(submenu: GzMenu, mode: "hover" | "first" | "none"): void {
    if (this.activeSubmenu && this.activeSubmenu !== submenu) {
      this.closeActiveSubmenu();
    }
    this.activeSubmenu = submenu;
    if (mode === "hover") {
      submenu.openFromHover();
    } else {
      submenu.openFromParent(mode);
    }
  }

  private handleChildSubmenuOpened(child: GzMenu): void {
    if (this.activeSubmenu && this.activeSubmenu !== child) {
      this.closeActiveSubmenu();
    }
    this.activeSubmenu = child;
  }

  private handleChildSubmenuClosed(child: GzMenu): void {
    if (this.activeSubmenu === child) {
      this.activeSubmenu = null;
      this.clearSafePolygon();
    }
  }

  isPointerInSubmenuTree(event: Event, point: Point): boolean {
    if (!this.isPanelOpen) {
      return false;
    }
    if (this.isPanelEvent(event)) {
      return true;
    }
    const panelRect = this.getPanelRect();
    if (panelRect && isPointInRect(point, panelRect, SAFE_POLYGON_BUFFER_PX)) {
      return true;
    }
    return this.activeSubmenu?.isPointerInSubmenuTree(event, point) ?? false;
  }

  private clearSafeIdleTimer(): void {
    if (this.safeIdleTimer !== undefined) {
      clearTimeout(this.safeIdleTimer);
      this.safeIdleTimer = undefined;
    }
  }

  private clearSubmenuHideTimer(): void {
    if (this.submenuHideTimer !== undefined) {
      clearTimeout(this.submenuHideTimer);
      this.submenuHideTimer = undefined;
      this.submenuHideDelayMs = 0;
    }
  }

  private ensureSafePolygonDocListener(): void {
    if (this.hasSafePolygonDocListener || typeof document === "undefined") {
      return;
    }
    this.hasSafePolygonDocListener = true;
    document.addEventListener("pointermove", this.handleDocumentPointerMove);
  }

  private removeSafePolygonDocListener(): void {
    if (!this.hasSafePolygonDocListener || typeof document === "undefined") {
      return;
    }
    this.hasSafePolygonDocListener = false;
    document.removeEventListener("pointermove", this.handleDocumentPointerMove);
  }

  private clearSafePolygon(): void {
    this.safeOrigin = null;
    this.lastPointerPos = null;
    this.safePendingItem = null;
    this.lastHandledPointerEvent = null;
    this.clearSafeIdleTimer();
    this.clearSubmenuHideTimer();
    this.removeSafePolygonDocListener();
  }

  private shouldKeepActiveSubmenuForPoint(point: Point): boolean {
    const active = this.activeSubmenu;
    if (!active?.isPanelOpen || !this.safeOrigin) {
      return false;
    }
    const panelRect = active.getPanelRect();
    if (!panelRect) {
      return false;
    }
    const polygon = computeSafePolygon(this.safeOrigin, panelRect, SAFE_POLYGON_BUFFER_PX);
    return isPointInPolygon(point, polygon);
  }

  private advanceSafePolygon(point: Point, pendingItem: GzMenuItem | null): void {
    // Keep safeOrigin anchored at the trigger exit point so natural curved diagonal paths
    // do not shrink the corridor out from under the pointer.
    this.lastPointerPos = point;
    this.safePendingItem = pendingItem;
    this.clearSubmenuHideTimer();
    this.ensureSafePolygonDocListener();
    this.clearSafeIdleTimer();
    this.safeIdleTimer = setTimeout(() => {
      this.safeIdleTimer = undefined;
      this.handleSafePolygonIdle();
    }, SAFE_POLYGON_IDLE_MS);
  }

  private scheduleSubmenuHide(delayMs: number, point: Point, pendingItem: GzMenuItem | null): void {
    this.lastPointerPos = point;
    this.safePendingItem = pendingItem;
    this.clearSafeIdleTimer();
    this.ensureSafePolygonDocListener();

    // Do not keep pushing back an already-running hide timer on every pointermove,
    // unless transitioning from a longer blank-space delay to a shorter sibling delay.
    if (this.submenuHideTimer !== undefined && this.submenuHideDelayMs <= delayMs) {
      return;
    }

    this.clearSubmenuHideTimer();
    this.submenuHideDelayMs = delayMs;
    this.submenuHideTimer = setTimeout(() => {
      this.submenuHideTimer = undefined;
      this.submenuHideDelayMs = 0;
      this.completePendingSubmenuSwitch();
    }, delayMs);
  }

  private findItemAtPoint(point: Point): GzMenuItem | null {
    const items = this.getMenuItems();
    if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
      const el = document.elementFromPoint(point[0], point[1]);
      const item = this.findClosestMenuItem(el);
      if (item && items.includes(item)) {
        return item;
      }
    }
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && isPointInRect(point, rect, 0)) {
        return item;
      }
    }
    return null;
  }

  private handleSafePolygonIdle(): void {
    if (!this.isPanelOpen) {
      this.clearSafePolygon();
      return;
    }

    const items = this.getMenuItems();
    const activeTrigger = this.activeSubmenu?.getSubmenuTriggerItem() ?? null;
    const resolvedItem =
      (this.safePendingItem?.isConnected && items.includes(this.safePendingItem)
        ? this.safePendingItem
        : null) ?? (this.lastPointerPos ? this.findItemAtPoint(this.lastPointerPos) : null);

    // If the pointer stopped in empty gap space (not over a sibling item), fall back to the
    // forgiving outside hide delay instead of snapping shut after 50 ms.
    if (!resolvedItem || resolvedItem === activeTrigger) {
      if (this.lastPointerPos) {
        this.scheduleSubmenuHide(SUBMENU_OUTSIDE_HIDE_MS, this.lastPointerPos, null);
      }
      return;
    }

    this.completePendingSubmenuSwitch();
  }

  private completePendingSubmenuSwitch(): void {
    if (!this.isPanelOpen) {
      this.clearSafePolygon();
      return;
    }

    const pendingItem = this.safePendingItem;
    const lastPos = this.lastPointerPos;
    this.closeActiveSubmenu();

    const items = this.getMenuItems();
    const resolvedItem =
      (pendingItem?.isConnected && items.includes(pendingItem) ? pendingItem : null) ??
      (lastPos ? this.findItemAtPoint(lastPos) : null);

    if (!resolvedItem || this.isItemDisabled(resolvedItem) || resolvedItem.hidden) {
      return;
    }

    if (getDeepActiveElement(this.ownerDocument) !== resolvedItem) {
      this.focusItem(resolvedItem);
    }

    const nextSubmenu = this.getChildSubmenuForItem(resolvedItem);
    if (nextSubmenu) {
      this.safeOrigin = lastPos;
      this.lastPointerPos = lastPos;
      this.openChildSubmenu(nextSubmenu, "hover");
      this.ensureSafePolygonDocListener();
    }
  }

  private isPanelEvent(event: Event): boolean {
    const path = event.composedPath();
    if (this.panelEl && path.includes(this.panelEl)) {
      return true;
    }
    if (!path.includes(this)) {
      return false;
    }
    return !this.isTriggerEvent(event);
  }

  private selectItem(item: GzMenuItem): void {
    if (this.isItemDisabled(item)) {
      return;
    }
    const value = item.value || item.textContent?.trim() || "";
    this.dispatchEvent(
      new CustomEvent<MenuSelectDetail>("gz-select", {
        bubbles: true,
        composed: true,
        detail: { value },
      }),
    );

    const rootMenu = this.getRootMenu();
    const active = getDeepActiveElement(this.ownerDocument);
    const focusStillInMenu =
      !active || active === this.ownerDocument?.body || containsDeep(rootMenu, active);
    rootMenu.closeAllFromLeafSelect(focusStillInMenu);
  }

  private startPositioning(): void {
    this.stopPositioning();
    const anchor = this.getTriggerElement();
    const panel = this.panelEl;
    if (!anchor || !panel) {
      return;
    }

    this.cleanupAutoUpdate = autoUpdate(anchor, panel, () => {
      void this.updatePosition();
    });
  }

  private stopPositioning(): void {
    this.cleanupAutoUpdate?.();
    this.cleanupAutoUpdate = undefined;
  }

  private async updatePosition(): Promise<void> {
    const anchor = this.getTriggerElement();
    const panel = this.panelEl;
    if (!anchor || !panel || !this.isPanelOpen || !this.isConnected) {
      return;
    }

    const { x, y, placement } = await computePosition(anchor, panel, {
      placement: this.getEffectivePlacement(),
      strategy: "fixed",
      middleware: [offset(this.getEffectiveOffset()), flip(), shift({ padding: 8 })],
    });

    if (!this.isPanelOpen || !this.isConnected) {
      return;
    }

    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    panel.dataset.placement = placement;
  }

  private addDocumentListeners(): void {
    if (this.hasDocumentListeners || typeof document === "undefined") {
      return;
    }
    this.hasDocumentListeners = true;
    document.addEventListener("keydown", this.handleDocumentKeyDown);
    document.addEventListener("pointerdown", this.handleDocumentPointerDown, true);
  }

  private removeDocumentListeners(): void {
    if (!this.hasDocumentListeners || typeof document === "undefined") {
      return;
    }
    this.hasDocumentListeners = false;
    document.removeEventListener("keydown", this.handleDocumentKeyDown);
    document.removeEventListener("pointerdown", this.handleDocumentPointerDown, true);
  }

  private readonly handleDocumentKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.isPanelOpen) {
      if (this.getOpenChildSubmenu()) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.closeInternal(true, true, true);
    }
  };

  private readonly handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.isPanelOpen || !this.panelEl || this.isSubmenu()) {
      return;
    }
    if (!event.composedPath().includes(this)) {
      this.closingFromOutsidePointer = true;
      if (!(supportsPopover(this.panelEl) && isPopoverOpen(this.panelEl))) {
        this.closeInternal(true, true, false);
      }
    }
  };

  private readonly handleDocumentPointerMove = (event: PointerEvent): void => {
    if (event === this.lastHandledPointerEvent) {
      this.lastHandledPointerEvent = null;
      return;
    }

    const activeSub = this.activeSubmenu;
    if (!this.isPanelOpen || !activeSub?.isPanelOpen) {
      this.clearSafePolygon();
      return;
    }

    const point: Point = [event.clientX, event.clientY];
    if (activeSub.isPointerInSubmenuTree(event, point)) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      return;
    }

    const activeTrigger = activeSub.getSubmenuTriggerItem();
    if (activeTrigger && event.composedPath().includes(activeTrigger)) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      this.safeOrigin = point;
      this.lastPointerPos = point;
      return;
    }

    if (this.shouldKeepActiveSubmenuForPoint(point)) {
      this.advanceSafePolygon(point, null);
      return;
    }

    this.scheduleSubmenuHide(SUBMENU_OUTSIDE_HIDE_MS, point, null);
  };

  private isTriggerEvent(event: Event): boolean {
    const assigned = this.triggerSlotEl?.assignedElements({ flatten: true }) ?? [];
    for (const node of event.composedPath()) {
      if (node === this.triggerWrapEl) {
        return true;
      }
      if (node instanceof Element && assigned.includes(node)) {
        return true;
      }
    }
    const target = event.target instanceof Element ? event.target : null;
    if (target) {
      for (const trigger of assigned) {
        if (trigger === target || trigger.contains(target)) {
          return true;
        }
      }
    }
    return false;
  }

  private findMenuItemFromEvent(event: Event): GzMenuItem | null {
    const items = this.getMenuItems();
    for (const node of event.composedPath()) {
      if (node instanceof Element && node.localName === "gz-menu-item") {
        const candidate = node as GzMenuItem;
        if (items.includes(candidate)) {
          return candidate;
        }
      }
    }
    const target = event.target instanceof Element ? event.target.closest("gz-menu-item") : null;
    if (target && items.includes(target as GzMenuItem)) {
      return target as GzMenuItem;
    }
    return null;
  }

  private addPointerUpListeners(): void {
    this.removePointerUpListeners();
    const doc = this.ownerDocument;
    if (!doc) {
      return;
    }
    this.hasPointerUpListeners = true;
    doc.addEventListener("pointerup", this.handleDocumentPointerEnd, {
      capture: true,
      once: true,
    });
    doc.addEventListener("pointercancel", this.handleDocumentPointerEnd, {
      capture: true,
      once: true,
    });
  }

  private removePointerUpListeners(): void {
    if (!this.hasPointerUpListeners) {
      return;
    }
    this.hasPointerUpListeners = false;
    this.ownerDocument?.removeEventListener("pointerup", this.handleDocumentPointerEnd, true);
    this.ownerDocument?.removeEventListener("pointercancel", this.handleDocumentPointerEnd, true);
  }

  private clearSuppressTriggerClick(): void {
    this.suppressNextTriggerClick = false;
    if (this.suppressResetTimer !== undefined) {
      clearTimeout(this.suppressResetTimer);
      this.suppressResetTimer = undefined;
    }
    this.removePointerUpListeners();
  }

  private readonly handleDocumentPointerEnd = (): void => {
    this.removePointerUpListeners();
    if (this.suppressResetTimer !== undefined) {
      clearTimeout(this.suppressResetTimer);
    }
    this.suppressResetTimer = setTimeout(() => {
      this.suppressResetTimer = undefined;
      this.suppressNextTriggerClick = false;
    }, 0);
  };

  private readonly handleHostPointerDown = (event: PointerEvent): void => {
    if (this.isSubmenu()) {
      return;
    }
    if (!this.isPanelOpen) {
      this.clearSuppressTriggerClick();
      return;
    }
    if (!this.isTriggerEvent(event)) {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[disabled], [aria-disabled="true"]')) {
      return;
    }
    if (this.suppressResetTimer !== undefined) {
      clearTimeout(this.suppressResetTimer);
      this.suppressResetTimer = undefined;
    }
    this.suppressNextTriggerClick = true;
    this.addPointerUpListeners();
  };

  private focusHoveredItem(event: PointerEvent | MouseEvent): void {
    if (!this.isPanelOpen) {
      return;
    }

    const point: Point = [event.clientX, event.clientY];
    const activeSub = this.activeSubmenu;
    if (activeSub?.isPanelOpen && activeSub.isPointerInSubmenuTree(event, point)) {
      if (event.type === "pointermove") {
        this.lastHandledPointerEvent = event;
      }
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      return;
    }

    const item = this.findMenuItemFromEvent(event);
    if (!item || this.isItemDisabled(item) || item.hidden) {
      return;
    }

    if (event.type === "pointermove") {
      this.lastHandledPointerEvent = event;
    }

    const childSubmenu = this.getChildSubmenuForItem(item);

    if (activeSub?.isPanelOpen && childSubmenu !== activeSub) {
      if (this.shouldKeepActiveSubmenuForPoint(point)) {
        this.advanceSafePolygon(point, item);
        return;
      }
      this.scheduleSubmenuHide(SUBMENU_SIBLING_HIDE_MS, point, item);
      return;
    }

    if (getDeepActiveElement(this.ownerDocument) !== item) {
      this.focusItem(item);
    }

    if (childSubmenu) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      this.safeOrigin = point;
      this.lastPointerPos = point;
      this.openChildSubmenu(childSubmenu, "hover");
      this.ensureSafePolygonDocListener();
    }
  }

  private readonly handleHostPointerMove = (event: PointerEvent): void => {
    this.focusHoveredItem(event);
  };

  private readonly handleHostMouseEnter = (event: MouseEvent): void => {
    this.focusHoveredItem(event);
  };

  private findClosestMenuItem(node: Node | null): GzMenuItem | null {
    let current: Node | null = node;
    while (current) {
      if (current instanceof Element && current.localName === "gz-menu-item") {
        return current as GzMenuItem;
      }
      if (current.parentNode) {
        current = current.parentNode;
      } else if (typeof ShadowRoot !== "undefined" && current instanceof ShadowRoot) {
        current = current.host;
      } else {
        return null;
      }
    }
    return null;
  }

  private readonly handlePanelPointerLeave = (): void => {
    if (!this.isPanelOpen || this.activeSubmenu?.isPanelOpen) {
      return;
    }
    const active = getDeepActiveElement(this.ownerDocument);
    if (active && active !== this.panelEl && containsDeep(this, active)) {
      const closestItem = this.findClosestMenuItem(active);
      if (closestItem && this.getMenuItems().includes(closestItem)) {
        this.focusPanel();
      }
    }
  };

  private readonly handleHostClick = (event: MouseEvent): void => {
    if (this.isTriggerEvent(event)) {
      if (this.isSubmenu()) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[disabled], [aria-disabled="true"]')) {
        return;
      }
      if (this.suppressNextTriggerClick) {
        this.clearSuppressTriggerClick();
        this.hide();
        return;
      }
      this.toggle();
      return;
    }

    const item = this.findMenuItemFromEvent(event);
    if (!item) {
      return;
    }
    event.stopPropagation();
    if (item.disabled || item.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      return;
    }
    const childSubmenu = this.getChildSubmenuForItem(item);
    if (childSubmenu) {
      event.preventDefault();
      if (!childSubmenu.isPanelOpen) {
        this.openChildSubmenu(childSubmenu, "none");
      }
      return;
    }
    this.selectItem(item);
  };

  private focusItemAndSyncSubmenu(item: GzMenuItem | undefined): void {
    if (
      item &&
      this.activeSubmenu?.isPanelOpen &&
      this.getChildSubmenuForItem(item) !== this.activeSubmenu
    ) {
      this.closeActiveSubmenu();
    }
    this.focusItem(item);
  }

  private readonly handleHostKeyDown = (event: KeyboardEvent): void => {
    if (this.isTriggerEvent(event)) {
      if (this.isSubmenu()) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[disabled], [aria-disabled="true"]')) {
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (!this.isPanelOpen) {
          this.open = true;
          this.openInternal(true, "first");
        } else {
          this.focusItem(this.getNavigableItems()[0]);
        }
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!this.isPanelOpen) {
          this.open = true;
          this.openInternal(true, "last");
        } else {
          const navigable = this.getNavigableItems();
          this.focusItem(navigable[navigable.length - 1]);
        }
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        if (!this.isPanelOpen) {
          event.preventDefault();
          this.open = true;
          this.openInternal(true, "first");
        }
      }
      return;
    }

    if (this.isPanelOpen) {
      if (this.getOpenChildSubmenu()?.isPanelEvent(event)) {
        return;
      }
      this.handleMenuKeyDown(event);
    }
  };

  private handlePanelKeyDown(event: KeyboardEvent): void {
    if (!this.isPanelOpen || event.target !== this.panelEl) {
      return;
    }
    event.stopPropagation();
    this.handleMenuKeyDown(event);
  }

  private handleMenuKeyDown(event: KeyboardEvent): void {
    if (!this.isPanelOpen) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.closeInternal(true, true, true);
      return;
    }

    if (event.key === "ArrowLeft" && this.isSubmenu()) {
      event.preventDefault();
      event.stopPropagation();
      this.closeInternal(true, true, true);
      return;
    }

    if (event.key === "Tab") {
      this.getRootMenu().closeAll(false);
      return;
    }

    const navigable = this.getNavigableItems();
    if (navigable.length === 0) {
      return;
    }

    const active = getDeepActiveElement(this.ownerDocument);
    const activeItem = this.findClosestMenuItem(active);
    const eventItem = this.findMenuItemFromEvent(event);
    const currentItem =
      (activeItem && navigable.includes(activeItem) ? activeItem : null) ??
      (eventItem && navigable.includes(eventItem) ? eventItem : null);
    const currentIndex = currentItem ? navigable.indexOf(currentItem) : -1;

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        event.stopPropagation();
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % navigable.length;
        this.focusItemAndSyncSubmenu(navigable[nextIndex]);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        event.stopPropagation();
        const prevIndex =
          currentIndex === -1
            ? navigable.length - 1
            : (currentIndex - 1 + navigable.length) % navigable.length;
        this.focusItemAndSyncSubmenu(navigable[prevIndex]);
        break;
      }
      case "ArrowRight": {
        if (currentItem) {
          const childSubmenu = this.getChildSubmenuForItem(currentItem);
          if (childSubmenu && !this.isItemDisabled(currentItem)) {
            event.preventDefault();
            event.stopPropagation();
            this.openChildSubmenu(childSubmenu, "first");
          }
        }
        break;
      }
      case "Home": {
        event.preventDefault();
        event.stopPropagation();
        this.focusItemAndSyncSubmenu(navigable[0]);
        break;
      }
      case "End": {
        event.preventDefault();
        event.stopPropagation();
        this.focusItemAndSyncSubmenu(navigable[navigable.length - 1]);
        break;
      }
      case "Enter":
      case " ": {
        if (currentItem) {
          event.preventDefault();
          event.stopPropagation();
          const childSubmenu = this.getChildSubmenuForItem(currentItem);
          if (childSubmenu) {
            if (!this.isItemDisabled(currentItem)) {
              this.openChildSubmenu(childSubmenu, "first");
            }
          } else {
            this.selectItem(currentItem);
          }
        }
        break;
      }
      default: {
        if (
          event.key.length === 1 &&
          event.key !== " " &&
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey
        ) {
          event.preventDefault();
          event.stopPropagation();
          this.handleTypeahead(event.key, navigable, currentIndex);
        }
        break;
      }
    }
  }

  private handleTypeahead(key: string, items: GzMenuItem[], currentIndex: number): void {
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadTimer = undefined;
      this.typeaheadBuffer = "";
    }, 500);

    const char = key.toLowerCase();
    const isRepeatedSingleChar = this.typeaheadBuffer.length === 1 && this.typeaheadBuffer === char;
    const query = isRepeatedSingleChar ? char : `${this.typeaheadBuffer}${char}`;
    this.typeaheadBuffer = query;

    const startIndex =
      query.length === 1
        ? currentIndex === -1
          ? 0
          : (currentIndex + 1) % items.length
        : currentIndex === -1
          ? 0
          : currentIndex;

    for (let offsetIdx = 0; offsetIdx < items.length; offsetIdx += 1) {
      const candidate = items[(startIndex + offsetIdx) % items.length];
      const text = candidate.textContent?.trim().toLowerCase() ?? "";
      if (text.startsWith(query)) {
        this.focusItemAndSyncSubmenu(candidate);
        return;
      }
    }
  }

  private handlePanelToggle(event: Event): void {
    const toggleEvent = event as Event & { newState?: string };
    if (toggleEvent.newState === "closed" && this.isPanelOpen) {
      const shouldRestore = !this.closingFromOutsidePointer;
      this.closeInternal(false, true, shouldRestore);
    }
  }

  protected override render(): TemplateResult {
    return html`
      <div class="trigger trigger-wrap" part="trigger">
        <slot name="trigger" @slotchange=${this.syncTriggerAria}></slot>
      </div>
      <div
        id=${this.panelId}
        class="panel"
        part="panel"
        role="menu"
        tabindex="-1"
        aria-label=${this.label || nothing}
        popover=${this.submenuMode ? "manual" : "auto"}
        @toggle=${this.handlePanelToggle}
        @keydown=${this.handlePanelKeyDown}
        @pointerleave=${this.handlePanelPointerLeave}
        @mouseleave=${this.handlePanelPointerLeave}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("gz-menu-item", GzMenuItem);
defineElement("gz-menu-divider", GzMenuDivider);
defineElement("gz-menu", GzMenu);

declare global {
  interface HTMLElementTagNameMap {
    "gz-menu": GzMenu;
    "gz-menu-item": GzMenuItem;
    "gz-menu-divider": GzMenuDivider;
  }
}
