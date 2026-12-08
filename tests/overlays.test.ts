import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/dialog/gz-dialog.js";
import type { DialogCloseDetail, GzDialog } from "../src/components/dialog/gz-dialog.js";
import "../src/components/menu/gz-menu.js";
import type { GzMenu, GzMenuItem } from "../src/components/menu/gz-menu.js";
import "../src/components/popover/gz-popover.js";
import type { GzPopover } from "../src/components/popover/gz-popover.js";
import "../src/components/toast/gz-toast.js";
import type { GzToast, GzToaster } from "../src/components/toast/gz-toast.js";
import { toast } from "../src/components/toast/toast-controller.js";
import "../src/components/tooltip/gz-tooltip.js";
import { _resetTooltipWarmup, type GzTooltip } from "../src/components/tooltip/gz-tooltip.js";
import { _resetFocusReturn, restoreFocus } from "../src/internal/focus.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
}

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

describe("gz-dialog", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens inner <dialog> via showModal(), reflects open/size/dismissible, and closes with returnValue reset", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-dialog") as GzDialog;
    el.heading = "Delete workspace";
    el.size = "sm";
    el.textContent = "This action cannot be undone.";
    document.body.append(el);
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.dismissible).toBe(true);
    expect(el.size).toBe("sm");
    expect(el.getAttribute("size")).toBe("sm");
    expect(el.hasAttribute("dismissible")).toBe(true);

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute("closedby")).toBe("any");

    const headingEl = el.shadowRoot?.querySelector(".heading");
    expect(headingEl?.textContent?.trim()).toBe("Delete workspace");
    expect(headingEl?.id).toBeTruthy();
    expect(dialog?.getAttribute("aria-labelledby")).toBe(headingEl?.id);

    const showModalSpy =
      dialog && typeof dialog.showModal === "function" ? vi.spyOn(dialog, "showModal") : null;

    const closeDetails: DialogCloseDetail[] = [];
    document.body.addEventListener("gz-close", (event) => {
      const custom = event as CustomEvent<DialogCloseDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      closeDetails.push(custom.detail);
    });

    el.show();
    await el.updateComplete;

    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(dialog?.open).toBe(true);
    if (showModalSpy) {
      expect(showModalSpy).toHaveBeenCalledTimes(1);
    }

    el.close("saved");
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.hasAttribute("open")).toBe(false);
    expect(dialog?.open).toBe(false);
    expect(dialog?.returnValue).toBe("");
    expect(closeDetails).toEqual([{ returnValue: "saved" }]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("uses aria-label fallback when no heading is provided and toggles footer slot visibility", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-dialog") as GzDialog;
    el.label = "Quick actions";
    el.textContent = "Body";
    document.body.append(el);
    await el.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog?.getAttribute("aria-label")).toBe("Quick actions");
    expect(dialog?.hasAttribute("aria-labelledby")).toBe(false);

    const footer = el.shadowRoot?.querySelector<HTMLElement>(".footer");
    expect(footer?.hidden).toBe(true);

    const action = document.createElement("button");
    action.slot = "footer";
    action.textContent = "Confirm";
    el.append(action);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="footer"]')
      ?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(footer?.hidden).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("handles pointer-rect light-dismiss fallback only when both pointerdown and pointerup land outside", async () => {
    const el = document.createElement("gz-dialog") as GzDialog;
    el.heading = "Inspect item";
    document.body.append(el);
    await el.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) {
      return;
    }

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(100, 100, 400, 300));

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Dragging from inside the dialog (200, 200) to outside (20, 20) MUST NOT dismiss
    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 200, clientY: 200, bubbles: true }),
    );
    dialog.dispatchEvent(
      new PointerEvent("pointerup", { clientX: 20, clientY: 20, bubbles: true }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Pressing outside (20, 20) and releasing inside (200, 200) MUST NOT dismiss
    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 20, clientY: 20, bubbles: true }),
    );
    dialog.dispatchEvent(
      new PointerEvent("pointerup", { clientX: 200, clientY: 200, bubbles: true }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Pressing AND releasing outside (20, 20) -> (25, 25) MUST dismiss
    const closeDetails: DialogCloseDetail[] = [];
    el.addEventListener("gz-close", (event) => {
      closeDetails.push((event as CustomEvent<DialogCloseDetail>).detail);
    });

    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 20, clientY: 20, bubbles: true }),
    );
    dialog.dispatchEvent(
      new PointerEvent("pointerup", { clientX: 25, clientY: 25, bubbles: true }),
    );
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(dialog.open).toBe(false);
    expect(closeDetails).toEqual([{ returnValue: "" }]);
  });

  it("prevents cancel event, emits gz-cancel, and stays open when dismissible is false", async () => {
    const el = document.createElement("gz-dialog") as GzDialog;
    el.heading = "Unsaved changes";
    el.dismissible = false;
    document.body.append(el);
    await el.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute("closedby")).toBe("none");
    expect(el.shadowRoot?.querySelector(".close-button")).toBeNull();

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    let cancelCount = 0;
    document.body.addEventListener("gz-cancel", (event) => {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      expect(event.cancelable).toBe(true);
      cancelCount += 1;
    });

    const nativeCancel = new Event("cancel", { cancelable: true });
    dialog?.dispatchEvent(nativeCancel);
    await el.updateComplete;

    expect(nativeCancel.defaultPrevented).toBe(true);
    expect(cancelCount).toBe(1);
    expect(el.open).toBe(true);
    expect(dialog?.open).toBe(true);

    // Backdrop click also does not close when dismissible is false
    if (dialog) {
      vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(100, 100, 400, 300));
      dialog.dispatchEvent(
        new PointerEvent("pointerdown", { clientX: 10, clientY: 10, bubbles: true }),
      );
      dialog.dispatchEvent(
        new PointerEvent("pointerup", { clientX: 10, clientY: 10, bubbles: true }),
      );
      await el.updateComplete;
      expect(el.open).toBe(true);
    }
  });

  it("restores focus to opener on close and ignores clicks inside open nested overlays", async () => {
    const opener = document.createElement("button");
    opener.type = "button";
    opener.textContent = "Open dialog";
    document.body.append(opener);
    opener.focus();

    const el = document.createElement("gz-dialog") as GzDialog;
    el.heading = "Workspace settings";

    const nestedPopover = document.createElement("gz-popover") as GzPopover;
    const popTrigger = document.createElement("button");
    popTrigger.slot = "trigger";
    popTrigger.type = "button";
    popTrigger.textContent = "Options";
    const popAction = document.createElement("button");
    popAction.type = "button";
    popAction.textContent = "Overflow action";
    nestedPopover.append(popTrigger, popAction);

    el.append(nestedPopover);
    document.body.append(el);
    await el.updateComplete;
    await nestedPopover.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) {
      return;
    }

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(100, 100, 400, 300));

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    nestedPopover.show();
    await nestedPopover.updateComplete;
    expect(nestedPopover.open).toBe(true);

    // Click inside nested popover with coordinates outside the dialog rect must NOT dismiss the dialog
    popAction.dispatchEvent(
      new PointerEvent("pointerdown", {
        clientX: 20,
        clientY: 20,
        bubbles: true,
        composed: true,
      }),
    );
    popAction.dispatchEvent(
      new PointerEvent("pointerup", {
        clientX: 20,
        clientY: 20,
        bubbles: true,
        composed: true,
      }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);

    const focusSpy = vi.spyOn(opener, "focus");
    el.close("done");
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener);
  });

  it("uses overscroll-behavior: contain on modal and ::backdrop, top-layer transitions, flex-start header, and zero margin rules", () => {
    const cssText = combinedStyles("gz-dialog");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain("overscroll-behavior: contain");
    expect(cssText).toContain("::backdrop");
    expect(cssText).toContain("@starting-style");
    expect(cssText).toContain("transition-behavior: allow-discrete");
    expect(cssText).toContain("overlay");
    expect(cssText).toContain("align-items: flex-start");
    expect(cssText).toContain("--gz-bg-elevated");
    expect(cssText).toContain("--gz-shadow-md");
    expect(cssText).not.toContain("--gz-ease-in");
    expect(cssText).toContain(".close-button::before");
  });
});

