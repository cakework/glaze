import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/input/gz-input.js";
import type {
  GzInput,
  InputChangeDetail,
  InputClearDetail,
  InputEventDetail,
} from "../src/components/input/gz-input.js";
import "../src/components/select/gz-select.js";
import type { GzSelect, SelectChangeDetail } from "../src/components/select/gz-select.js";
import "../src/components/textarea/gz-textarea.js";
import type {
  GzTextarea,
  TextareaChangeDetail,
  TextareaEventDetail,
} from "../src/components/textarea/gz-textarea.js";
import {
  attachFormInternals,
  nextControlId,
  supportsElementInternals,
} from "../src/internal/form-control.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
}

async function flushMutations(): Promise<void> {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

interface MockInternalsRecord {
  host: HTMLElement;
  value: FormDataEntryValue | FormData | null;
  flags: ValidityStateFlags;
  validationMessage: string;
  setFormValue: ReturnType<typeof vi.fn>;
  setValidity: ReturnType<typeof vi.fn>;
  checkValidity: ReturnType<typeof vi.fn>;
  reportValidity: ReturnType<typeof vi.fn>;
}

function installMockAttachInternals(): {
  records: Map<HTMLElement, MockInternalsRecord>;
  collectFormData: (form: HTMLFormElement) => FormData;
  restore: () => void;
} {
  const records = new Map<HTMLElement, MockInternalsRecord>();
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "attachInternals");

  Object.defineProperty(HTMLElement.prototype, "attachInternals", {
    configurable: true,
    writable: true,
    value: function (this: HTMLElement): ElementInternals {
      if (!this.tagName.includes("-")) {
        throw new DOMException("Not a custom element", "NotSupportedError");
      }
      const record: MockInternalsRecord = {
        host: this,
        value: null,
        flags: {},
        validationMessage: "",
        setFormValue: vi.fn((value: FormDataEntryValue | FormData | null) => {
          record.value = value;
        }),
        setValidity: vi.fn((flags: ValidityStateFlags = {}, message = "") => {
          record.flags = { ...flags };
          record.validationMessage = Object.values(flags).some(Boolean) ? message : "";
        }),
        checkValidity: vi.fn(() => !Object.values(record.flags).some(Boolean)),
        reportValidity: vi.fn(() => !Object.values(record.flags).some(Boolean)),
      };
      records.set(this, record);

      return {
        get form() {
          return record.host.closest("form");
        },
        get validity(): ValidityState {
          const invalid = Object.values(record.flags).some(Boolean);
          return {
            badInput: Boolean(record.flags.badInput),
            customError: Boolean(record.flags.customError),
            patternMismatch: Boolean(record.flags.patternMismatch),
            rangeOverflow: Boolean(record.flags.rangeOverflow),
            rangeUnderflow: Boolean(record.flags.rangeUnderflow),
            stepMismatch: Boolean(record.flags.stepMismatch),
            tooLong: Boolean(record.flags.tooLong),
            tooShort: Boolean(record.flags.tooShort),
            typeMismatch: Boolean(record.flags.typeMismatch),
            valid: !invalid,
            valueMissing: Boolean(record.flags.valueMissing),
          };
        },
        get validationMessage() {
          return record.validationMessage;
        },
        setFormValue: record.setFormValue,
        setValidity: record.setValidity,
        checkValidity: record.checkValidity,
        reportValidity: record.reportValidity,
      } as unknown as ElementInternals;
    },
  });

  return {
    records,
    collectFormData(form: HTMLFormElement): FormData {
      const data = new FormData(form);
      for (const [host, record] of records) {
        if (!form.contains(host)) {
          continue;
        }
        const name = host.getAttribute("name");
        if (name && typeof record.value === "string") {
          data.append(name, record.value);
        }
      }
      return data;
    },
    restore(): void {
      if (original) {
        Object.defineProperty(HTMLElement.prototype, "attachInternals", original);
      } else {
        delete (HTMLElement.prototype as { attachInternals?: unknown }).attachInternals;
      }
    },
  };
}

