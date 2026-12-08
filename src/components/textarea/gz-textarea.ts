import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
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

export type TextareaSize = "sm" | "md" | "lg";

export interface TextareaEventDetail {
  value: string;
}

export interface TextareaChangeDetail {
  value: string;
}

export class GzTextarea extends LitElement {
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
      .textarea {
        display: block;
        width: 100%;
        padding: var(--gz-space-2) var(--gz-space-3);
        background-color: var(--gz-bg-elevated);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-md);
        box-shadow: var(--gz-shadow-inset);
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        resize: vertical;
        outline: none;
        touch-action: manipulation;
        transition:
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          background-color var(--gz-duration-fast) var(--gz-ease-out);
      }

      :host([size="sm"]) .textarea {
        padding: var(--gz-space-1_5) var(--gz-space-2_5);
        font-size: var(--gz-text-xs);
      }

      :host([size="lg"]) .textarea {
        padding: var(--gz-space-2_5) var(--gz-space-4);
        font-size: var(--gz-text-base);
      }

      @media (pointer: coarse) {
        .textarea,
        :host([size="sm"]) .textarea,
        :host([size="md"]) .textarea {
          font-size: var(--gz-text-base);
        }
      }

      .textarea::placeholder {
        color: var(--gz-fg-muted);
        opacity: 1;
      }

      @media (hover: hover) and (pointer: fine) {
        .textarea:hover:not(:disabled):not(:read-only) {
          border-color: var(--gz-border-strong);
        }
      }

      .textarea:focus:not(:disabled) {
        border-color: var(--gz-accent);
        box-shadow:
          var(--gz-shadow-inset),
          0 0 0 3px var(--gz-focus-ring);
      }

      .textarea:read-only:not(:disabled) {
        background-color: var(--gz-bg-subtle);
        box-shadow: none;
      }

      .textarea[data-invalid="true"] {
        border-color: var(--gz-danger-fg);
      }

      .textarea[data-invalid="true"]:focus:not(:disabled) {
        border-color: var(--gz-danger-fg);
        box-shadow:
          var(--gz-shadow-inset),
          0 0 0 3px var(--gz-danger-focus-ring);
      }

      .textarea:disabled {
        background-color: var(--gz-bg-subtle);
        box-shadow: none;
        opacity: 0.5;
        cursor: not-allowed;
        resize: none;
      }

      :host([auto-resize]) .textarea {
        resize: none;
      }

      @supports (field-sizing: content) {
        :host([auto-resize]) .textarea {
          field-sizing: content;
        }
      }
    `,
  ];

  readonly #internals: ElementInternals | null;
  readonly #controlId = nextControlId("gz-textarea");
  readonly #hintId = `${this.#controlId}-hint`;
  readonly #errorId = `${this.#controlId}-error`;
  #defaultValue = "";
  #hasCapturedDefault = false;

  @property({ type: String, reflect: true })
  name = "";

  @property({ type: String })
  value = "";

  @property({ type: String })
  label = "";

  @property({ type: String })
  hint = "";

  @property({ type: String, reflect: true })
  size: TextareaSize = "md";

  @property({ type: String })
  error = "";

  @property({ type: String })
  placeholder = "";

  @property({ type: Number })
  rows = 3;

  @property({ type: Boolean, attribute: "auto-resize", reflect: true })
  autoResize = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Number })
  minlength?: number;

  @property({ type: Number })
  maxlength?: number;

  @state()
  private formDisabled = false;

  @state()
  private reportedInvalid = false;

  constructor() {
    super();
    this.#internals = attachFormInternals(this);
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest("form");
  }

  get validity(): ValidityState | undefined {
    return this.#internals?.validity ?? this.textareaEl?.validity;
  }

  get validationMessage(): string {
    return this.#internals?.validationMessage ?? this.textareaEl?.validationMessage ?? "";
  }

  private get textareaEl(): HTMLTextAreaElement | null {
    return this.shadowRoot?.querySelector<HTMLTextAreaElement>("textarea") ?? null;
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
      const textarea = this.textareaEl;
      if (textarea && textarea.value !== this.value) {
        textarea.value = this.value;
      }
      this.#syncFormValue();
    }

    if (changedProperties.has("value") || changedProperties.has("autoResize")) {
      this.#syncAutoResize();
    }

    if (
      changedProperties.has("value") ||
      changedProperties.has("error") ||
      changedProperties.has("required") ||
      changedProperties.has("disabled") ||
      changedProperties.has("readonly") ||
      changedProperties.has("minlength") ||
      changedProperties.has("maxlength") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncValidity();
    }
  }

  formResetCallback(): void {
    this.value = this.#defaultValue;
    this.reportedInvalid = false;
    const textarea = this.textareaEl;
    if (textarea) {
      textarea.value = this.#defaultValue;
    }
    this.#syncFormValue();
    this.#syncValidity();
    this.#syncAutoResize();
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
    return evaluateValidity(this.textareaEl, this.error || undefined).valid;
  }

  reportValidity(): boolean {
    const valid = this.checkValidity();
    this.reportedInvalid = !valid;
    if (this.#internals && typeof this.#internals.reportValidity === "function") {
      return this.#internals.reportValidity();
    }
    if (!valid) {
      this.textareaEl?.reportValidity();
    }
    return valid;
  }

  override focus(options?: FocusOptions): void {
    if (this.textareaEl) {
      this.textareaEl.focus(options);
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
    syncValidity(this.#internals, this.textareaEl, this.error || undefined);
  }

  #syncAutoResize(): void {
    const textarea = this.textareaEl;
    if (!textarea) {
      return;
    }
    const supportsFieldSizing =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("field-sizing", "content");
    if (!this.autoResize || supportsFieldSizing) {
      textarea.style.height = "";
      return;
    }
    textarea.style.height = "auto";
    if (textarea.scrollHeight > 0) {
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }

  private readonly handleInput = (event: Event): void => {
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.#syncFormValue();
    this.#syncValidity();
    this.#syncAutoResize();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<TextareaEventDetail>("gz-input", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleChange = (event: Event): void => {
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.#syncFormValue();
    this.#syncValidity();
    this.dispatchEvent(
      new CustomEvent<TextareaChangeDetail>("gz-change", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      this.isDisabled ||
      event.isComposing ||
      event.key !== "Enter" ||
      (!event.metaKey && !event.ctrlKey)
    ) {
      return;
    }
    const form = this.form;
    if (!form) {
      return;
    }
    event.preventDefault();
    if (typeof form.requestSubmit === "function") {
      form.requestSubmit();
    } else {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }
  };

  protected override render(): TemplateResult {
    const hasError = Boolean(this.error);
    const hasHint = Boolean(this.hint);
    const describedBy = describedByIds(this.#errorId, this.#hintId, hasError, hasHint);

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
        <textarea
          id=${this.#controlId}
          class="textarea"
          part="textarea"
          name=${this.name || nothing}
          .value=${this.value}
          rows=${this.rows}
          placeholder=${this.placeholder || nothing}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readonly}
          ?required=${this.required}
          minlength=${this.minlength ?? nothing}
          maxlength=${this.maxlength ?? nothing}
          data-invalid=${this.isInvalid ? "true" : "false"}
          aria-invalid=${this.isInvalid ? "true" : nothing}
          aria-describedby=${describedBy ?? nothing}
          @input=${this.handleInput}
          @change=${this.handleChange}
          @keydown=${this.handleKeyDown}
        ></textarea>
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

defineElement("gz-textarea", GzTextarea);

declare global {
  interface HTMLElementTagNameMap {
    "gz-textarea": GzTextarea;
  }
}