describe("gz-popover", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toggles open on trigger click, emits gz-open/gz-close, and hides on Escape", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "More";
    const body = document.createElement("div");
    body.textContent = "Popover content";
    el.append(trigger, body);
    document.body.append(el);
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.placement).toBe("bottom-start");
    expect(el.offset).toBe(6);

    const panel = el.shadowRoot?.querySelector<HTMLElement>(".panel");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("popover")).toBe("auto");

    const events: string[] = [];
    document.body.addEventListener("gz-open", (event) => {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      events.push("gz-open");
    });
    document.body.addEventListener("gz-close", (event) => {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      events.push("gz-close");
    });

    trigger.click();
    await el.updateComplete;

    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(panel?.classList.contains("is-open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(events).toEqual(["gz-open"]);

    // Clicking inside the popover body does not close it
    body.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Escape hides the popover
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.hasAttribute("open")).toBe(false);
    expect(panel?.classList.contains("is-open")).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(events).toEqual(["gz-open", "gz-close"]);

    // Clicking trigger twice opens then closes
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(events).toEqual(["gz-open", "gz-close", "gz-open", "gz-close"]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("does not reopen when native popover light-dismisses on trigger pointerdown before trigger click", async () => {
    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "Filter";
    const body = document.createElement("div");
    body.textContent = "Filter controls";
    el.append(trigger, body);
    document.body.append(el);
    await el.updateComplete;

    const panel = el.shadowRoot?.querySelector<HTMLElement>(".panel");
    expect(panel).not.toBeNull();

    const events: string[] = [];
    el.addEventListener("gz-open", () => events.push("gz-open"));
    el.addEventListener("gz-close", () => events.push("gz-close"));

    // Open popover first
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Simulate native popover="auto" light-dismiss race:
    // pointerdown on trigger -> toggle(newState: "closed") -> pointerup -> click on trigger
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    const toggleEvent = new Event("toggle");
    Object.defineProperty(toggleEvent, "newState", { value: "closed" });
    panel?.dispatchEvent(toggleEvent);
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, composed: true }));
    trigger.click();
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.hasAttribute("open")).toBe(false);
    expect(panel?.classList.contains("is-open")).toBe(false);
    expect(events).toEqual(["gz-open", "gz-close"]);

    // Subsequent normal click reopens cleanly
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, composed: true }));
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(events).toEqual(["gz-open", "gz-close", "gz-open"]);
  });

  it("moves initial focus into first focusable child or panel, restores focus on Escape, and does not steal focus on outside click", async () => {
    const outsideInput = document.createElement("input");
    outsideInput.type = "text";
    document.body.append(outsideInput);

    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "Edit";
    const firstBtn = document.createElement("button");
    firstBtn.type = "button";
    firstBtn.textContent = "First";
    const autoInput = document.createElement("input");
    autoInput.type = "text";
    autoInput.setAttribute("autofocus", "");
    el.append(trigger, firstBtn, autoInput);
    document.body.append(el);
    await el.updateComplete;

    // Opening moves focus to [autofocus] element inside popover
    trigger.focus();
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(document.activeElement).toBe(autoInput);

    // Escape closes, stops propagation, and restores focus to trigger
    let parentSawEscape = false;
    const parentKeyListener = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        parentSawEscape = true;
      }
    };
    document.body.addEventListener("keydown", parentKeyListener);

    autoInput.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await el.updateComplete;
    document.body.removeEventListener("keydown", parentKeyListener);

    expect(el.open).toBe(false);
    expect(parentSawEscape).toBe(false);
    expect(document.activeElement).toBe(trigger);

    // Clicking outside onto another control closes without stealing focus back
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    outsideInput.focus();
    outsideInput.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(outsideInput);

    // Popover with no focusable children focuses .panel
    const plainPopover = document.createElement("gz-popover") as GzPopover;
    const plainTrigger = document.createElement("button");
    plainTrigger.slot = "trigger";
    plainTrigger.textContent = "Info";
    const text = document.createElement("p");
    text.textContent = "Static details";
    plainPopover.append(plainTrigger, text);
    document.body.append(plainPopover);
    await plainPopover.updateComplete;

    plainTrigger.focus();
    plainTrigger.click();
    await plainPopover.updateComplete;
    const plainPanel = plainPopover.shadowRoot?.querySelector<HTMLElement>(".panel");
    expect(plainPanel?.getAttribute("tabindex")).toBe("-1");
    expect(plainPopover.shadowRoot?.activeElement).toBe(plainPanel);
  });

  it("cleans up autoUpdate and listeners cleanly when disconnected while open", async () => {
    const removeDocListenerSpy = vi.spyOn(document, "removeEventListener");

    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.textContent = "Menu";
    el.append(trigger);
    document.body.append(el);
    await el.updateComplete;

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    el.remove();
    expect(removeDocListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

    // Subsequent viewport events must not throw after disconnect
    expect(() => {
      window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new Event("scroll"));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    }).not.toThrow();
  });

  it("ignores Escape while IME composition is active", async () => {
    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "Search";
    const input = document.createElement("input");
    el.append(trigger, input);
    document.body.append(el);
    await el.updateComplete;

    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);

    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        isComposing: false,
        bubbles: true,
        cancelable: true,
      }),
    );
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it("suppresses autofocusing text inputs on coarse pointers while keeping panel focused", async () => {
    const matchMediaSpy = vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query === "(pointer: coarse)",
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );

    const el = document.createElement("gz-popover") as GzPopover;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "Search";
    const autoInput = document.createElement("input");
    autoInput.type = "text";
    autoInput.setAttribute("autofocus", "");
    el.append(trigger, autoInput);
    document.body.append(el);
    await el.updateComplete;

    trigger.click();
    await el.updateComplete;

    const panel = el.shadowRoot?.querySelector<HTMLElement>(".panel");
    expect(el.open).toBe(true);
    expect(document.activeElement).not.toBe(autoInput);
    expect(el.shadowRoot?.activeElement).toBe(panel);
    expect(matchMediaSpy).toHaveBeenCalledWith("(pointer: coarse)");
  });

  it("contains zero margin rules, origin-aware top-layer transitions without ease-in, and uses elevated surface tokens", () => {
    const cssText = combinedStyles("gz-popover");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).not.toContain("--gz-ease-in");
    expect(cssText).toContain("transform-origin: top left");
    expect(cssText).toContain("transform-origin: bottom right");
    expect(cssText).toContain("@starting-style");
    expect(cssText).toContain("transition-behavior: allow-discrete");
    expect(cssText).toContain("overlay");
    expect(cssText).toContain("--gz-bg-elevated");
    expect(cssText).toContain("--gz-shadow-md");
  });
});

