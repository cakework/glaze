import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import {
  attachFormInternals,
  evaluateValidity,
  nextControlId,
  syncValidity,
} from "../../internal/form-control.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export interface SwitchChangeDetail {
  checked: boolean;
  value: string;
}

export class GzSwitch extends LitElement {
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

      .track-wrap {
        display: inline-flex;
        align-items: center;
        min-height: 1.4em;
        height: 1lh;
        flex-shrink: 0;
      }

      .track {
        position: relative;
        display: inline-flex;
        align-items: center;
        width: var(--gz-control-md);
        height: var(--gz-space-5);
        padding: 2px;
        background-color: color-mix(in oklab, var(--gz-bg-surface) 92%, var(--gz-fg-primary));
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-full);
        box-shadow: var(--gz-shadow-inset);
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .control:hover:not([data-disabled="true"]) .track {
          border-color: var(--gz-border-strong);
        }
      }

      .control[data-checked="true"] .track {
        background-color: var(--gz-accent);
        background-image: var(--gz-glaze-sheen);
        border-color: color-mix(in oklab, var(--gz-accent) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        .control:hover:not([data-disabled="true"])[data-checked="true"] .track {
          background-color: var(--gz-accent-hover);
          border-color: color-mix(in oklab, var(--gz-accent-hover) 92%, #000000);
        }
      }

      .control[data-invalid="true"] .track {
        border-color: var(--gz-danger-fg);
      }

      .input:focus-visible + .track-wrap .track {
        border-color: var(--gz-accent);
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .control[data-invalid="true"] .input:focus-visible + .track-wrap .track {
        border-color: var(--gz-danger-fg);
        outline-color: var(--gz-danger-fg);
        box-shadow: 0 0 0 3px var(--gz-danger-focus-ring);
      }

      .thumb {
        width: 0.875rem;
        height: 0.875rem;
        border-radius: var(--gz-radius-full);
        background-color: light-dark(var(--gz-bg-elevated), var(--gz-fg-primary));
        box-shadow:
          0 1px 2px color-mix(in oklab, var(--gz-shadow-color) 22%, transparent),
          0 0.5px 1px color-mix(in oklab, var(--gz-shadow-color) 12%, transparent);
        transform: translateX(0);
        transition:
          transform var(--gz-duration-base) var(--gz-ease-spring),
          width var(--gz-duration-fast) var(--gz-ease-out),
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out);
      }

      .control[data-checked="true"] .thumb {
        background-color: var(--gz-accent-fg);
        box-shadow: 0 1px 2px color-mix(in oklab, var(--gz-shadow-color) 28%, transparent);
        transform: translateX(var(--gz-space-4));
      }

      @media (prefers-reduced-motion: no-preference) {
        .control:active:not([data-disabled="true"]) .thumb {
          width: 1.125rem;
        }

        .control:active:not([data-disabled="true"])[data-checked="true"] .thumb {
          transform: translateX(calc(var(--gz-space-4) - 4px));
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .thumb {
          transition: none;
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
  readonly #controlId = nextControlId("gz-switch");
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
    if (input && input.checked !== this.checked) {
      input.checked = this.checked;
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
    this.reportedInvalid = false;
    const input = this.inputEl;
    if (input) {
      input.checked = this.#defaultChecked;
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
        "Turn this switch on to continue.",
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
    this.checked = nextChecked;
    const input = this.inputEl;
    if (input) {
      input.checked = nextChecked;
    }
    this.#syncFormValue();
    this.#syncValidity();
    if (this.reportedInvalid && this.checkValidity()) {
      this.reportedInvalid = false;
    }
    this.dispatchEvent(
      new CustomEvent<SwitchChangeDetail>("gz-change", {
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
    if (event.key === " " || event.key === "Spacebar" || event.key === "Enter") {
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
        data-disabled=${this.isDisabled ? "true" : "false"}
        data-invalid=${this.reportedInvalid ? "true" : "false"}
      >
        <input
          id=${this.#controlId}
          class="input"
          part="input"
          type="checkbox"
          role="switch"
          aria-checked=${this.checked ? "true" : "false"}
          name=${this.name || nothing}
          .value=${this.value || "on"}
          .checked=${this.checked}
          ?disabled=${this.isDisabled}
          ?required=${this.required}
          aria-invalid=${this.reportedInvalid ? "true" : nothing}
          aria-describedby=${hasDescription ? this.#descriptionId : nothing}
          @change=${this.handleChange}
          @keydown=${this.handleKeyDown}
          @keyup=${this.handleKeyUp}
        />
        <span class="track-wrap" aria-hidden="true">
          <span class="track" part="track">
            <span class="thumb" part="thumb"></span>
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

defineElement("gz-switch", GzSwitch);

declare global {
  interface HTMLElementTagNameMap {
    "gz-switch": GzSwitch;
  }
}
