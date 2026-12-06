import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/checkbox/gz-checkbox.js";
import type { CheckboxChangeDetail, GzCheckbox } from "../src/components/checkbox/gz-checkbox.js";
import "../src/components/switch/gz-switch.js";
import type { GzSwitch, SwitchChangeDetail } from "../src/components/switch/gz-switch.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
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

describe("gz-checkbox", () => {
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
    const Ctor = customElements.get("gz-checkbox") as unknown as typeof GzCheckbox;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.textContent = "Accept terms";
    document.body.append(el);
    await el.updateComplete;

    expect(el.value).toBe("on");
    expect(el.checked).toBe(false);
    expect(el.indeterminate).toBe(false);
    expect(el.disabled).toBe(false);
    expect(el.required).toBe(false);

    el.checked = true;
    el.indeterminate = true;
    el.disabled = true;
    el.required = true;
    await el.updateComplete;

    expect(el.hasAttribute("checked")).toBe(true);
    expect(el.hasAttribute("indeterminate")).toBe(true);
    expect(el.hasAttribute("disabled")).toBe(true);
    expect(el.hasAttribute("required")).toBe(true);

    const defaultSlot = el.shadowRoot?.querySelector("slot:not([name])");
    const descSlot = el.shadowRoot?.querySelector('slot[name="description"]');
    expect(defaultSlot).not.toBeNull();
    expect(descSlot).not.toBeNull();
  });

  it("toggles checked on click and Space, clears indeterminate on click, and emits gz-change", async () => {
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.name = "terms";
    el.value = "accepted";
    el.indeterminate = true;
    el.textContent = "I agree";
    document.body.append(el);
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(input).not.toBeNull();
    expect(input?.indeterminate).toBe(true);
    expect(el.shadowRoot?.querySelector(".icon-minus svg")).not.toBeNull();
    expect(el.shadowRoot?.querySelector(".icon-check .check-path")).not.toBeNull();

    const changes: CheckboxChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<CheckboxChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    input?.click();
    await el.updateComplete;

    expect(el.checked).toBe(true);
    expect(el.indeterminate).toBe(false);
    expect(input?.indeterminate).toBe(false);
    expect(el.shadowRoot?.querySelector(".icon-check .check-path")).not.toBeNull();
    expect(changes).toEqual([{ checked: true, value: "accepted" }]);

    el.click();
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(changes).toEqual([
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
    ]);

    const label = el.shadowRoot?.querySelector("label");
    label?.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(changes).toEqual([
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
      { checked: true, value: "accepted" },
    ]);

    input?.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;

    expect(el.checked).toBe(false);
    expect(changes).toEqual([
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
    ]);

    el.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    await el.updateComplete;

    expect(el.checked).toBe(true);
    expect(changes).toEqual([
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
      { checked: true, value: "accepted" },
      { checked: false, value: "accepted" },
      { checked: true, value: "accepted" },
    ]);

    input?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(changes).toHaveLength(5);
  });

  it("calls setFormValue(value) when checked and setFormValue(null) when unchecked", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.name = "newsletter";
    el.value = "weekly";
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    const record = internalsMock?.records.get(el);
    expect(record).toBeDefined();
    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(internalsMock?.collectFormData(form).get("newsletter")).toBeNull();

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    input?.click();
    await el.updateComplete;

    expect(record?.setFormValue).toHaveBeenLastCalledWith("weekly");
    expect(internalsMock?.collectFormData(form).get("newsletter")).toBe("weekly");

    input?.click();
    await el.updateComplete;

    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(internalsMock?.collectFormData(form).get("newsletter")).toBeNull();
  });

  it("resets to initial defaultChecked on formResetCallback and restores via formStateRestoreCallback", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.name = "optin";
    el.value = "yes";
    el.setAttribute("checked", "");
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(el.checked).toBe(true);
    expect(internalsMock?.records.get(el)?.value).toBe("yes");

    input?.click();
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(internalsMock?.records.get(el)?.value).toBeNull();

    el.formResetCallback();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(input?.checked).toBe(true);
    expect(internalsMock?.records.get(el)?.value).toBe("yes");

    el.formStateRestoreCallback(null);
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(internalsMock?.records.get(el)?.value).toBeNull();

    el.formStateRestoreCallback("yes");
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(internalsMock?.records.get(el)?.value).toBe("yes");
  });

  it("disables internal control on formDisabledCallback(true) without mutating host disabled", async () => {
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.textContent = "Notifications";
    document.body.append(el);
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(input?.disabled).toBe(false);

    el.formDisabledCallback(true);
    await el.updateComplete;

    expect(el.disabled).toBe(false);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(input?.disabled).toBe(true);

    el.click();
    input?.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    expect(el.checked).toBe(false);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(input?.disabled).toBe(false);
  });

  it("enforces required validity via checkValidity() and reportValidity()", async () => {
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.required = true;
    el.textContent = "Confirm";
    document.body.append(el);
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);
    expect(internalsMock?.records.get(el)?.flags.valueMissing).toBe(true);
    expect(el.reportValidity()).toBe(false);

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    input?.click();
    await el.updateComplete;

    expect(el.checkValidity()).toBe(true);
    expect(el.reportValidity()).toBe(true);
    expect(internalsMock?.records.get(el)?.flags.valueMissing).toBeFalsy();
  });

  it("links description slot via aria-describedby only when populated, has stroke-dashoffset checkmark, zero margin rules, and no Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.textContent = "Marketing emails";
    document.body.append(el);
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(input?.hasAttribute("aria-describedby")).toBe(false);

    const desc = document.createElement("span");
    desc.slot = "description";
    desc.textContent = "Product releases and changelogs.";
    el.append(desc);
    await el.updateComplete;

    const descWrapper = el.shadowRoot?.querySelector('[part="description"]');
    expect(descWrapper?.id).toBeTruthy();
    expect(input?.getAttribute("aria-describedby")).toBe(descWrapper?.id);

    desc.remove();
    await el.updateComplete;
    expect(input?.hasAttribute("aria-describedby")).toBe(false);

    const cssText = combinedStyles("gz-checkbox");
    expect(cssText).toContain("stroke-dashoffset");
    expect(cssText).toContain("height: 1lh");
    expect(cssText).toContain("min-height: 1.4em");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).not.toMatch(/:active[^{]*\{[^}]*transform\s*:\s*scale/i);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("works cleanly without ElementInternals, delegates focus(), and treats disabled required controls as valid", async () => {
    internalsMock?.restore();
    internalsMock = null;

    const el = document.createElement("gz-checkbox") as GzCheckbox;
    el.required = true;
    document.body.append(el);
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);

    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.checkValidity()).toBe(true);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);

    const input = el.shadowRoot?.querySelector<HTMLInputElement>("input") as HTMLInputElement;
    const focusSpy = vi.spyOn(input, "focus");
    el.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});

