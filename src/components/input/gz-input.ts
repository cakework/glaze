import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import {
  attachFormInternals,
  describedByIds,
  evaluateValidity,
  formFieldStyles,
  nextControlId,
  syncValidity,
} from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type InputType = "text" | "email" | "password" | "search" | "url" | "tel" | "number";
export type InputSize = "sm" | "md" | "lg";

export interface InputEventDetail {
  value: string;
}

export interface InputChangeDetail {
  value: string;
}

export interface InputClearDetail {
  value: "";
}

export class GzInput extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    formFieldStyles,
    css`
      .control {
        display: flex;
        align-items: center;
        gap: var(--gz-space-2);
        width: 100%;
        height: var(--gz-control-md);
        padding: 0 var(--gz-space-3);
        background-color: var(--gz-bg-elevated);
        border: 1px solid var(--gz-border-control);
        border-radius: var(--gz-radius-md);
        color: var(--gz-fg-primary);
        transition:
          height var(--gz-duration-base) var(--gz-ease-in-out),
          padding var(--gz-duration-base) var(--gz-ease-in-out),
          gap var(--gz-duration-base) var(--gz-ease-in-out),
          border-color var(--gz-duration-fast) var(--gz-ease-in-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-in-out),
          background-color var(--gz-duration-fast) var(--gz-ease-in-out);
      }

      :host([size="sm"]) .control {
        height: var(--gz-control-sm);
        padding: 0 var(--gz-space-2_5);
        gap: var(--gz-space-1_5);
      }

      :host([size="lg"]) .control {
        height: var(--gz-control-lg);
        padding: 0 var(--gz-space-3);
        gap: var(--gz-space-2);
      }

      .control:hover:not([data-disabled="true"]) {
        border-color: var(--gz-border-control-hover);
      }

      .control:focus-within:not([data-disabled="true"]) {
        border-color: var(--gz-accent);
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .control[data-invalid="true"] {
        border-color: var(--gz-danger-fg);
      }

      .control[data-invalid="true"]:focus-within:not([data-disabled="true"]) {
        border-color: var(--gz-danger-fg);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--gz-danger-fg) 24%, transparent);
      }

      .control[data-disabled="true"] {
        background-color: var(--gz-bg-subtle);
        opacity: 0.6;
        cursor: not-allowed;
      }

      .input {
        flex: 1;
        min-width: 0;
        width: 100%;
        height: 100%;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.4;
        outline: none;
        transition: font-size var(--gz-duration-base) var(--gz-ease-in-out);
      }

      :host([size="sm"]) .input {
        font-size: var(--gz-text-xs);
      }

      :host([size="lg"]) .input {
        font-size: var(--gz-text-base);
      }

      .input::placeholder {
        color: var(--gz-fg-muted);
        opacity: 1;
      }

      .input:disabled {
        cursor: not-allowed;
      }

      ::slotted([slot="prefix"]),
      ::slotted([slot="suffix"]) {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }

      ::slotted([slot="prefix"]:not(button):not(a):not(select):not(input):not(gz-button):not(gz-select)),
      ::slotted([slot="suffix"]:not(button):not(a):not(select):not(input):not(gz-button):not(gz-select)) {
        color: var(--gz-fg-muted);
      }

      .clear,
      .password-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--gz-space-6);
        height: var(--gz-space-6);
        padding: 0;
        border: none;
        border-radius: var(--gz-radius-sm);
        background: transparent;
        color: var(--gz-fg-muted);
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      .clear svg,
      .password-toggle svg {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }

      .clear:hover,
      .password-toggle:hover {
        background-color: var(--gz-bg-hover);
        color: var(--gz-fg-primary);
      }

      .clear:active,
      .password-toggle:active {
        background-color: var(--gz-bg-active);
      }

      .clear:focus-visible,
      .password-toggle:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 1px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      @media (prefers-reduced-motion: no-preference) {
        .clear {
          animation: gz-clear-in var(--gz-duration-fast) var(--gz-ease-out);
        }


        .error {
          animation: gz-field-error-in 140ms var(--gz-ease-out);
        }
      }

      @keyframes gz-clear-in {
        from {
          opacity: 0;
          transform: scale(0.85);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes gz-field-error-in {
        from {
          opacity: 0;
          transform: translateY(-2px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `,
  ];

  readonly #internals: ElementInternals | null;
  readonly #controlId = nextControlId("gz-input");
  readonly #hintId = `${this.#controlId}-hint`;
  readonly #errorId = `${this.#controlId}-error`;
  #defaultValue = "";
  #hasCapturedDefault = false;

  @property({ type: String, reflect: true })
  name = "";

  @property({ type: String })
  value = "";

  @property({ type: String })
  type: InputType = "text";

  @property({ type: String })
  label = "";

  @property({ type: String })
  hint = "";

  @property({ type: String })
  error = "";

  @property({ type: String })
  placeholder = "";

  @property({ type: String, reflect: true })
  size: InputSize = "md";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Boolean })
  clearable = false;

  @property({ type: Boolean, attribute: "password-toggle" })
  passwordToggle = false;

  @property({ type: Number })
  minlength?: number;

  @property({ type: Number })
  maxlength?: number;

  @property({ type: String })
  pattern?: string;

  @property({ type: String })
  autocomplete = "";

  @state()
  private formDisabled = false;

  @state()
  private reportedInvalid = false;

  @state()
  private passwordVisible = false;

  constructor() {
    super();
    this.#internals = attachFormInternals(this);
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest("form");
  }

  get validity(): ValidityState | undefined {
    return this.#internals?.validity ?? this.inputEl?.validity;
  }

  get validationMessage(): string {
    return this.#internals?.validationMessage ?? this.inputEl?.validationMessage ?? "";
  }

  private get inputEl(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>("input") ?? null;
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get isInvalid(): boolean {
    return Boolean(this.error) || this.reportedInvalid;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.#hasCapturedDefault) {
      this.#defaultValue = this.getAttribute("value") ?? this.value;
      this.#hasCapturedDefault = true;
    }
    this.#syncFormValue();
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    if (name === "value") {
      this.#defaultValue = newVal ?? "";
      this.#hasCapturedDefault = true;
    }
    super.attributeChangedCallback(name, oldVal, newVal);
  }

  protected override updated(changedProperties: PropertyValues): void {
    if (changedProperties.has("value")) {
      const input = this.inputEl;
      if (input && input.value !== this.value) {
        input.value = this.value;
      }
      this.#syncFormValue();
    }

    if (
      changedProperties.has("value") ||
      changedProperties.has("error") ||
      changedProperties.has("required") ||
      changedProperties.has("disabled") ||
      changedProperties.has("readonly") ||
      changedProperties.has("minlength") ||
      changedProperties.has("maxlength") ||
      changedProperties.has("pattern") ||
      changedProperties.has("type") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncValidity();
    }
  }

  formResetCallback(): void {
    this.value = this.#defaultValue;
    this.reportedInvalid = false;
    const input = this.inputEl;
    if (input) {
      input.value = this.#defaultValue;
    }
    this.#syncFormValue();
    this.#syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.value = state;
    }
  }

  checkValidity(): boolean {
    this.#syncValidity();
    if (this.#internals && typeof this.#internals.checkValidity === "function") {
      return this.#internals.checkValidity();
    }
    return evaluateValidity(this.inputEl, this.error || undefined).valid;
  }

  reportValidity(): boolean {
    const valid = this.checkValidity();
    this.reportedInvalid = !valid;
    if (this.#internals && typeof this.#internals.reportValidity === "function") {
      return this.#internals.reportValidity();
    }
    if (!valid) {
      this.inputEl?.reportValidity();
    }
    return valid;
  }

  override focus(options?: FocusOptions): void {
    if (this.inputEl) {
      this.inputEl.focus(options);
      return;
    }
    super.focus(options);
  }

  #syncFormValue(): void {
    if (this.#internals && typeof this.#internals.setFormValue === "function") {
      this.#internals.setFormValue(this.value);
    }
  }

  #syncValidity(): void {
    syncValidity(this.#internals, this.inputEl, this.error || undefined);
  }

  private readonly handleInput = (event: Event): void => {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<InputEventDetail>("gz-input", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleChange = (event: Event): void => {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<InputChangeDetail>("gz-change", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleClear = (): void => {
    if (this.isDisabled || this.readonly) {
      return;
    }
    this.value = "";
    const input = this.inputEl;
    if (input) {
      input.value = "";
    }
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<InputClearDetail>("gz-clear", {
        detail: { value: "" },
        bubbles: true,
        composed: true,
      }),
    );
    this.dispatchEvent(
      new CustomEvent<InputEventDetail>("gz-input", {
        detail: { value: "" },
        bubbles: true,
        composed: true,
      }),
    );
    this.dispatchEvent(
      new CustomEvent<InputChangeDetail>("gz-change", {
        detail: { value: "" },
        bubbles: true,
        composed: true,
      }),
    );
    input?.focus();
  };

  private static readonly INTERACTIVE_TAGS = new Set([
    "a",
    "button",
    "gz-button",
    "gz-checkbox",
    "gz-copy-button",
    "gz-radio",
    "gz-select",
    "gz-switch",
    "input",
    "select",
    "textarea",
  ]);

  private readonly handleControlClick = (event: MouseEvent): void => {
    if (this.isDisabled) {
      return;
    }
    const control = event.currentTarget;
    for (const node of event.composedPath()) {
      if (node === control) {
        break;
      }
      if (!(node instanceof Element)) {
        continue;
      }
      if (
        GzInput.INTERACTIVE_TAGS.has(node.tagName.toLowerCase()) ||
        node.classList.contains("clear") ||
        node.classList.contains("password-toggle") ||
        node.hasAttribute("tabindex")
      ) {
        return;
      }
    }
    this.inputEl?.focus();
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.key === "Escape" &&
      this.clearable &&
      this.value.length > 0 &&
      !this.isDisabled &&
      !this.readonly
    ) {
      event.preventDefault();
      event.stopPropagation();
      this.handleClear();
    }
  };

  private readonly handlePasswordToggle = (event: MouseEvent): void => {
    if (this.isDisabled) {
      return;
    }
    this.passwordVisible = !this.passwordVisible;
    if (event.detail > 0) {
      this.inputEl?.focus();
    }
  };

  protected override render(): TemplateResult {
    const hasError = Boolean(this.error);
    const hasHint = Boolean(this.hint);
    const describedBy = describedByIds(this.#errorId, this.#hintId, hasError, hasHint);
    const showClear = this.clearable && this.value.length > 0 && !this.isDisabled && !this.readonly;
    const showPasswordToggle = this.type === "password" && this.passwordToggle && !this.isDisabled;
    const inputType: InputType =
      this.type === "password" && this.passwordVisible ? "text" : this.type;

    return html`
      <div class="field" part="field">
        ${
          this.label
            ? html`
              <label class="label" part="label" for=${this.#controlId}>
                <span>${this.label}</span>
                ${this.required ? html`<span class="required-mark" aria-hidden="true">*</span>` : nothing}
              </label>
            `
            : nothing
        }
        <div
          class="control"
          part="control"
          data-disabled=${this.isDisabled ? "true" : "false"}
          data-invalid=${this.isInvalid ? "true" : "false"}
          @click=${this.handleControlClick}
        >
          <slot name="prefix"></slot>
          <input
            id=${this.#controlId}
            class="input"
            part="input"
            type=${inputType}
            name=${this.name || nothing}
            .value=${this.value}
            placeholder=${this.placeholder || nothing}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            minlength=${this.minlength ?? nothing}
            maxlength=${this.maxlength ?? nothing}
            pattern=${this.pattern ?? nothing}
            autocomplete=${this.autocomplete || nothing}
            aria-invalid=${this.isInvalid ? "true" : nothing}
            aria-describedby=${describedBy ?? nothing}
            @input=${this.handleInput}
            @change=${this.handleChange}
            @keydown=${this.handleKeyDown}
          />
          ${
            showClear
              ? html`
                <button
                  type="button"
                  class="clear"
                  part="clear"
                  aria-label="Clear"
                  @click=${this.handleClear}
                >
                  ${icons.close}
                </button>
              `
              : nothing
          }
          ${
            showPasswordToggle
              ? html`
                <button
                  type="button"
                  class="password-toggle"
                  part="password-toggle"
                  aria-label=${this.passwordVisible ? "Hide password" : "Show password"}
                  aria-pressed=${this.passwordVisible ? "true" : "false"}
                  @click=${this.handlePasswordToggle}
                >
                  ${this.passwordVisible ? icons.eyeOff : icons.eye}
                </button>
              `
              : nothing
          }
          <slot name="suffix"></slot>
        </div>
        ${
          hasError
            ? html`<div id=${this.#errorId} class="error" part="error" role="alert">${this.error}</div>`
            : nothing
        }
        ${hasHint ? html`<div id=${this.#hintId} class="hint" part="hint">${this.hint}</div>` : nothing}
      </div>
    `;
  }
}

defineElement("gz-input", GzInput);

declare global {
  interface HTMLElementTagNameMap {
    "gz-input": GzInput;
  }
}
