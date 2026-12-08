import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import {
  attachFormInternals,
  evaluateValidity,
  nextControlId,
  syncValidity,
} from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export interface CheckboxChangeDetail {
  checked: boolean;
  value: string;
}

export class GzCheckbox extends LitElement {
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

      .control {
        position: relative;
        display: inline-flex;
        align-items: flex-start;
        gap: var(--gz-space-2_5);
        font-size: var(--gz-text-sm);
        line-height: 1.4;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
        color: var(--gz-fg-primary);
      }

      .control[data-disabled="true"] {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .input {
        position: absolute;
        opacity: 0;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        pointer-events: none;
      }

      .box-wrap {
        display: inline-flex;
        align-items: center;
        min-height: 1.4em;
        height: 1lh;
        flex-shrink: 0;
      }

      .box {
        position: relative;
        display: inline-grid;
        place-items: center;
        width: var(--gz-space-4);
        height: var(--gz-space-4);
        background-color: var(--gz-bg-elevated);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-sm);
        box-shadow: var(--gz-shadow-inset);
        color: var(--gz-accent-fg);
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (prefers-reduced-motion: no-preference) {
        .control:active:not([data-disabled="true"]) .box {
          transform: scale(0.94);
        }
      }

      .box::before {
        content: "";
        position: absolute;
        inset: -6px;
      }

      @media (hover: hover) and (pointer: fine) {
        .control:hover:not([data-disabled="true"]) .box {
          border-color: var(--gz-border-strong);
        }
      }

      .control:active:not([data-disabled="true"]) .box {
        background-color: var(--gz-bg-active);
        border-color: var(--gz-border-strong);
        transition-duration: var(--gz-duration-press);
      }

      .control[data-checked="true"] .box,
      .control[data-indeterminate="true"] .box {
        background-color: var(--gz-accent);
        background-image: var(--gz-glaze-sheen);
        border-color: color-mix(in oklab, var(--gz-accent) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        .control:hover:not([data-disabled="true"])[data-checked="true"] .box,
        .control:hover:not([data-disabled="true"])[data-indeterminate="true"] .box {
          background-color: var(--gz-accent-hover);
          border-color: color-mix(in oklab, var(--gz-accent-hover) 92%, #000000);
        }
      }

      .control:active:not([data-disabled="true"])[data-checked="true"] .box,
      .control:active:not([data-disabled="true"])[data-indeterminate="true"] .box {
        background-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        background-image: none;
        border-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        box-shadow: var(--gz-shadow-solid-active);
        transition-duration: var(--gz-duration-press);
      }

      .control[data-invalid="true"] .box {
        border-color: var(--gz-danger-fg);
      }

      .input:focus-visible + .box-wrap .box {
        border-color: var(--gz-accent);
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .control[data-invalid="true"] .input:focus-visible + .box-wrap .box {
        border-color: var(--gz-danger-fg);
        outline-color: var(--gz-danger-fg);
        box-shadow: 0 0 0 3px var(--gz-danger-focus-ring);
      }

      .icon {
        grid-area: 1 / 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 12px;
        height: 12px;
      }

      .icon svg {
        width: 12px;
        height: 12px;
      }

      .icon-minus,
      .icon-check {
        opacity: 0;
        transition:
          opacity var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      .control[data-indeterminate="true"] .icon-minus {
        opacity: 1;
      }

      .control[data-checked="true"]:not([data-indeterminate="true"]) .icon-check {
        opacity: 1;
      }

      @media (prefers-reduced-motion: no-preference) {
        .icon-minus {
          transform: scale(0.88);
        }

        .control[data-indeterminate="true"] .icon-minus {
          transform: scale(1);
        }

        .check-path {
          stroke-dasharray: 16;
          stroke-dashoffset: 16;
          transition: stroke-dashoffset var(--gz-duration-base) var(--gz-ease-out);
        }

        .control[data-checked="true"]:not([data-indeterminate="true"]) .check-path {
          stroke-dashoffset: 0;
        }
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-1);
      }

      .label {
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1.4;
        color: var(--gz-fg-primary);
      }

      .description {
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        line-height: 1.4;
        color: var(--gz-fg-secondary);
      }

      .description[hidden] {
        display: none;
      }
    `,
  ];

  readonly #internals: ElementInternals | null;
  readonly #controlId = nextControlId("gz-checkbox");
  readonly #descriptionId = `${this.#controlId}-description`;
  #defaultChecked = false;
  #hasCapturedDefault = false;

  @property({ type: String, reflect: true })
  name = "";

  @property({ type: String })
  value = "on";

  @property({ type: Boolean, reflect: true })
  checked = false;

  @property({ type: Boolean, reflect: true })
  indeterminate = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  required = false;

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
    return this.#internals?.validity ?? this.inputEl?.validity;
  }

  get validationMessage(): string {
    return this.#internals?.validationMessage ?? this.inputEl?.validationMessage ?? "";
  }

  get defaultChecked(): boolean {
    return this.#defaultChecked;
  }

  set defaultChecked(value: boolean) {
    this.#defaultChecked = Boolean(value);
    this.#hasCapturedDefault = true;
  }

  private get inputEl(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>("input") ?? null;
  }

  private get labelEl(): HTMLLabelElement | null {
    return this.shadowRoot?.querySelector<HTMLLabelElement>("label") ?? null;
  }

  private get descriptionSlotEl(): HTMLSlotElement | null {
    return this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="description"]') ?? null;
  }

  private get descriptionEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".description") ?? null;
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.#hasCapturedDefault) {
      this.#defaultChecked = this.hasAttribute("checked") || this.checked;
      this.#hasCapturedDefault = true;
    }
    this.addEventListener("click", this.handleHostClickCapture, true);
    this.addEventListener("click", this.handleHostClick);
    this.addEventListener("keydown", this.handleHostKeyDown);
    this.#syncFormValue();
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.handleHostClickCapture, true);
    this.removeEventListener("click", this.handleHostClick);
    this.removeEventListener("keydown", this.handleHostKeyDown);
    super.disconnectedCallback();
  }

  protected override updated(changedProperties: PropertyValues): void {
    const input = this.inputEl;
    if (input) {
      if (input.checked !== this.checked) {
        input.checked = this.checked;
      }
      if (input.indeterminate !== this.indeterminate) {
        input.indeterminate = this.indeterminate;
      }
    }

    if (changedProperties.has("checked") || changedProperties.has("value")) {
      this.#syncFormValue();
    }

    if (
      changedProperties.has("checked") ||
      changedProperties.has("required") ||
      changedProperties.has("disabled") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncValidity();
    }
  }

  formResetCallback(): void {
    this.checked = this.#defaultChecked;
    this.indeterminate = false;
    this.reportedInvalid = false;
    const input = this.inputEl;
    if (input) {
      input.checked = this.#defaultChecked;
      input.indeterminate = false;
    }
    this.#syncFormValue();
    this.#syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.checked = state === this.value || state === "true";
    } else if (state === null) {
      this.checked = false;
    }
    this.#syncFormValue();
    this.#syncValidity();
  }

  checkValidity(): boolean {
    this.#syncValidity();
    if (this.#internals && typeof this.#internals.checkValidity === "function") {
      return this.#internals.checkValidity();
    }
    if (this.required && !this.checked && !this.isDisabled) {
      return false;
    }
    return evaluateValidity(this.inputEl).valid;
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
      this.#internals.setFormValue(this.checked ? this.value : null);
    }
  }

  #syncValidity(): void {
    syncValidity(this.#internals, this.inputEl);
    if (
      this.#internals &&
      this.required &&
      !this.checked &&
      !this.isDisabled &&
      !this.#internals.validity.valueMissing
    ) {
      this.#internals.setValidity(
        { valueMissing: true },
        "Please check this box if you want to proceed.",
        this.inputEl ?? undefined,
      );
    }
  }

  #hasDescriptionContent(): boolean {
    const slot = this.descriptionSlotEl;
    if (slot) {
      return slot
        .assignedNodes({ flatten: true })
        .some(
          (node) =>
            node.nodeType === Node.ELEMENT_NODE ||
            (node.nodeType === Node.TEXT_NODE && (node.textContent?.trim().length ?? 0) > 0),
        );
    }
    return Array.from(this.children).some((child) => child.getAttribute("slot") === "description");
  }

  #syncDescriptionDom(): void {
    const hasDesc = this.#hasDescriptionContent();
    const input = this.inputEl;
    if (input) {
      if (hasDesc) {
        input.setAttribute("aria-describedby", this.#descriptionId);
      } else {
        input.removeAttribute("aria-describedby");
      }
    }
    const descEl = this.descriptionEl;
    if (descEl) {
      descEl.hidden = !hasDesc;
    }
  }

  #commitUserToggle(nextChecked: boolean): void {
    this.indeterminate = false;
    this.checked = nextChecked;
    const input = this.inputEl;
    if (input) {
      input.indeterminate = false;
      input.checked = nextChecked;
    }
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<CheckboxChangeDetail>("gz-change", {
        detail: { checked: this.checked, value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private readonly handleHostClickCapture = (event: MouseEvent): void => {
    if (this.isDisabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  private readonly handleHostClick = (event: MouseEvent): void => {
    if (this.isDisabled || event.defaultPrevented) {
      return;
    }
    if (!this.labelEl || !event.composedPath().includes(this.labelEl)) {
      this.#commitUserToggle(!this.checked);
    }
  };

  private readonly handleHostKeyDown = (event: KeyboardEvent): void => {
    if (this.inputEl && event.composedPath().includes(this.inputEl)) {
      return;
    }
    this.handleKeyDown(event);
  };

  private readonly handleChange = (event: Event): void => {
    if (this.isDisabled) {
      return;
    }
    const target = event.target as HTMLInputElement;
    this.#commitUserToggle(target.checked);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.isDisabled || event.repeat) {
      return;
    }
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      this.#commitUserToggle(!this.checked);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
    }
  };

  private readonly handleDescriptionSlotChange = (): void => {
    this.#syncDescriptionDom();
  };

  protected override render(): TemplateResult {
    const hasDescription = this.#hasDescriptionContent();

    return html`
      <label
        class="control"
        part="base"
        for=${this.#controlId}
        data-checked=${this.checked ? "true" : "false"}
        data-indeterminate=${this.indeterminate ? "true" : "false"}
        data-disabled=${this.isDisabled ? "true" : "false"}
        data-invalid=${this.reportedInvalid ? "true" : "false"}
      >
        <input
          id=${this.#controlId}
          class="input"
          part="input"
          type="checkbox"
          name=${this.name || nothing}
          .value=${this.value || "on"}
          .checked=${this.checked}
          .indeterminate=${this.indeterminate}
          ?disabled=${this.isDisabled}
          ?required=${this.required}
          aria-invalid=${this.reportedInvalid ? "true" : nothing}
          aria-describedby=${hasDescription ? this.#descriptionId : nothing}
          @change=${this.handleChange}
          @keydown=${this.handleKeyDown}
          @keyup=${this.handleKeyUp}
        />
        <span class="box-wrap" aria-hidden="true">
          <span class="box" part="control">
            <span class="icon icon-minus" part="icon">${icons.minus}</span>
            <svg
              class="icon icon-check"
              part="icon"
              viewBox="0 0 16 16"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path class="check-path" d="M3.25 8.5 6.5 11.75 12.75 4.75" />
            </svg>
          </span>
        </span>
        <span class="content">
          <span class="label" part="label"><slot></slot></span>
          <span
            id=${this.#descriptionId}
            class="description"
            part="description"
            ?hidden=${!hasDescription}
          >
            <slot name="description" @slotchange=${this.handleDescriptionSlotChange}></slot>
          </span>
        </span>
      </label>
    `;
  }
}

defineElement("gz-checkbox", GzCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    "gz-checkbox": GzCheckbox;
  }
}
