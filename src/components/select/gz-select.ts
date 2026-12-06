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

export type SelectSize = "sm" | "md" | "lg";

export interface SelectChangeDetail {
  value: string;
}

export class GzSelect extends LitElement {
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
      .select-wrap {
        position: relative;
        display: flex;
        align-items: center;
        width: 100%;
      }

      .select {
        appearance: none;
        -webkit-appearance: none;
        width: 100%;
        height: var(--gz-control-md);
        padding: 0 var(--gz-space-8) 0 var(--gz-space-3);
        background-color: var(--gz-bg-elevated);
        border: 1px solid var(--gz-border-control);
        border-radius: var(--gz-radius-md);
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.4;
        cursor: pointer;
        outline: none;
        transition:
          height var(--gz-duration-base) var(--gz-ease-in-out),
          padding var(--gz-duration-base) var(--gz-ease-in-out),
          font-size var(--gz-duration-base) var(--gz-ease-in-out),
          border-color var(--gz-duration-fast) var(--gz-ease-in-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-in-out),
          background-color var(--gz-duration-fast) var(--gz-ease-in-out);
      }

      :host([size="sm"]) .select {
        height: var(--gz-control-sm);
        padding: 0 var(--gz-space-8) 0 var(--gz-space-2_5);
        font-size: var(--gz-text-xs);
      }

      :host([size="lg"]) .select {
        height: var(--gz-control-lg);
        padding: 0 var(--gz-space-8) 0 var(--gz-space-3);
        font-size: var(--gz-text-base);
      }

      .select[data-placeholder="true"] {
        color: var(--gz-fg-muted);
      }

      .select:hover:not(:disabled) {
        border-color: var(--gz-border-control-hover);
      }

