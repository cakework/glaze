import { css, html, LitElement, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { animateElementSize } from "../../internal/motion.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type CopyButtonSize = "sm" | "md";

export interface CopyEventDetail {
  value: string;
}

export interface CopyErrorEventDetail {
  error: unknown;
}

export class GzCopyButton extends LitElement {
  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: var(--gz-control-sm);
        padding: 0 var(--gz-space-2_5);
        gap: var(--gz-space-1_5);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-md);
        background-color: var(--gz-bg-elevated);
        background-image: var(--gz-surface-gradient);
        color: var(--gz-fg-primary);
        box-shadow: var(--gz-shadow-xs);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      :host([size="md"]) .button {
        height: var(--gz-control-md);
        padding: 0 var(--gz-space-3);
        gap: var(--gz-space-2);
        font-size: var(--gz-text-sm);
      }

      @media (hover: hover) and (pointer: fine) {
        .button:hover:not(:disabled) {
          background-color: var(--gz-bg-hover);
          background-image: none;
          border-color: var(--gz-border-strong);
        }
      }

      .button[data-copied="true"] {
        background-color: var(--gz-success-bg);
        background-image: none;
        border-color: var(--gz-success-border);
        color: var(--gz-success-fg);
      }

      .button:active:not(:disabled) {
        background-color: var(--gz-bg-active);
        background-image: none;
        border-color: var(--gz-border-strong);
        box-shadow: var(--gz-shadow-inset);
        transition-duration: var(--gz-duration-press);
      }

      @media (prefers-reduced-motion: no-preference) {
        .button:active:not(:disabled) {
          transform: scale(0.97);
        }
      }

      .button:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .icon-stack {
        display: inline-grid;
        place-items: center;
        flex-shrink: 0;
      }

      .icon {
        grid-area: 1 / 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: opacity var(--gz-duration-fast) var(--gz-ease-out);
      }

      .icon-copy {
        opacity: 1;
      }

      .icon-check {
        opacity: 0;
      }

      .button[data-copied="true"] .icon-copy {
        opacity: 0;
      }

      .button[data-copied="true"] .icon-check {
        opacity: 1;
      }

      @media (prefers-reduced-motion: no-preference) {
        .icon {
          transition:
            opacity var(--gz-duration-fast) var(--gz-ease-out),
            transform var(--gz-duration-base) var(--gz-ease-out),
            filter var(--gz-duration-fast) var(--gz-ease-out);
        }

        .icon-copy {
          transform: scale(1);
          filter: blur(0px);
        }

        .icon-check {
          transform: scale(0.86);
          filter: blur(2px);
        }

        .button[data-copied="true"] .icon-copy {
          transform: scale(0.86);
          filter: blur(2px);
        }

        .button[data-copied="true"] .icon-check {
          transform: scale(1);
          filter: blur(0px);
        }

        .check-path {
          stroke-dasharray: 16;
          stroke-dashoffset: 16;
          transition: stroke-dashoffset var(--gz-duration-base) var(--gz-ease-out);
        }

        .button[data-copied="true"] .check-path {
          stroke-dashoffset: 0;
        }
      }

      .label {
        display: inline-flex;
        align-items: center;
      }
    `,
  ];

  @property({ type: String })
  value = "";

  @property({ type: String })
  label = "Copy";

  @property({ type: String, attribute: "copied-label" })
  copiedLabel = "Copied";

  @property({ type: Number })
  timeout = 1400;

  @property({ type: String, reflect: true })
  size: CopyButtonSize = "sm";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @state()
  private copied = false;

  private resetTimer?: ReturnType<typeof setTimeout>;
  #widthAnimation: Animation | null = null;

  override disconnectedCallback(): void {
    this.#widthAnimation?.cancel?.();
    this.#widthAnimation = null;
    this.clearResetTimer();
    super.disconnectedCallback();
  }

  protected override update(changedProperties: PropertyValues): void {
    const shouldAnimateWidth =
      this.hasUpdated &&
      (changedProperties.has("copied") ||
        changedProperties.has("size") ||
        changedProperties.has("label") ||
        changedProperties.has("copiedLabel"));
    const button = shouldAnimateWidth
      ? this.shadowRoot?.querySelector<HTMLButtonElement>(".button")
      : null;
    const prevWidth = button ? button.getBoundingClientRect().width : 0;

    super.update(changedProperties);

    if (shouldAnimateWidth && button) {
      this.#widthAnimation?.cancel?.();
      this.#widthAnimation = null;
      const nextWidth = button.getBoundingClientRect().width;
      this.#widthAnimation = animateElementSize(button, { width: prevWidth }, { width: nextWidth });
    }
  }

  private clearResetTimer(): void {
    if (this.resetTimer !== undefined) {
      clearTimeout(this.resetTimer);
      this.resetTimer = undefined;
    }
  }

  private async handleCopy(): Promise<void> {
    if (this.disabled) {
      return;
    }

    const value = this.value;

    try {
      const clipboard = globalThis.navigator?.clipboard;
      if (!clipboard || typeof clipboard.writeText !== "function") {
        throw new Error("Clipboard API is not available");
      }
      await clipboard.writeText(value);
      if (!this.isConnected) {
        return;
      }

      this.copied = true;
      this.clearResetTimer();
      const delay = Math.max(0, this.timeout);
      this.resetTimer = setTimeout(() => {
        this.copied = false;
        this.resetTimer = undefined;
      }, delay);

      this.dispatchEvent(
        new CustomEvent<CopyEventDetail>("gz-copy", {
          bubbles: true,
          composed: true,
          detail: { value },
        }),
      );
    } catch (error: unknown) {
      if (!this.isConnected) {
        return;
      }
      this.dispatchEvent(
        new CustomEvent<CopyErrorEventDetail>("gz-copy-error", {
          bubbles: true,
          composed: true,
          detail: { error },
        }),
      );
    }
  }

  protected override render(): TemplateResult {
    return html`
      <button
        class="button"
        part="button"
        type="button"
        data-copied=${this.copied ? "true" : "false"}
        ?disabled=${this.disabled}
        @click=${this.handleCopy}
      >
        <span class="icon-stack" part="icon" aria-hidden="true">
          <span class="icon icon-copy">${icons.copy}</span>
          <span class="icon icon-check">
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path class="check-path" d="M3.25 8.5 6.5 11.75 12.75 4.75" />
            </svg>
          </span>
        </span>
        <span class="label" part="label" aria-live="polite">
          ${this.copied ? this.copiedLabel : this.label}
        </span>
      </button>
    `;
  }
}

defineElement("gz-copy-button", GzCopyButton);

declare global {
  interface HTMLElementTagNameMap {
    "gz-copy-button": GzCopyButton;
  }
}
