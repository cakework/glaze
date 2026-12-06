import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/accordion/gz-accordion.js";
import type {
  AccordionToggleDetail,
  GzAccordion,
  GzAccordionItem,
} from "../src/components/accordion/gz-accordion.js";
import "../src/components/radio/gz-radio.js";
import type {
  GzRadio,
  GzRadioGroup,
  RadioGroupChangeDetail,
} from "../src/components/radio/gz-radio.js";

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

describe("gz-radio-group and gz-radio", () => {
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

  async function mountRadioGroup(options?: {
    name?: string;
    value?: string;
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    orientation?: "vertical" | "horizontal";
    parent?: HTMLElement;
  }): Promise<{
    group: GzRadioGroup;
    radios: GzRadio[];
  }> {
    const group = document.createElement("gz-radio-group") as GzRadioGroup;
    if (options?.name !== undefined) {
      group.name = options.name;
    }
    if (options?.value !== undefined) {
      group.value = options.value;
    }
    if (options?.label !== undefined) {
      group.label = options.label;
    }
    if (options?.hint !== undefined) {
      group.hint = options.hint;
    }
    if (options?.error !== undefined) {
      group.error = options.error;
    }
    if (options?.required !== undefined) {
      group.required = options.required;
    }
    if (options?.disabled !== undefined) {
      group.disabled = options.disabled;
    }
    if (options?.orientation !== undefined) {
      group.orientation = options.orientation;
    }

    const free = document.createElement("gz-radio") as GzRadio;
    free.value = "free";
    free.textContent = "Free";

    const pro = document.createElement("gz-radio") as GzRadio;
    pro.value = "pro";
    pro.textContent = "Pro";

    const enterprise = document.createElement("gz-radio") as GzRadio;
    enterprise.value = "enterprise";
    enterprise.textContent = "Enterprise";

    group.append(free, pro, enterprise);
    (options?.parent ?? document.body).append(group);

    await group.updateComplete;
    await Promise.all([free.updateComplete, pro.updateComplete, enterprise.updateComplete]);
    return { group, radios: [free, pro, enterprise] };
  }

  it("registers as a form-associated element, exposes required parts, ARIA bindings, and reflected props", async () => {
    const Ctor = customElements.get("gz-radio-group") as unknown as typeof GzRadioGroup;
    expect(Ctor.formAssociated).toBe(true);

    const { group, radios } = await mountRadioGroup({
      name: "plan",
      value: "pro",
      label: "Billing plan",
      hint: "Change anytime.",
      error: "Select a valid plan.",
      required: true,
      orientation: "horizontal",
    });

    expect(group.getAttribute("name")).toBe("plan");
    expect(group.getAttribute("value")).toBe("pro");
    expect(group.hasAttribute("required")).toBe(true);
    expect(group.getAttribute("orientation")).toBe("horizontal");

    const field = group.shadowRoot?.querySelector('[part="field"]');
    const labelEl = group.shadowRoot?.querySelector('[part="label"]');
    const radioGroupEl = group.shadowRoot?.querySelector('[part="group"]');
    const hintEl = group.shadowRoot?.querySelector('[part="hint"]');
    const errorEl = group.shadowRoot?.querySelector('[part="error"]');

    expect(field).not.toBeNull();
    expect(labelEl).not.toBeNull();
    expect(radioGroupEl?.getAttribute("role")).toBe("radiogroup");
    expect(radioGroupEl?.getAttribute("aria-labelledby")).toBe(labelEl?.id);
    expect(radioGroupEl?.getAttribute("aria-describedby")).toBe(`${errorEl?.id} ${hintEl?.id}`);
    expect(radioGroupEl?.getAttribute("aria-required")).toBe("true");
    expect(radioGroupEl?.getAttribute("aria-invalid")).toBe("true");
    expect(errorEl?.getAttribute("role")).toBe("alert");

    expect(radios[0].shadowRoot?.querySelector('[part="control"]')).not.toBeNull();
    expect(radios[0].shadowRoot?.querySelector('[part="indicator"]')).not.toBeNull();
    expect(radios[0].shadowRoot?.querySelector('[part="dot"]')).not.toBeNull();
    expect(radios[0].shadowRoot?.querySelector('[part="content"]')).not.toBeNull();
    expect(radios[0].shadowRoot?.querySelector('[part="label"]')).not.toBeNull();
    expect(radios[0].shadowRoot?.querySelector('[part="description"]')).not.toBeNull();

    expect(radios[0].getAttribute("role")).toBe("radio");
    expect(radios[0].checked).toBe(false);
    expect(radios[0].getAttribute("aria-checked")).toBe("false");
    expect(radios[0].getAttribute("tabindex")).toBe("-1");

    expect(radios[1].checked).toBe(true);
    expect(radios[1].hasAttribute("checked")).toBe(true);
    expect(radios[1].getAttribute("aria-checked")).toBe("true");
    expect(radios[1].getAttribute("tabindex")).toBe("0");

    expect(radios[2].checked).toBe(false);
    expect(radios[2].getAttribute("aria-checked")).toBe("false");
    expect(radios[2].getAttribute("tabindex")).toBe("-1");
  });

  it("selects clicked radio, updates roving tabindex, and emits bubbling composed gz-change", async () => {
    const { group, radios } = await mountRadioGroup({ name: "plan", label: "Plan" });

    // No initial value: first enabled radio gets tabindex="0"
    expect(radios[0].getAttribute("tabindex")).toBe("0");
    expect(radios[1].getAttribute("tabindex")).toBe("-1");
    expect(radios[2].getAttribute("tabindex")).toBe("-1");

    const changes: RadioGroupChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<RadioGroupChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    radios[2].click();
    await group.updateComplete;

    expect(group.value).toBe("enterprise");
    expect(radios[2].checked).toBe(true);
    expect(radios[2].getAttribute("aria-checked")).toBe("true");
    expect(radios[2].getAttribute("tabindex")).toBe("0");
    expect(radios[0].checked).toBe(false);
    expect(radios[0].getAttribute("tabindex")).toBe("-1");
    expect(changes).toEqual([{ value: "enterprise" }]);

    // Clicking already selected radio does not emit duplicate gz-change
    radios[2].click();
    await group.updateComplete;
    expect(changes).toHaveLength(1);
  });

  it("navigates with arrow keys and Space, moves focus, wraps around, and skips disabled radios", async () => {
    const { group, radios } = await mountRadioGroup({ name: "plan", value: "free" });
    radios[1].disabled = true;
    await radios[1].updateComplete;
    await group.updateComplete;

    expect(radios[1].getAttribute("aria-disabled")).toBe("true");
    expect(radios[1].getAttribute("tabindex")).toBe("-1");

    const focusSpies = radios.map((radio) => vi.spyOn(radio, "focus"));
    const changes: RadioGroupChangeDetail[] = [];
    group.addEventListener("gz-change", (event) => {
      changes.push((event as CustomEvent<RadioGroupChangeDetail>).detail);
    });

    // Disabled radio ignores clicks
    radios[1].click();
    await group.updateComplete;
    expect(group.value).toBe("free");
    expect(changes).toHaveLength(0);

    // ArrowDown skips disabled middle radio -> enterprise
    radios[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("enterprise");
    expect(focusSpies[2]).toHaveBeenCalledTimes(1);
    expect(radios[2].getAttribute("tabindex")).toBe("0");
    expect(changes.at(-1)).toEqual({ value: "enterprise" });

    // ArrowRight wraps back to free
    radios[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("free");
    expect(focusSpies[0]).toHaveBeenCalledTimes(1);
    expect(changes.at(-1)).toEqual({ value: "free" });

    // ArrowUp wraps to enterprise
    radios[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("enterprise");
    expect(focusSpies[2]).toHaveBeenCalledTimes(2);
    expect(changes.at(-1)).toEqual({ value: "enterprise" });

    // ArrowLeft moves to free
    radios[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("free");
    expect(focusSpies[0]).toHaveBeenCalledTimes(2);
    expect(changes.at(-1)).toEqual({ value: "free" });

    // Space selects focused radio
    radios[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("enterprise");
    expect(focusSpies[2]).toHaveBeenCalledTimes(3);
    expect(changes.at(-1)).toEqual({ value: "enterprise" });

    // Home selects and focuses first enabled radio -> free
    radios[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("free");
    expect(focusSpies[0]).toHaveBeenCalledTimes(3);
    expect(radios[0].getAttribute("tabindex")).toBe("0");
    expect(changes.at(-1)).toEqual({ value: "free" });

    // End selects and focuses last enabled radio -> enterprise
    radios[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("enterprise");
    expect(focusSpies[2]).toHaveBeenCalledTimes(4);
    expect(radios[2].getAttribute("tabindex")).toBe("0");
    expect(changes.at(-1)).toEqual({ value: "enterprise" });

    // Home skips disabled first radio when free is disabled
    radios[0].disabled = true;
    radios[1].disabled = false;
    await Promise.all([radios[0].updateComplete, radios[1].updateComplete]);
    await group.updateComplete;

    radios[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("pro");
    expect(focusSpies[1]).toHaveBeenCalledTimes(1);
    expect(changes.at(-1)).toEqual({ value: "pro" });

    // End moves to enterprise again
    radios[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }),
    );
    await group.updateComplete;
    expect(group.value).toBe("enterprise");
    expect(changes.at(-1)).toEqual({ value: "enterprise" });

    // Modifier-key combos are ignored
    const beforeModCount = changes.length;
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
        ...modifier,
      });
      radios[2].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(group.value).toBe("enterprise");
    expect(changes).toHaveLength(beforeModCount);
  });

  it("handles disabled group and formDisabledCallback without mutating host disabled attribute", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const { group, radios } = await mountRadioGroup({
      name: "tier",
      value: "pro",
      parent: form,
    });

    const record = internalsMock?.records.get(group);
    expect(record?.setFormValue).toHaveBeenLastCalledWith("pro");
    expect(internalsMock?.collectFormData(form).get("tier")).toBe("pro");

    group.formDisabledCallback(true);
    await group.updateComplete;

    expect(group.disabled).toBe(false);
    expect(group.hasAttribute("disabled")).toBe(false);
    expect(group.shadowRoot?.querySelector('[part="group"]')?.getAttribute("aria-disabled")).toBe(
      "true",
    );
    expect(radios.every((radio) => radio.getAttribute("tabindex") === "-1")).toBe(true);
    expect(radios.every((radio) => radio.getAttribute("aria-disabled") === "true")).toBe(true);
    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(internalsMock?.collectFormData(form).get("tier")).toBeNull();

    const changes = vi.fn();
    group.addEventListener("gz-change", changes);
    radios[0].click();
    radios[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await group.updateComplete;
    expect(group.value).toBe("pro");
    expect(changes).not.toHaveBeenCalled();

    group.formDisabledCallback(false);
    await group.updateComplete;
    expect(radios[1].getAttribute("tabindex")).toBe("0");
    expect(record?.setFormValue).toHaveBeenLastCalledWith("pro");
  });

  it("enforces required and custom error validity, submits FormData, and resets via formResetCallback", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const { group, radios } = await mountRadioGroup({
      name: "region",
      required: true,
      parent: form,
    });

    expect(group.form).toBe(form);
    const record = internalsMock?.records.get(group);
    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);
    expect(group.checkValidity()).toBe(false);
    expect(group.validity?.valueMissing).toBe(true);
    expect(group.validationMessage).toBeTruthy();
    expect(group.reportValidity()).toBe(false);
    await group.updateComplete;
    expect(group.shadowRoot?.querySelector('[part="group"]')?.getAttribute("aria-invalid")).toBe(
      "true",
    );

    // Selecting a radio clears valueMissing and reportedInvalid
    radios[1].click();
    await group.updateComplete;
    expect(group.value).toBe("pro");
    expect(group.checkValidity()).toBe(true);
    expect(group.validity?.valid).toBe(true);
    expect(record?.setFormValue).toHaveBeenLastCalledWith("pro");
    expect(internalsMock?.collectFormData(form).get("region")).toBe("pro");
    expect(group.shadowRoot?.querySelector('[part="group"]')?.hasAttribute("aria-invalid")).toBe(
      false,
    );

    // Setting error triggers customError validity
    group.error = "Region unavailable";
    await group.updateComplete;
    expect(group.checkValidity()).toBe(false);
    expect(group.validity?.customError).toBe(true);
    expect(group.validationMessage).toBe("Region unavailable");

    group.error = "";
    await group.updateComplete;
    expect(group.checkValidity()).toBe(true);

    // formResetCallback restores initial default ("")
    group.formResetCallback();
    await group.updateComplete;
    expect(group.value).toBe("");
    expect(radios.every((radio) => !radio.checked)).toBe(true);
    expect(radios[0].getAttribute("tabindex")).toBe("0");
    expect(record?.setFormValue).toHaveBeenLastCalledWith(null);

    // Initial default value is restored on reset
    const presetForm = document.createElement("form");
    document.body.append(presetForm);
    const { group: presetGroup, radios: presetRadios } = await mountRadioGroup({
      name: "preset",
      value: "pro",
      parent: presetForm,
    });
    presetRadios[2].click();
    await presetGroup.updateComplete;
    expect(presetGroup.value).toBe("enterprise");

    presetGroup.formResetCallback();
    await presetGroup.updateComplete;
    expect(presetGroup.value).toBe("pro");
    expect(presetRadios[1].checked).toBe(true);
    expect(internalsMock?.records.get(presetGroup)?.value).toBe("pro");
  });

  it("supports description slot visibility toggling, focus() delegation, and fallback validity without ElementInternals", async () => {
    internalsMock?.restore();
    internalsMock = null;

    const { group, radios } = await mountRadioGroup({ required: true });

    expect(group.checkValidity()).toBe(false);
    expect(group.validity?.valueMissing).toBe(true);

    const descWrapper = radios[0].shadowRoot?.querySelector<HTMLElement>('[part="description"]');
    expect(descWrapper?.hidden).toBe(true);

    const desc = document.createElement("span");
    desc.slot = "description";
    desc.textContent = "Includes up to 3 seats.";
    radios[0].append(desc);
    await radios[0].updateComplete;
    expect(descWrapper?.hidden).toBe(false);

    desc.remove();
    await radios[0].updateComplete;
    expect(descWrapper?.hidden).toBe(true);

    const focusSpy = vi.spyOn(radios[0], "focus");
    group.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);

    radios[0].click();
    await group.updateComplete;
    expect(group.checkValidity()).toBe(true);
  });

  it("contains zero margin rules, no active scale transform, reduced-motion styles, and no Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await mountRadioGroup({ name: "plan", value: "free", label: "Plan" });

    expect(combinedStyles("gz-radio")).toContain("height: 1lh");
    expect(combinedStyles("gz-radio")).toContain("min-height: 1.4em");

    for (const tag of ["gz-radio-group", "gz-radio"]) {
      const cssText = combinedStyles(tag);
      expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
      expect(cssText).not.toMatch(/:active[^{]*\{[^}]*transform\s*:\s*scale/i);
      expect(cssText).toContain("prefers-reduced-motion");
    }
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("gz-accordion and gz-accordion-item", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mountAccordion(options?: { multiple?: boolean; initialOpen?: string[] }): Promise<{
    accordion: GzAccordion;
    items: GzAccordionItem[];
  }> {
    const accordion = document.createElement("gz-accordion") as GzAccordion;
    if (options?.multiple) {
      accordion.multiple = true;
    }

    const defs = [
      { value: "billing", heading: "Billing & invoices", body: "Manage cards and receipts." },
      { value: "security", heading: "Security & SSO", body: "Configure SAML and audit logs." },
      { value: "limits", heading: "Usage limits", body: "Review workspace quotas." },
    ];

    const items = defs.map((def) => {
      const item = document.createElement("gz-accordion-item") as GzAccordionItem;
      item.value = def.value;
      item.heading = def.heading;
      if (options?.initialOpen?.includes(def.value)) {
        item.open = true;
      }
      const p = document.createElement("p");
      p.textContent = def.body;
      item.append(p);
      return item;
    });

    accordion.append(...items);
    document.body.append(accordion);
    await accordion.updateComplete;
    await Promise.all(items.map((item) => item.updateComplete));
    return { accordion, items };
  }

  it("renders accessible heading triggers, ARIA region linkage, inert closed panels, and required parts", async () => {
    const { accordion, items } = await mountAccordion({ initialOpen: ["billing"] });

    expect(accordion.shadowRoot?.querySelector('[part="accordion"]')).not.toBeNull();

    const first = items[0];
    const second = items[1];

    const firstHeader = first.shadowRoot?.querySelector('[part="header"]');
    const firstTrigger = first.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    const firstIcon = first.shadowRoot?.querySelector('[part="icon"]');
    const firstRegion = first.shadowRoot?.querySelector<HTMLElement>('[part="region"]');
    const firstContent = first.shadowRoot?.querySelector('[part="content"]');

    expect(firstHeader).not.toBeNull();
    expect(firstTrigger?.type).toBe("button");
    expect(firstTrigger?.getAttribute("aria-expanded")).toBe("true");
    expect(firstTrigger?.getAttribute("aria-controls")).toBe(firstRegion?.id);
    expect(firstIcon?.querySelector("svg")).not.toBeNull();
    expect(firstRegion?.getAttribute("role")).toBe("region");
    expect(firstRegion?.getAttribute("aria-labelledby")).toBe(firstTrigger?.id);
    expect(firstRegion?.getAttribute("aria-hidden")).toBe("false");
    expect(firstRegion?.hasAttribute("inert")).toBe(false);
    expect(firstContent).not.toBeNull();

    const secondTrigger = second.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    const secondRegion = second.shadowRoot?.querySelector<HTMLElement>('[part="region"]');
    expect(secondTrigger?.getAttribute("aria-expanded")).toBe("false");
    expect(secondRegion?.getAttribute("aria-hidden")).toBe("true");
    expect(secondRegion?.hasAttribute("inert")).toBe(true);

    // Custom heading slot overrides heading prop
    const customHeading = document.createElement("span");
    customHeading.slot = "heading";
    customHeading.textContent = "Custom Security Heading";
    second.append(customHeading);
    await second.updateComplete;
    const headingSlot = second.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="heading"]');
    expect(headingSlot?.assignedElements()).toContain(customHeading);
  });

  it("closes sibling open items in single-open mode (default) and emits bubbling composed gz-toggle", async () => {
    const { items } = await mountAccordion({ initialOpen: ["billing"] });

    const toggles: AccordionToggleDetail[] = [];
    document.body.addEventListener("gz-toggle", (event) => {
      const custom = event as CustomEvent<AccordionToggleDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      toggles.push(custom.detail);
    });

    items[1].shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    await Promise.all(items.map((item) => item.updateComplete));

    expect(items[0].open).toBe(false);
    expect(items[1].open).toBe(true);
    expect(items[2].open).toBe(false);
    expect(toggles).toEqual([{ value: "security", open: true }]);

    // Clicking open item closes it
    items[1].shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    await Promise.all(items.map((item) => item.updateComplete));

    expect(items[1].open).toBe(false);
    expect(toggles).toEqual([
      { value: "security", open: true },
      { value: "security", open: false },
    ]);
  });

  it("allows multiple open items when multiple=true and supports show(), hide(), and toggle()", async () => {
    const { accordion, items } = await mountAccordion({ multiple: true });
    expect(accordion.hasAttribute("multiple")).toBe(true);

    items[0].shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    items[2].shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    await Promise.all(items.map((item) => item.updateComplete));

    expect(items[0].open).toBe(true);
    expect(items[1].open).toBe(false);
    expect(items[2].open).toBe(true);

    // Programmatic methods
    items[1].show();
    await items[1].updateComplete;
    expect(items[1].open).toBe(true);

    items[0].hide();
    await items[0].updateComplete;
    expect(items[0].open).toBe(false);

    items[1].toggle();
    await items[1].updateComplete;
    expect(items[1].open).toBe(false);

    items[0].toggle();
    await items[0].updateComplete;
    expect(items[0].open).toBe(true);
    expect(items[2].open).toBe(true);

    // Switching multiple back to false collapses extra open items
    accordion.multiple = false;
    await accordion.updateComplete;
    await Promise.all(items.map((item) => item.updateComplete));
    expect(items.filter((item) => item.open)).toHaveLength(1);
    expect(items[0].open).toBe(true);
  });

  it("navigates headers with ArrowDown, ArrowUp, Home, End while skipping disabled items and ignoring panel inputs", async () => {
    const { items } = await mountAccordion({ initialOpen: ["billing"] });
    items[1].disabled = true;
    await items[1].updateComplete;

    const triggers = items.map(
      (item) => item.shadowRoot?.querySelector<HTMLButtonElement>("button") as HTMLButtonElement,
    );
    expect(triggers[1].disabled).toBe(true);

    const focusSpies = triggers.map((btn) => vi.spyOn(btn, "focus"));

    // ArrowDown from first skips disabled middle item -> third
    triggers[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    expect(focusSpies[2]).toHaveBeenCalledTimes(1);

    // ArrowDown from third wraps to first
    triggers[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    expect(focusSpies[0]).toHaveBeenCalledTimes(1);

    // ArrowUp from first wraps to third
    triggers[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }),
    );
    expect(focusSpies[2]).toHaveBeenCalledTimes(2);

    // Home jumps to first enabled header
    triggers[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
    );
    expect(focusSpies[0]).toHaveBeenCalledTimes(2);

    // End jumps to last enabled header
    triggers[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }),
    );
    expect(focusSpies[2]).toHaveBeenCalledTimes(3);

    // Keys pressed inside slotted panel content are not intercepted
    const input = document.createElement("input");
    items[0].append(input);
    const panelKeyEvent = new KeyboardEvent("keydown", {
      key: "Home",
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    input.dispatchEvent(panelKeyEvent);
    expect(panelKeyEvent.defaultPrevented).toBe(false);
    expect(focusSpies[0]).toHaveBeenCalledTimes(2);
  });

  it("ignores clicks and programmatic open on disabled items", async () => {
    const { items } = await mountAccordion();
    items[0].disabled = true;
    await items[0].updateComplete;

    const toggles = vi.fn();
    items[0].addEventListener("gz-toggle", toggles);

    items[0].shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    items[0].show();
    items[0].toggle();
    await items[0].updateComplete;

    expect(items[0].open).toBe(false);
    expect(toggles).not.toHaveBeenCalled();
  });

  it("uses grid-template-rows motion, chevron rotation, zero margin rules, no active scale, and emits no Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await mountAccordion();

    const accordionCss = combinedStyles("gz-accordion");
    const itemCss = combinedStyles("gz-accordion-item");

    expect(itemCss).toContain("grid-template-rows: 0fr");
    expect(itemCss).toContain("grid-template-rows: 1fr");
    expect(itemCss).toContain("rotate(180deg)");
    expect(itemCss).toContain("align-items: flex-start");
    expect(itemCss).toContain("height: 1lh");
    expect(itemCss).toContain("min-height: 1.4em");
    expect(itemCss).toContain("--gz-duration-base");
    expect(itemCss).toContain("--gz-ease-in-out");

    for (const cssText of [accordionCss, itemCss]) {
      expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
      expect(cssText).not.toMatch(/:active[^{]*\{[^}]*transform\s*:\s*scale/i);
      expect(cssText).toContain("prefers-reduced-motion");
    }

    expect(warnSpy).not.toHaveBeenCalled();
  });
});
