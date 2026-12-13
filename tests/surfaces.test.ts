import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/badge/gz-badge.js";
import type { GzBadge } from "../src/components/badge/gz-badge.js";
import "../src/components/banner/gz-banner.js";
import type { GzBanner } from "../src/components/banner/gz-banner.js";
import "../src/components/card/gz-card.js";
import type { GzCard } from "../src/components/card/gz-card.js";
import "../src/components/table/gz-table.js";
import { type GzTable, tableLightStyles } from "../src/components/table/gz-table.js";
import "../src/components/tabs/gz-tabs.js";
import type {
  GzTab,
  GzTabPanel,
  GzTabs,
  TabsChangeDetail,
} from "../src/components/tabs/gz-tabs.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
}

describe("gz-card", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reflects variant and padding with expected defaults", async () => {
    const el = document.createElement("gz-card") as GzCard;
    el.textContent = "Body content";
    document.body.append(el);
    await el.updateComplete;

    expect(el.variant).toBe("default");
    expect(el.padding).toBe("md");
    expect(el.getAttribute("variant")).toBe("default");
    expect(el.getAttribute("padding")).toBe("md");

    for (const variant of ["default", "subtle", "elevated", "tinted"] as const) {
      el.variant = variant;
      await el.updateComplete;
      expect(el.getAttribute("variant")).toBe(variant);
    }

    for (const padding of ["none", "sm", "md", "lg"] as const) {
      el.padding = padding;
      await el.updateComplete;
      expect(el.getAttribute("padding")).toBe(padding);
    }
  });

  it("toggles header and footer wrapper visibility when slots are assigned vs empty without Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-card") as GzCard;
    el.textContent = "Card body";
    document.body.append(el);
    await el.updateComplete;

    const header = el.shadowRoot?.querySelector<HTMLElement>(".header");
    const footer = el.shadowRoot?.querySelector<HTMLElement>(".footer");
    expect(header).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(header?.hidden).toBe(true);
    expect(footer?.hidden).toBe(true);

    const headerContent = document.createElement("span");
    headerContent.slot = "header";
    headerContent.textContent = "Title";
    el.append(headerContent);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="header"]')
      ?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(header?.hidden).toBe(false);
    expect(footer?.hidden).toBe(true);

    const footerContent = document.createElement("div");
    footerContent.slot = "footer";
    footerContent.textContent = "Actions";
    el.append(footerContent);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="footer"]')
      ?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(header?.hidden).toBe(false);
    expect(footer?.hidden).toBe(false);

    headerContent.remove();
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="header"]')
      ?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(header?.hidden).toBe(true);
    expect(footer?.hidden).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("contains zero margin rules and uses single elevation declarations", () => {
    const cssText = combinedStyles("gz-card");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain("--gz-shadow-sm");
    expect(cssText).toContain("--gz-shadow-md");
    expect(cssText).toContain("--gz-border-subtle");
    expect(cssText).toContain("forced-colors: active");
  });

  it('reflects variant="tinted" and styles .card, .header, and .footer with accent surface tokens', async () => {
    const el = document.createElement("gz-card") as GzCard;
    el.variant = "tinted";
    el.textContent = "Tinted body";
    document.body.append(el);
    await el.updateComplete;

    expect(el.getAttribute("variant")).toBe("tinted");

    const cssText = combinedStyles("gz-card");
    expect(cssText).toMatch(
      /:host\(\[variant="tinted"\]\)\s+\.card\s*\{[^}]*background-color\s*:\s*var\(--gz-accent-bg\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="tinted"\]\)\s+\.card\s*\{[^}]*border\s*:\s*1px\s+solid\s+var\(--gz-accent-border\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="tinted"\]\)\s+\.header\s*\{[^}]*border-bottom-color\s*:\s*var\(--gz-accent-border\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="tinted"\]\)\s+\.footer\s*\{[^}]*border-top-color\s*:\s*var\(--gz-accent-border\)[^}]*\}/,
    );
  });
});

