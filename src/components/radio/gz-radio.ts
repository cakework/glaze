import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import {
  attachFormInternals,
  describedByIds,
  formFieldStyles,
  nextControlId,
} from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type RadioOrientation = "vertical" | "horizontal";

export interface RadioGroupChangeDetail {
  value: string;
}

interface GroupValidityResult {
  valid: boolean;
  flags: ValidityStateFlags;
  message: string;
}

function buildFallbackValidityState(flags: ValidityStateFlags): ValidityState {
  const invalid = Object.values(flags).some(Boolean);
  return {
    badInput: Boolean(flags.badInput),
    customError: Boolean(flags.customError),
    patternMismatch: Boolean(flags.patternMismatch),
    rangeOverflow: Boolean(flags.rangeOverflow),
    rangeUnderflow: Boolean(flags.rangeUnderflow),
    stepMismatch: Boolean(flags.stepMismatch),
    tooLong: Boolean(flags.tooLong),
    tooShort: Boolean(flags.tooShort),
    typeMismatch: Boolean(flags.typeMismatch),
    valid: !invalid,
    valueMissing: Boolean(flags.valueMissing),
  };
}

export class GzRadio extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        outline: none;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
      }

      :host([disabled]),
      :host([aria-disabled="true"]) {
        cursor: not-allowed;
      }

      .control {
        position: relative;
        display: inline-flex;
        align-items: flex-start;
        gap: var(--gz-space-2_5);
        font-size: var(--gz-text-sm);
        line-height: 1.4;
        color: var(--gz-fg-primary);
      }

      :host([disabled]) .control,
      :host([aria-disabled="true"]) .control {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .indicator-wrap {
        display: inline-flex;
        align-items: center;
        min-height: 1.4em;
        height: 1lh;
        flex-shrink: 0;
      }

      .indicator {
        position: relative;
        display: inline-grid;
        place-items: center;
        width: var(--gz-space-4);
        height: var(--gz-space-4);
        background-color: var(--gz-bg-elevated);
        border: 1px solid var(--gz-radio-indicator-border, var(--gz-border-default));
        border-radius: var(--gz-radius-full);
        box-shadow: var(--gz-shadow-inset);
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (prefers-reduced-motion: no-preference) {
        :host(:active:not([disabled]):not([aria-disabled="true"])) .indicator {
          transform: scale(0.94);
        }
      }

      .indicator::before {
        content: "";
        position: absolute;
        inset: -6px;
      }

      @media (hover: hover) and (pointer: fine) {
        :host(:hover:not([disabled]):not([aria-disabled="true"])) .indicator {
          border-color: var(--gz-border-strong);
        }
      }

      :host(:active:not([disabled]):not([aria-disabled="true"])) .indicator {
        background-color: var(--gz-bg-active);
        border-color: var(--gz-border-strong);
        transition-duration: var(--gz-duration-press);
      }

      :host([checked]) .indicator {
        background-color: var(--gz-accent);
        background-image: var(--gz-glaze-sheen);
        border-color: color-mix(in oklab, var(--gz-accent) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        :host(:hover:not([disabled]):not([aria-disabled="true"])[checked]) .indicator {
          background-color: var(--gz-accent-hover);
          border-color: color-mix(in oklab, var(--gz-accent-hover) 92%, #000000);
        }
      }

      :host(:active:not([disabled]):not([aria-disabled="true"])[checked]) .indicator {
        background-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        background-image: none;
        border-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        box-shadow: var(--gz-shadow-solid-active);
        transition-duration: var(--gz-duration-press);
      }

      :host(:focus-visible) {
        outline: none;
      }

      :host(:focus-visible) .indicator {
        border-color: var(--gz-radio-focus-color, var(--gz-accent));
        outline: 2px solid var(--gz-radio-focus-color, var(--gz-accent));
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-radio-focus-ring, var(--gz-focus-ring));
      }

      .dot {
        width: 6px;
        height: 6px;
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-accent-fg);
        opacity: 0;
        transition:
          opacity var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-spring);
      }

      :host([checked]) .dot {
        opacity: 1;
      }

      @media (prefers-reduced-motion: no-preference) {
        .dot {
          transform: scale(0.7);
        }

        :host([checked]) .dot {
          transform: scale(1);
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

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: Boolean, reflect: true })
  checked = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  private get descriptionSlotEl(): HTMLSlotElement | null {
    return this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="description"]') ?? null;
  }

  private get descriptionEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".description") ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "radio");
    }
  }

  protected override updated(changedProperties: PropertyValues): void {
    const disabledChanged =
      changedProperties.has("disabled") && changedProperties.get("disabled") !== undefined;
    const valueChanged =
      changedProperties.has("value") && changedProperties.get("value") !== undefined;
    if (disabledChanged || valueChanged) {
      const parent = this.closest("gz-radio-group") as GzRadioGroup | null;
      parent?.syncRadios();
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
    const descEl = this.descriptionEl;
    if (descEl) {
      descEl.hidden = !this.#hasDescriptionContent();
    }
  }

  private readonly handleDescriptionSlotChange = (): void => {
    this.#syncDescriptionDom();
  };

  protected override render(): TemplateResult {
    const hasDescription = this.#hasDescriptionContent();

    return html`
      <div
        class="control"
        part="control"
        data-checked=${this.checked ? "true" : "false"}
        data-disabled=${this.disabled ? "true" : "false"}
      >
        <span class="indicator-wrap" aria-hidden="true">
          <span class="indicator" part="indicator">
            <span class="dot" part="dot"></span>
          </span>
        </span>
        <span class="content" part="content">
          <span class="label" part="label"><slot></slot></span>
          <span class="description" part="description" ?hidden=${!hasDescription}>
            <slot name="description" @slotchange=${this.handleDescriptionSlotChange}></slot>
          </span>
        </span>
      </div>
    `;
  }
}