describe("gz-tooltip", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    _resetTooltipWarmup();
    _resetFocusReturn();
  });

  afterEach(() => {
    _resetTooltipWarmup();
    _resetFocusReturn();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows after delay on mouseenter, stays hoverable across grace delay, opens immediately on focusin, and links aria-describedby", async () => {
    vi.useFakeTimers();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Copy API key";
    el.delay = 250;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Copy";
    el.append(button);
    document.body.append(el);
    await el.updateComplete;

    const triggerWrap = el.shadowRoot?.querySelector<HTMLElement>(".trigger");
    const tooltipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");
    expect(triggerWrap).not.toBeNull();
    expect(tooltipEl).not.toBeNull();
    expect(tooltipEl?.getAttribute("role")).toBe("tooltip");
    expect(tooltipEl?.getAttribute("popover")).toBe("manual");
    expect(tooltipEl?.id).toBeTruthy();
    expect(triggerWrap?.getAttribute("aria-describedby")).toBe(tooltipEl?.id);
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);

    // Hover triggers after delay
    button.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(249);
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);
    expect(tooltipEl?.getAttribute("data-open")).toBe("true");

    // Moving pointer from trigger to tooltip within 100ms grace delay keeps it open (WCAG 1.4.13)
    button.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(50);
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    tooltipEl?.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(200);
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    // Leaving the tooltip closes after 100ms grace delay
    tooltipEl?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(99);
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);
    expect(tooltipEl?.hasAttribute("data-open")).toBe(false);

    // Focusin opens immediately (0ms delay), Escape hides immediately
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);

    // Focusin then focusout hides immediately
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);

    // Disabled tooltip does not show
    el.disabled = true;
    await el.updateComplete;
    expect(triggerWrap?.hasAttribute("aria-describedby")).toBe(false);
    button.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(300);
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("shares a 400ms warm-up skip-delay window between sibling tooltips and closes previously open tooltips", async () => {
    vi.useFakeTimers();

    const first = document.createElement("gz-tooltip") as GzTooltip;
    first.content = "Bold";
    first.delay = 250;
    const btn1 = document.createElement("button");
    btn1.textContent = "B";
    first.append(btn1);

    const second = document.createElement("gz-tooltip") as GzTooltip;
    second.content = "Italic";
    second.delay = 250;
    const btn2 = document.createElement("button");
    btn2.textContent = "I";
    second.append(btn2);

    document.body.append(first, second);
    await Promise.all([first.updateComplete, second.updateComplete]);

    const tip1 = first.shadowRoot?.querySelector<HTMLElement>(".tooltip");
    const tip2 = second.shadowRoot?.querySelector<HTMLElement>(".tooltip");

    // First tooltip pays full delay and animates normally (not instant)
    btn1.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(250);
    expect(tip1?.classList.contains("is-open")).toBe(true);
    expect(tip1?.hasAttribute("data-instant")).toBe(false);

    // Hovering second while first is open opens second immediately with data-instant="true" and hides first
    btn2.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tip2?.classList.contains("is-open")).toBe(true);
    expect(tip2?.getAttribute("data-instant")).toBe("true");
    expect(tip1?.classList.contains("is-open")).toBe(false);

    // Close second tooltip and re-enter first within 400ms warm-up window -> opens immediately with data-instant
    btn2.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(100);
    expect(tip2?.classList.contains("is-open")).toBe(false);
    expect(tip2?.hasAttribute("data-instant")).toBe(false);

    vi.advanceTimersByTime(200);
    btn1.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tip1?.classList.contains("is-open")).toBe(true);
    expect(tip1?.getAttribute("data-instant")).toBe("true");

    // After >400ms closed, full delay applies again
    btn1.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(100);
    expect(tip1?.classList.contains("is-open")).toBe(false);

    vi.advanceTimersByTime(450);
    btn2.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tip2?.classList.contains("is-open")).toBe(false);
    vi.advanceTimersByTime(250);
    expect(tip2?.classList.contains("is-open")).toBe(true);
  });

  it("suppresses tooltip on focusin right after focus restoration from a closing overlay", async () => {
    vi.useFakeTimers();

    const menu = document.createElement("gz-menu") as GzMenu;
    const tooltip = document.createElement("gz-tooltip") as GzTooltip;
    tooltip.slot = "trigger";
    tooltip.content = "More options";
    const triggerBtn = document.createElement("button");
    triggerBtn.type = "button";
    triggerBtn.textContent = "More";
    tooltip.append(triggerBtn);

    const item = document.createElement("gz-menu-item") as GzMenuItem;
    item.textContent = "Settings";
    menu.append(tooltip, item);
    document.body.append(menu);
    await menu.updateComplete;
    await tooltip.updateComplete;

    const tipEl = tooltip.shadowRoot?.querySelector<HTMLElement>(".tooltip");

    // Restoring focus via restoreFocus marks focus return so tooltip does not pop open
    restoreFocus(triggerBtn);
    triggerBtn.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tipEl?.classList.contains("is-open")).toBe(false);

    // After the 200ms focus-return suppression window expires, focusin opens the tooltip normally
    vi.advanceTimersByTime(250);
    triggerBtn.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tipEl?.classList.contains("is-open")).toBe(true);
  });

  it("isolates Escape by stopping propagation both during pending show delay and while open", async () => {
    vi.useFakeTimers();

    const container = document.createElement("div");
    let containerEscapeCount = 0;
    container.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        containerEscapeCount += 1;
      }
    });

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Shortcut hint";
    el.delay = 250;
    const button = document.createElement("button");
    button.textContent = "Help";
    el.append(button);
    container.append(el);
    document.body.append(container);
    await el.updateComplete;

    const tipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");

    // Escape during pending delay cancels timer and stops propagation
    button.dispatchEvent(new MouseEvent("mouseenter"));
    const pendingEsc = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(pendingEsc);
    expect(pendingEsc.defaultPrevented).toBe(true);
    expect(containerEscapeCount).toBe(0);
    vi.advanceTimersByTime(300);
    expect(tipEl?.classList.contains("is-open")).toBe(false);

    // Escape while open closes tooltip and stops propagation
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tipEl?.classList.contains("is-open")).toBe(true);
    const openEsc = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(openEsc);
    expect(openEsc.defaultPrevented).toBe(true);
    expect(containerEscapeCount).toBe(0);
    expect(tipEl?.classList.contains("is-open")).toBe(false);
  });

  it("opens immediately with 0ms delay under prefers-reduced-motion: reduce", async () => {
    vi.useFakeTimers();
    const matchMediaSpy = vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)",
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Instant tooltip";
    el.delay = 400;
    const button = document.createElement("button");
    button.textContent = "Info";
    el.append(button);
    document.body.append(el);
    await el.updateComplete;

    const tooltipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");
    button.dispatchEvent(new MouseEvent("mouseenter"));
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    expect(matchMediaSpy).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
  });

  it("closes an open tooltip and cancels pending show delay on trigger pointerdown", async () => {
    vi.useFakeTimers();

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Archive item";
    el.delay = 250;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Archive";
    el.append(button);
    document.body.append(el);
    await el.updateComplete;

    const tipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");

    // Pointerdown during pending delay cancels show
    button.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(100);
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    vi.advanceTimersByTime(300);
    expect(tipEl?.classList.contains("is-open")).toBe(false);

    // Pointerdown while open closes immediately
    button.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(250);
    expect(tipEl?.classList.contains("is-open")).toBe(true);

    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    expect(tipEl?.classList.contains("is-open")).toBe(false);
  });

  it("cancels pending delay timer and cleans up cleanly on disconnectedCallback()", async () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Helpful hint";
    el.delay = 300;
    const button = document.createElement("button");
    button.textContent = "Hover me";
    el.append(button);
    document.body.append(el);
    await el.updateComplete;

    button.dispatchEvent(new MouseEvent("mouseenter"));
    expect(vi.getTimerCount()).toBe(1);

    el.remove();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(500);
    const tooltipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);
  });

  it("rebinds slotted trigger listeners after disconnect and reconnect", async () => {
    vi.useFakeTimers();

    const el = document.createElement("gz-tooltip") as GzTooltip;
    el.content = "Reconnect tooltip";
    el.delay = 100;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Target";
    el.append(button);
    document.body.append(el);
    await el.updateComplete;

    const tooltipEl = el.shadowRoot?.querySelector<HTMLElement>(".tooltip");
    expect(tooltipEl).not.toBeNull();

    // Disconnect and re-append
    el.remove();
    document.body.append(el);
    await el.updateComplete;

    // Hover on slotted trigger works after reconnect
    button.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(100);
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    button.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(100);
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);

    // Focus trigger also works after reconnect (immediate on keyboard focus)
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(true);

    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(tooltipEl?.classList.contains("is-open")).toBe(false);
  });

  it("contains zero margin rules, hoverable pointer-events, directional offsets, and top-layer transitions", () => {
    const cssText = combinedStyles("gz-tooltip");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain('data-open="true"');
    expect(cssText).toContain("pointer-events: auto");
    expect(cssText).toContain('data-placement^="bottom"');
    expect(cssText).toContain('data-placement^="left"');
    expect(cssText).toContain('data-placement^="right"');
    expect(cssText).toContain("@starting-style");
    expect(cssText).toContain("transition-behavior: allow-discrete");
    expect(cssText).toContain("overlay");
    expect(cssText).toContain("--gz-bg-elevated");
    expect(cssText).toContain("--gz-shadow-md");
  });
});

