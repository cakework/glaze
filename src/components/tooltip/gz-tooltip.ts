import type { Placement } from "@floating-ui/dom";
import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { wasFocusRecentlyReturned } from "../../internal/focus.js";
import { nextControlId } from "../../internal/form-control.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import {
  type FloatingPositionOptions,
  hidePopoverSafe,
  showPopoverSafe,
  startFloatingPosition,
  updateFloatingPosition,
} from "../../internal/overlay.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

const TOOLTIP_WARMUP_WINDOW_MS = 400;
const TOOLTIP_CLOSE_GRACE_MS = 100;

let lastTooltipClosedAt = -Infinity;
const openTooltips = new Set<GzTooltip>();

export function _resetTooltipWarmup(): void {
  lastTooltipClosedAt = -Infinity;
  openTooltips.clear();
}

function isWarmupActive(exclude?: GzTooltip): boolean {
  for (const tooltip of openTooltips) {
    if (tooltip !== exclude) {
      return true;
    }
  }
  if (lastTooltipClosedAt === -Infinity) {
    return false;
  }
  const elapsed = performance.now() - lastTooltipClosedAt;
  return elapsed >= 0 && elapsed <= TOOLTIP_WARMUP_WINDOW_MS;
}

export class GzTooltip extends LitElement {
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