export class GzRadioGroup extends LitElement {
  static formAssociated = true;

  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    formFieldStyles,
    css`
      .field {
        gap: var(--gz-space-2_5);
      }

      .group {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--gz-space-3);
      }

      :host([orientation="horizontal"]) .group {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: var(--gz-space-4);
      }

      .group[data-invalid="true"] {
        --gz-radio-indicator-border: var(--gz-danger-fg);
        --gz-radio-focus-color: var(--gz-danger-fg);
        --gz-radio-focus-ring: var(--gz-danger-focus-ring);
      }
    `,
  ];

  readonly #internals: ElementInternals | null;
  readonly #groupId = nextControlId("gz-radio-group");
  readonly #labelId = `${this.#groupId}-label`;
  readonly #hintId = `${this.#groupId}-hint`;
  readonly #errorId = `${this.#groupId}-error`;
  #defaultValue = "";
  #hasCapturedDefault = false;

  @property({ type: String, reflect: true })
  name = "";

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: String })
  label = "";

  @property({ type: String })
  hint = "";

  @property({ type: String })
  error = "";

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: String, reflect: true })
  orientation: RadioOrientation = "vertical";

  @state()
  private formDisabled = false;

  @state()
  private reportedInvalid = false;

  @query("slot")
  private slotEl?: HTMLSlotElement;

  constructor() {
    super();
    this.#internals = attachFormInternals(this);
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest("form");
  }

  get validity(): ValidityState | undefined {
    if (this.#internals?.validity) {
      return this.#internals.validity;
    }
    return buildFallbackValidityState(this.#evaluateGroupValidity().flags);
  }

  get validationMessage(): string {
    return this.#internals?.validationMessage ?? this.#evaluateGroupValidity().message;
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
      } else if (this.value) {
        this.#defaultValue = this.value;
      } else {
        const checkedRadio = this.getRadios().find(
          (radio) => radio.checked || radio.hasAttribute("checked"),
        );
        if (checkedRadio?.value) {
          this.value = checkedRadio.value;
          this.#defaultValue = checkedRadio.value;
        } else {
          this.#defaultValue = "";
        }
      }
      this.#hasCapturedDefault = true;
    }
    this.addEventListener("click", this.handleClick);
    this.addEventListener("keydown", this.handleKeyDown);
    this.#syncFormValue();
    this.#syncValidity();
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.handleClick);
    this.removeEventListener("keydown", this.handleKeyDown);
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.syncRadios();
    this.#syncFormValue();
    this.#syncValidity();
  }

  protected override updated(changedProperties: PropertyValues): void {
    if (
      changedProperties.has("value") ||
      changedProperties.has("disabled") ||
      changedProperties.has("formDisabled")
    ) {
      this.syncRadios();
    }

    if (
      changedProperties.has("value") ||
      changedProperties.has("disabled") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncFormValue();
    }

    if (
      changedProperties.has("value") ||
      changedProperties.has("error") ||
      changedProperties.has("required") ||
      changedProperties.has("disabled") ||
      changedProperties.has("formDisabled")
    ) {
      this.#syncValidity();
    }
  }

  formResetCallback(): void {
    this.value = this.#defaultValue;
    this.reportedInvalid = false;
    this.syncRadios();
    this.#syncFormValue();
    this.#syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.value = state;
    } else if (state === null) {
      this.value = "";
    }
    this.syncRadios();
    this.#syncFormValue();
    this.#syncValidity();
  }

  checkValidity(): boolean {
    this.#syncValidity();
    if (this.#internals && typeof this.#internals.checkValidity === "function") {
      return this.#internals.checkValidity();
    }
    return this.#evaluateGroupValidity().valid;
  }

  reportValidity(): boolean {
    const valid = this.checkValidity();
    this.reportedInvalid = !valid;
    if (this.#internals && typeof this.#internals.reportValidity === "function") {
      return this.#internals.reportValidity();
    }
    return valid;
  }

  override focus(options?: FocusOptions): void {
    if (this.isDisabled) {
      return;
    }
    const radios = this.getRadios();
    const target =
      radios.find((radio) => radio.value === this.value && !radio.disabled) ??
      radios.find((radio) => !radio.disabled);
    if (target) {
      target.focus(options);
      return;
    }
    super.focus(options);
  }

  private getRadios(): GzRadio[] {
    if (this.slotEl) {
      const assigned = this.slotEl
        .assignedElements({ flatten: true })
        .filter((el): el is GzRadio => el instanceof GzRadio);
      if (assigned.length > 0) {
        return assigned;
      }
    }
    return Array.from(this.children).filter((el): el is GzRadio => el instanceof GzRadio);
  }

  syncRadios(): void {
    const radios = this.getRadios();
    const selectedRadio = this.value
      ? radios.find((radio) => radio.value === this.value)
      : undefined;
    const tabbableRadio = this.isDisabled
      ? undefined
      : selectedRadio && !selectedRadio.disabled
        ? selectedRadio
        : radios.find((radio) => !radio.disabled);

    for (const radio of radios) {
      const isChecked = radio === selectedRadio;
      const isRadioDisabled = this.isDisabled || radio.disabled;
      const isTabbable = radio === tabbableRadio;

      if (radio.checked !== isChecked) {
        radio.checked = isChecked;
      }
      radio.setAttribute("role", "radio");
      radio.setAttribute("aria-checked", isChecked ? "true" : "false");
      radio.setAttribute("tabindex", isTabbable ? "0" : "-1");
      if (isRadioDisabled) {
        radio.setAttribute("aria-disabled", "true");
      } else {
        radio.removeAttribute("aria-disabled");
      }
    }
  }

  #evaluateGroupValidity(): GroupValidityResult {
    if (this.isDisabled) {
      return { valid: true, flags: {}, message: "" };
    }
    if (this.error) {
      return {
        valid: false,
        flags: { customError: true },
        message: this.error,
      };
    }
    if (this.required && !this.value) {
      return {
        valid: false,
        flags: { valueMissing: true },
        message: "Please select one of these options.",
      };
    }
    return { valid: true, flags: {}, message: "" };
  }

  #syncFormValue(): void {
    if (this.#internals && typeof this.#internals.setFormValue === "function") {
      this.#internals.setFormValue(this.isDisabled || !this.value ? null : this.value);
    }
  }

  #syncValidity(): void {
    if (!this.#internals || typeof this.#internals.setValidity !== "function") {
      return;
    }
    const result = this.#evaluateGroupValidity();
    if (result.valid) {
      this.#internals.setValidity({});
      return;
    }
    this.#internals.setValidity(result.flags, result.message);
  }

  private findEventRadio(event: Event): GzRadio | undefined {
    const radios = this.getRadios();
    for (const node of event.composedPath()) {
      if (node instanceof GzRadio && radios.includes(node)) {
        return node;
      }
    }
    const target = event.target instanceof Element ? event.target.closest("gz-radio") : null;
    if (target instanceof GzRadio && radios.includes(target)) {
      return target;
    }
    return undefined;
  }

  private selectRadio(radio: GzRadio, shouldFocus: boolean): void {
    if (this.isDisabled || radio.disabled) {
      return;
    }

    const changed = this.value !== radio.value;
    this.value = radio.value;
    this.syncRadios();
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }

    if (shouldFocus) {
      radio.focus();
    }

    if (changed) {
      this.dispatchEvent(
        new CustomEvent<RadioGroupChangeDetail>("gz-change", {
          bubbles: true,
          composed: true,
          detail: { value: radio.value },
        }),
      );
    }
  }

  private readonly handleSlotChange = (): void => {
    this.syncRadios();
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (this.isDisabled || event.defaultPrevented) {
      return;
    }
    const radio = this.findEventRadio(event);
    if (!radio || radio.disabled) {
      return;
    }
    this.selectRadio(radio, false);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey || this.isDisabled) {
      return;
    }

    const enabledRadios = this.getRadios().filter((radio) => !radio.disabled);
    if (enabledRadios.length === 0) {
      return;
    }

    const targetRadio = this.findEventRadio(event);
    const currentIndex =
      targetRadio && !targetRadio.disabled
        ? enabledRadios.indexOf(targetRadio)
        : Math.max(
            0,
            enabledRadios.findIndex((radio) => radio.value === this.value),
          );

    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight": {
        event.preventDefault();
        const nextIndex = (currentIndex + 1) % enabledRadios.length;
        this.selectRadio(enabledRadios[nextIndex], true);
        break;
      }
      case "ArrowUp":
      case "ArrowLeft": {
        event.preventDefault();
        const prevIndex = (currentIndex - 1 + enabledRadios.length) % enabledRadios.length;
        this.selectRadio(enabledRadios[prevIndex], true);
        break;
      }
      case "Home": {
        event.preventDefault();
        this.selectRadio(enabledRadios[0], true);
        break;
      }
      case "End": {
        event.preventDefault();
        this.selectRadio(enabledRadios[enabledRadios.length - 1], true);
        break;
      }
      case " ":
      case "Spacebar": {
        event.preventDefault();
        if (targetRadio && !targetRadio.disabled) {
          this.selectRadio(targetRadio, true);
        }
        break;
      }
      default:
        break;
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
              <div id=${this.#labelId} class="label" part="label">
                <span>${this.label}</span>
                ${this.required ? html`<span class="required-mark" aria-hidden="true">*</span>` : nothing}
              </div>
            `
            : nothing
        }
        <div
          class="group"
          part="group"
          role="radiogroup"
          data-orientation=${this.orientation}
          data-invalid=${this.isInvalid ? "true" : "false"}
          aria-labelledby=${this.label ? this.#labelId : nothing}
          aria-describedby=${describedBy ?? nothing}
          aria-required=${this.required ? "true" : nothing}
          aria-invalid=${this.isInvalid ? "true" : nothing}
          aria-disabled=${this.isDisabled ? "true" : nothing}
        >
          <slot @slotchange=${this.handleSlotChange}></slot>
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

defineElement("gz-radio", GzRadio);
defineElement("gz-radio-group", GzRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    "gz-radio-group": GzRadioGroup;
    "gz-radio": GzRadio;
  }
}
