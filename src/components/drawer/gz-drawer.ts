import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import {
  containsDeep,
  getDeepActiveElement,
  isEventInsideOpenOverlay,
  restoreFocus,
} from "../../internal/focus.js";
import { nextControlId } from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type DrawerPlacement = "left" | "right";
export type DrawerSize = "sm" | "md" | "lg";

export interface DrawerCloseDetail {
  returnValue: string;
}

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

function isPointerOutsideRect(event: PointerEvent, rect: DOMRect): boolean {
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

function supportsClosedBy(): boolean {
  return typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;
}

export class GzDrawer extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: contents;
        --gz-drawer-width: 24rem;
      }

      :host([size="sm"]) {
        --gz-drawer-width: 18rem;
      }

      :host([size="lg"]) {
        --gz-drawer-width: 32rem;
      }

      dialog {
        position: fixed;
        inset: 0 0 0 auto;
        flex-direction: column;
        width: min(calc(100vw - var(--gz-space-8)), var(--gz-drawer-width));
        max-width: calc(100vw - var(--gz-space-8));
        height: 100dvh;
        max-height: 100dvh;
        padding: 0;
        border: 0;
        border-left: 1px solid var(--gz-border-default);
        border-radius: 0;
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-md);
        overflow: hidden;
        overscroll-behavior: contain;
        font-family: var(--gz-font-sans);
        opacity: 0;
        transition-property: opacity, transform, display, overlay;
        transition-duration: 200ms;
        transition-timing-function: var(--gz-ease-in);
        transition-behavior: allow-discrete;
      }

      :host([placement="left"]) dialog {
        inset: 0 auto 0 0;
        border-left: 0;
        border-right: 1px solid var(--gz-border-default);
      }

      dialog[open] {
        display: flex;
        opacity: 1;
        transition-duration: var(--gz-duration-slow);
        transition-timing-function: var(--gz-ease-out);
      }

      @starting-style {
        dialog[open] {
          opacity: 0;
        }
      }

      dialog:modal {
        overscroll-behavior: contain;
      }

      dialog::backdrop {
        overflow: hidden;
        overscroll-behavior: contain;
        background-color: rgba(17, 17, 19, 0);
        backdrop-filter: blur(0px);
        transition-property: background-color, backdrop-filter, display, overlay;
        transition-duration: 200ms;
        transition-timing-function: var(--gz-ease-in);
        transition-behavior: allow-discrete;
      }

      dialog[open]::backdrop {
        background-color: rgba(17, 17, 19, 0.48);
        backdrop-filter: blur(2px);
        transition-duration: var(--gz-duration-slow);
        transition-timing-function: var(--gz-ease-out);
      }

      @starting-style {
        dialog[open]::backdrop {
          background-color: rgba(17, 17, 19, 0);
          backdrop-filter: blur(0px);
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        dialog {
          transform: translateX(100%);
        }

        :host([placement="left"]) dialog {
          transform: translateX(-100%);
        }

        dialog[open],
        :host([placement="left"]) dialog[open] {
          transform: translateX(0);
        }

        @starting-style {
          dialog[open] {
            transform: translateX(100%);
          }

          :host([placement="left"]) dialog[open] {
            transform: translateX(-100%);
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        dialog,
        dialog[open],
        dialog::backdrop,
        dialog[open]::backdrop {
          transition-duration: 100ms !important;
        }
      }

      .header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--gz-space-3);
        padding: var(--gz-space-3) var(--gz-space-5);
        border-bottom: 1px solid var(--gz-border-subtle);
      }

      .header-content {
        display: flex;
        align-items: center;
        gap: var(--gz-space-2);
        min-width: 0;
        min-height: var(--gz-space-8);
        flex: 1;
      }

      .heading {
        font-size: var(--gz-text-base);
        font-weight: 600;
        line-height: 1.35;
        color: var(--gz-fg-primary);
      }

      .close-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--gz-space-8);
        height: var(--gz-space-8);
        padding: 0;
        border: 0;
        border-radius: var(--gz-radius-md);
        background-color: transparent;
        color: var(--gz-fg-secondary);
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out);
      }

      .close-button:hover {
        background-color: var(--gz-bg-hover);
        color: var(--gz-fg-primary);
      }

      .close-button:active {
        background-color: var(--gz-bg-active);
      }

      .close-button:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .body {
        flex: 1 1 auto;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: var(--gz-space-5);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        color: var(--gz-fg-secondary);
      }

      .footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--gz-space-2);
        padding: var(--gz-space-4) var(--gz-space-5);
        border-top: 1px solid var(--gz-border-subtle);
      }

      .header[hidden],
      .footer[hidden] {
        display: none;
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String })
  heading = "";

  @property({ type: String })
  label = "";

  @property({ type: String, reflect: true })
  placement: DrawerPlacement = "right";

  @property({ type: String, reflect: true })
  size: DrawerSize = "md";

  @property({ type: Boolean, reflect: true })
  dismissible = true;

  @query("dialog")
  private dialogEl?: HTMLDialogElement;

  @query(".header")
  private headerEl?: HTMLDivElement;

  @query(".footer")
  private footerEl?: HTMLDivElement;

  @query('slot[name="header"]')
  private headerSlot?: HTMLSlotElement;

  @query('slot[name="footer"]')
  private footerSlot?: HTMLSlotElement;

  private readonly headingId = nextControlId("gz-drawer-title");
  private isDialogOpen = false;
  private pendingOpenEvent = false;
  private pressedOutside = false;
  private previouslyFocused: HTMLElement | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.open && this.dialogEl && !this.isDialogOpen) {
      this.openNativeDialog(false);
    }
  }

  override disconnectedCallback(): void {
    this.pressedOutside = false;
    this.isDialogOpen = false;
    this.pendingOpenEvent = false;
    this.previouslyFocused = null;
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.syncSlotChrome();
    if (this.open) {
      const emitEvent = this.pendingOpenEvent;
      this.pendingOpenEvent = false;
      this.openNativeDialog(emitEvent);
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("heading") || changedProperties.has("dismissible")) {
      this.syncSlotChrome();
    }

    if (changedProperties.has("open")) {
      if (this.open && !this.isDialogOpen) {
        this.pendingOpenEvent = false;
        this.openNativeDialog(true);
      } else if (!this.open && this.isDialogOpen) {
        this.close();
      }
    }
  }

  show(): void {
    if (this.open && this.isDialogOpen) {
      return;
    }
    this.open = true;
    if (this.dialogEl) {
      this.openNativeDialog(true);
    } else {
      this.pendingOpenEvent = true;
    }
  }

  close(returnValue = ""): void {
    const dialog = this.dialogEl;
    const wasOpen = this.isDialogOpen || Boolean(dialog?.open) || this.open;
    if (!wasOpen) {
      return;
    }

    const resolvedValue = returnValue || dialog?.returnValue || "";
    this.isDialogOpen = false;
    this.pendingOpenEvent = false;
    this.pressedOutside = false;

    if (dialog) {
      if (dialog.open) {
        if (typeof dialog.close === "function") {
          dialog.close(returnValue);
        } else {
          dialog.removeAttribute("open");
        }
      }
      dialog.returnValue = "";
    }

    this.open = false;
    this.restorePreviousFocus();
    this.emitClose(resolvedValue);
  }

  private openNativeDialog(emitEvent: boolean): void {
    const dialog = this.dialogEl;
    if (!dialog || !this.isConnected) {
      return;
    }

    const wasOpen = this.isDialogOpen;
    if (!wasOpen) {
      const active = getDeepActiveElement(this.ownerDocument);
      this.previouslyFocused =
        active && active !== this.ownerDocument?.body && !containsDeep(this, active)
          ? active
          : null;
    }

    if (!dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }

    this.isDialogOpen = true;

    if (emitEvent && !wasOpen) {
      this.dispatchEvent(
        new CustomEvent("gz-open", {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  private restorePreviousFocus(): void {
    const target = this.previouslyFocused;
    this.previouslyFocused = null;
    restoreFocus(target);
  }

  private emitClose(returnValue: string): void {
    this.dispatchEvent(
      new CustomEvent<DrawerCloseDetail>("gz-close", {
        bubbles: true,
        composed: true,
        detail: { returnValue },
      }),
    );
  }

  private syncSlotChrome(): void {
    if (this.headerEl) {
      const hasHeader =
        Boolean(this.heading) || this.dismissible || hasAssignedContent(this.headerSlot);
      this.headerEl.hidden = !hasHeader;
    }
    if (this.footerEl) {
      this.footerEl.hidden = !hasAssignedContent(this.footerSlot);
    }
  }

  private handleSlotChange(): void {
    this.syncSlotChrome();
  }

  private handleCloseButtonClick(): void {
    if (!this.dismissible) {
      return;
    }
    this.close("");
  }

  private handleNativeCancel(event: Event): void {
    const cancelEvent = new CustomEvent("gz-cancel", {
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    if (!this.dismissible) {
      event.preventDefault();
      this.dispatchEvent(cancelEvent);
      return;
    }

    const allowed = this.dispatchEvent(cancelEvent);
    if (!allowed) {
      event.preventDefault();
    }
  }

  private handleNativeClose(): void {
    const dialog = this.dialogEl;
    if (!this.isDialogOpen || dialog?.open) {
      if (dialog && !dialog.open) {
        dialog.returnValue = "";
      }
      return;
    }

    const returnValue = dialog?.returnValue ?? "";
    if (dialog) {
      dialog.returnValue = "";
    }
    this.isDialogOpen = false;
    this.pressedOutside = false;
    this.open = false;
    this.restorePreviousFocus();
    this.emitClose(returnValue);
  }

  private handlePointerDown(event: PointerEvent): void {
    const dialog = this.dialogEl;
    if (
      !dialog ||
      !this.dismissible ||
      !this.open ||
      supportsClosedBy() ||
      isEventInsideOpenOverlay(event, dialog)
    ) {
      this.pressedOutside = false;
      return;
    }
    this.pressedOutside = isPointerOutsideRect(event, dialog.getBoundingClientRect());
  }

  private handlePointerUp(event: PointerEvent): void {
    const dialog = this.dialogEl;
    if (
      !dialog ||
      !this.dismissible ||
      !this.open ||
      supportsClosedBy() ||
      isEventInsideOpenOverlay(event, dialog)
    ) {
      this.pressedOutside = false;
      return;
    }
    const shouldDismiss =
      this.pressedOutside && isPointerOutsideRect(event, dialog.getBoundingClientRect());
    this.pressedOutside = false;
    if (!shouldDismiss) {
      return;
    }

    const cancelEvent = new CustomEvent("gz-cancel", {
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (this.dispatchEvent(cancelEvent)) {
      this.close("");
    }
  }

  private handlePointerCancel(): void {
    this.pressedOutside = false;
  }

  protected override render(): TemplateResult {
    return html`
      <dialog
        part="dialog"
        closedby=${this.dismissible ? "any" : "none"}
        aria-labelledby=${this.heading ? this.headingId : nothing}
        aria-label=${!this.heading && this.label ? this.label : nothing}
        @cancel=${this.handleNativeCancel}
        @close=${this.handleNativeClose}
        @pointerdown=${this.handlePointerDown}
        @pointerup=${this.handlePointerUp}
        @pointercancel=${this.handlePointerCancel}
      >
        <div class="header" part="header">
          <div class="header-content">
            ${
              this.heading
                ? html`
                    <div
                      id=${this.headingId}
                      class="heading"
                      part="heading"
                      role="heading"
                      aria-level="2"
                    >
                      ${this.heading}
                    </div>
                  `
                : nothing
            }
            <slot name="header" @slotchange=${this.handleSlotChange}></slot>
          </div>
          ${
            this.dismissible
              ? html`
                  <button
                    class="close-button"
                    part="close"
                    type="button"
                    aria-label="Close"
                    @click=${this.handleCloseButtonClick}
                  >
                    ${icons.close}
                  </button>
                `
              : nothing
          }
        </div>
        <div class="body" part="body">
          <slot></slot>
        </div>
        <div class="footer" part="footer" hidden>
          <slot name="footer" @slotchange=${this.handleSlotChange}></slot>
        </div>
      </dialog>
    `;
  }
}

defineElement("gz-drawer", GzDrawer);

declare global {
  interface HTMLElementTagNameMap {
    "gz-drawer": GzDrawer;
  }
}