      .tooltip {
        position: fixed;
        inset: auto;
        left: 0;
        top: 0;
        z-index: var(--gz-z-tooltip, 300);
        display: none;
        pointer-events: none;
        max-width: min(calc(100vw - var(--gz-space-8)), 18rem);
        padding: var(--gz-space-1_5) var(--gz-space-2_5);
        border: 0;
        border-radius: var(--gz-radius-md);
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-md);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 500;
        line-height: 1.4;
        transform-origin: bottom center;
        opacity: 0;
        transition-property: opacity, transform, display, overlay;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-out);
        transition-behavior: allow-discrete;
      }

      .tooltip[data-placement="top"] {
        transform-origin: bottom center;
      }

      .tooltip[data-placement="top-start"] {
        transform-origin: bottom left;
      }

      .tooltip[data-placement="top-end"] {
        transform-origin: bottom right;
      }

      .tooltip[data-placement="bottom"] {
        transform-origin: top center;
      }

      .tooltip[data-placement="bottom-start"] {
        transform-origin: top left;
      }

      .tooltip[data-placement="bottom-end"] {
        transform-origin: top right;
      }

      .tooltip[data-placement="left"] {
        transform-origin: right center;
      }

      .tooltip[data-placement="left-start"] {
        transform-origin: right top;
      }

      .tooltip[data-placement="left-end"] {
        transform-origin: right bottom;
      }

      .tooltip[data-placement="right"] {
        transform-origin: left center;
      }

      .tooltip[data-placement="right-start"] {
        transform-origin: left top;
      }

      .tooltip[data-placement="right-end"] {
        transform-origin: left bottom;
      }

      @media (forced-colors: active) {
        .tooltip {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
      }

      .tooltip[data-open="true"] {
        pointer-events: auto;
      }

      .tooltip.is-open {
        display: block;
        opacity: 1;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-out);
      }

      .tooltip:popover-open {
        display: block;
        opacity: 1;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-out);
      }

      .tooltip[data-instant="true"] {
        transition-duration: 0ms;
      }

      @starting-style {
        .tooltip.is-open {
          opacity: 0;
        }

        .tooltip:popover-open {
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        .tooltip {
          --gz-tooltip-offset-x: 0px;
          --gz-tooltip-offset-y: 3px;
          transform: translate(var(--gz-tooltip-offset-x), var(--gz-tooltip-offset-y)) scale(0.97);
        }

        .tooltip[data-placement^="top"] {
          --gz-tooltip-offset-x: 0px;
          --gz-tooltip-offset-y: 3px;
        }

        .tooltip[data-placement^="bottom"] {
          --gz-tooltip-offset-x: 0px;
          --gz-tooltip-offset-y: -3px;
        }

        .tooltip[data-placement^="left"] {
          --gz-tooltip-offset-x: 3px;
          --gz-tooltip-offset-y: 0px;
        }

        .tooltip[data-placement^="right"] {
          --gz-tooltip-offset-x: -3px;
          --gz-tooltip-offset-y: 0px;
        }

        .tooltip.is-open {
          transform: translate(0, 0) scale(1);
        }

        .tooltip:popover-open {
          transform: translate(0, 0) scale(1);
        }

        @starting-style {
          .tooltip.is-open {
            transform: translate(var(--gz-tooltip-offset-x), var(--gz-tooltip-offset-y)) scale(0.97);
          }

          .tooltip:popover-open {
            transform: translate(var(--gz-tooltip-offset-x), var(--gz-tooltip-offset-y)) scale(0.97);
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .tooltip,
        .tooltip.is-open {
          transition-duration: 100ms !important;
        }

        .tooltip:popover-open {
          transition-duration: 100ms !important;
        }
      }
    `,
  ];

  @property({ type: String })
  content = "";

  @property({ type: String })
  placement: Placement = "top";

  @property({ type: Number })
  delay = 250;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @query(".trigger")
  private triggerWrapEl?: HTMLSpanElement;

  @query("slot")
  private defaultSlotEl?: HTMLSlotElement;

  @query(".tooltip")
  private tooltipEl?: HTMLDivElement;

  private readonly tooltipId = nextControlId("gz-tooltip");
  private isTooltipOpen = false;
  private showTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;
  private cleanupAutoUpdate?: () => void;
  private hasDocumentKeyListener = false;
  private boundTriggerEl?: HTMLElement;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("mouseenter", this.handleMouseEnter);
    this.addEventListener("mouseleave", this.handleMouseLeave);
    this.addEventListener("pointerdown", this.handleTriggerPointerDown);
    this.addEventListener("focusin", this.handleFocusIn);
    this.addEventListener("focusout", this.handleFocusOut);
    if (this.hasUpdated) {
      this.bindSlottedTrigger();
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener("mouseenter", this.handleMouseEnter);
    this.removeEventListener("mouseleave", this.handleMouseLeave);
    this.removeEventListener("pointerdown", this.handleTriggerPointerDown);
    this.removeEventListener("focusin", this.handleFocusIn);
    this.removeEventListener("focusout", this.handleFocusOut);
    this.detachTriggerListeners();
    this.clearShowTimer();
    this.clearCloseTimer();
    this.hideTooltip(false);
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.bindSlottedTrigger();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if ((changedProperties.has("disabled") && this.disabled) || !this.content) {
      this.clearShowTimer();
      this.hideTooltip();
    } else if (this.isTooltipOpen && changedProperties.has("placement")) {
      void this.updatePosition();
    }
  }

  private getAnchorElement(): HTMLElement | null {
    const assigned = this.defaultSlotEl?.assignedElements({ flatten: true }) ?? [];
    for (const el of assigned) {
      if (el instanceof HTMLElement) {
        return el;
      }
    }
    return this.triggerWrapEl ?? null;
  }

  private bindSlottedTrigger(): void {
    const nextTrigger = this.defaultSlotEl
      ?.assignedElements({ flatten: true })
      .find((el): el is HTMLElement => el instanceof HTMLElement);

    if (nextTrigger === this.boundTriggerEl) {
      return;
    }

    this.detachTriggerListeners();

    if (nextTrigger) {
      this.boundTriggerEl = nextTrigger;
      nextTrigger.addEventListener("mouseenter", this.handleMouseEnter);
      nextTrigger.addEventListener("mouseleave", this.handleMouseLeave);
    }
  }

  private detachTriggerListeners(): void {
    if (!this.boundTriggerEl) {
      return;
    }
    this.boundTriggerEl.removeEventListener("mouseenter", this.handleMouseEnter);
    this.boundTriggerEl.removeEventListener("mouseleave", this.handleMouseLeave);
    this.boundTriggerEl = undefined;
  }

  private clearShowTimer(): void {
    if (this.showTimer !== undefined) {
      clearTimeout(this.showTimer);
      this.showTimer = undefined;
    }
    if (!this.isTooltipOpen) {
      this.removeDocumentKeyListener();
    }
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== undefined) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }

  private scheduleShow(): void {
    this.clearCloseTimer();
    if (this.disabled || !this.content || this.isTooltipOpen) {
      return;
    }

    const warmup = isWarmupActive(this);
    const effectiveDelay = prefersReducedMotion() || warmup ? 0 : Math.max(0, this.delay);
    if (effectiveDelay === 0) {
      this.clearShowTimer();
      this.showTooltip(warmup);
      return;
    }

    if (this.showTimer !== undefined) {
      return;
    }

    this.addDocumentKeyListener();
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined;
      this.showTooltip(false);
    }, effectiveDelay);
  }

  private scheduleHide(): void {
    this.clearShowTimer();
    if (!this.isTooltipOpen) {
      return;
    }

    const closeDelay = prefersReducedMotion() ? 0 : TOOLTIP_CLOSE_GRACE_MS;
    if (closeDelay === 0) {
      this.hideTooltip();
      return;
    }

    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.closeTimer = undefined;
      this.hideTooltip();
    }, closeDelay);
  }

  private showTooltip(instant = false): void {
    const tooltip = this.tooltipEl;
    if (!tooltip || !this.isConnected || this.disabled || !this.content || this.isTooltipOpen) {
      return;
    }

    this.clearCloseTimer();
    this.clearShowTimer();

    for (const other of Array.from(openTooltips)) {
      if (other !== this) {
        other.hideTooltip(true, instant);
      }
    }

    this.isTooltipOpen = true;
    openTooltips.add(this);
    tooltip.dataset.placement = this.placement;
    tooltip.dataset.open = "true";
    if (instant) {
      tooltip.dataset.instant = "true";
    } else {
      tooltip.removeAttribute("data-instant");
    }
    tooltip.classList.add("is-open");
    showPopoverSafe(tooltip);

    this.startPositioning();
    this.addDocumentKeyListener();
  }

  private hideTooltip(recordClose = true, instant = false): void {
    const wasOpen = this.isTooltipOpen;
    this.isTooltipOpen = false;
    this.clearShowTimer();
    this.clearCloseTimer();
    this.stopPositioning();
    this.removeDocumentKeyListener();
    openTooltips.delete(this);

    if (wasOpen && recordClose) {
      lastTooltipClosedAt = performance.now();
    }

    const tooltip = this.tooltipEl;
    if (tooltip) {
      if (instant) {
        tooltip.dataset.instant = "true";
      } else {
        tooltip.removeAttribute("data-instant");
      }
      tooltip.classList.remove("is-open");
      tooltip.removeAttribute("data-open");
      hidePopoverSafe(tooltip);
      if (instant) {
        queueMicrotask(() => {
          if (!this.isTooltipOpen) {
            tooltip.removeAttribute("data-instant");
          }
        });
      }
    }
  }

  private getFloatingOptions(): FloatingPositionOptions {
    return {
      placement: () => this.placement,
      offset: 6,
      isOpen: () => this.isTooltipOpen && this.isConnected,
    };
  }

  private startPositioning(): void {
    this.stopPositioning();
    const anchor = this.getAnchorElement();
    const tooltip = this.tooltipEl;
    if (!anchor || !tooltip) {
      return;
    }

    this.cleanupAutoUpdate = startFloatingPosition(anchor, tooltip, this.getFloatingOptions());
  }

  private stopPositioning(): void {
    this.cleanupAutoUpdate?.();
    this.cleanupAutoUpdate = undefined;
  }

  private updatePosition(): Promise<void> {
    const anchor = this.getAnchorElement();
    const tooltip = this.tooltipEl;
    if (!anchor || !tooltip) {
      return Promise.resolve();
    }
    return updateFloatingPosition(anchor, tooltip, this.getFloatingOptions());
  }

  private addDocumentKeyListener(): void {
    if (this.hasDocumentKeyListener || typeof document === "undefined") {
      return;
    }
    this.hasDocumentKeyListener = true;
    document.addEventListener("keydown", this.handleDocumentKeyDown, true);
  }

  private removeDocumentKeyListener(): void {
    if (!this.hasDocumentKeyListener || typeof document === "undefined") {
      return;
    }
    this.hasDocumentKeyListener = false;
    document.removeEventListener("keydown", this.handleDocumentKeyDown, true);
  }

  private readonly handleMouseEnter = (): void => {
    this.scheduleShow();
  };

  private readonly handleMouseLeave = (): void => {
    this.scheduleHide();
  };

  private readonly handleTriggerPointerDown = (event: PointerEvent): void => {
    if (this.tooltipEl && event.composedPath().includes(this.tooltipEl)) {
      return;
    }
    this.clearShowTimer();
    if (this.isTooltipOpen) {
      this.hideTooltip(false);
    }
  };

  private readonly handleTooltipMouseEnter = (): void => {
    this.clearCloseTimer();
  };

  private readonly handleTooltipMouseLeave = (): void => {
    this.scheduleHide();
  };

  private readonly handleFocusIn = (): void => {
    if (this.disabled || !this.content || wasFocusRecentlyReturned()) {
      return;
    }
    this.clearCloseTimer();
    this.clearShowTimer();
    this.showTooltip();
  };

  private readonly handleFocusOut = (): void => {
    this.hideTooltip();
  };

  private readonly handleDocumentKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && (this.isTooltipOpen || this.showTimer !== undefined)) {
      event.preventDefault();
      event.stopPropagation();
      this.hideTooltip();
    }
  };

  private handleSlotChange(): void {
    this.bindSlottedTrigger();
  }

  protected override render(): TemplateResult {
    const hasActiveTooltip = Boolean(this.content) && !this.disabled;
    return html`
      <span
        class="trigger"
        part="trigger"
        aria-describedby=${hasActiveTooltip ? this.tooltipId : nothing}
      >
        <slot @slotchange=${this.handleSlotChange}></slot>
      </span>
      <div
        id=${this.tooltipId}
        class="tooltip"
        part="tooltip"
        role="tooltip"
        popover="manual"
        data-placement=${this.placement}
        @mouseenter=${this.handleTooltipMouseEnter}
        @mouseleave=${this.handleTooltipMouseLeave}
      >
        ${this.content}
      </div>
    `;
  }
}

defineElement("gz-tooltip", GzTooltip);

declare global {
  interface HTMLElementTagNameMap {
    "gz-tooltip": GzTooltip;
  }
}
