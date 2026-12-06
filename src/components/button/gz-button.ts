import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { animateElementSize } from "../../internal/motion.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonType = "button" | "submit" | "reset";

export class GzButton extends LitElement {
  static formAssociated = true;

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
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: var(--gz-control-md);
        padding: 0 var(--gz-space-3);
        gap: var(--gz-space-2);
        border: 1px solid transparent;
        border-radius: var(--gz-radius-md);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        text-decoration: none;
        user-select: none;
        cursor: pointer;
        transition:
          height var(--gz-duration-base) var(--gz-ease-in-out),
          padding var(--gz-duration-base) var(--gz-ease-in-out),
          gap var(--gz-duration-base) var(--gz-ease-in-out),
          font-size var(--gz-duration-base) var(--gz-ease-in-out),
          border-radius var(--gz-duration-base) var(--gz-ease-in-out),
          background-color var(--gz-duration-fast) var(--gz-ease-in-out),
          color var(--gz-duration-fast) var(--gz-ease-in-out),
          border-color var(--gz-duration-fast) var(--gz-ease-in-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-in-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      :host([size="sm"]) .button {
        height: var(--gz-control-sm);
        padding: 0 var(--gz-space-2_5);
        gap: var(--gz-space-1_5);
        font-size: var(--gz-text-xs);
      }

      :host([size="lg"]) .button {
        height: var(--gz-control-lg);
        padding: 0 var(--gz-space-4);
        gap: var(--gz-space-2);
        font-size: var(--gz-text-base);
      }

      :host([variant="primary"]) .button,
      :host(:not([variant])) .button {
        background-color: var(--gz-accent);
        color: var(--gz-accent-fg);
        border-color: transparent;
        box-shadow: var(--gz-ink-rim);
      }

      :host([variant="primary"]) .button:hover:not(:disabled):not([aria-disabled="true"]),
      :host(:not([variant])) .button:hover:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-accent-hover);
      }

      :host([variant="primary"]) .button:active:not(:disabled):not([aria-disabled="true"]),
      :host(:not([variant])) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: color-mix(in srgb, var(--gz-accent) 88%, var(--gz-accent-fg));
      }

      :host([variant="secondary"]) .button {
        background-color: var(--gz-bg-elevated);
        color: var(--gz-fg-primary);
        border-color: var(--gz-border-control);
        box-shadow: var(--gz-shadow-xs);
      }

      :host([variant="secondary"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-hover);
        border-color: var(--gz-border-control-hover);
      }

      :host([variant="secondary"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-active);
        border-color: var(--gz-border-control-hover);
      }

      :host([variant="ghost"]) .button {
        background-color: transparent;
        color: var(--gz-fg-primary);
        border-color: transparent;
      }

      :host([variant="ghost"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-hover);
      }

      :host([variant="ghost"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-active);
      }

      :host([variant="danger"]) .button {
        background-color: var(--gz-danger-solid);
        color: var(--gz-danger-solid-fg);
        border-color: transparent;
        box-shadow: var(--gz-ink-rim);
      }

      :host([variant="danger"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-danger-solid-hover);
      }

      :host([variant="danger"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: color-mix(in srgb, var(--gz-danger-solid) 86%, #000000);
      }

      .button:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .button[data-loading="true"]:not(:disabled):not([data-disabled="true"]) {
        opacity: 0.85;
        cursor: progress;
      }

      .button:disabled,
      .button[data-disabled="true"] {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .content {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: inherit;
      }

      .button[data-loading="true"] .content {
        visibility: hidden;
      }

      .spinner {
        position: absolute;
        inset: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }

      @media (prefers-reduced-motion: no-preference) {
        .spinner {
          animation: gz-button-spinner-in var(--gz-duration-base) var(--gz-ease-out);
        }
      }

      .spinner svg {
        animation: gz-button-spin 700ms linear infinite;
      }

      .label {
        display: inline-flex;
        align-items: center;
      }

      @keyframes gz-button-spinner-in {
        from {
          opacity: 0;
          transform: scale(0.7);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes gz-button-spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ];

  readonly #internals: ElementInternals | null;
  #widthAnimation: Animation | null = null;

  @property({ type: String, reflect: true })
  variant: ButtonVariant = "primary";

  @property({ type: String, reflect: true })
  size: ButtonSize = "md";

  @property({ type: String })
  type: ButtonType = "button";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true, attribute: "accessible-when-disabled" })
  accessibleWhenDisabled = false;

  @property({ type: Boolean, reflect: true })
  loading = false;

  @property({ type: String })
  name = "";

  @property({ type: String })
  value = "";

  @state()
  private formDisabled = false;

  constructor() {
    super();
    this.#internals = typeof this.attachInternals === "function" ? this.attachInternals() : null;
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest("form");
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.handleHostClickCapture, true);
  }

  override disconnectedCallback(): void {
    this.#widthAnimation?.cancel?.();
    this.#widthAnimation = null;
    this.removeEventListener("click", this.handleHostClickCapture, true);
    super.disconnectedCallback();
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    const shouldAnimateWidth = this.hasUpdated && changedProperties.has("size");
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

  private readonly handleHostClickCapture = (event: MouseEvent): void => {
    if (this.isDisabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (this.type !== "submit" && this.type !== "reset") {
      return;
    }

    const form = this.form;
    if (!form) {
      return;
    }

    const boundary: EventTarget = form.contains(this) ? form : this.ownerDocument;
    const onBubble = (bubbleEvent: Event): void => {
      if (bubbleEvent !== event) {
        return;
      }
      if (!bubbleEvent.defaultPrevented && !this.isDisabled && !this.loading) {
        this.triggerFormAction(form);
      }
    };
    boundary.addEventListener("click", onBubble, { once: true });
    queueMicrotask(() => {
      boundary.removeEventListener("click", onBubble);
    });
  };

  private triggerFormAction(form: HTMLFormElement): void {
    if (this.type === "submit") {
      if (typeof form.requestSubmit === "function") {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      }
      return;
    }
    if (this.type === "reset") {
      form.reset();
    }
  }

  private readonly handleButtonClick = (event: MouseEvent): void => {
    if (this.isDisabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  private readonly handleButtonKeyDown = (event: KeyboardEvent): void => {
    if ((this.isDisabled || this.loading) && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  protected override render(): TemplateResult {
    const nativeDisabled = this.isDisabled && !this.accessibleWhenDisabled;
    const ariaDisabled = !nativeDisabled && (this.isDisabled || this.loading);

    return html`
      <button
        class="button"
        part="button"
        type="button"
        ?disabled=${nativeDisabled}
        aria-disabled=${ariaDisabled ? "true" : nothing}
        aria-busy=${this.loading ? "true" : nothing}
        data-disabled=${this.isDisabled ? "true" : nothing}
        data-loading=${this.loading ? "true" : nothing}
        @click=${this.handleButtonClick}
        @keydown=${this.handleButtonKeyDown}
      >
        <span class="content" part="content">
          <slot name="prefix"></slot>
          <span class="label" part="label"><slot></slot></span>
          <slot name="suffix"></slot>
        </span>
        ${
          this.loading
            ? html`<span class="spinner" part="spinner" aria-hidden="true">${icons.spinner}</span>`
            : nothing
        }
      </button>
    `;
  }
}

defineElement("gz-button", GzButton);

declare global {
  interface HTMLElementTagNameMap {
    "gz-button": GzButton;
  }
}