describe("gz-badge", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("reflects variant and renders .dot only when dot is true", async () => {
    const el = document.createElement("gz-badge") as GzBadge;
    el.textContent = "Active";
    document.body.append(el);
    await el.updateComplete;

    expect(el.variant).toBe("neutral");
    expect(el.dot).toBe(false);
    expect(el.getAttribute("variant")).toBe("neutral");
    expect(el.hasAttribute("dot")).toBe(false);
    expect(el.shadowRoot?.querySelector(".dot")).toBeNull();

    for (const variant of ["neutral", "accent", "success", "warning", "danger"] as const) {
      el.variant = variant;
      await el.updateComplete;
      expect(el.getAttribute("variant")).toBe(variant);
    }

    el.dot = true;
    await el.updateComplete;
    expect(el.hasAttribute("dot")).toBe(true);
    const dotEl = el.shadowRoot?.querySelector(".dot");
    expect(dotEl).not.toBeNull();
    expect(dotEl?.getAttribute("aria-hidden")).toBe("true");

    el.dot = false;
    await el.updateComplete;
    expect(el.hasAttribute("dot")).toBe(false);
    expect(el.shadowRoot?.querySelector(".dot")).toBeNull();
  });

  it("contains zero margin rules and uses pill radius token", () => {
    const cssText = combinedStyles("gz-badge");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain("--gz-radius-full");
  });

  it('reflects variant="accent" and styles .badge with accent surface tokens', async () => {
    const el = document.createElement("gz-badge") as GzBadge;
    el.variant = "accent";
    el.textContent = "Beta";
    document.body.append(el);
    await el.updateComplete;

    expect(el.getAttribute("variant")).toBe("accent");

    const cssText = combinedStyles("gz-badge");
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.badge\s*\{[^}]*background-color\s*:\s*var\(--gz-accent-bg\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.badge\s*\{[^}]*color\s*:\s*var\(--gz-accent-text\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.badge\s*\{[^}]*border-color\s*:\s*var\(--gz-accent-border\)[^}]*\}/,
    );
  });
});

describe("gz-banner", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("sets role='status' for neutral/success and role='alert' for warning/danger, and renders heading and leading icon", async () => {
    const el = document.createElement("gz-banner") as GzBanner;
    el.heading = "Maintenance window";
    el.textContent = "Scheduled at 02:00 UTC.";
    document.body.append(el);
    await el.updateComplete;

    expect(el.variant).toBe("neutral");
    expect(el.getAttribute("variant")).toBe("neutral");

    const checkVariantRole = async (
      variant: "neutral" | "accent" | "success" | "warning" | "danger",
      expectedRole: "status" | "alert",
    ) => {
      el.variant = variant;
      await el.updateComplete;
      const banner = el.shadowRoot?.querySelector(".banner");
      expect(banner?.getAttribute("role")).toBe(expectedRole);
      expect(el.shadowRoot?.querySelector(".icon svg")).not.toBeNull();
    };

    await checkVariantRole("neutral", "status");
    await checkVariantRole("accent", "status");
    await checkVariantRole("success", "status");
    await checkVariantRole("warning", "alert");
    await checkVariantRole("danger", "alert");

    expect(el.shadowRoot?.querySelector(".heading")?.textContent?.trim()).toBe(
      "Maintenance window",
    );
  });

  it("hides and dispatches gz-dismiss when dismiss button is clicked", async () => {
    const el = document.createElement("gz-banner") as GzBanner;
    el.variant = "warning";
    el.textContent = "Disk usage above 85%.";
    document.body.append(el);
    await el.updateComplete;

    expect(el.shadowRoot?.querySelector(".dismiss")).toBeNull();

    el.dismissible = true;
    await el.updateComplete;
    const dismissBtn = el.shadowRoot?.querySelector<HTMLButtonElement>(".dismiss");
    expect(dismissBtn).not.toBeNull();

    let dismissCount = 0;
    document.body.addEventListener("gz-dismiss", (event) => {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      dismissCount += 1;
    });

    dismissBtn?.click();
    await el.updateComplete;

    expect(el.dismissed).toBe(true);
    expect(el.hasAttribute("dismissed")).toBe(true);
    expect(el.shadowRoot?.querySelector(".banner")).toBeNull();
    expect(dismissCount).toBe(1);
  });

  it("uses full hairline border without any one-sided accent bar, aligns icons with 1lh, and contains zero margin rules", () => {
    const cssText = combinedStyles("gz-banner");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain("height: 1lh");
    expect(cssText).toMatch(/\bborder\s*:\s*1px\s+solid\b/i);
    expect(cssText).not.toMatch(
      /\bborder-(?:left|right|inline-start|inline-end)(?:-[a-z-]+)?\s*:/i,
    );
  });

  it('reflects variant="accent", uses role="status", and styles .banner with accent surface tokens', async () => {
    const el = document.createElement("gz-banner") as GzBanner;
    el.variant = "accent";
    el.heading = "New workspace theme";
    el.textContent = "Surface tinting is enabled.";
    document.body.append(el);
    await el.updateComplete;

    expect(el.getAttribute("variant")).toBe("accent");
    expect(el.shadowRoot?.querySelector(".banner")?.getAttribute("role")).toBe("status");
    expect(el.shadowRoot?.querySelector(".icon svg")).not.toBeNull();

    const cssText = combinedStyles("gz-banner");
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.banner\s*\{[^}]*background-color\s*:\s*var\(--gz-accent-bg\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.banner\s*\{[^}]*border-color\s*:\s*var\(--gz-accent-border\)[^}]*\}/,
    );
    expect(cssText).toMatch(
      /:host\(\[variant="accent"\]\)\s+\.banner\s*\{[^}]*--gz-banner-icon-color\s*:\s*var\(--gz-accent-text\)[^}]*\}/,
    );
  });
});

