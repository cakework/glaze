import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { animateElementSize } from "../../internal/motion.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type ButtonVariant = "primary" | "soft" | "secondary" | "ghost" | "danger";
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

      @media (prefers-reduced-motion: no-preference) {
        .button:active:not(:disabled):not([aria-disabled="true"]):not([data-loading="true"]) {
          transform: scale(0.97);
        }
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
        background-image: var(--gz-glaze-sheen);
        color: var(--gz-accent-fg);
        border-color: color-mix(in oklab, var(--gz-accent) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        :host([variant="primary"]) .button:hover:not(:disabled):not([aria-disabled="true"]),
        :host(:not([variant])) .button:hover:not(:disabled):not([aria-disabled="true"]) {
          background-color: var(--gz-accent-hover);
          border-color: color-mix(in oklab, var(--gz-accent-hover) 92%, #000000);
        }
      }

      :host([variant="primary"]) .button:active:not(:disabled):not([aria-disabled="true"]),
      :host(:not([variant])) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        background-image: none;
        border-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        box-shadow: var(--gz-shadow-solid-active);
        transition-duration: var(--gz-duration-press);
      }

      :host([variant="soft"]) .button {
        background-color: var(--gz-accent-bg);
        color: var(--gz-accent-text);
        border-color: var(--gz-accent-border);
      }

      @media (hover: hover) and (pointer: fine) {
        :host([variant="soft"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
          background-color: color-mix(in oklab, var(--gz-accent) 16%, var(--gz-bg-canvas));
          border-color: color-mix(in oklab, var(--gz-accent) 36%, transparent);
        }
      }

      :host([variant="soft"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: color-mix(in oklab, var(--gz-accent) 22%, var(--gz-bg-canvas));
        border-color: color-mix(in oklab, var(--gz-accent) 42%, transparent);
        box-shadow: var(--gz-shadow-inset);
        transition-duration: var(--gz-duration-press);
      }

      :host([variant="secondary"]) .button {
        background-color: var(--gz-bg-elevated);
        background-image: var(--gz-surface-gradient);
        color: var(--gz-fg-primary);
        border-color: var(--gz-border-default);
        box-shadow: var(--gz-shadow-xs);
      }

      @media (hover: hover) and (pointer: fine) {
        :host([variant="secondary"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
          background-color: var(--gz-bg-hover);
          background-image: none;
          border-color: var(--gz-border-strong);
        }
      }

      :host([variant="secondary"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-active);
        background-image: none;
        border-color: var(--gz-border-strong);
        box-shadow: var(--gz-shadow-inset);
        transition-duration: var(--gz-duration-press);
      }

      :host([variant="ghost"]) .button {
        background-color: transparent;
        color: var(--gz-fg-primary);
        border-color: transparent;
      }

      @media (hover: hover) and (pointer: fine) {
        :host([variant="ghost"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
          background-color: var(--gz-bg-hover);
        }
      }

      :host([variant="ghost"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: var(--gz-bg-active);
        transition-duration: var(--gz-duration-press);
      }

      :host([variant="danger"]) .button {
        background-color: var(--gz-danger-solid);
        background-image: var(--gz-glaze-sheen);
        color: var(--gz-danger-solid-fg);
        border-color: color-mix(in oklab, var(--gz-danger-solid) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        :host([variant="danger"]) .button:hover:not(:disabled):not([aria-disabled="true"]) {
          background-color: var(--gz-danger-solid-hover);
          border-color: color-mix(in oklab, var(--gz-danger-solid-hover) 92%, #000000);
        }
      }

      :host([variant="danger"]) .button:active:not(:disabled):not([aria-disabled="true"]) {
        background-color: color-mix(in oklab, var(--gz-danger-solid) 86%, #000000);
        background-image: none;
        border-color: color-mix(in oklab, var(--gz-danger-solid) 86%, #000000);
        box-shadow: var(--gz-shadow-solid-active);
        transition-duration: var(--gz-duration-press);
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

      ::slotted([slot="prefix"]),
      ::slotted([slot="suffix"]) {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }

      @keyframes gz-button-spinner-in {
        from {
          opacity: 0;
          transform: scale(0.88);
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

  @property({ type: String })
  href = "";

  @property({ type: String })
  target = "";

  @property({ type: String })
  rel = "";

  @property({ type: String })
  label = "";

  @property({ attribute: false })
  pressed?: boolean;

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
      ? this.shadowRoot?.querySelector<HTMLElement>(".button")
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

    if (this.href || (this.type !== "submit" && this.type !== "reset")) {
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
    const ariaPressed = this.pressed === undefined ? nothing : this.pressed ? "true" : "false";
    const inner = html`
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
    `;

    if (this.href) {
      const linkInactive = this.isDisabled || this.loading;
      const resolvedRel = this.rel || (this.target === "_blank" ? "noopener noreferrer" : "");
      return html`
        <a
          class="button"
          part="button"
          href=${linkInactive ? nothing : this.href}
          target=${this.target || nothing}
          rel=${resolvedRel || nothing}
          role=${linkInactive ? "link" : nothing}
          tabindex=${nativeDisabled ? "-1" : nothing}
          aria-label=${this.label || nothing}
          aria-disabled=${linkInactive ? "true" : nothing}
          aria-busy=${this.loading ? "true" : nothing}
          data-disabled=${this.isDisabled ? "true" : nothing}
          data-loading=${this.loading ? "true" : nothing}
          @click=${this.handleButtonClick}
          @keydown=${this.handleButtonKeyDown}
        >
          ${inner}
        </a>
      `;
    }

    return html`
      <button
        class="button"
        part="button"
        type="button"
        ?disabled=${nativeDisabled}
        aria-label=${this.label || nothing}
        aria-pressed=${ariaPressed}
        aria-disabled=${ariaDisabled ? "true" : nothing}
        aria-busy=${this.loading ? "true" : nothing}
        data-disabled=${this.isDisabled ? "true" : nothing}
        data-loading=${this.loading ? "true" : nothing}
        @click=${this.handleButtonClick}
        @keydown=${this.handleButtonKeyDown}
      >
        ${inner}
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
