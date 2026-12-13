import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/button/gz-button.js";
import type { GzButton } from "../src/components/button/gz-button.js";
import "../src/components/copy-button/gz-copy-button.js";
import type {
  CopyErrorEventDetail,
  CopyEventDetail,
  GzCopyButton,
} from "../src/components/copy-button/gz-copy-button.js";
import "../src/components/segmented/gz-segmented.js";
import type {
  GzSegmented,
  GzSegmentedItem,
  SegmentedChangeDetail,
} from "../src/components/segmented/gz-segmented.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
}

describe("gz-button", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("registers as a form-associated element with delegatesFocus and reflects variant and size", async () => {
    const Ctor = customElements.get("gz-button") as unknown as typeof GzButton;
    expect(Ctor.formAssociated).toBe(true);
    expect(Ctor.shadowRootOptions.delegatesFocus).toBe(true);

    const el = document.createElement("gz-button") as GzButton;
    el.textContent = "Save";
    document.body.append(el);
    await el.updateComplete;

    expect(el.variant).toBe("primary");
    expect(el.size).toBe("md");
    expect(el.type).toBe("button");
    expect(el.getAttribute("variant")).toBe("primary");
    expect(el.getAttribute("size")).toBe("md");

    for (const variant of ["primary", "soft", "secondary", "ghost", "danger"] as const) {
      el.variant = variant;
      await el.updateComplete;
      expect(el.getAttribute("variant")).toBe(variant);
    }

    const cssText = combinedStyles("gz-button");
    expect(cssText).toMatch(
      /:host\(\[variant="soft"\]\)\s+\.button\s*\{[^}]*background-color\s*:\s*var\(--gz-accent-bg\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="soft"\]\)\s+\.button\s*\{[^}]*color\s*:\s*var\(--gz-accent-text\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="soft"\]\)\s+\.button\s*\{[^}]*border-color\s*:\s*var\(--gz-accent-border\)[^}]*\}/,
    );

    for (const size of ["sm", "md", "lg"] as const) {
      el.size = size;
      await el.updateComplete;
      expect(el.getAttribute("size")).toBe(size);
    }

    const prefixSlot = el.shadowRoot?.querySelector('slot[name="prefix"]');
    const defaultSlot = el.shadowRoot?.querySelector("slot:not([name])");
    const suffixSlot = el.shadowRoot?.querySelector('slot[name="suffix"]');
    expect(prefixSlot).not.toBeNull();
    expect(defaultSlot).not.toBeNull();
    expect(suffixSlot).not.toBeNull();
  });

  it("handles disabled and loading states, keeps loading focusable with preserved content, and ignores activation", async () => {
    const el = document.createElement("gz-button") as GzButton;
    el.textContent = "Submit";
    document.body.append(el);
    await el.updateComplete;

    const button = el.shadowRoot?.querySelector("button");
    expect(button).not.toBeNull();
    expect(button?.disabled).toBe(false);
    expect(button?.hasAttribute("aria-disabled")).toBe(false);
    expect(button?.hasAttribute("aria-busy")).toBe(false);

    const clicks = vi.fn();
    el.addEventListener("click", clicks);

    button?.click();
    expect(clicks).toHaveBeenCalledTimes(1);

    el.disabled = true;
    await el.updateComplete;
    expect(el.hasAttribute("disabled")).toBe(true);
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute("data-disabled")).toBe("true");
    button?.click();
    el.click();
    expect(clicks).toHaveBeenCalledTimes(1);

    el.disabled = false;
    await el.updateComplete;
    button?.focus();
    expect(el.shadowRoot?.activeElement).toBe(button);

    el.loading = true;
    await el.updateComplete;
    expect(el.hasAttribute("loading")).toBe(true);
    expect(button?.disabled).toBe(false);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    expect(button?.getAttribute("aria-busy")).toBe("true");
    expect(button?.getAttribute("data-loading")).toBe("true");
    expect(el.shadowRoot?.activeElement).toBe(button);
    expect(el.shadowRoot?.querySelector(".content")).not.toBeNull();
    expect(el.shadowRoot?.querySelector('.content slot[name="prefix"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('.content slot[name="suffix"]')).not.toBeNull();
    const spinner = el.shadowRoot?.querySelector(".spinner");
    expect(spinner?.getAttribute("aria-hidden")).toBe("true");
    expect(spinner?.querySelector("svg")).not.toBeNull();

    button?.click();
    el.click();
    const enterEvent = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    button?.dispatchEvent(enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);
    const spaceEvent = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    button?.dispatchEvent(spaceEvent);
    expect(spaceEvent.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);

    el.loading = false;
    await el.updateComplete;
    expect(button?.disabled).toBe(false);
    expect(button?.hasAttribute("aria-disabled")).toBe(false);
    expect(button?.hasAttribute("aria-busy")).toBe(false);
    expect(button?.hasAttribute("data-loading")).toBe(false);
    expect(el.shadowRoot?.querySelector(".spinner")).toBeNull();
  });

  it("keeps disabled button focusable when accessible-when-disabled is set while blocking click, keyboard, and form submit", async () => {
    const form = document.createElement("form");
    const el = document.createElement("gz-button") as GzButton;
    el.type = "submit";
    el.disabled = true;
    el.accessibleWhenDisabled = true;
    el.textContent = "Deploy";
    form.append(el);
    document.body.append(form);
    await el.updateComplete;

    const requestSubmitSpy = vi.fn();
    Object.defineProperty(form, "requestSubmit", {
      value: requestSubmitSpy,
      configurable: true,
    });

    const clicks = vi.fn();
    el.addEventListener("click", clicks);

    const button = el.shadowRoot?.querySelector("button");
    expect(el.hasAttribute("accessible-when-disabled")).toBe(true);
    expect(button?.disabled).toBe(false);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    expect(button?.getAttribute("data-disabled")).toBe("true");

    button?.focus();
    expect(el.shadowRoot?.activeElement).toBe(button);

    button?.click();
    el.click();
    const enterEvent = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    button?.dispatchEvent(enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);
    const spaceEvent = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    button?.dispatchEvent(spaceEvent);
    expect(spaceEvent.defaultPrevented).toBe(true);
    expect(clicks).not.toHaveBeenCalled();
    expect(requestSubmitSpy).not.toHaveBeenCalled();

    el.disabled = false;
    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(button?.disabled).toBe(false);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    button?.click();
    expect(requestSubmitSpy).not.toHaveBeenCalled();
  });

  it("invokes form.requestSubmit() on type='submit' and form.reset() on type='reset'", async () => {
    const form = document.createElement("form");
    const submitBtn = document.createElement("gz-button") as GzButton;
    submitBtn.type = "submit";
    submitBtn.textContent = "Create";

    const resetBtn = document.createElement("gz-button") as GzButton;
    resetBtn.type = "reset";
    resetBtn.textContent = "Reset";

    const plainBtn = document.createElement("gz-button") as GzButton;
    plainBtn.type = "button";
    plainBtn.textContent = "Plain";

    form.append(submitBtn, resetBtn, plainBtn);
    document.body.append(form);
    await Promise.all([submitBtn.updateComplete, resetBtn.updateComplete, plainBtn.updateComplete]);

    const requestSubmitSpy = vi.fn();
    Object.defineProperty(form, "requestSubmit", {
      value: requestSubmitSpy,
      configurable: true,
    });
    const resetSpy = vi.spyOn(form, "reset");

    plainBtn.shadowRoot?.querySelector("button")?.click();
    expect(requestSubmitSpy).not.toHaveBeenCalled();
    expect(resetSpy).not.toHaveBeenCalled();

    submitBtn.shadowRoot?.querySelector("button")?.click();
    expect(requestSubmitSpy).toHaveBeenCalledTimes(1);

    resetBtn.shadowRoot?.querySelector("button")?.click();
    expect(resetSpy).toHaveBeenCalledTimes(1);

    const cancelSubmit = (event: MouseEvent) => {
      event.preventDefault();
    };
    submitBtn.addEventListener("click", cancelSubmit);
    submitBtn.shadowRoot?.querySelector("button")?.click();
    submitBtn.click();
    expect(requestSubmitSpy).toHaveBeenCalledTimes(1);
    submitBtn.removeEventListener("click", cancelSubmit);

    resetBtn.addEventListener("click", cancelSubmit);
    resetBtn.shadowRoot?.querySelector("button")?.click();
    resetBtn.click();
    expect(resetSpy).toHaveBeenCalledTimes(1);
    resetBtn.removeEventListener("click", cancelSubmit);
  });

  it("respects formDisabledCallback without mutating the host disabled attribute", async () => {
    const form = document.createElement("form");
    const submitBtn = document.createElement("gz-button") as GzButton;
    submitBtn.type = "submit";
    submitBtn.textContent = "Send";
    form.append(submitBtn);
    document.body.append(form);
    await submitBtn.updateComplete;

    const requestSubmitSpy = vi.fn();
    Object.defineProperty(form, "requestSubmit", {
      value: requestSubmitSpy,
      configurable: true,
    });

    submitBtn.formDisabledCallback(true);
    await submitBtn.updateComplete;

    const innerButton = submitBtn.shadowRoot?.querySelector("button");
    expect(submitBtn.disabled).toBe(false);
    expect(submitBtn.hasAttribute("disabled")).toBe(false);
    expect(innerButton?.disabled).toBe(true);

    innerButton?.click();
    submitBtn.click();
    expect(requestSubmitSpy).not.toHaveBeenCalled();

    submitBtn.formDisabledCallback(false);
    await submitBtn.updateComplete;
    expect(innerButton?.disabled).toBe(false);

    innerButton?.click();
    expect(requestSubmitSpy).toHaveBeenCalledTimes(1);
  });

  it("morphs button width with ease-in-out keyframes on size changes and respects prefers-reduced-motion", async () => {
    const el = document.createElement("gz-button") as GzButton;
    el.textContent = "Save";
    document.body.append(el);
    await el.updateComplete;

    const button = el.shadowRoot?.querySelector<HTMLButtonElement>(".button");
    expect(button).not.toBeNull();

    const makeRect = (width: number): DOMRect =>
      ({
        left: 0,
        top: 0,
        right: width,
        bottom: 36,
        width,
        height: 36,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    const widthBySize: Record<string, number> = { sm: 64, md: 80, lg: 112 };
    vi.spyOn(button as HTMLButtonElement, "getBoundingClientRect").mockImplementation(() => {
      const size = el.getAttribute("size") ?? "md";
      return makeRect(widthBySize[size] ?? 80);
    });

    const cancelSpy = vi.fn();
    const animateSpy = vi.fn(() => ({ cancel: cancelSpy }) as unknown as Animation);
    Object.defineProperty(button, "animate", {
      value: animateSpy,
      configurable: true,
    });

    const originalMatchMedia = window.matchMedia;
    let reducedMotion = false;
    Object.defineProperty(window, "matchMedia", {
      value: vi.fn((query: string) => ({
        matches: reducedMotion && query === "(prefers-reduced-motion: reduce)",
        media: query,
      })),
      configurable: true,
    });

    try {
      el.size = "lg";
      await el.updateComplete;

      expect(animateSpy).toHaveBeenCalledTimes(1);
      expect(animateSpy).toHaveBeenLastCalledWith([{ width: "80px" }, { width: "112px" }], {
        duration: 240,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      });

      el.size = "sm";
      await el.updateComplete;

      expect(cancelSpy).toHaveBeenCalledTimes(1);
      expect(animateSpy).toHaveBeenCalledTimes(2);
      expect(animateSpy).toHaveBeenLastCalledWith([{ width: "112px" }, { width: "64px" }], {
        duration: 240,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      });

      el.loading = true;
      await el.updateComplete;
      expect(animateSpy).toHaveBeenCalledTimes(2);
      el.loading = false;
      await el.updateComplete;
      expect(animateSpy).toHaveBeenCalledTimes(2);

      reducedMotion = true;
      el.size = "md";
      await el.updateComplete;

      expect(cancelSpy).toHaveBeenCalledTimes(2);
      expect(animateSpy).toHaveBeenCalledTimes(2);
    } finally {
      Object.defineProperty(window, "matchMedia", {
        value: originalMatchMedia,
        configurable: true,
      });
    }
  });

  it("renders an anchor with safe rel when href is set and forwards label and pressed", async () => {
    const el = document.createElement("gz-button") as GzButton;
    el.href = "#/components";
    el.target = "_blank";
    el.label = "Open components";
    el.textContent = "Browse";
    document.body.append(el);
    await el.updateComplete;

    const anchor = el.shadowRoot?.querySelector<HTMLAnchorElement>("a.button");
    expect(anchor).not.toBeNull();
    expect(el.shadowRoot?.querySelector("button.button")).toBeNull();
    expect(anchor?.getAttribute("href")).toBe("#/components");
    expect(anchor?.getAttribute("target")).toBe("_blank");
    expect(anchor?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(anchor?.getAttribute("aria-label")).toBe("Open components");

    el.disabled = true;
    await el.updateComplete;
    expect(anchor?.hasAttribute("href")).toBe(false);
    expect(anchor?.getAttribute("role")).toBe("link");
    expect(anchor?.getAttribute("aria-disabled")).toBe("true");
    expect(anchor?.getAttribute("tabindex")).toBe("-1");

    const toggle = document.createElement("gz-button") as GzButton;
    toggle.pressed = true;
    toggle.label = "Bold";
    toggle.textContent = "B";
    document.body.append(toggle);
    await toggle.updateComplete;

    const innerButton = toggle.shadowRoot?.querySelector<HTMLButtonElement>("button.button");
    expect(innerButton?.getAttribute("aria-pressed")).toBe("true");
    expect(innerButton?.getAttribute("aria-label")).toBe("Bold");

    toggle.pressed = false;
    await toggle.updateComplete;
    expect(innerButton?.getAttribute("aria-pressed")).toBe("false");
  });

  it("contains zero margin rules in component styles", () => {
    expect(combinedStyles("gz-button")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
  });
});

describe("gz-copy-button", () => {
  const writeTextMock = vi.fn<(text: string) => Promise<void>>();

  beforeEach(() => {
    document.body.innerHTML = "";
    writeTextMock.mockReset();
    writeTextMock.mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("copies value to clipboard, morphs to copiedLabel, emits gz-copy, and reverts after timeout", async () => {
    vi.useFakeTimers();

    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "npm install @cakeworkco/glaze";
    el.timeout = 1200;
    document.body.append(el);
    await el.updateComplete;

    const button = el.shadowRoot?.querySelector("button");
    const liveLabel = el.shadowRoot?.querySelector('[aria-live="polite"]');
    expect(button).not.toBeNull();
    expect(liveLabel?.textContent?.trim()).toBe("Copy");
    expect(button?.dataset.copied).toBe("false");

    const received: CopyEventDetail[] = [];
    document.body.addEventListener("gz-copy", (event) => {
      const custom = event as CustomEvent<CopyEventDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      received.push(custom.detail);
    });

    button?.click();
    await Promise.resolve();
    await el.updateComplete;

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock).toHaveBeenCalledWith("npm install @cakeworkco/glaze");
    expect(liveLabel?.textContent?.trim()).toBe("Copied");
    expect(button?.dataset.copied).toBe("true");
    expect(received).toEqual([{ value: "npm install @cakeworkco/glaze" }]);

    vi.advanceTimersByTime(1199);
    await el.updateComplete;
    expect(liveLabel?.textContent?.trim()).toBe("Copied");

    vi.advanceTimersByTime(1);
    await el.updateComplete;
    expect(liveLabel?.textContent?.trim()).toBe("Copy");
    expect(button?.dataset.copied).toBe("false");
  });

  it("reports the exact value copied in gz-copy even if value changes while writeText is pending", async () => {
    let resolveWrite: (() => void) | undefined;
    writeTextMock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveWrite = resolve;
        }),
    );

    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "initial-value";
    document.body.append(el);
    await el.updateComplete;

    const received: CopyEventDetail[] = [];
    el.addEventListener("gz-copy", (event) => {
      received.push((event as CustomEvent<CopyEventDetail>).detail);
    });

    el.shadowRoot?.querySelector("button")?.click();
    el.value = "mutated-value";
    resolveWrite?.();
    await Promise.resolve();
    await Promise.resolve();
    await el.updateComplete;

    expect(writeTextMock).toHaveBeenCalledWith("initial-value");
    expect(received).toEqual([{ value: "initial-value" }]);
  });

  it("emits gz-copy-error when navigator.clipboard.writeText rejects", async () => {
    const error = new Error("Clipboard permission denied");
    writeTextMock.mockRejectedValueOnce(error);

    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "secret-token";
    document.body.append(el);
    await el.updateComplete;

    const errors: CopyErrorEventDetail[] = [];
    document.body.addEventListener("gz-copy-error", (event) => {
      const custom = event as CustomEvent<CopyErrorEventDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      errors.push(custom.detail);
    });

    el.shadowRoot?.querySelector("button")?.click();
    await Promise.resolve();
    await Promise.resolve();
    await el.updateComplete;

    expect(errors).toHaveLength(1);
    expect(errors[0].error).toBe(error);
    expect(el.shadowRoot?.querySelector("button")?.dataset.copied).toBe("false");
    expect(el.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe("Copy");
  });

  it("clears the pending timeout cleanly when disconnected before timeout expires", async () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "abc123";
    el.timeout = 2000;
    document.body.append(el);
    await el.updateComplete;

    el.shadowRoot?.querySelector("button")?.click();
    await Promise.resolve();
    await el.updateComplete;

    expect(vi.getTimerCount()).toBe(1);
    expect(el.shadowRoot?.querySelector("button")?.dataset.copied).toBe("true");

    el.remove();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(3000);
    await el.updateComplete;
  });

  it("smoothly animates button width when copied state toggles and cancels on disconnect", async () => {
    vi.useFakeTimers();

    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "npm install @cakeworkco/glaze";
    el.timeout = 1000;
    document.body.append(el);
    await el.updateComplete;

    const button = el.shadowRoot?.querySelector<HTMLButtonElement>(".button");
    expect(button).not.toBeNull();

    const makeRect = (width: number): DOMRect =>
      ({
        left: 0,
        top: 0,
        right: width,
        bottom: 30,
        width,
        height: 30,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    vi.spyOn(button as HTMLButtonElement, "getBoundingClientRect").mockImplementation(() =>
      makeRect(button?.dataset.copied === "true" ? 96 : 72),
    );

    const cancelSpy = vi.fn();
    const animateSpy = vi.fn(() => ({ cancel: cancelSpy }) as unknown as Animation);
    Object.defineProperty(button, "animate", {
      value: animateSpy,
      configurable: true,
    });

    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
      })),
      configurable: true,
    });

    try {
      button?.click();
      await Promise.resolve();
      await el.updateComplete;

      expect(animateSpy).toHaveBeenCalledTimes(1);
      expect(animateSpy).toHaveBeenLastCalledWith([{ width: "72px" }, { width: "96px" }], {
        duration: 240,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      });

      vi.advanceTimersByTime(1000);
      await el.updateComplete;

      expect(cancelSpy).toHaveBeenCalledTimes(1);
      expect(animateSpy).toHaveBeenCalledTimes(2);
      expect(animateSpy).toHaveBeenLastCalledWith([{ width: "96px" }, { width: "72px" }], {
        duration: 240,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      });

      el.remove();
      expect(cancelSpy).toHaveBeenCalledTimes(2);
    } finally {
      Object.defineProperty(window, "matchMedia", {
        value: originalMatchMedia,
        configurable: true,
      });
    }
  });

  it("ignores clicks when disabled and contains zero margin rules", async () => {
    const el = document.createElement("gz-copy-button") as GzCopyButton;
    el.value = "ignored";
    el.disabled = true;
    document.body.append(el);
    await el.updateComplete;

    el.shadowRoot?.querySelector("button")?.click();
    await Promise.resolve();
    expect(writeTextMock).not.toHaveBeenCalled();
    expect(el.shadowRoot?.querySelector(".icon-check .check-path")).not.toBeNull();
    const cssText = combinedStyles("gz-copy-button");
    expect(cssText).toContain("stroke-dashoffset");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
  });
});