describe("form-control internal helpers", () => {
  it("generates monotonic unique control IDs and safely checks ElementInternals support", () => {
    const id1 = nextControlId("gz-test");
    const id2 = nextControlId("gz-test");
    expect(id1).not.toBe(id2);
    expect(id1.startsWith("gz-test-")).toBe(true);
    expect(id2.startsWith("gz-test-")).toBe(true);
    expect(typeof supportsElementInternals()).toBe("boolean");

    const plainDiv = document.createElement("div");
    expect(attachFormInternals(plainDiv)).toBeNull();

    const mock = installMockAttachInternals();
    try {
      expect(supportsElementInternals()).toBe(true);
      expect(attachFormInternals(plainDiv)).toBeNull();
    } finally {
      mock.restore();
    }
  });
});

describe("gz-input", () => {
  let internalsMock: ReturnType<typeof installMockAttachInternals> | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
    internalsMock = installMockAttachInternals();
  });

  afterEach(() => {
    internalsMock?.restore();
    internalsMock = null;
    vi.restoreAllMocks();
  });

  it("registers as a form-associated element with delegatesFocus, slots, and reflected attributes", async () => {
    const Ctor = customElements.get("gz-input") as unknown as typeof GzInput;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-input") as GzInput;
    el.label = "Email";
    el.type = "email";
    el.placeholder = "you@example.com";
    document.body.append(el);
    await el.updateComplete;

    expect(el.size).toBe("md");
    expect(el.getAttribute("size")).toBe("md");

    for (const size of ["sm", "md", "lg"] as const) {
      el.size = size;
      await el.updateComplete;
      expect(el.getAttribute("size")).toBe(size);
    }

    el.readonly = true;
    el.required = true;
    await el.updateComplete;
    expect(el.hasAttribute("readonly")).toBe(true);
    expect(el.hasAttribute("required")).toBe(true);

    const prefixSlot = el.shadowRoot?.querySelector('slot[name="prefix"]');
    const suffixSlot = el.shadowRoot?.querySelector('slot[name="suffix"]');
    expect(prefixSlot).not.toBeNull();
    expect(suffixSlot).not.toBeNull();

    const inner = el.shadowRoot?.querySelector("input");
    expect(inner?.type).toBe("email");
    expect(inner?.placeholder).toBe("you@example.com");
    expect(inner?.readOnly).toBe(true);
    expect(inner?.required).toBe(true);
  });

  it("submits value via ElementInternals.setFormValue and FormData, and emits gz-input / gz-change", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-input") as GzInput;
    el.name = "username";
    el.value = "alice";
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    const record = internalsMock?.records.get(el);
    expect(record).toBeDefined();
    expect(record?.setFormValue).toHaveBeenCalledWith("alice");
    expect(internalsMock?.collectFormData(form).get("username")).toBe("alice");

    const inputEvents: InputEventDetail[] = [];
    const changeEvents: InputChangeDetail[] = [];
    document.body.addEventListener("gz-input", (event) => {
      const custom = event as CustomEvent<InputEventDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      inputEvents.push(custom.detail);
    });
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<InputChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changeEvents.push(custom.detail);
    });

    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    inner.value = "bob";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;

    expect(el.value).toBe("bob");
    expect(inputEvents).toEqual([{ value: "bob" }]);
    expect(record?.setFormValue).toHaveBeenLastCalledWith("bob");
    expect(internalsMock?.collectFormData(form).get("username")).toBe("bob");

    inner.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(changeEvents).toEqual([{ value: "bob" }]);
  });

  it("resets to initial default value on formResetCallback and restores state on formStateRestoreCallback", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-input") as GzInput;
    el.setAttribute("name", "city");
    el.setAttribute("value", "Tokyo");
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    inner.value = "Osaka";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(el.value).toBe("Osaka");

    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe("Tokyo");
    expect(inner.value).toBe("Tokyo");
    expect(internalsMock?.records.get(el)?.value).toBe("Tokyo");

    el.formStateRestoreCallback("Kyoto");
    await el.updateComplete;
    expect(el.value).toBe("Kyoto");
    expect(inner.value).toBe("Kyoto");
    expect(internalsMock?.records.get(el)?.value).toBe("Kyoto");
  });

  it("disables inner input on formDisabledCallback(true) without mutating host disabled attribute", async () => {
    const el = document.createElement("gz-input") as GzInput;
    el.label = "Api Key";
    document.body.append(el);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    expect(inner.disabled).toBe(false);

    el.formDisabledCallback(true);
    await el.updateComplete;

    expect(el.disabled).toBe(false);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(inner.disabled).toBe(true);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(inner.disabled).toBe(false);
  });

  it("wires label, hint, error via unique IDs and sets aria-invalid='true' when error is present", async () => {
    const el = document.createElement("gz-input") as GzInput;
    el.label = "Project Name";
    el.hint = "Lowercase letters and dashes only";
    document.body.append(el);
    await el.updateComplete;

    const label = el.shadowRoot?.querySelector("label");
    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    const hint = el.shadowRoot?.querySelector('[part="hint"]');

    expect(label?.getAttribute("for")).toBe(inner.id);
    expect(inner.id).toBeTruthy();
    expect(hint?.id).toBeTruthy();
    expect(inner.getAttribute("aria-describedby")).toBe(hint?.id);
    expect(inner.hasAttribute("aria-invalid")).toBe(false);

    el.error = "Name is already taken";
    await el.updateComplete;

    const error = el.shadowRoot?.querySelector('[part="error"]');
    expect(error?.id).toBeTruthy();
    expect(error?.textContent?.trim()).toBe("Name is already taken");
    expect(inner.getAttribute("aria-invalid")).toBe("true");
    const describedBy = inner.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
    expect(describedBy).toContain(error?.id);
    expect(describedBy).toContain(hint?.id);
    expect(el.checkValidity()).toBe(false);
    expect(internalsMock?.records.get(el)?.flags.customError).toBe(true);
  });

  it("clears value and emits gz-clear when clear button is clicked", async () => {
    const el = document.createElement("gz-input") as GzInput;
    el.clearable = true;
    el.value = "search term";
    document.body.append(el);
    await el.updateComplete;

    const clearEvents: InputClearDetail[] = [];
    document.body.addEventListener("gz-clear", (event) => {
      const custom = event as CustomEvent<InputClearDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      clearEvents.push(custom.detail);
    });

    const clearBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="clear"]');
    expect(clearBtn).not.toBeNull();

    clearBtn?.click();
    await el.updateComplete;

    expect(el.value).toBe("");
    expect(clearEvents).toEqual([{ value: "" }]);
    expect(internalsMock?.records.get(el)?.value).toBe("");
    expect(el.shadowRoot?.querySelector('[part="clear"]')).toBeNull();
  });

  it("clears value on Escape when clearable and stops propagation only when a value was cleared", async () => {
    const parent = document.createElement("div");
    const el = document.createElement("gz-input") as GzInput;
    el.clearable = true;
    el.value = "query";
    parent.append(el);
    document.body.append(parent);
    await el.updateComplete;

    const parentKeydown = vi.fn();
    parent.addEventListener("keydown", parentKeydown);
    const clearEvents: InputClearDetail[] = [];
    el.addEventListener("gz-clear", (event) => {
      clearEvents.push((event as CustomEvent<InputClearDetail>).detail);
    });

    const inner = el.shadowRoot?.querySelector<HTMLInputElement>("input");
    const firstEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    inner?.dispatchEvent(firstEscape);
    await el.updateComplete;

    expect(firstEscape.defaultPrevented).toBe(true);
    expect(el.value).toBe("");
    expect(clearEvents).toEqual([{ value: "" }]);
    expect(parentKeydown).not.toHaveBeenCalled();

    const secondEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    inner?.dispatchEvent(secondEscape);
    expect(secondEscape.defaultPrevented).toBe(false);
    expect(parentKeydown).toHaveBeenCalledTimes(1);

    el.value = "readonly value";
    el.readonly = true;
    await el.updateComplete;
    inner?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    expect(el.value).toBe("readonly value");
    expect(parentKeydown).toHaveBeenCalledTimes(2);
  });

  it("focuses input when clicking control padding or non-interactive slots without stealing focus from interactive slots", async () => {
    const el = document.createElement("gz-input") as GzInput;
    const prefixIcon = document.createElement("span");
    prefixIcon.slot = "prefix";
    prefixIcon.textContent = "@";
    const suffixBtn = document.createElement("button");
    suffixBtn.type = "button";
    suffixBtn.slot = "suffix";
    suffixBtn.textContent = "Go";
    const suffixTabbable = document.createElement("span");
    suffixTabbable.slot = "suffix";
    suffixTabbable.tabIndex = 0;
    suffixTabbable.textContent = "Help";
    const suffixGzBtn = document.createElement("gz-button");
    suffixGzBtn.slot = "suffix";
    el.append(prefixIcon, suffixBtn, suffixTabbable, suffixGzBtn);
    document.body.append(el);
    await el.updateComplete;

    const control = el.shadowRoot?.querySelector<HTMLDivElement>(".control") as HTMLDivElement;
    const prefixSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="prefix"]',
    ) as HTMLSlotElement;
    const suffixSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="suffix"]',
    ) as HTMLSlotElement;
    const inner = el.shadowRoot?.querySelector<HTMLInputElement>("input") as HTMLInputElement;
    const focusSpy = vi.spyOn(inner, "focus");

    control.click();
    expect(focusSpy).toHaveBeenCalledTimes(1);

    const dispatchSlottedClick = (path: EventTarget[]) => {
      const event = new MouseEvent("click", { bubbles: false, composed: true });
      vi.spyOn(event, "composedPath").mockReturnValue(path);
      control.dispatchEvent(event);
    };

    dispatchSlottedClick([prefixIcon, prefixSlot, control]);
    expect(focusSpy).toHaveBeenCalledTimes(2);

    dispatchSlottedClick([suffixBtn, suffixSlot, control]);
    expect(focusSpy).toHaveBeenCalledTimes(2);

    dispatchSlottedClick([suffixTabbable, suffixSlot, control]);
    expect(focusSpy).toHaveBeenCalledTimes(2);

    dispatchSlottedClick([suffixGzBtn, suffixSlot, control]);
    expect(focusSpy).toHaveBeenCalledTimes(2);

    el.disabled = true;
    await el.updateComplete;
    control.click();
    expect(focusSpy).toHaveBeenCalledTimes(2);
  });

  it("toggles password visibility and only returns focus to input on pointer clicks", async () => {
    const el = document.createElement("gz-input") as GzInput;
    el.type = "password";
    el.passwordToggle = true;
    el.value = "s3cr3t";
    document.body.append(el);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector<HTMLInputElement>("input") as HTMLInputElement;
    const toggleBtn = el.shadowRoot?.querySelector<HTMLButtonElement>(
      '[part="password-toggle"]',
    ) as HTMLButtonElement;
    expect(inner.type).toBe("password");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Show password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");

    const focusSpy = vi.spyOn(inner, "focus");

    // Keyboard activation (detail === 0) keeps focus on toggle button
    toggleBtn.focus();
    toggleBtn.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    await el.updateComplete;

    expect(inner.type).toBe("text");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Hide password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");
    expect(focusSpy).not.toHaveBeenCalled();
    expect(el.shadowRoot?.activeElement).toBe(toggleBtn);

    // Pointer click (detail > 0) returns focus to the input
    toggleBtn.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    await el.updateComplete;

    expect(inner.type).toBe("password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it("enforces required and minlength validity via checkValidity() and reportValidity()", async () => {
    const el = document.createElement("gz-input") as GzInput;
    el.required = true;
    el.minlength = 4;
    document.body.append(el);
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);
    expect(internalsMock?.records.get(el)?.flags.valueMissing).toBe(true);
    expect(el.reportValidity()).toBe(false);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    expect(inner.getAttribute("aria-invalid")).toBe("true");

    inner.value = "ab";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);
    expect(internalsMock?.records.get(el)?.flags.tooShort).toBe(true);

    inner.value = "abcd";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(el.checkValidity()).toBe(true);
    expect(el.reportValidity()).toBe(true);
  });

  it("bars constraint validation when disabled even with error and clears reportedInvalid on clear button", async () => {
    const disabledInput = document.createElement("gz-input") as GzInput;
    disabledInput.disabled = true;
    disabledInput.error = "Server rejected value";
    document.body.append(disabledInput);
    await disabledInput.updateComplete;

    expect(disabledInput.checkValidity()).toBe(true);

    const clearableInput = document.createElement("gz-input") as GzInput;
    clearableInput.minlength = 5;
    clearableInput.clearable = true;
    clearableInput.value = "abc";
    document.body.append(clearableInput);
    await clearableInput.updateComplete;

    const inner = clearableInput.shadowRoot?.querySelector("input") as HTMLInputElement;
    expect(clearableInput.reportValidity()).toBe(false);
    await clearableInput.updateComplete;
    expect(inner.getAttribute("aria-invalid")).toBe("true");

    const clearBtn = clearableInput.shadowRoot?.querySelector<HTMLButtonElement>('[part="clear"]');
    expect(clearBtn).not.toBeNull();
    clearBtn?.click();
    await clearableInput.updateComplete;

    expect(clearableInput.value).toBe("");
    expect(clearableInput.checkValidity()).toBe(true);
    expect(inner.hasAttribute("aria-invalid")).toBe(false);

    // Escape while IME composition is active does not clear clearable input
    clearableInput.value = "nihongo";
    await clearableInput.updateComplete;
    inner.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await clearableInput.updateComplete;
    expect(clearableInput.value).toBe("nihongo");

    // Non-composing Escape clears clearable input
    inner.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        isComposing: false,
        bubbles: true,
        cancelable: true,
      }),
    );
    await clearableInput.updateComplete;
    expect(clearableInput.value).toBe("");
  });

  it("works cleanly without ElementInternals, delegates focus(), has zero margin rules, and produces no Lit warnings", async () => {
    internalsMock?.restore();
    internalsMock = null;

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-input") as GzInput;
    el.label = "Title";
    el.required = true;
    document.body.append(el);
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);

    const inner = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    const focusSpy = vi.spyOn(inner, "focus");
    el.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);

    expect(combinedStyles("gz-input")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("gz-textarea", () => {
  let internalsMock: ReturnType<typeof installMockAttachInternals> | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
    internalsMock = installMockAttachInternals();
  });

  afterEach(() => {
    internalsMock?.restore();
    internalsMock = null;
    vi.restoreAllMocks();
  });

  it("updates value on input, syncs form value, and emits gz-input and gz-change", async () => {
    const Ctor = customElements.get("gz-textarea") as unknown as typeof GzTextarea;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-textarea") as GzTextarea;
    el.name = "bio";
    el.label = "Bio";
    document.body.append(el);
    await el.updateComplete;

    const inputEvents: TextareaEventDetail[] = [];
    const changeEvents: TextareaChangeDetail[] = [];
    document.body.addEventListener("gz-input", (event) => {
      const custom = event as CustomEvent<TextareaEventDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      inputEvents.push(custom.detail);
    });
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<TextareaChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changeEvents.push(custom.detail);
    });

    const inner = el.shadowRoot?.querySelector("textarea") as HTMLTextAreaElement;
    inner.value = "Hello world";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;

    expect(el.value).toBe("Hello world");
    expect(inputEvents).toEqual([{ value: "Hello world" }]);
    expect(internalsMock?.records.get(el)?.setFormValue).toHaveBeenLastCalledWith("Hello world");

    inner.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(changeEvents).toEqual([{ value: "Hello world" }]);
  });

  it("resets on formResetCallback, restores on formStateRestoreCallback, and handles formDisabledCallback", async () => {
    const el = document.createElement("gz-textarea") as GzTextarea;
    el.setAttribute("value", "Initial note");
    document.body.append(el);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector("textarea") as HTMLTextAreaElement;
    inner.value = "Edited note";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(el.value).toBe("Edited note");

    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe("Initial note");
    expect(inner.value).toBe("Initial note");
    expect(internalsMock?.records.get(el)?.value).toBe("Initial note");

    el.formStateRestoreCallback("Restored note");
    await el.updateComplete;
    expect(el.value).toBe("Restored note");
    expect(internalsMock?.records.get(el)?.value).toBe("Restored note");

    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.disabled).toBe(false);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(inner.disabled).toBe(true);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(inner.disabled).toBe(false);
  });

  it("applies rows, autoResize fallback, ARIA wiring, and validity without throwing or margin rules", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-textarea") as GzTextarea;
    el.label = "Notes";
    el.hint = "Markdown supported";
    el.rows = 5;
    el.autoResize = true;
    el.required = true;
    document.body.append(el);
    await el.updateComplete;

    const inner = el.shadowRoot?.querySelector("textarea") as HTMLTextAreaElement;
    expect(inner.getAttribute("rows")).toBe("5");
    expect(el.hasAttribute("auto-resize")).toBe(true);
    expect(el.checkValidity()).toBe(false);

    Object.defineProperty(inner, "scrollHeight", { value: 120, configurable: true });
    const cssProto = Object.getPrototypeOf(CSS) as { supports: (p: string, v: string) => boolean };
    const supportsSpy = vi.spyOn(cssProto, "supports").mockReturnValue(false);
    inner.value = "Line 1\nLine 2\nLine 3\nLine 4";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;

    expect(el.checkValidity()).toBe(true);
    expect(inner.style.height).toBe("120px");

    supportsSpy.mockReturnValue(true);
    inner.value = "Line 1\nLine 2";
    inner.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(inner.style.height).toBe("");

    el.error = "Too brief";
    await el.updateComplete;
    expect(inner.getAttribute("aria-invalid")).toBe("true");
    expect(el.checkValidity()).toBe(false);

    expect(combinedStyles("gz-textarea")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("reflects size variants sm, md, and lg", async () => {
    const el = document.createElement("gz-textarea") as GzTextarea;
    document.body.append(el);
    await el.updateComplete;

    expect(el.size).toBe("md");
    expect(el.getAttribute("size")).toBe("md");

    for (const size of ["sm", "md", "lg"] as const) {
      el.size = size;
      await el.updateComplete;
      expect(el.getAttribute("size")).toBe(size);
    }

    const styles = combinedStyles("gz-textarea");
    expect(styles).toContain(':host([size="sm"]) .textarea');
    expect(styles).toContain(':host([size="lg"]) .textarea');
    expect(styles).toContain("@media (pointer: coarse)");
    expect(combinedStyles("gz-input")).toContain("@media (pointer: coarse)");
    expect(combinedStyles("gz-select")).toContain("@media (pointer: coarse)");
  });

  it("submits enclosing form on Cmd+Enter or Ctrl+Enter and ignores IME composition", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-textarea") as GzTextarea;
    el.name = "comment";
    el.value = "Looks good";
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    let submits = 0;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submits += 1;
    });

    const inner = el.shadowRoot?.querySelector("textarea") as HTMLTextAreaElement;

    // Plain Enter does not submit
    inner.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(submits).toBe(0);

    // IME composing Cmd+Enter does not submit
    inner.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        metaKey: true,
        isComposing: true,
        bubbles: true,
      }),
    );
    expect(submits).toBe(0);

    // Cmd+Enter submits
    inner.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(submits).toBe(1);

    // Ctrl+Enter submits
    inner.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(submits).toBe(2);
  });
});

