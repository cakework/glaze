import type { Placement } from "@floating-ui/dom";
import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { containsDeep, getDeepActiveElement, restoreFocus } from "../../internal/focus.js";
import { nextControlId } from "../../internal/form-control.js";
import {
  createTriggerClickSuppressor,
  type FloatingPositionOptions,
  floatingPanelBaseStyles,
  hidePopoverSafe,
  isPopoverOpen,
  showPopoverSafe,
  startFloatingPosition,
  supportsPopover,
  updateFloatingPosition,
} from "../../internal/overlay.js";
import type { Point, RectLike } from "../../internal/safe-polygon.js";
import { SubmenuHoverController } from "../../internal/submenu-hover.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type MenuItemVariant = "default" | "danger";

export interface MenuSelectDetail {
  value: string;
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
        border-radius: max(0px, calc(var(--gz-radius-lg) - var(--gz-space-1)));
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1.35;
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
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
        box-shadow: inset 0 0 0 3px var(--gz-focus-ring);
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
        box-shadow: inset 0 0 0 3px var(--gz-danger-focus-ring);
      }

      :host([disabled]) .item {
        opacity: 0.5;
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
        height: var(--gz-border-hairline, 1px);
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
    floatingPanelBaseStyles,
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
        flex-direction: column;
        min-width: 11rem;
        max-width: min(calc(100vw - var(--gz-space-8)), 20rem);
        max-height: min(calc(100dvh - var(--gz-space-8)), 24rem);
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: var(--gz-space-1);
      }

      .panel.is-open {
        display: flex;
      }

      .panel:popover-open {
        display: flex;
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
  private readonly triggerClickSuppressor = createTriggerClickSuppressor();
  private readonly submenuHover = new SubmenuHoverController<GzMenuItem, GzMenu>({
    isOpen: () => this.isPanelOpen,
    isPanelEvent: (event) => this.isPanelEvent(event),
    getPanelRect: () => this.getPanelRect(),
    getActiveSubmenu: () => this.activeSubmenu,
    isSubmenuOpen: (submenu) => submenu.isPanelOpen,
    getSubmenuPanelRect: (submenu) => submenu.getPanelRect(),
    getSubmenuTriggerItem: (submenu) => submenu.getSubmenuTriggerItem(),
    isPointerInSubmenuTree: (submenu, event, point) => submenu.isPointerInSubmenuTree(event, point),
    getMenuItems: () => this.getMenuItems(),
    findMenuItemFromEvent: (event) => this.findMenuItemFromEvent(event),
    findClosestMenuItem: (node) => this.findClosestMenuItem(node),
    getChildSubmenuForItem: (item) => this.getChildSubmenuForItem(item),
    isItemInteractive: (item) => !this.isItemDisabled(item) && !item.hidden,
    focusItem: (item) => this.focusItem(item),
    openSubmenuOnHover: (submenu) => this.openChildSubmenu(submenu, "hover"),
    closeActiveSubmenu: () => this.closeActiveSubmenu(),
    getOwnerDocument: () => this.ownerDocument,
  });
  private isPanelOpen = false;
  private hasExplicitPlacement = false;
  private hasExplicitOffset = false;
  private cleanupAutoUpdate?: () => void;
  private hasDocumentListeners = false;
  private closingFromOutsidePointer = false;
  private typeaheadBuffer = "";
  private typeaheadTimer?: ReturnType<typeof setTimeout>;
  private activeSubmenu: GzMenu | null = null;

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
    this.triggerClickSuppressor.clear();
    this.clearTypeahead();
    this.closeSubmenus();
    this.closingFromOutsidePointer = false;
    this.stopPositioning();
    this.removeDocumentListeners();
    if (this.panelEl) {
      this.panelEl.classList.remove("is-open");
      hidePopoverSafe(this.panelEl);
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
    showPopoverSafe(panel);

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
      if (hideNative) {
        hidePopoverSafe(panel);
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
    this.submenuHover.clear();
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
    this.submenuHover.clear();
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
      this.submenuHover.clear();
    }
  }

  isPointerInSubmenuTree(event: Event, point: Point): boolean {
    return this.submenuHover.isPointerInTree(event, point);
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

  private getFloatingOptions(): FloatingPositionOptions {
    return {
      placement: () => this.getEffectivePlacement(),
      offset: () => this.getEffectiveOffset(),
      isOpen: () => this.isPanelOpen && this.isConnected,
    };
  }

  private startPositioning(): void {
    this.stopPositioning();
    const anchor = this.getTriggerElement();
    const panel = this.panelEl;
    if (!anchor || !panel) {
      return;
    }

    this.cleanupAutoUpdate = startFloatingPosition(anchor, panel, this.getFloatingOptions());
  }

  private stopPositioning(): void {
    this.cleanupAutoUpdate?.();
    this.cleanupAutoUpdate = undefined;
  }

  private updatePosition(): Promise<void> {
    const anchor = this.getTriggerElement();
    const panel = this.panelEl;
    if (!anchor || !panel) {
      return Promise.resolve();
    }
    return updateFloatingPosition(anchor, panel, this.getFloatingOptions());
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
    if (!event.isComposing && event.key === "Escape" && this.isPanelOpen) {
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

  private readonly handleHostPointerDown = (event: PointerEvent): void => {
    if (this.isSubmenu()) {
      return;
    }
    if (!this.isPanelOpen) {
      this.triggerClickSuppressor.clear();
      return;
    }
    if (!this.isTriggerEvent(event)) {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[disabled], [aria-disabled="true"]')) {
      return;
    }
    this.triggerClickSuppressor.arm(this.ownerDocument);
  };

  private readonly handleHostPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      return;
    }
    this.submenuHover.handleHostPointer(event);
  };

  private readonly handleHostMouseEnter = (event: MouseEvent): void => {
    this.submenuHover.handleHostPointer(event);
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
      if (this.triggerClickSuppressor.consume()) {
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

  private focusItemAndSyncSubmenu(item: GzMenuItem | undefined, scrollIntoView = false): void {
    if (
      item &&
      this.activeSubmenu?.isPanelOpen &&
      this.getChildSubmenuForItem(item) !== this.activeSubmenu
    ) {
      this.closeActiveSubmenu();
    }
    this.focusItem(item);
    if (scrollIntoView) {
      item?.scrollIntoView?.({ block: "nearest" });
    }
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
      if (event.isComposing) {
        return;
      }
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
        this.focusItemAndSyncSubmenu(navigable[nextIndex], true);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        event.stopPropagation();
        const prevIndex =
          currentIndex === -1
            ? navigable.length - 1
            : (currentIndex - 1 + navigable.length) % navigable.length;
        this.focusItemAndSyncSubmenu(navigable[prevIndex], true);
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
        this.focusItemAndSyncSubmenu(navigable[0], true);
        break;
      }
      case "End": {
        event.preventDefault();
        event.stopPropagation();
        this.focusItemAndSyncSubmenu(navigable[navigable.length - 1], true);
        break;
      }
      case " ": {
        if (this.typeaheadBuffer.length > 0 && !event.ctrlKey && !event.altKey && !event.metaKey) {
          event.preventDefault();
          event.stopPropagation();
          this.handleTypeahead(event.key, navigable, currentIndex);
          break;
        }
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
      case "Enter": {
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
        this.focusItemAndSyncSubmenu(candidate, true);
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
