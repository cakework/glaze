import type { Placement } from "@floating-ui/dom";
import { css, html, LitElement, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import {
  containsDeep,
  findFirstFocusable,
  getDeepActiveElement,
  restoreFocus,
} from "../../internal/focus.js";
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
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export class GzPopover extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    floatingPanelBaseStyles,
    css`
      :host {
        display: inline-block;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
      }

      .panel {
        min-width: 10rem;
        max-width: min(calc(100vw - var(--gz-space-8)), 24rem);
        padding: var(--gz-space-3);
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String })
  placement: Placement = "bottom-start";

  @property({ type: Number })
  offset = 6;

  @query(".trigger")
  private triggerWrapEl?: HTMLDivElement;

  @query('slot[name="trigger"]')
  private triggerSlotEl?: HTMLSlotElement;

  @query(".panel")
  private panelEl?: HTMLDivElement;

  private readonly panelId = nextControlId("gz-popover-panel");
  private readonly triggerClickSuppressor = createTriggerClickSuppressor();
  private isPanelOpen = false;
  private cleanupAutoUpdate?: () => void;
  private hasDocumentListeners = false;
  private previouslyFocused: HTMLElement | null = null;
  private closingFromOutsidePointer = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerdown", this.handleHostPointerDown, true);
    this.addEventListener("click", this.handleHostClick);
    this.addEventListener("keydown", this.handleHostKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("pointerdown", this.handleHostPointerDown, true);
    this.removeEventListener("click", this.handleHostClick);
    this.removeEventListener("keydown", this.handleHostKeyDown);
    this.triggerClickSuppressor.clear();
    this.previouslyFocused = null;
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

  protected override firstUpdated(): void {
    this.syncTriggerAria();
    if (this.open) {
      this.openInternal(false);
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("open")) {
      if (this.open && !this.isPanelOpen) {
        this.openInternal(true);
      } else if (!this.open && this.isPanelOpen) {
        this.closeInternal(true, true, true);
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
    this.openInternal(true);
  }

  hide(): void {
    if (!this.open && !this.isPanelOpen) {
      return;
    }
    this.closeInternal(true, true, true);
  }

  toggle(): void {
    if (this.open) {
      this.hide();
    } else {
      this.show();
    }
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
    return (
      this.triggerSlotEl
        ?.assignedElements({ flatten: true })
        .find((el): el is HTMLElement => el instanceof HTMLElement) ?? null
    );
  }

  private syncTriggerAria(): void {
    const trigger = this.getSlottedTrigger();
    if (!trigger) {
      return;
    }
    trigger.setAttribute("aria-expanded", this.open ? "true" : "false");
    trigger.setAttribute("aria-haspopup", "dialog");
  }

  private focusPopoverTarget(panel: HTMLDivElement): void {
    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    const firstFocusable = findFirstFocusable(panel, {
      exclude: isCoarsePointer
        ? (el) =>
            el.localName === "input" ||
            el.localName === "textarea" ||
            el.localName === "gz-input" ||
            el.localName === "gz-textarea"
        : undefined,
    });
    const target = firstFocusable ?? panel;
    if (!target.isConnected || typeof target.focus !== "function") {
      return;
    }
    try {
      target.focus({ preventScroll: true });
    } catch {
      target.focus();
    }
  }

  private openInternal(emitEvent: boolean): void {
    const panel = this.panelEl;
    if (!panel || !this.isConnected) {
      return;
    }

    const wasOpen = this.isPanelOpen;
    if (!wasOpen) {
      const active = getDeepActiveElement(this.ownerDocument);
      this.previouslyFocused =
        active && active !== this.ownerDocument?.body && !containsDeep(panel, active)
          ? active
          : null;
    }

    this.closingFromOutsidePointer = false;
    this.isPanelOpen = true;
    panel.classList.add("is-open");
    showPopoverSafe(panel);

    this.startPositioning();
    this.addDocumentListeners();
    this.syncTriggerAria();

    if (!wasOpen) {
      this.focusPopoverTarget(panel);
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
    const returnTarget = this.previouslyFocused ?? this.getSlottedTrigger();
    this.previouslyFocused = null;
    this.closingFromOutsidePointer = false;
    this.isPanelOpen = false;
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

    if (shouldRestoreFocus) {
      restoreFocus(returnTarget);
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

  private getFloatingOptions(): FloatingPositionOptions {
    return {
      placement: () => this.placement,
      offset: () => this.offset,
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
      event.preventDefault();
      event.stopPropagation();
      this.closeInternal(true, true, true);
    }
  };

  private readonly handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.isPanelOpen || !this.panelEl) {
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

  private readonly handleHostPointerDown = (event: PointerEvent): void => {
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

  private readonly handleHostClick = (event: MouseEvent): void => {
    if (!this.isTriggerEvent(event)) {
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
  };

  private readonly handleHostKeyDown = (event: KeyboardEvent): void => {
    if (!event.isComposing && event.key === "Escape" && this.isPanelOpen) {
      event.preventDefault();
      event.stopPropagation();
      this.closeInternal(true, true, true);
    }
  };

  private handlePanelToggle(event: Event): void {
    const toggleEvent = event as Event & { newState?: string };
    if (toggleEvent.newState === "closed" && this.isPanelOpen) {
      const shouldRestore = !this.closingFromOutsidePointer;
      this.closeInternal(false, true, shouldRestore);
    }
  }

  protected override render(): TemplateResult {
    return html`
      <div class="trigger" part="trigger">
        <slot name="trigger" @slotchange=${this.syncTriggerAria}></slot>
      </div>
      <div
        id=${this.panelId}
        class="panel"
        part="panel"
        tabindex="-1"
        popover="auto"
        @toggle=${this.handlePanelToggle}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("gz-popover", GzPopover);

declare global {
  interface HTMLElementTagNameMap {
    "gz-popover": GzPopover;
  }
}