describe("gz-toast and toast controller", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    toast.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("mounts <gz-toaster> once, renders title/description/variant roles, and supports dismiss and clear", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const id1 = toast.show({
      title: "Project saved",
      description: "All settings synced.",
      variant: "success",
      duration: 0,
    });
    const id2 = toast.show({
      title: "Deployment failed",
      description: "Check build logs.",
      variant: "danger",
      duration: 0,
    });

    const toasters = document.querySelectorAll<GzToaster>("gz-toaster");
    expect(toasters).toHaveLength(1);
    const toaster = toasters[0];
    await toaster.updateComplete;

    const stack = toaster.shadowRoot?.querySelector<HTMLElement>(".stack");
    expect(stack?.getAttribute("popover")).toBe("manual");
    expect(stack?.getAttribute("aria-live")).toBe("polite");
    expect(stack?.classList.contains("is-open")).toBe(true);

    const toastEls = Array.from(toaster.shadowRoot?.querySelectorAll<GzToast>("gz-toast") ?? []);
    expect(toastEls).toHaveLength(2);
    await Promise.all(toastEls.map((item) => item.updateComplete));

    expect(toastEls[0].variant).toBe("success");
    expect(toastEls[0].shadowRoot?.querySelector(".toast")?.getAttribute("role")).toBe("status");
    expect(toastEls[0].shadowRoot?.querySelector(".title")?.textContent?.trim()).toBe(
      "Project saved",
    );
    expect(toastEls[0].shadowRoot?.querySelector(".description")?.textContent?.trim()).toBe(
      "All settings synced.",
    );

    expect(toastEls[1].variant).toBe("danger");
    expect(toastEls[1].shadowRoot?.querySelector(".toast")?.getAttribute("role")).toBe("alert");
    expect(toastEls[1].shadowRoot?.querySelector(".title")?.textContent?.trim()).toBe(
      "Deployment failed",
    );

    toast.dismiss(id1);
    await toaster.updateComplete;
    const remaining = toaster.shadowRoot?.querySelectorAll<GzToast>("gz-toast");
    expect(remaining).toHaveLength(1);
    expect(remaining?.[0].toastId).toBe(id2);

    toast.clear();
    await toaster.updateComplete;
    expect(toaster.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(0);
    expect(stack?.classList.contains("is-open")).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("auto-dismisses after duration, pauses on mouseenter/focusin, and resumes on mouseleave/focusout", async () => {
    vi.useFakeTimers();

    toast.show({
      title: "Token rotated",
      variant: "neutral",
      duration: 3000,
    });

    const toaster = document.querySelector<GzToaster>("gz-toaster");
    expect(toaster).not.toBeNull();
    await toaster?.updateComplete;

    const toastEl = toaster?.shadowRoot?.querySelector<GzToast>("gz-toast");
    expect(toastEl).not.toBeNull();
    await toastEl?.updateComplete;

    // Advance 1000ms (2000ms remaining)
    vi.advanceTimersByTime(1000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Pause on hover for 5000ms -> must NOT dismiss
    toastEl?.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(5000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Resume on mouseleave -> still 2000ms remaining
    toastEl?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(1000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Pause on focusin -> must NOT dismiss
    toastEl?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    vi.advanceTimersByTime(5000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Resume on focusout -> remaining 1000ms elapses and dismisses
    toastEl?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    vi.advanceTimersByTime(999);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    vi.advanceTimersByTime(1);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(0);
  });

  it("pauses auto-dismiss while tab is hidden, window is blurred, or toast is pressed, then resumes remaining time", async () => {
    vi.useFakeTimers();

    const visibilityGetter = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("visible");

    toast.show({
      title: "Build artifact uploaded",
      variant: "success",
      duration: 3000,
    });

    const toaster = document.querySelector<GzToaster>("gz-toaster");
    await toaster?.updateComplete;
    const toastEl = toaster?.shadowRoot?.querySelector<GzToast>("gz-toast");
    await toastEl?.updateComplete;

    // 1000ms elapses (2000ms remaining)
    vi.advanceTimersByTime(1000);
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Tab becomes hidden -> pauses indefinitely
    visibilityGetter.mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(6000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Window also blurs while hidden; tab returns to visible but window is still blurred -> stays paused
    window.dispatchEvent(new Event("blur"));
    visibilityGetter.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(5000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Window regains focus -> resumes 2000ms remaining, advance 1000ms (1000ms left)
    window.dispatchEvent(new Event("focus"));
    vi.advanceTimersByTime(1000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    // Pointer press pauses until pointerup
    toastEl?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    vi.advanceTimersByTime(5000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    vi.advanceTimersByTime(999);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);

    vi.advanceTimersByTime(1);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(0);
  });

  it("pauses all toasts in the stack together when hovering the toaster stack", async () => {
    vi.useFakeTimers();

    toast.show({ title: "First", duration: 2000 });
    toast.show({ title: "Second", duration: 4000 });

    const toaster = document.querySelector<GzToaster>("gz-toaster");
    await toaster?.updateComplete;
    const stack = toaster?.shadowRoot?.querySelector<HTMLElement>(".stack");
    const toastEls = Array.from(toaster?.shadowRoot?.querySelectorAll<GzToast>("gz-toast") ?? []);
    await Promise.all(toastEls.map((item) => item.updateComplete));

    vi.advanceTimersByTime(1000);
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(2);

    // Hovering the stack pauses both toasts so First does not expire behind Second
    stack?.dispatchEvent(new MouseEvent("mouseenter"));
    await toaster?.updateComplete;
    await Promise.all(toastEls.map((item) => item.updateComplete));

    vi.advanceTimersByTime(5000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(2);

    // Leaving the stack resumes remaining time (1000ms left on First)
    stack?.dispatchEvent(new MouseEvent("mouseleave"));
    await toaster?.updateComplete;
    await Promise.all(toastEls.map((item) => item.updateComplete));

    vi.advanceTimersByTime(1000);
    await toaster?.updateComplete;
    expect(toaster?.shadowRoot?.querySelectorAll("gz-toast")).toHaveLength(1);
  });

  it("cleans up pending auto-dismiss timers on disconnectedCallback()", async () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    toast.show({
      title: "Background job finished",
      variant: "success",
      duration: 4000,
    });

    const toaster = document.querySelector<GzToaster>("gz-toaster");
    await toaster?.updateComplete;
    const toastEl = toaster?.shadowRoot?.querySelector<GzToast>("gz-toast");
    await toastEl?.updateComplete;

    expect(vi.getTimerCount()).toBe(1);

    toaster?.remove();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(5000);
  });

  it("contains zero margin rules across gz-toast and gz-toaster", () => {
    expect(combinedStyles("gz-toast")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(combinedStyles("gz-toaster")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
  });
});