describe("gz-segmented", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mountSegmented(initialValue = "day"): Promise<{
    segmented: GzSegmented;
    items: GzSegmentedItem[];
  }> {
    const segmented = document.createElement("gz-segmented") as GzSegmented;
    segmented.value = initialValue;
    segmented.label = "Timeframe";

    const day = document.createElement("gz-segmented-item") as GzSegmentedItem;
    day.value = "day";
    day.textContent = "Day";

    const week = document.createElement("gz-segmented-item") as GzSegmentedItem;
    week.value = "week";
    week.textContent = "Week";

    const month = document.createElement("gz-segmented-item") as GzSegmentedItem;
    month.value = "month";
    month.textContent = "Month";

    segmented.append(day, week, month);
    document.body.append(segmented);
    await segmented.updateComplete;
    await Promise.all([day.updateComplete, week.updateComplete, month.updateComplete]);
    return { segmented, items: [day, week, month] };
  }

  it("renders a radiogroup and syncs aria-checked, selected, and roving tabindex", async () => {
    const { segmented, items } = await mountSegmented("week");

    const group = segmented.shadowRoot?.querySelector('[role="radiogroup"]');
    expect(group?.getAttribute("aria-label")).toBe("Timeframe");

    expect(items[0].getAttribute("role")).toBe("radio");
    expect(items[0].getAttribute("aria-checked")).toBe("false");
    expect(items[0].getAttribute("tabindex")).toBe("-1");
    expect(items[0].selected).toBe(false);

    expect(items[1].getAttribute("aria-checked")).toBe("true");
    expect(items[1].getAttribute("tabindex")).toBe("0");
    expect(items[1].selected).toBe(true);

    expect(items[2].getAttribute("aria-checked")).toBe("false");
    expect(items[2].getAttribute("tabindex")).toBe("-1");
    expect(items[2].selected).toBe(false);

    segmented.value = "month";
    await segmented.updateComplete;
    expect(items[1].getAttribute("aria-checked")).toBe("false");
    expect(items[1].getAttribute("tabindex")).toBe("-1");
    expect(items[2].getAttribute("aria-checked")).toBe("true");
    expect(items[2].getAttribute("tabindex")).toBe("0");
  });

  it("selects clicked item and emits gz-change with { value }", async () => {
    const { segmented, items } = await mountSegmented("day");

    const changes: SegmentedChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<SegmentedChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    items[2].click();
    await segmented.updateComplete;

    expect(segmented.value).toBe("month");
    expect(items[2].getAttribute("aria-checked")).toBe("true");
    expect(items[2].getAttribute("tabindex")).toBe("0");
    expect(items[0].getAttribute("aria-checked")).toBe("false");
    expect(items[0].getAttribute("tabindex")).toBe("-1");
    expect(changes).toEqual([{ value: "month" }]);

    items[2].click();
    await segmented.updateComplete;
    expect(changes).toHaveLength(1);
  });

  it("navigates with ArrowRight, ArrowLeft, Home, End, and Space/Enter while skipping disabled items", async () => {
    const { segmented, items } = await mountSegmented("day");
    items[1].disabled = true;
    await items[1].updateComplete;
    await segmented.updateComplete;

    const changes: SegmentedChangeDetail[] = [];
    segmented.addEventListener("gz-change", (event) => {
      changes.push((event as CustomEvent<SegmentedChangeDetail>).detail);
    });

    items[1].click();
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes).toHaveLength(0);

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(items[2].getAttribute("aria-checked")).toBe("true");
    expect(items[2].getAttribute("tabindex")).toBe("0");
    expect(changes.at(-1)).toEqual({ value: "month" });

    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes.at(-1)).toEqual({ value: "day" });

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes.at(-1)).toEqual({ value: "month" });

    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes.at(-1)).toEqual({ value: "day" });

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes.at(-1)).toEqual({ value: "month" });

    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes.at(-1)).toEqual({ value: "day" });

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes.at(-1)).toEqual({ value: "month" });

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes.at(-1)).toEqual({ value: "day" });

    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes.at(-1)).toEqual({ value: "month" });

    // Modifier-key shortcuts are ignored
    const countBeforeModifier = changes.length;
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
        cancelable: true,
        ...modifier,
      });
      items[2].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes).toHaveLength(countBeforeModifier);

    segmented.disabled = true;
    await segmented.updateComplete;
    expect(items.every((item) => item.getAttribute("tabindex") === "-1")).toBe(true);
    expect(items.every((item) => item.getAttribute("aria-disabled") === "true")).toBe(true);
    const countBeforeDisabled = changes.length;
    items[0].click();
    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("month");
    expect(changes).toHaveLength(countBeforeDisabled);
  });

  it("positions the sliding indicator directly from measured geometry without scheduling extra updates or warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { segmented, items } = await mountSegmented("day");

    const group = segmented.shadowRoot?.querySelector<HTMLDivElement>(".group");
    const indicator = segmented.shadowRoot?.querySelector<HTMLDivElement>(".indicator");
    expect(group).not.toBeNull();
    expect(indicator).not.toBeNull();

    const makeRect = (left: number, width: number): DOMRect =>
      ({
        left,
        width,
        right: left + width,
        top: 0,
        bottom: 36,
        height: 36,
        x: left,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    vi.spyOn(group as HTMLDivElement, "getBoundingClientRect").mockReturnValue(makeRect(10, 300));
    vi.spyOn(items[0], "getBoundingClientRect").mockReturnValue(makeRect(14, 80));
    vi.spyOn(items[1], "getBoundingClientRect").mockReturnValue(makeRect(98, 90));
    vi.spyOn(items[2], "getBoundingClientRect").mockReturnValue(makeRect(192, 100));

    let renderCount = 0;
    const origRender = Object.getPrototypeOf(segmented).render as () => unknown;
    vi.spyOn(segmented as unknown as { render: () => unknown }, "render").mockImplementation(
      function (this: GzSegmented) {
        renderCount += 1;
        return origRender.call(this);
      },
    );

    segmented.value = "week";
    await segmented.updateComplete;

    expect(group?.dataset.hasIndicator).toBe("true");
    expect(group?.dataset.animate).toBe("false");
    expect(indicator?.style.transform).toBe("translateX(88px)");
    expect(indicator?.style.width).toBe("90px");
    expect(segmented.isUpdatePending).toBe(false);
    expect(renderCount).toBe(1);
    expect(warnSpy).not.toHaveBeenCalled();

    segmented.value = "month";
    await segmented.updateComplete;

    expect(group?.dataset.hasIndicator).toBe("true");
    expect(group?.dataset.animate).toBe("true");
    expect(indicator?.style.transform).toBe("translateX(182px)");
    expect(indicator?.style.width).toBe("100px");
    expect(segmented.isUpdatePending).toBe(false);
    expect(renderCount).toBe(2);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("supports accessible-when-disabled items in arrow/Home/End navigation without selecting them and scrolls focused items into view", async () => {
    const { segmented, items } = await mountSegmented("day");
    items[1].disabled = true;
    items[1].accessibleWhenDisabled = true;
    await items[1].updateComplete;
    await segmented.updateComplete;

    expect(items[1].hasAttribute("accessible-when-disabled")).toBe(true);
    expect(items[1].getAttribute("aria-disabled")).toBe("true");

    const focusSpies = items.map((item) => vi.spyOn(item, "focus"));
    const scrollSpies = items.map((item) => {
      const spy = vi.fn();
      Object.defineProperty(item, "scrollIntoView", {
        value: spy,
        configurable: true,
      });
      return spy;
    });

    const changes: SegmentedChangeDetail[] = [];
    segmented.addEventListener("gz-change", (event) => {
      changes.push((event as CustomEvent<SegmentedChangeDetail>).detail);
    });

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await segmented.updateComplete;

    expect(focusSpies[1]).toHaveBeenCalledTimes(1);
    expect(items[1].getAttribute("tabindex")).toBe("0");
    expect(items[0].getAttribute("tabindex")).toBe("-1");
    expect(segmented.value).toBe("day");
    expect(items[0].getAttribute("aria-checked")).toBe("true");
    expect(items[1].getAttribute("aria-checked")).toBe("false");
    expect(changes).toHaveLength(0);
    expect(scrollSpies[1]).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });

    items[1].click();
    items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    items[1].dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await segmented.updateComplete;
    expect(segmented.value).toBe("day");
    expect(changes).toHaveLength(0);

    items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await segmented.updateComplete;
    expect(focusSpies[2]).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(items[2]);
    expect(segmented.value).toBe("month");
    expect(changes).toEqual([{ value: "month" }]);
    expect(scrollSpies[2]).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });

    items[0].disabled = true;
    items[0].accessibleWhenDisabled = true;
    await items[0].updateComplete;
    await segmented.updateComplete;

    items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await segmented.updateComplete;
    expect(focusSpies[0]).toHaveBeenCalledTimes(1);
    expect(items[0].getAttribute("tabindex")).toBe("0");
    expect(segmented.value).toBe("month");
    expect(changes).toHaveLength(1);
    expect(scrollSpies[0]).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
  });

  it("contains zero margin rules, computes concentric inner radius, and keeps :host(:focus-visible) after :host([selected])", () => {
    const segmentedCss = combinedStyles("gz-segmented");
    const itemCss = combinedStyles("gz-segmented-item");
    expect(segmentedCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(itemCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(segmentedCss).toContain("--gz-segmented-inner-radius");
    expect(segmentedCss).toContain(
      "var(--gz-segmented-radius) - var(--gz-segmented-padding) - var(--gz-segmented-border)",
    );
    expect(itemCss).toContain(
      "border-radius: var(--gz-segmented-inner-radius, var(--gz-radius-sm))",
    );
    expect(itemCss.indexOf(":host(:focus-visible)")).toBeGreaterThan(
      itemCss.indexOf(":host([selected])"),
    );
  });
});
