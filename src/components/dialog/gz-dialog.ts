import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { NativeDialogController } from "../../internal/dialog.js";
import { nextControlId } from "../../internal/form-control.js";
import { hasAssignedContent } from "../../internal/slot.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type DialogSize = "sm" | "md" | "lg";

export interface DialogCloseDetail {
  returnValue: string;
}

export class GzDialog extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: contents;
        --gz-dialog-max-width: 32rem;
      }

      :host([size="sm"]) {
        --gz-dialog-max-width: 24rem;
      }

      :host([size="lg"]) {
        --gz-dialog-max-width: 44rem;
      }

      dialog {
        position: fixed;
        inset-block-start: 50%;
        inset-inline-start: 50%;
        inset-block-end: auto;
        inset-inline-end: auto;
        flex-direction: column;
        width: min(calc(100vw - var(--gz-space-8)), var(--gz-dialog-max-width));
        max-width: calc(100vw - var(--gz-space-8));
        max-height: calc(100dvh - var(--gz-space-8));
        padding: 0;
        border: 0;
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-md);
        overflow: hidden;
        overscroll-behavior: contain;
        font-family: var(--gz-font-sans);
        transform: translate(-50%, -50%);
        opacity: 0;
        transition-property: opacity, transform, display, overlay;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-out);
        transition-behavior: allow-discrete;
      }

      dialog[open] {
        display: flex;
        opacity: 1;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      @media (forced-colors: active) {
        dialog {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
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
        background-color: transparent;
        backdrop-filter: blur(0px);
        transition-property: background-color, backdrop-filter, display, overlay;
        transition-duration: var(--gz-duration-fast);
        transition-timing-function: var(--gz-ease-out);
        transition-behavior: allow-discrete;
      }

      dialog[open]::backdrop {
        background-color: var(--gz-scrim);
        backdrop-filter: blur(2px);
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      @starting-style {
        dialog[open]::backdrop {
          background-color: transparent;
          backdrop-filter: blur(0px);
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        dialog {
          transform: translate(-50%, calc(-50% + 6px)) scale(0.97);
        }

        dialog[open] {
          transform: translate(-50%, -50%) scale(1);
        }

        @starting-style {
          dialog[open] {
            transform: translate(-50%, calc(-50% + 6px)) scale(0.97);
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
        border-bottom: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
      }

      .header-content {
        display: flex;
        align-items: center;
        gap: var(--gz-space-2);
        min-width: 0;
        min-height: var(--gz-control-sm);
        flex: 1;
      }

      .heading {
        font-family: var(--gz-font-display);
        font-size: var(--gz-text-lg);
        font-weight: var(--gz-heading-weight);
        font-optical-sizing: auto;
        line-height: 1.25;
        letter-spacing: -0.015em;
        text-wrap: balance;
        color: var(--gz-fg-emphasis);
      }

      .close-button {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--gz-control-sm);
        height: var(--gz-control-sm);
        padding: 0;
        border: 0;
        border-radius: var(--gz-radius-md);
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
        .close-button:active {
          transform: scale(0.94);
        }
      }

      .close-button::before {
        content: "";
        position: absolute;
        inset: -6px;
      }

      @media (hover: hover) and (pointer: fine) {
        .close-button:hover {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }
      }

      .close-button:active {
        background-color: var(--gz-bg-active);
        transition-duration: var(--gz-duration-press);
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
        border-top: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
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

  @property({ type: Boolean, reflect: true })
  dismissible = true;

  @property({ type: String, reflect: true })
  size: DialogSize = "md";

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

  private readonly headingId = nextControlId("gz-dialog-title");
  private readonly dialogController = new NativeDialogController(this, {
    getDialog: () => this.dialogEl,
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.dialogController.handleConnected();
  }

  override disconnectedCallback(): void {
    this.dialogController.handleDisconnected();
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.syncSlotChrome();
    this.dialogController.handleFirstUpdated();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("heading") || changedProperties.has("dismissible")) {
      this.syncSlotChrome();
    }

    if (changedProperties.has("open")) {
      this.dialogController.handleOpenChanged();
    }
  }

  show(): void {
    this.dialogController.show();
  }

  close(returnValue?: string): void {
    this.dialogController.close(returnValue);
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

  protected override render(): TemplateResult {
    return html`
      <dialog
        part="dialog"
        closedby=${this.dismissible ? "any" : "none"}
        aria-labelledby=${this.heading ? this.headingId : nothing}
        aria-label=${!this.heading && this.label ? this.label : nothing}
        @cancel=${this.dialogController.handleNativeCancel}
        @close=${this.dialogController.handleNativeClose}
        @pointerdown=${this.dialogController.handlePointerDown}
        @pointerup=${this.dialogController.handlePointerUp}
        @pointercancel=${this.dialogController.handlePointerCancel}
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
                    part="close-button"
                    type="button"
                    aria-label="Close"
                    @click=${this.dialogController.handleCloseButtonClick}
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

defineElement("gz-dialog", GzDialog);

declare global {
  interface HTMLElementTagNameMap {
    "gz-dialog": GzDialog;
  }
}