describe("gz-tabs", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mountTabs(options?: {
    initialValue?: string;
    disableFirst?: boolean;
    disableSecond?: boolean;
  }): Promise<{
    tabs: GzTabs;
    tabEls: GzTab[];
    panelEls: GzTabPanel[];
  }> {
    const tabs = document.createElement("gz-tabs") as GzTabs;
    tabs.label = "Project sections";
    if (options?.initialValue !== undefined) {
      tabs.value = options.initialValue;
    }

    const tabA = document.createElement("gz-tab") as GzTab;
    tabA.value = "overview";
    tabA.textContent = "Overview";
    if (options?.disableFirst) {
      tabA.disabled = true;
    }

    const tabB = document.createElement("gz-tab") as GzTab;
    tabB.value = "settings";
    tabB.textContent = "Settings";
    if (options?.disableSecond) {
      tabB.disabled = true;
    }

    const tabC = document.createElement("gz-tab") as GzTab;
    tabC.value = "billing";
    tabC.textContent = "Billing";

    const panelA = document.createElement("gz-tab-panel") as GzTabPanel;
    panelA.value = "overview";
    panelA.textContent = "Overview panel";

    const panelB = document.createElement("gz-tab-panel") as GzTabPanel;
    panelB.value = "settings";
    panelB.textContent = "Settings panel";

    const panelC = document.createElement("gz-tab-panel") as GzTabPanel;
    panelC.value = "billing";
    panelC.textContent = "Billing panel";

    tabs.append(tabA, tabB, tabC, panelA, panelB, panelC);
    document.body.append(tabs);
    await tabs.updateComplete;
    await Promise.all([
      tabA.updateComplete,
      tabB.updateComplete,
      tabC.updateComplete,
      panelA.updateComplete,
      panelB.updateComplete,
      panelC.updateComplete,
    ]);
    return {
      tabs,
      tabEls: [tabA, tabB, tabC],
      panelEls: [panelA, panelB, panelC],
    };
  }

  it("links tabs and panels via ARIA attributes and activates the first non-disabled tab when no value is given", async () => {
    const { tabs, tabEls, panelEls } = await mountTabs({ disableFirst: true });

    const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
    expect(tablist?.getAttribute("aria-label")).toBe("Project sections");

    expect(tabs.value).toBe("settings");

    expect(tabEls[0].getAttribute("role")).toBe("tab");
    expect(tabEls[0].getAttribute("aria-selected")).toBe("false");
    expect(tabEls[0].getAttribute("aria-disabled")).toBe("true");
    expect(tabEls[0].getAttribute("tabindex")).toBe("-1");
    expect(tabEls[0].selected).toBe(false);

    expect(tabEls[1].getAttribute("role")).toBe("tab");
    expect(tabEls[1].getAttribute("aria-selected")).toBe("true");
    expect(tabEls[1].getAttribute("tabindex")).toBe("0");
    expect(tabEls[1].selected).toBe(true);

    expect(tabEls[2].getAttribute("aria-selected")).toBe("false");
    expect(tabEls[2].getAttribute("tabindex")).toBe("-1");

    for (let i = 0; i < 3; i += 1) {
      expect(tabEls[i].id).toBeTruthy();
      expect(panelEls[i].id).toBeTruthy();
      expect(tabEls[i].getAttribute("aria-controls")).toBe(panelEls[i].id);
      expect(panelEls[i].getAttribute("role")).toBe("tabpanel");
      expect(panelEls[i].getAttribute("aria-labelledby")).toBe(tabEls[i].id);
    }

    expect(panelEls[0].hidden).toBe(true);
    expect(panelEls[0].active).toBe(false);
    expect(panelEls[0].hasAttribute("tabindex")).toBe(false);
    expect(panelEls[1].hidden).toBe(false);
    expect(panelEls[1].active).toBe(true);
    expect(panelEls[1].getAttribute("tabindex")).toBe("0");
    expect(panelEls[2].hidden).toBe(true);
    expect(panelEls[2].active).toBe(false);
    expect(panelEls[2].hasAttribute("tabindex")).toBe(false);
  });

  it("switches active panel on click and keyboard navigation while skipping disabled tabs and emitting gz-change", async () => {
    const { tabs, tabEls, panelEls } = await mountTabs({
      initialValue: "overview",
      disableSecond: true,
    });

    const changes: TabsChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<TabsChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    // Clicking disabled tab is ignored
    tabEls[1].click();
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes).toHaveLength(0);

    // Clicking enabled tab switches panel and emits gz-change
    tabEls[2].click();
    await tabs.updateComplete;
    expect(tabs.value).toBe("billing");
    expect(panelEls[2].hidden).toBe(false);
    expect(panelEls[0].hidden).toBe(true);
    expect(changes).toEqual([{ value: "billing" }]);

    // Clicking already active tab does not re-emit
    tabEls[2].click();
    await tabs.updateComplete;
    expect(changes).toHaveLength(1);

    // ArrowRight wraps to first enabled tab (overview)
    tabEls[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(tabEls[0].getAttribute("tabindex")).toBe("0");
    expect(panelEls[0].hidden).toBe(false);
    expect(changes.at(-1)).toEqual({ value: "overview" });

    // ArrowRight skips disabled tab (settings) -> billing
    tabEls[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("billing");
    expect(changes.at(-1)).toEqual({ value: "billing" });

    // ArrowLeft skips disabled tab -> overview
    tabEls[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes.at(-1)).toEqual({ value: "overview" });

    // End moves to last enabled tab -> billing
    tabEls[0].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("billing");
    expect(changes.at(-1)).toEqual({ value: "billing" });

    // Home moves to first enabled tab -> overview
    tabEls[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes.at(-1)).toEqual({ value: "overview" });

    // Enter / Space on a tab activates it
    tabEls[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("billing");
    expect(changes.at(-1)).toEqual({ value: "billing" });

    tabEls[0].dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes.at(-1)).toEqual({ value: "overview" });

    // Keyboard events with modifier keys are ignored
    const countBeforeModifier = changes.length;
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
        ...modifier,
      });
      tabEls[0].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes).toHaveLength(countBeforeModifier);

    // Keyboard events inside a tab panel do not switch tabs
    const countBeforePanelKey = changes.length;
    panelEls[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(changes).toHaveLength(countBeforePanelKey);
  });

  it("positions the underline indicator directly on DOM without scheduling extra updates or Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { tabs, tabEls } = await mountTabs({ initialValue: "overview" });

    const tablist = tabs.shadowRoot?.querySelector<HTMLDivElement>(".tablist");
    const indicator = tabs.shadowRoot?.querySelector<HTMLDivElement>(".indicator");
    expect(tablist).not.toBeNull();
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

    vi.spyOn(tablist as HTMLDivElement, "getBoundingClientRect").mockReturnValue(makeRect(20, 400));
    vi.spyOn(tabEls[0], "getBoundingClientRect").mockReturnValue(makeRect(20, 90));
    vi.spyOn(tabEls[1], "getBoundingClientRect").mockReturnValue(makeRect(126, 84));
    vi.spyOn(tabEls[2], "getBoundingClientRect").mockReturnValue(makeRect(226, 72));

    let renderCount = 0;
    const origRender = Object.getPrototypeOf(tabs).render as () => unknown;
    vi.spyOn(tabs as unknown as { render: () => unknown }, "render").mockImplementation(function (
      this: GzTabs,
    ) {
      renderCount += 1;
      return origRender.call(this);
    });

    tabs.value = "settings";
    await tabs.updateComplete;

    expect(tablist?.dataset.hasIndicator).toBe("true");
    expect(indicator?.style.transform).toBe("translateX(106px)");
    expect(indicator?.style.width).toBe("84px");
    expect(tabs.isUpdatePending).toBe(false);
    expect(renderCount).toBe(1);
    expect(warnSpy).not.toHaveBeenCalled();

    tabs.value = "billing";
    await tabs.updateComplete;

    expect(tablist?.dataset.hasIndicator).toBe("true");
    expect(indicator?.style.transform).toBe("translateX(206px)");
    expect(indicator?.style.width).toBe("72px");
    expect(tabs.isUpdatePending).toBe(false);
    expect(renderCount).toBe(2);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("switches tab panel content instantaneously without animating panels while sliding only the tab indicator", async () => {
    const { tabs, tabEls, panelEls } = await mountTabs({ initialValue: "overview" });
    const tablist = tabs.shadowRoot?.querySelector<HTMLDivElement>(".tablist");

    const animateSpies = panelEls.map((panel) => {
      const spy = vi.fn();
      panel.animate = spy as unknown as typeof panel.animate;
      return spy;
    });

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

    vi.spyOn(tablist as HTMLDivElement, "getBoundingClientRect").mockReturnValue(makeRect(0, 300));
    vi.spyOn(tabEls[0], "getBoundingClientRect").mockReturnValue(makeRect(0, 80));
    vi.spyOn(tabEls[1], "getBoundingClientRect").mockReturnValue(makeRect(84, 80));
    vi.spyOn(tabEls[2], "getBoundingClientRect").mockReturnValue(makeRect(168, 80));

    tabs.syncTabs();
    expect(tablist?.dataset.animate).toBe("false");

    tabEls[2].click();
    await tabs.updateComplete;

    expect(tablist?.dataset.animate).toBe("true");
    expect(panelEls[0].hidden).toBe(true);
    expect(panelEls[2].hidden).toBe(false);
    for (const spy of animateSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it("allows keyboard focus on accessible-when-disabled tabs without activating their panel", async () => {
    const { tabs, tabEls, panelEls } = await mountTabs({
      initialValue: "overview",
      disableSecond: true,
    });
    tabEls[1].accessibleWhenDisabled = true;
    await tabEls[1].updateComplete;
    await tabs.updateComplete;

    expect(tabEls[1].hasAttribute("accessible-when-disabled")).toBe(true);
    expect(tabEls[1].getAttribute("aria-disabled")).toBe("true");

    const focusSpies = tabEls.map((tab) => vi.spyOn(tab, "focus"));
    const scrollSpies = tabEls.map((tab) => {
      const spy = vi.fn();
      tab.scrollIntoView = spy;
      return spy;
    });
    const changes: TabsChangeDetail[] = [];
    tabs.addEventListener("gz-change", (event) => {
      changes.push((event as CustomEvent<TabsChangeDetail>).detail);
    });

    // ArrowRight from overview focuses disabled-but-accessible settings tab without changing panel
    tabEls[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    await tabs.updateComplete;
    expect(focusSpies[1]).toHaveBeenCalledTimes(1);
    expect(scrollSpies[1]).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(tabs.value).toBe("overview");
    expect(panelEls[0].hidden).toBe(false);
    expect(panelEls[1].hidden).toBe(true);
    expect(changes).toHaveLength(0);

    // Enter, Space, and click on the accessible disabled tab do not activate it
    tabEls[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    tabEls[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    tabEls[1].click();
    await tabs.updateComplete;
    expect(tabs.value).toBe("overview");
    expect(panelEls[0].hidden).toBe(false);
    expect(panelEls[1].hidden).toBe(true);
    expect(changes).toHaveLength(0);

    // ArrowRight from the disabled tab advances to billing and activates it
    tabEls[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    await tabs.updateComplete;
    expect(focusSpies[2]).toHaveBeenCalledTimes(1);
    expect(scrollSpies[2]).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(tabs.value).toBe("billing");
    expect(panelEls[2].hidden).toBe(false);
    expect(changes).toEqual([{ value: "billing" }]);

    // Home focuses first tab even when disabled + accessible-when-disabled without switching panel
    tabEls[0].disabled = true;
    tabEls[0].accessibleWhenDisabled = true;
    await tabEls[0].updateComplete;
    await tabs.updateComplete;

    tabEls[2].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
    );
    await tabs.updateComplete;
    expect(focusSpies[0]).toHaveBeenCalledTimes(1);
    expect(tabs.value).toBe("billing");
    expect(panelEls[2].hidden).toBe(false);
  });

  it("renders overflow scroll buttons, scrolls tablist, and keeps hovered scroll button disabled until pointerleave", async () => {
    const { tabs } = await mountTabs({ initialValue: "overview" });
    const tablist = tabs.shadowRoot?.querySelector<HTMLDivElement>(".tablist");
    expect(tablist).not.toBeNull();
    if (!tablist) {
      return;
    }

    let scrollLeft = 0;
    Object.defineProperty(tablist, "scrollWidth", { configurable: true, get: () => 600 });
    Object.defineProperty(tablist, "clientWidth", { configurable: true, get: () => 200 });
    Object.defineProperty(tablist, "scrollLeft", {
      configurable: true,
      get: () => scrollLeft,
      set: (value: number) => {
        scrollLeft = Math.max(0, Math.min(400, value));
      },
    });

    const scrollBySpy = vi.fn((options?: ScrollToOptions) => {
      if (typeof options?.left === "number") {
        tablist.scrollLeft += options.left;
        tablist.dispatchEvent(new Event("scroll"));
      }
    });
    tablist.scrollBy = scrollBySpy as unknown as typeof tablist.scrollBy;

    // Trigger overflow detection at start (scrollLeft = 0)
    tablist.dispatchEvent(new Event("scroll"));
    await tabs.updateComplete;

    expect(tablist.dataset.overflowStart).toBe("false");
    expect(tablist.dataset.overflowEnd).toBe("true");
    expect(tabs.shadowRoot?.querySelector(".scroll-btn-start")).toBeNull();

    const endBtn = tabs.shadowRoot?.querySelector<HTMLButtonElement>(".scroll-btn-end");
    expect(endBtn).not.toBeNull();
    expect(endBtn?.disabled).toBe(false);
    expect(endBtn?.getAttribute("tabindex")).toBe("-1");
    expect(endBtn?.getAttribute("aria-hidden")).toBe("true");

    // Hover end button and click to scroll right (~70% of 200 = 140)
    endBtn?.dispatchEvent(new PointerEvent("pointerenter"));
    await tabs.updateComplete;

    endBtn?.click();
    await tabs.updateComplete;
    expect(scrollBySpy).toHaveBeenCalledWith({ left: 140, behavior: "smooth" });
    expect(tablist.dataset.overflowStart).toBe("true");
    expect(tablist.dataset.overflowEnd).toBe("true");

    const startBtn = tabs.shadowRoot?.querySelector<HTMLButtonElement>(".scroll-btn-start");
    expect(startBtn).not.toBeNull();
    expect(startBtn?.disabled).toBe(false);

    // Keep clicking until hitting the right scroll boundary while pointer remains over endBtn
    endBtn?.click();
    await tabs.updateComplete;
    endBtn?.click();
    await tabs.updateComplete;

    expect(scrollLeft).toBe(400);
    expect(tablist.dataset.overflowEnd).toBe("false");

    // Anti-misclick: end button stays mounted and disabled while still hovered, keeping edge fade active
    const retainedEndBtn = tabs.shadowRoot?.querySelector<HTMLButtonElement>(".scroll-btn-end");
    expect(retainedEndBtn).not.toBeNull();
    expect(retainedEndBtn?.disabled).toBe(true);
    expect(tablist.dataset.fadeEnd).toBe("true");

    // Moving pointer away hides the end button and clears the fade mask
    retainedEndBtn?.dispatchEvent(new PointerEvent("pointerleave"));
    await tabs.updateComplete;
    expect(tabs.shadowRoot?.querySelector(".scroll-btn-end")).toBeNull();
    expect(tablist.dataset.fadeEnd).toBe("false");
  });

  it("contains zero margin rules, inset tab focus ring, and overflow fade styles across gz-tabs, gz-tab, and gz-tab-panel", () => {
    const tabsCss = combinedStyles("gz-tabs");
    const tabCss = combinedStyles("gz-tab");
    const panelCss = combinedStyles("gz-tab-panel");

    expect(tabsCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(tabCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(panelCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(tabsCss).toContain(".scroll-btn:focus-visible");
    expect(tabCss).toContain("flex-shrink: 0");
    expect(tabCss).toContain("outline-offset: -2px");
    expect(tabsCss).toContain("scrollbar-width: none");
    expect(tabsCss).toContain("scroll-padding-inline");
    expect(tabsCss).toContain("mask-image");
  });
});

describe("gz-table", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders an overflow-x: auto wrapper around slotted native table and reflects density and sticky-header", async () => {
    const el = document.createElement("gz-table") as GzTable;
    el.innerHTML = `
      <table>
        <thead>
          <tr><th>Name</th><th>Latency</th></tr>
        </thead>
        <tbody>
          <tr><td>api-edge</td><td>12ms</td></tr>
          <tr><td>api-core</td><td>18ms</td></tr>
        </tbody>
      </table>
    `;
    document.body.append(el);
    await el.updateComplete;

    expect(el.density).toBe("comfortable");
    expect(el.stickyHeader).toBe(false);
    expect(el.bordered).toBe(false);
    expect(el.getAttribute("density")).toBe("comfortable");
    expect(el.hasAttribute("sticky-header")).toBe(false);
    expect(el.hasAttribute("bordered")).toBe(false);

    const wrapper = el.shadowRoot?.querySelector(".wrapper");
    const slot = el.shadowRoot?.querySelector<HTMLSlotElement>("slot");
    expect(wrapper).not.toBeNull();
    expect(slot).not.toBeNull();

    const slottedTable = el.querySelector("table");
    expect(slottedTable).not.toBeNull();
    expect(slottedTable?.getAttribute("class")).toBeNull();
    expect(slottedTable?.getAttribute("style")).toBeNull();
    expect(slot?.assignedElements()).toContain(slottedTable);

    el.density = "compact";
    el.stickyHeader = true;
    el.bordered = true;
    await el.updateComplete;

    expect(el.getAttribute("density")).toBe("compact");
    expect(el.hasAttribute("sticky-header")).toBe(true);
    expect(el.hasAttribute("bordered")).toBe(true);
  });

  it("adopts horizontal-hairline table styles automatically and contains zero margin rules", async () => {
    const el = document.createElement("gz-table") as GzTable;
    el.innerHTML = "<table><tbody><tr><td>Row 1</td></tr></tbody></table>";
    document.body.append(el);
    await el.updateComplete;

    const shadowCss = combinedStyles("gz-table");
    expect(shadowCss).toMatch(/overflow-x\s*:\s*auto/i);
    expect(shadowCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);

    expect(tableLightStyles).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(tableLightStyles).toContain("tabular-nums");
    expect(tableLightStyles).toContain("--gz-border-subtle");
    expect(tableLightStyles).toContain("--gz-bg-hover");
    expect(tableLightStyles).toContain("position: sticky");
    expect(tableLightStyles).toContain("gz-table[bordered] > table th + th");
    expect(tableLightStyles).toContain("gz-table[bordered] > table td + td");

    const hasAdopted =
      document.adoptedStyleSheets.some((sheet) =>
        Array.from(sheet.cssRules).some((rule) => rule.cssText.includes("gz-table")),
      ) || Boolean(document.head.querySelector("style[data-gz-table-styles]"));
    expect(hasAdopted).toBe(true);
  });
});
