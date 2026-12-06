import { autoUpdate, computePosition, flip, offset, type Placement, shift } from "@floating-ui/dom";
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
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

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

export class GzPopover extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-block;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
      }

      .panel {
        position: fixed;
        inset: auto;
        left: 0;
        top: 0;
        z-index: 50;
        display: none;
        min-width: 10rem;
        max-width: min(calc(100vw - var(--gz-space-8)), 24rem);
        padding: var(--gz-space-3);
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
        display: block;
        opacity: 1;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      .panel:popover-open {
        display: block;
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

  @query(".trigger")
  private triggerWrapEl?: HTMLDivElement;

  @query('slot[name="trigger"]')
  private triggerSlotEl?: HTMLSlotElement;

  @query(".panel")
  private panelEl?: HTMLDivElement;

  private readonly panelId = nextControlId("gz-popover-panel");
  private isPanelOpen = false;
  private cleanupAutoUpdate?: () => void;
  private hasDocumentListeners = false;
  private suppressNextTriggerClick = false;
  private suppressResetTimer?: ReturnType<typeof setTimeout>;
  private hasPointerUpListeners = false;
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
    this.clearSuppressTriggerClick();
    this.previouslyFocused = null;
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
    const firstFocusable = findFirstFocusable(panel);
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
      placement: this.placement,
      strategy: "fixed",
      middleware: [offset(this.offset), flip(), shift({ padding: 8 })],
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

  private readonly handleHostClick = (event: MouseEvent): void => {
    if (!this.isTriggerEvent(event)) {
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
  };

  private readonly handleHostKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.isPanelOpen) {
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