describe("gz-select", () => {
  let internalsMock: ReturnType<typeof installMockAttachInternals> | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
    internalsMock = installMockAttachInternals();
  });

  afterEach(() => {
    internalsMock?.restore();
    internalsMock = null;
    vi.restoreAllMocks();
  });

  it("mirrors initial Light-DOM options and optgroups into shadow select and syncs value/events", async () => {
    const Ctor = customElements.get("gz-select") as unknown as typeof GzSelect;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-select") as GzSelect;
    el.name = "region";
    el.label = "Region";
    el.placeholder = "Select a region";

    const optUs = document.createElement("option");
    optUs.value = "us";
    optUs.textContent = "United States";

    const groupEu = document.createElement("optgroup");
    groupEu.label = "Europe";
    const optUk = document.createElement("option");
    optUk.value = "uk";
    optUk.textContent = "United Kingdom";
    const optDe = document.createElement("option");
    optDe.value = "de";
    optDe.textContent = "Germany";
    optDe.disabled = true;
    groupEu.append(optUk, optDe);

    el.append(optUs, groupEu);
    document.body.append(el);
    await el.updateComplete;

    const select = el.shadowRoot?.querySelector("select") as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="chevron"] svg')).not.toBeNull();

    const mirroredOptions = Array.from(select.querySelectorAll("option"));
    expect(mirroredOptions.map((o) => o.textContent)).toEqual([
      "Select a region",
      "United States",
      "United Kingdom",
      "Germany",
    ]);
    expect(mirroredOptions[0].disabled).toBe(true);
    expect(mirroredOptions[3].disabled).toBe(true);

    const mirroredGroup = select.querySelector("optgroup");
    expect(mirroredGroup?.label).toBe("Europe");

    const changes: SelectChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<SelectChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    select.value = "uk";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;

    expect(el.value).toBe("uk");
    expect(changes).toEqual([{ value: "uk" }]);
    expect(internalsMock?.records.get(el)?.setFormValue).toHaveBeenLastCalledWith("uk");
  });

  it("resets on formResetCallback, handles formDisabledCallback, and enforces required validity", async () => {
    const el = document.createElement("gz-select") as GzSelect;
    el.setAttribute("value", "a");
    el.required = true;
    el.label = "Plan";
    el.hint = "Choose your billing plan";

    const optA = document.createElement("option");
    optA.value = "a";
    optA.textContent = "Starter";
    const optB = document.createElement("option");
    optB.value = "b";
    optB.textContent = "Pro";
    el.append(optA, optB);
    document.body.append(el);
    await el.updateComplete;

    const select = el.shadowRoot?.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("a");
    expect(el.checkValidity()).toBe(true);

    select.value = "b";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(el.value).toBe("b");

    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe("a");
    expect(select.value).toBe("a");
    expect(internalsMock?.records.get(el)?.value).toBe("a");

    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.disabled).toBe(false);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(select.disabled).toBe(true);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(select.disabled).toBe(false);

    el.error = "Plan unavailable";
    await el.updateComplete;
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(el.checkValidity()).toBe(false);
  });

  it("dynamically mirrors asynchronously appended, removed, and mutated options via MutationObserver and reconciles value", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-select") as GzSelect;
    el.value = "async-2";

    const opt1 = document.createElement("option");
    opt1.value = "opt-1";
    opt1.textContent = "Option One";
    el.append(opt1);
    document.body.append(el);
    await el.updateComplete;

    const select = el.shadowRoot?.querySelector("select") as HTMLSelectElement;
    expect(select.querySelectorAll("option")).toHaveLength(1);

    const opt2 = document.createElement("option");
    opt2.value = "async-2";
    opt2.textContent = "Async Two";
    el.append(opt2);
    await flushMutations();
    await el.updateComplete;

    expect(Array.from(select.querySelectorAll("option")).map((o) => o.value)).toEqual([
      "opt-1",
      "async-2",
    ]);
    expect(select.value).toBe("async-2");
    expect(el.value).toBe("async-2");

    opt2.textContent = "Async Two Renamed";
    opt1.disabled = true;
    await flushMutations();
    await el.updateComplete;

    const optionsAfterMutate = Array.from(select.querySelectorAll("option"));
    expect(optionsAfterMutate[0].disabled).toBe(true);
    expect(optionsAfterMutate[1].textContent).toBe("Async Two Renamed");
    expect(select.value).toBe("async-2");

    opt1.disabled = false;
    await flushMutations();
    await el.updateComplete;

    opt2.remove();
    await flushMutations();
    await el.updateComplete;

    expect(Array.from(select.querySelectorAll("option")).map((o) => o.value)).toEqual(["opt-1"]);
    expect(select.value).toBe("opt-1");
    expect(el.value).toBe("opt-1");

    const disconnectSpy = vi.spyOn(MutationObserver.prototype, "disconnect");
    el.remove();
    expect(disconnectSpy).toHaveBeenCalled();

    expect(combinedStyles("gz-select")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("selects dynamically appended <option selected> on an initially empty gz-select", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-select") as GzSelect;
    document.body.append(el);
    await el.updateComplete;

    expect(el.value).toBe("");

    const optA = document.createElement("option");
    optA.value = "a";
    optA.textContent = "Alpha";
    const optB = document.createElement("option");
    optB.value = "b";
    optB.textContent = "Beta";
    optB.setAttribute("selected", "");
    el.append(optA, optB);
    await flushMutations();
    await el.updateComplete;

    const select = el.shadowRoot?.querySelector("select") as HTMLSelectElement;
    expect(el.value).toBe("b");
    expect(select.value).toBe("b");
    expect(internalsMock?.records.get(el)?.value).toBe("b");

    select.value = "a";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(el.value).toBe("a");

    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe("b");
    expect(select.value).toBe("b");
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