describe("gz-switch", () => {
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

  it("renders role='switch' with aria-checked, delegatesFocus, and toggles on click, Space, and Enter", async () => {
    const Ctor = customElements.get("gz-switch") as unknown as typeof GzSwitch;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-switch") as GzSwitch;
    el.name = "autosave";
    el.value = "enabled";
    el.textContent = "Auto-save";
    document.body.append(el);
    await el.updateComplete;

    const control = el.shadowRoot?.querySelector<HTMLElement>('[role="switch"]');
    expect(control).not.toBeNull();
    expect(control?.getAttribute("aria-checked")).toBe("false");

    const changes: SwitchChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<SwitchChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    control?.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(el.hasAttribute("checked")).toBe(true);
    expect(control?.getAttribute("aria-checked")).toBe("true");
    expect(changes).toEqual([{ checked: true, value: "enabled" }]);

    control?.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(control?.getAttribute("aria-checked")).toBe("false");
    expect(changes).toEqual([
      { checked: true, value: "enabled" },
      { checked: false, value: "enabled" },
    ]);

    control?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(control?.getAttribute("aria-checked")).toBe("true");
    expect(changes).toEqual([
      { checked: true, value: "enabled" },
      { checked: false, value: "enabled" },
      { checked: true, value: "enabled" },
    ]);
  });

  it("calls setFormValue(value) when checked and null when unchecked", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-switch") as GzSwitch;
    el.name = "darkmode";
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    expect(el.value).toBe("on");
    const record = internalsMock?.records.get(el);
    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(internalsMock?.collectFormData(form).get("darkmode")).toBeNull();

    const control = el.shadowRoot?.querySelector<HTMLElement>('[role="switch"]');
    control?.click();
    await el.updateComplete;

    expect(record?.setFormValue).toHaveBeenLastCalledWith("on");
    expect(internalsMock?.collectFormData(form).get("darkmode")).toBe("on");

    control?.click();
    await el.updateComplete;

    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(internalsMock?.collectFormData(form).get("darkmode")).toBeNull();
  });

  it("links description slot via aria-describedby only when populated", async () => {
    const el = document.createElement("gz-switch") as GzSwitch;
    el.textContent = "Deploy previews";
    document.body.append(el);
    await el.updateComplete;

    const control = el.shadowRoot?.querySelector<HTMLElement>('[role="switch"]');
    expect(control?.hasAttribute("aria-describedby")).toBe(false);

    const desc = document.createElement("span");
    desc.slot = "description";
    desc.textContent = "Build a preview URL for every pull request.";
    el.append(desc);
    await el.updateComplete;

    const descWrapper = el.shadowRoot?.querySelector('[part="description"]');
    expect(descWrapper?.id).toBeTruthy();
    expect(control?.getAttribute("aria-describedby")).toBe(descWrapper?.id);

    desc.remove();
    await el.updateComplete;
    expect(control?.hasAttribute("aria-describedby")).toBe(false);

    const preSlotted = document.createElement("gz-switch") as GzSwitch;
    preSlotted.textContent = "Audit log";
    const initialDesc = document.createElement("span");
    initialDesc.slot = "description";
    initialDesc.textContent = "Retain events for 90 days.";
    preSlotted.append(initialDesc);
    document.body.append(preSlotted);
    await preSlotted.updateComplete;

    const preControl = preSlotted.shadowRoot?.querySelector<HTMLElement>('[role="switch"]');
    const preDescWrapper = preSlotted.shadowRoot?.querySelector('[part="description"]');
    expect(preControl?.getAttribute("aria-describedby")).toBe(preDescWrapper?.id);
  });

  it("respects formResetCallback, formStateRestoreCallback, formDisabledCallback, and required validity", async () => {
    const el = document.createElement("gz-switch") as GzSwitch;
    el.name = "alerts";
    el.value = "active";
    el.setAttribute("checked", "");
    el.required = true;
    document.body.append(el);
    await el.updateComplete;

    const control = el.shadowRoot?.querySelector<HTMLInputElement>('[role="switch"]');
    expect(el.checked).toBe(true);
    expect(el.checkValidity()).toBe(true);

    control?.click();
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(el.checkValidity()).toBe(false);
    expect(internalsMock?.records.get(el)?.flags.valueMissing).toBe(true);

    el.formResetCallback();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(control?.getAttribute("aria-checked")).toBe("true");
    expect(internalsMock?.records.get(el)?.value).toBe("active");
    expect(el.checkValidity()).toBe(true);

    el.formStateRestoreCallback(null);
    await el.updateComplete;
    expect(el.checked).toBe(false);

    el.formStateRestoreCallback("active");
    await el.updateComplete;
    expect(el.checked).toBe(true);

    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.disabled).toBe(false);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(control?.disabled).toBe(true);

    control?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    expect(el.checked).toBe(true);

    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(control?.disabled).toBe(false);
  });

  it("uses spring easing for thumb travel, disables under reduced motion, has zero margin rules, and emits no Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = document.createElement("gz-switch") as GzSwitch;
    el.textContent = "Telemetry";
    document.body.append(el);
    await el.updateComplete;

    const cssText = combinedStyles("gz-switch");
    expect(cssText).toContain("--gz-ease-spring");
    expect(cssText).toContain("prefers-reduced-motion");
    expect(cssText).toContain("height: 1lh");
    expect(cssText).toContain("min-height: 1.4em");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).not.toMatch(/:active[^{]*\{[^}]*transform\s*:\s*scale/i);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("supports host click, focus() delegation, and fallback validity without ElementInternals", async () => {
    internalsMock?.restore();
    internalsMock = null;

    const el = document.createElement("gz-switch") as GzSwitch;
    el.required = true;
    document.body.append(el);
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);

    el.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(el.checkValidity()).toBe(true);

    const input = el.shadowRoot?.querySelector<HTMLInputElement>("input") as HTMLInputElement;
    const focusSpy = vi.spyOn(input, "focus");
    el.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});
