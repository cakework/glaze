import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { nextControlId } from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type ToastVariant = "neutral" | "success" | "warning" | "danger";

export interface ToastOptions {
  id?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  dismissible?: boolean;
}

export interface ToastDismissDetail {
  id: string;
}

interface ToastRecord {
  id: string;
  title: string;
  description: string;
  variant: ToastVariant;
  duration: number;
  dismissible: boolean;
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

export class GzToast extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      .toast {
        display: flex;
        align-items: flex-start;
        gap: var(--gz-space-3);
        padding: var(--gz-space-3) var(--gz-space-4);
        border: 0;
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-md);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        --gz-toast-icon-color: var(--gz-fg-secondary);
        opacity: 1;
        transform: translateY(0) scale(1);
        transition-property: opacity, transform;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      @media (forced-colors: active) {
        .toast {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
      }

      @starting-style {
        .toast {
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        @starting-style {
          .toast {
            opacity: 0;
            transform: translateY(10px) scale(0.97);
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .toast {
          transition-duration: 100ms !important;
        }
      }

      :host([variant="success"]) .toast {
        background-image: linear-gradient(var(--gz-success-bg), var(--gz-success-bg));
        box-shadow: 0 0 0 1px var(--gz-success-border), var(--gz-shadow-md);
        --gz-toast-icon-color: var(--gz-success-fg);
      }

      :host([variant="warning"]) .toast {
        background-image: linear-gradient(var(--gz-warning-bg), var(--gz-warning-bg));
        box-shadow: 0 0 0 1px var(--gz-warning-border), var(--gz-shadow-md);
        --gz-toast-icon-color: var(--gz-warning-fg);
      }

      :host([variant="danger"]) .toast {
        background-image: linear-gradient(var(--gz-danger-bg), var(--gz-danger-bg));
        box-shadow: 0 0 0 1px var(--gz-danger-border), var(--gz-shadow-md);
        --gz-toast-icon-color: var(--gz-danger-fg);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-height: 1.5em;
        height: 1lh;
        color: var(--gz-toast-icon-color);
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-1);
        flex: 1;
        min-width: 0;
      }

      .title {
        font-weight: 600;
        color: var(--gz-fg-emphasis);
        text-wrap: balance;
      }

      .description {
        font-size: var(--gz-text-xs);
        color: var(--gz-fg-secondary);
        text-wrap: pretty;
      }

      .dismiss-wrap {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-height: 1.5em;
        height: 1lh;
      }

      .dismiss {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--gz-space-6);
        height: var(--gz-space-6);
        padding: 0;
        border: 0;
        border-radius: var(--gz-radius-sm);
        background-color: transparent;
        color: var(--gz-fg-secondary);
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (prefers-reduced-motion: no-preference) {
        .dismiss:active {
          transform: scale(0.94);
        }
      }

      .dismiss::before {
        content: "";
        position: absolute;
        inset: -10px;
      }

      @media (hover: hover) and (pointer: fine) {
        .dismiss:hover {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }
      }

      .dismiss:active {
        background-color: var(--gz-bg-active);
        transition-duration: var(--gz-duration-press);
      }

      .dismiss:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }
    `,
  ];

  @property({ type: String, attribute: "toast-id" })
  toastId = "";

  @property({ type: String })
  heading = "";

  @property({ type: String })
  description = "";

  @property({ type: String, reflect: true })
  variant: ToastVariant = "neutral";

  @property({ type: Number })
  duration = 5000;

  @property({ type: Boolean, reflect: true })
  dismissible = true;

  @property({ type: Boolean, attribute: false })
  get stackPaused(): boolean {
    return this.isStackPaused;
  }

  set stackPaused(value: boolean) {
    const next = Boolean(value);
    if (next === this.isStackPaused) {
      return;
    }
    this.isStackPaused = next;
    if (next) {
      this.pauseTimer();
    } else {
      this.resumeTimer();
    }
  }

  private timerId?: ReturnType<typeof setTimeout>;
  private remainingMs = 0;
  private timerStartedAt = 0;
  private isHovered = false;
  private isFocused = false;
  private isPressed = false;
  private isDocumentHidden = false;
  private isWindowBlurred = false;
  private isStackPaused = false;
  private dismissed = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.isDocumentHidden =
      typeof document !== "undefined" && document.visibilityState === "hidden";
    this.addEventListener("mouseenter", this.handleMouseEnter);
    this.addEventListener("mouseleave", this.handleMouseLeave);
    this.addEventListener("focusin", this.handleFocusIn);
    this.addEventListener("focusout", this.handleFocusOut);
    this.addEventListener("pointerdown", this.handlePointerDown);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("blur", this.handleWindowBlur);
      window.addEventListener("focus", this.handleWindowFocus);
    }
    this.resetTimer();
  }

  override disconnectedCallback(): void {
    this.clearTimer();
    this.removeEventListener("mouseenter", this.handleMouseEnter);
    this.removeEventListener("mouseleave", this.handleMouseLeave);
    this.removeEventListener("focusin", this.handleFocusIn);
    this.removeEventListener("focusout", this.handleFocusOut);
    this.removeEventListener("pointerdown", this.handlePointerDown);
    this.detachPointerEndListeners();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("blur", this.handleWindowBlur);
      window.removeEventListener("focus", this.handleWindowFocus);
    }
    super.disconnectedCallback();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("duration") && changedProperties.get("duration") !== undefined) {
      this.resetTimer();
    }
  }

  dismiss(): void {
    if (this.dismissed) {
      return;
    }
    this.dismissed = true;
    this.clearTimer();
    this.dispatchEvent(
      new CustomEvent<ToastDismissDetail>("gz-dismiss", {
        bubbles: true,
        composed: true,
        detail: { id: this.toastId },
      }),
    );
  }

  private get isPaused(): boolean {
    return (
      this.isHovered ||
      this.isFocused ||
      this.isPressed ||
      this.isDocumentHidden ||
      this.isWindowBlurred ||
      this.isStackPaused
    );
  }

  private resetTimer(): void {
    this.clearTimer();
    this.dismissed = false;
    if (this.duration > 0 && Number.isFinite(this.duration)) {
      this.remainingMs = this.duration;
      this.startTimer();
    } else {
      this.remainingMs = 0;
    }
  }

  private startTimer(): void {
    if (
      this.dismissed ||
      this.isPaused ||
      this.remainingMs <= 0 ||
      !Number.isFinite(this.duration)
    ) {
      return;
    }

    this.clearTimer();
    this.timerStartedAt = Date.now();
    this.timerId = setTimeout(() => {
      this.timerId = undefined;
      this.remainingMs = 0;
      this.dismiss();
    }, this.remainingMs);
  }

  private pauseTimer(): void {
    if (this.timerId === undefined) {
      return;
    }
    const elapsed = Date.now() - this.timerStartedAt;
    this.remainingMs = Math.max(0, this.remainingMs - elapsed);
    this.clearTimer();
  }

  private resumeTimer(): void {
    if (this.dismissed || this.isPaused) {
      return;
    }
    if (this.remainingMs > 0 && Number.isFinite(this.duration)) {
      this.startTimer();
    }
  }

  private clearTimer(): void {
    if (this.timerId !== undefined) {
      clearTimeout(this.timerId);
      this.timerId = undefined;
    }
  }

  private detachPointerEndListeners(): void {
    if (typeof window === "undefined") {
      return;
    }
    window.removeEventListener("pointerup", this.handlePointerEnd, true);
    window.removeEventListener("pointercancel", this.handlePointerEnd, true);
  }

  private readonly handleMouseEnter = (): void => {
    this.isHovered = true;
    this.pauseTimer();
  };

  private readonly handleMouseLeave = (): void => {
    this.isHovered = false;
    this.resumeTimer();
  };

  private readonly handleFocusIn = (): void => {
    this.isFocused = true;
    this.pauseTimer();
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && (this.contains(nextTarget) || this.shadowRoot?.contains(nextTarget))) {
      return;
    }
    this.isFocused = false;
    this.resumeTimer();
  };

  private readonly handlePointerDown = (): void => {
    this.isPressed = true;
    this.pauseTimer();
    if (typeof window !== "undefined") {
      window.addEventListener("pointerup", this.handlePointerEnd, { capture: true, once: true });
      window.addEventListener("pointercancel", this.handlePointerEnd, {
        capture: true,
        once: true,
      });
    }
  };

  private readonly handlePointerEnd = (): void => {
    this.detachPointerEndListeners();
    this.isPressed = false;
    this.resumeTimer();
  };

  private readonly handleVisibilityChange = (): void => {
    this.isDocumentHidden =
      typeof document !== "undefined" && document.visibilityState === "hidden";
    if (this.isDocumentHidden) {
      this.pauseTimer();
    } else {
      this.resumeTimer();
    }
  };

  private readonly handleWindowBlur = (): void => {
    this.isWindowBlurred = true;
    this.pauseTimer();
  };

  private readonly handleWindowFocus = (): void => {
    this.isWindowBlurred = false;
    this.resumeTimer();
  };

  private get leadingIcon(): TemplateResult {
    switch (this.variant) {
      case "success":
        return icons.checkCircle;
      case "warning":
        return icons.alertTriangle;
      case "danger":
        return icons.alertCircle;
      default:
        return icons.info;
    }
  }

  protected override render(): TemplateResult {
    return html`
      <div
        class="toast"
        part="toast"
        role=${this.variant === "danger" ? "alert" : "status"}
      >
        <span class="icon" part="icon" aria-hidden="true">${this.leadingIcon}</span>
        <div class="content" part="content">
          ${this.heading ? html`<div class="title" part="title">${this.heading}</div>` : nothing}
          ${
            this.description
              ? html`<div class="description" part="description">${this.description}</div>`
              : nothing
          }
          <slot></slot>
        </div>
        ${
          this.dismissible
            ? html`
                <span class="dismiss-wrap">
                  <button
                    class="dismiss"
                    part="dismiss"
                    type="button"
                    aria-label="Dismiss notification"
                    @click=${this.dismiss}
                  >
                    ${icons.close}
                  </button>
                </span>
              `
            : nothing
        }
      </div>
    `;
  }
}

export class GzToaster extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: contents;
      }

      .stack {
        position: fixed;
        inset: auto;
        right: calc(var(--gz-space-4) + env(safe-area-inset-right, 0px));
        bottom: calc(var(--gz-space-4) + env(safe-area-inset-bottom, 0px));
        z-index: var(--gz-z-toast, 400);
        display: none;
        flex-direction: column;
        align-items: flex-end;
        gap: var(--gz-space-2);
        width: min(calc(100vw - var(--gz-space-8)), 24rem);
        padding: 0;
        border: 0;
        background: transparent;
        overflow: visible;
        pointer-events: none;
      }

      .stack.is-open {
        display: flex;
      }

      .stack:popover-open {
        display: flex;
      }

      gz-toast {
        position: relative;
        width: 100%;
        pointer-events: auto;
      }

      gz-toast:not(:last-child)::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        top: 100%;
        height: var(--gz-space-2);
      }
    `,
  ];

  @state()
  private items: ToastRecord[] = [];

  private stackHovered = false;
  private stackFocused = false;

  @query(".stack")
  private stackEl?: HTMLDivElement;

  override disconnectedCallback(): void {
    this.stackHovered = false;
    this.stackFocused = false;
    if (this.stackEl) {
      this.stackEl.classList.remove("is-open");
      if (supportsPopover(this.stackEl) && isPopoverOpen(this.stackEl)) {
        try {
          this.stackEl.hidePopover();
        } catch {
          // Ignore disconnect-time top-layer errors
        }
      }
    }
    super.disconnectedCallback();
  }

  protected override updated(): void {
    this.syncPopoverState();
  }

  add(options: ToastOptions): string {
    const id = options.id ?? nextControlId("gz-toast");
    const record: ToastRecord = {
      id,
      title: options.title,
      description: options.description ?? "",
      variant: options.variant ?? "neutral",
      duration: options.duration ?? 5000,
      dismissible: options.dismissible ?? true,
    };

    const existingIndex = this.items.findIndex((item) => item.id === id);
    if (existingIndex >= 0) {
      const next = [...this.items];
      next[existingIndex] = record;
      this.items = next;
    } else {
      this.items = [...this.items, record];
    }

    return id;
  }

  dismiss(id: string): void {
    this.items = this.items.filter((item) => item.id !== id);
    if (this.items.length === 0) {
      this.stackHovered = false;
      this.stackFocused = false;
    } else if (this.stackFocused) {
      queueMicrotask(() => {
        const active = this.shadowRoot?.activeElement;
        if (!active || !this.stackEl?.contains(active)) {
          this.stackFocused = false;
          this.syncChildrenStackPaused();
        }
      });
    }
  }

  clear(): void {
    this.items = [];
    this.stackHovered = false;
    this.stackFocused = false;
  }

  private syncChildrenStackPaused(): void {
    const paused = this.stackHovered || this.stackFocused;
    const toasts = this.stackEl?.querySelectorAll<GzToast>("gz-toast");
    if (!toasts) {
      return;
    }
    for (const item of toasts) {
      item.stackPaused = paused;
    }
  }

  private syncPopoverState(): void {
    const stack = this.stackEl;
    if (!stack) {
      return;
    }

    const hasItems = this.items.length > 0;
    stack.classList.toggle("is-open", hasItems);

    if (!supportsPopover(stack)) {
      return;
    }

    if (hasItems && this.isConnected) {
      if (!isPopoverOpen(stack)) {
        try {
          stack.showPopover();
        } catch {
          // Fallback to .is-open fixed positioning when native popover throws
        }
      }
    } else if (isPopoverOpen(stack)) {
      try {
        stack.hidePopover();
      } catch {
        // Ignore native popover hide errors
      }
    }
  }

  private handleToastDismiss(event: CustomEvent<ToastDismissDetail>): void {
    event.stopPropagation();
    this.dismiss(event.detail.id);
  }

  private readonly handleStackMouseEnter = (): void => {
    this.stackHovered = true;
    this.syncChildrenStackPaused();
  };

  private readonly handleStackMouseLeave = (): void => {
    this.stackHovered = false;
    this.syncChildrenStackPaused();
  };

  private readonly handleStackFocusIn = (): void => {
    this.stackFocused = true;
    this.syncChildrenStackPaused();
  };

  private readonly handleStackFocusOut = (event: FocusEvent): void => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && this.stackEl?.contains(nextTarget)) {
      return;
    }
    this.stackFocused = false;
    this.syncChildrenStackPaused();
  };

  protected override render(): TemplateResult {
    const stackPaused = this.stackHovered || this.stackFocused;
    return html`
      <div
        class="stack"
        part="stack"
        popover="manual"
        aria-live="polite"
        aria-label="Notifications"
        @mouseenter=${this.handleStackMouseEnter}
        @mouseleave=${this.handleStackMouseLeave}
        @focusin=${this.handleStackFocusIn}
        @focusout=${this.handleStackFocusOut}
      >
        ${repeat(
          this.items,
          (item) => item.id,
          (item) => html`
            <gz-toast
              .toastId=${item.id}
              .heading=${item.title}
              .description=${item.description}
              .variant=${item.variant}
              .duration=${item.duration}
              .dismissible=${item.dismissible}
              .stackPaused=${stackPaused}
              @gz-dismiss=${this.handleToastDismiss}
            ></gz-toast>
          `,
        )}
      </div>
    `;
  }
}

defineElement("gz-toast", GzToast);
defineElement("gz-toaster", GzToaster);

declare global {
  interface HTMLElementTagNameMap {
    "gz-toast": GzToast;
    "gz-toaster": GzToaster;
  }
}