      .select:focus:not(:disabled) {
        border-color: var(--gz-accent);
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .select[data-invalid="true"] {
        border-color: var(--gz-danger-fg);
      }

      .select[data-invalid="true"]:focus:not(:disabled) {
        border-color: var(--gz-danger-fg);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--gz-danger-fg) 24%, transparent);
      }

      .select:disabled {
        background-color: var(--gz-bg-subtle);
        opacity: 0.6;
        cursor: not-allowed;
      }

      .chevron {
        position: absolute;
        right: var(--gz-space-2_5);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        color: var(--gz-fg-muted);
      }

      .light-slot {
        display: none;
      }

      @media (prefers-reduced-motion: no-preference) {
        .error {
          animation: gz-field-error-in 140ms var(--gz-ease-out);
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
  readonly #controlId = nextControlId("gz-select");
  readonly #hintId = `${this.#controlId}-hint`;
  readonly #errorId = `${this.#controlId}-error`;
  #observer: MutationObserver | null = null;
  #value = "";
  #defaultValue = "";
  #hasCapturedDefault = false;
  #hasDefaultFromOptionOrAttr = false;
  #hasSelectedFromOption = false;
  #hasExplicitValue = false;
  #isInternalValueSync = false;
  #hadValueInOptions = false;

  @property({ type: String, reflect: true })
  name = "";

  @property({ type: String })
  get value(): string {
    return this.#value;
  }

  set value(next: string) {
    const oldValue = this.#value;
    const normalized = next ?? "";
    if (!this.#isInternalValueSync) {
      this.#hasExplicitValue = true;
    }
    this.#value = normalized;
    this.requestUpdate("value", oldValue);
  }

  @property({ type: String })
  label = "";

  @property({ type: String })
  hint = "";

  @property({ type: String })
  error = "";

  @property({ type: String })
  placeholder = "";

  @property({ type: String, reflect: true })
  size: SelectSize = "md";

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
    return this.#internals?.validity ?? this.selectEl?.validity;
  }

  get validationMessage(): string {
    return this.#internals?.validationMessage ?? this.selectEl?.validationMessage ?? "";
  }

  private get selectEl(): HTMLSelectElement | null {
    return this.shadowRoot?.querySelector<HTMLSelectElement>("select") ?? null;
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
      const attrValue = this.getAttribute("value");
      if (attrValue !== null) {
        this.#defaultValue = attrValue;
        this.#hasExplicitValue = true;
        this.#hasDefaultFromOptionOrAttr = true;
      } else if (this.value) {
        this.#defaultValue = this.value;
        this.#hasExplicitValue = true;
        this.#hasDefaultFromOptionOrAttr = true;
      } else {
        const selectedOption = this.#findSelectedLightOption();
        if (selectedOption) {
          this.#setInternalValue(selectedOption.value);
          this.#defaultValue = selectedOption.value;
          this.#hasSelectedFromOption = true;
          this.#hasDefaultFromOptionOrAttr = true;
        } else if (!this.placeholder) {
          const initialOption = this.#findInitialLightOption();
          if (initialOption) {
            this.#setInternalValue(initialOption.value);
            this.#defaultValue = initialOption.value;
            this.#hasDefaultFromOptionOrAttr = true;
          }
        }
      }
      this.#hasCapturedDefault = true;
    }

    if (typeof MutationObserver !== "undefined") {
      this.#observer = new MutationObserver(() => {
        this.#mirrorOptions(true);
      });
      this.#observer.observe(this, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    }

    if (this.hasUpdated) {
      this.#mirrorOptions(true);
    }

    this.#syncFormValue();
  }

  override disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.#observer = null;
    super.disconnectedCallback();
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    if (name === "value") {
      this.#defaultValue = newVal ?? "";
      this.#hasCapturedDefault = true;
      if (newVal !== null) {
        this.#hasExplicitValue = true;
        this.#hasDefaultFromOptionOrAttr = true;
      }
    }
    super.attributeChangedCallback(name, oldVal, newVal);
  }

  protected override willUpdate(): void {
    if (!this.#hasExplicitValue && (!this.value || !this.#hasSelectedFromOption)) {
      const selectedOption = this.#findSelectedLightOption();
      if (selectedOption) {
        this.#setInternalValue(selectedOption.value);
        this.#hasSelectedFromOption = true;
        if (!this.#hasDefaultFromOptionOrAttr) {
          this.#defaultValue = selectedOption.value;
          this.#hasDefaultFromOptionOrAttr = true;
        }
      } else if (!this.value && !this.placeholder && !this.hasUpdated) {
        const initialOption = this.#findInitialLightOption();
        if (initialOption) {
          this.#setInternalValue(initialOption.value);
          if (!this.#hasDefaultFromOptionOrAttr) {
            this.#defaultValue = initialOption.value;
            this.#hasDefaultFromOptionOrAttr = true;
          }
        }
      }
    }
  }

  protected override firstUpdated(): void {
    this.#mirrorOptions(false);
  }

  protected override updated(changedProperties: PropertyValues): void {
    if (changedProperties.has("placeholder")) {
      this.#mirrorOptions(false);
    } else if (changedProperties.has("value")) {
      this.#reconcileSelectValue(false);
    }

    if (
      changedProperties.has("value") ||
      changedProperties.has("error") ||
      changedProperties.has("required") ||
      changedProperties.has("disabled") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncFormValue();
      this.#syncValidity();
    }
  }

  formResetCallback(): void {
    this.#setInternalValue(this.#defaultValue);
    this.reportedInvalid = false;
    this.#reconcileSelectValue(false);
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
    return evaluateValidity(this.selectEl, this.error || undefined).valid;
  }

  reportValidity(): boolean {
    const valid = this.checkValidity();
    this.reportedInvalid = !valid;
    if (this.#internals && typeof this.#internals.reportValidity === "function") {
      return this.#internals.reportValidity();
    }
    if (!valid) {
      this.selectEl?.reportValidity();
    }
    return valid;
  }

  override focus(options?: FocusOptions): void {
    if (this.selectEl) {
      this.selectEl.focus(options);
      return;
    }
    super.focus(options);
  }

  #setInternalValue(next: string): void {
    this.#isInternalValueSync = true;
    try {
      this.value = next;
    } finally {
      this.#isInternalValueSync = false;
    }
  }

  #findSelectedLightOption(): HTMLOptionElement | null {
    const options = Array.from(this.querySelectorAll("option"));
    return options.find((opt) => opt.hasAttribute("selected") && !opt.disabled) ?? null;
  }

  #findInitialLightOption(): HTMLOptionElement | null {
    const options = Array.from(this.querySelectorAll("option"));
    const explicitlySelected = options.find((opt) => opt.hasAttribute("selected") && !opt.disabled);
    if (explicitlySelected) {
      return explicitlySelected;
    }
    return options.find((opt) => !opt.disabled) ?? options[0] ?? null;
  }

  #cloneOption(source: HTMLOptionElement): HTMLOptionElement {
    const opt = document.createElement("option");
    opt.value = source.value;
    opt.textContent = source.textContent ?? "";
    opt.disabled = source.disabled;
    if (source.hasAttribute("label")) {
      opt.label = source.label;
    }
    return opt;
  }

  #mirrorOptions(allowHostValueSync: boolean): void {
    const select = this.selectEl;
    if (!select) {
      return;
    }

    const fragment = document.createDocumentFragment();

    if (this.placeholder) {
      const placeholderOption = document.createElement("option");
      placeholderOption.value = "";
      placeholderOption.textContent = this.placeholder;
      placeholderOption.disabled = true;
      placeholderOption.hidden = true;
      placeholderOption.dataset.placeholder = "true";
      fragment.append(placeholderOption);
    }

    for (const child of Array.from(this.children)) {
      if (child.tagName === "OPTION") {
        fragment.append(this.#cloneOption(child as HTMLOptionElement));
      } else if (child.tagName === "OPTGROUP") {
        const sourceGroup = child as HTMLOptGroupElement;
        const group = document.createElement("optgroup");
        group.label = sourceGroup.label;
        group.disabled = sourceGroup.disabled;
        for (const groupChild of Array.from(sourceGroup.children)) {
          if (groupChild.tagName === "OPTION") {
            group.append(this.#cloneOption(groupChild as HTMLOptionElement));
          }
        }
        fragment.append(group);
      }
    }

    select.replaceChildren(fragment);
    if (
      allowHostValueSync &&
      !this.#hasExplicitValue &&
      (!this.value || !this.#hasSelectedFromOption)
    ) {
      const selectedOpt = this.#findSelectedLightOption();
      if (selectedOpt) {
        this.#setInternalValue(selectedOpt.value);
        this.#hasSelectedFromOption = true;
        if (!this.#hasDefaultFromOptionOrAttr) {
          this.#defaultValue = selectedOpt.value;
          this.#hasDefaultFromOptionOrAttr = true;
        }
      }
    }
    this.#reconcileSelectValue(allowHostValueSync);
    this.#syncFormValue();
    this.#syncValidity();
  }

  #reconcileSelectValue(allowHostValueSync: boolean): void {
    const select = this.selectEl;
    if (!select) {
      return;
    }

    const allOptions = Array.from(select.querySelectorAll("option"));
    const realOptions = allOptions.filter((opt) => opt.dataset.placeholder !== "true");
    const matchingOption = realOptions.find((opt) => opt.value === this.value);

    if (matchingOption) {
      select.value = this.value;
      this.#hadValueInOptions = true;
      select.dataset.placeholder = "false";
      return;
    }

    if (this.value === "" && this.placeholder) {
      select.value = "";
      this.#hadValueInOptions = false;
      select.dataset.placeholder = "true";
      return;
    }

    if (this.#hadValueInOptions) {
      const fallback = this.placeholder
        ? ""
        : (realOptions.find((opt) => !opt.disabled)?.value ?? realOptions[0]?.value ?? "");
      select.value = fallback;
      this.#hadValueInOptions =
        fallback !== "" && realOptions.some((opt) => opt.value === fallback);
      select.dataset.placeholder = this.placeholder && fallback === "" ? "true" : "false";
      if (allowHostValueSync && this.value !== fallback) {
        this.#setInternalValue(fallback);
      }
      return;
    }

    if (this.value === "" && !this.placeholder && realOptions.length > 0) {
      const fallback = realOptions.find((opt) => !opt.disabled)?.value ?? realOptions[0].value;
      select.value = fallback;
      this.#hadValueInOptions = true;
      select.dataset.placeholder = "false";
      if (allowHostValueSync && this.value !== fallback) {
        this.#setInternalValue(fallback);
      }
      return;
    }

    select.dataset.placeholder = this.placeholder && select.value === "" ? "true" : "false";
  }

  #syncFormValue(): void {
    if (this.#internals && typeof this.#internals.setFormValue === "function") {
      this.#internals.setFormValue(this.value);
    }
  }

  #syncValidity(): void {
    syncValidity(this.#internals, this.selectEl, this.error || undefined);
  }

  private readonly handleSlotChange = (): void => {
    this.#mirrorOptions(true);
  };

  private readonly handleChange = (event: Event): void => {
    const target = event.target as HTMLSelectElement;
    this.value = target.value;
    this.#hadValueInOptions = target.value !== "";
    target.dataset.placeholder = this.placeholder && this.value === "" ? "true" : "false";
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<SelectChangeDetail>("gz-change", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  protected override render(): TemplateResult {
    const hasError = Boolean(this.error);
    const hasHint = Boolean(this.hint);
    const describedBy = describedByIds(this.#errorId, this.#hintId, hasError, hasHint);
    const isPlaceholder = Boolean(this.placeholder) && this.value === "";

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
        <div class="select-wrap" part="control">
          <select
            id=${this.#controlId}
            class="select"
            part="select"
            name=${this.name || nothing}
            ?disabled=${this.isDisabled}
            ?required=${this.required}
            data-invalid=${this.isInvalid ? "true" : "false"}
            data-placeholder=${isPlaceholder ? "true" : "false"}
            aria-invalid=${this.isInvalid ? "true" : nothing}
            aria-describedby=${describedBy ?? nothing}
            @change=${this.handleChange}
          ></select>
          <span class="chevron" part="chevron" aria-hidden="true">${icons.chevronDown}</span>
        </div>
        <slot class="light-slot" hidden @slotchange=${this.handleSlotChange}></slot>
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

defineElement("gz-select", GzSelect);

declare global {
  interface HTMLElementTagNameMap {
    "gz-select": GzSelect;
  }
}
