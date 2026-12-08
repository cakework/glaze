import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/breadcrumb/gz-breadcrumb.js";
import type { GzBreadcrumb, GzBreadcrumbItem } from "../src/components/breadcrumb/gz-breadcrumb.js";
import "../src/components/drawer/gz-drawer.js";
import type { DrawerCloseDetail, GzDrawer } from "../src/components/drawer/gz-drawer.js";
import "../src/components/menu/gz-menu.js";
import type {
  GzMenu,
  GzMenuDivider,
  GzMenuItem,
  MenuSelectDetail,
} from "../src/components/menu/gz-menu.js";
import {
  computeSafePolygon,
  isPointInPolygon,
  isPointInRect,
} from "../src/internal/safe-polygon.js";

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

describe("gz-drawer", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens via show(), reflects open/placement/size/dismissible, emits gz-open and gz-close, and restores focus", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const opener = document.createElement("button");
    opener.type = "button";
    opener.textContent = "Open drawer";
    document.body.append(opener);
    opener.focus();

    const el = document.createElement("gz-drawer") as GzDrawer;
    el.heading = "Inspect deployment";
    el.placement = "left";
    el.size = "lg";
    el.textContent = "Deployment logs";
    document.body.append(el);
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.placement).toBe("left");
    expect(el.getAttribute("placement")).toBe("left");
    expect(el.size).toBe("lg");
    expect(el.getAttribute("size")).toBe("lg");
    expect(el.dismissible).toBe(true);
    expect(el.hasAttribute("dismissible")).toBe(true);

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute("part")).toBe("dialog");
    expect(dialog?.getAttribute("closedby")).toBe("any");
    expect(el.shadowRoot?.querySelector('[part="header"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="heading"]')?.textContent?.trim()).toBe(
      "Inspect deployment",
    );
    expect(el.shadowRoot?.querySelector('[part="close"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="body"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="footer"]')).not.toBeNull();

    const events: Array<{ type: string; detail?: DrawerCloseDetail }> = [];
    document.body.addEventListener("gz-open", (event) => {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      events.push({ type: "gz-open" });
    });
    document.body.addEventListener("gz-close", (event) => {
      const custom = event as CustomEvent<DrawerCloseDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      events.push({ type: "gz-close", detail: custom.detail });
    });

    el.show();
    await el.updateComplete;

    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(dialog?.open).toBe(true);
    expect(events).toEqual([{ type: "gz-open" }]);

    const focusSpy = vi.spyOn(opener, "focus");
    el.close("applied");
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.hasAttribute("open")).toBe(false);
    expect(dialog?.open).toBe(false);
    expect(dialog?.returnValue).toBe("");
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(events).toEqual([
      { type: "gz-open" },
      { type: "gz-close", detail: { returnValue: "applied" } },
    ]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("defaults placement to right and size to md, and supports close button and backdrop light-dismiss", async () => {
    const el = document.createElement("gz-drawer") as GzDrawer;
    el.heading = "Filters";
    document.body.append(el);
    await el.updateComplete;

    expect(el.placement).toBe("right");
    expect(el.size).toBe("md");

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) {
      return;
    }

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(800, 0, 384, 900));

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Dragging from inside to outside must not dismiss
    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 900, clientY: 200, bubbles: true }),
    );
    dialog.dispatchEvent(
      new PointerEvent("pointerup", { clientX: 100, clientY: 200, bubbles: true }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Clicking outside on backdrop dismisses
    const closeDetails: DrawerCloseDetail[] = [];
    el.addEventListener("gz-close", (event) => {
      closeDetails.push((event as CustomEvent<DrawerCloseDetail>).detail);
    });

    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 100, clientY: 200, bubbles: true }),
    );
    dialog.dispatchEvent(
      new PointerEvent("pointerup", { clientX: 105, clientY: 205, bubbles: true }),
    );
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(closeDetails).toEqual([{ returnValue: "" }]);

    // Reopen and close via close button
    el.show();
    await el.updateComplete;
    const closeBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="close"]');
    closeBtn?.click();
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(closeDetails).toEqual([{ returnValue: "" }, { returnValue: "" }]);
  });

  it("blocks Escape cancel and backdrop dismissal when dismissible is false", async () => {
    const el = document.createElement("gz-drawer") as GzDrawer;
    el.heading = "Required setup";
    el.dismissible = false;
    document.body.append(el);
    await el.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog?.getAttribute("closedby")).toBe("none");
    expect(el.shadowRoot?.querySelector('[part="close"]')).toBeNull();

    el.show();
    await el.updateComplete;

    let cancelCount = 0;
    el.addEventListener("gz-cancel", (event) => {
      expect(event.cancelable).toBe(true);
      cancelCount += 1;
    });

    const nativeCancel = new Event("cancel", { cancelable: true });
    dialog?.dispatchEvent(nativeCancel);
    await el.updateComplete;

    expect(nativeCancel.defaultPrevented).toBe(true);
    expect(cancelCount).toBe(1);
    expect(el.open).toBe(true);

    if (dialog) {
      vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(800, 0, 384, 900));
      dialog.dispatchEvent(
        new PointerEvent("pointerdown", { clientX: 50, clientY: 50, bubbles: true }),
      );
      dialog.dispatchEvent(
        new PointerEvent("pointerup", { clientX: 50, clientY: 50, bubbles: true }),
      );
      await el.updateComplete;
      expect(el.open).toBe(true);
    }
  });

  it("ignores clicks originating from open nested menus outside the drawer rect", async () => {
    const el = document.createElement("gz-drawer") as GzDrawer;
    el.heading = "Deployment details";

    const menu = document.createElement("gz-menu") as GzMenu;
    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "More";
    const item = document.createElement("gz-menu-item") as GzMenuItem;
    item.value = "rollback";
    item.textContent = "Rollback";
    menu.append(trigger, item);

    el.append(menu);
    document.body.append(el);
    await el.updateComplete;
    await menu.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog).not.toBeNull();
    if (!dialog) {
      return;
    }

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(makeRect(800, 0, 384, 900));

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);

    menu.show();
    await menu.updateComplete;
    expect(menu.open).toBe(true);

    // Click on menu item extending past drawer left edge must NOT dismiss the drawer
    item.dispatchEvent(
      new PointerEvent("pointerdown", {
        clientX: 700,
        clientY: 200,
        bubbles: true,
        composed: true,
      }),
    );
    item.dispatchEvent(
      new PointerEvent("pointerup", {
        clientX: 700,
        clientY: 200,
        bubbles: true,
        composed: true,
      }),
    );
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  it("toggles footer slot chrome visibility and applies slide/top-layer/zero-margin styles", async () => {
    const el = document.createElement("gz-drawer") as GzDrawer;
    el.label = "Details drawer";
    document.body.append(el);
    await el.updateComplete;

    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>("dialog");
    expect(dialog?.getAttribute("aria-label")).toBe("Details drawer");
    expect(dialog?.hasAttribute("aria-labelledby")).toBe(false);

    const footer = el.shadowRoot?.querySelector<HTMLElement>('[part="footer"]');
    expect(footer?.hidden).toBe(true);

    const saveBtn = document.createElement("button");
    saveBtn.slot = "footer";
    saveBtn.textContent = "Save";
    el.append(saveBtn);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="footer"]')
      ?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;
    expect(footer?.hidden).toBe(false);

    const cssText = combinedStyles("gz-drawer");
    expect(cssText).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(cssText).toContain("inset: 0 0 0 auto");
    expect(cssText).toContain("inset: 0 auto 0 0");
    expect(cssText).toContain("height: 100dvh");
    expect(cssText).toContain("max-height: 100dvh");
    expect(cssText).toContain("translateX(100%)");
    expect(cssText).toContain("translateX(-100%)");
    expect(cssText).toContain("18rem");
    expect(cssText).toContain("24rem");
    expect(cssText).toContain("32rem");
    expect(cssText).toContain("@starting-style");
    expect(cssText).toContain("transition-behavior: allow-discrete");
    expect(cssText).toContain("overscroll-behavior: contain");
    expect(cssText).toContain("align-items: flex-start");
    expect(cssText).toContain("--gz-ease-drawer");
    expect(cssText).not.toContain("--gz-ease-in");
    expect(cssText).toContain("forced-colors: active");
  });
});

describe("gz-menu, gz-menu-item, and gz-menu-divider", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function buildMenu(): {
    menu: GzMenu;
    trigger: HTMLButtonElement;
    items: GzMenuItem[];
    divider: GzMenuDivider;
  } {
    const menu = document.createElement("gz-menu") as GzMenu;
    menu.label = "Workspace actions";

    const trigger = document.createElement("button");
    trigger.slot = "trigger";
    trigger.type = "button";
    trigger.textContent = "Actions";

    const editItem = document.createElement("gz-menu-item") as GzMenuItem;
    editItem.value = "edit";
    editItem.textContent = "Edit";

    const duplicateItem = document.createElement("gz-menu-item") as GzMenuItem;
    duplicateItem.textContent = "Duplicate";

    const disabledItem = document.createElement("gz-menu-item") as GzMenuItem;
    disabledItem.value = "archive";
    disabledItem.disabled = true;
    disabledItem.textContent = "Archive";

    const divider = document.createElement("gz-menu-divider") as GzMenuDivider;

    const deleteItem = document.createElement("gz-menu-item") as GzMenuItem;
    deleteItem.value = "delete";
    deleteItem.variant = "danger";
    deleteItem.textContent = "Delete";

    menu.append(trigger, editItem, duplicateItem, disabledItem, divider, deleteItem);
    document.body.append(menu);

    return { menu, trigger, items: [editItem, duplicateItem, disabledItem, deleteItem], divider };
  }

  it("opens on trigger click without pre-focusing item 0, sets ARIA roles/attributes, and emits gz-select on click", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { menu, trigger, items, divider } = buildMenu();
    await menu.updateComplete;
    await Promise.all(items.map((item) => item.updateComplete));
    await divider.updateComplete;

    expect(menu.open).toBe(false);
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    const panel = menu.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
    expect(panel?.getAttribute("role")).toBe("menu");
    expect(panel?.getAttribute("aria-label")).toBe("Workspace actions");
    expect(panel?.getAttribute("popover")).toBe("auto");

    expect(items[0].getAttribute("role")).toBe("menuitem");
    expect(items[0].getAttribute("tabindex")).toBe("-1");
    expect(items[2].getAttribute("aria-disabled")).toBe("true");
    expect(items[3].getAttribute("variant")).toBe("danger");
    expect(divider.getAttribute("role")).toBe("separator");

    const events: string[] = [];
    const selected: MenuSelectDetail[] = [];
    document.body.addEventListener("gz-open", () => events.push("gz-open"));
    document.body.addEventListener("gz-close", () => events.push("gz-close"));
    document.body.addEventListener("gz-select", (event) => {
      const custom = event as CustomEvent<MenuSelectDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      selected.push(custom.detail);
    });

    trigger.click();
    await menu.updateComplete;

    expect(menu.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).not.toBe(items[0]);
    expect(menu.shadowRoot?.activeElement).toBe(panel);
    expect(events).toEqual(["gz-open"]);

    // Clicking disabled item does nothing
    items[2].click();
    await menu.updateComplete;
    expect(menu.open).toBe(true);
    expect(selected).toEqual([]);

    // Clicking item without explicit value falls back to trimmed textContent
    items[1].click();
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(selected).toEqual([{ value: "Duplicate" }]);
    expect(events).toEqual(["gz-open", "gz-close"]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("supports full keyboard navigation (ArrowDown/ArrowUp wrap, disabled skip, Home/End, Enter, Escape, Tab)", async () => {
    const { menu, trigger, items } = buildMenu();
    await menu.updateComplete;
    await Promise.all(items.map((item) => item.updateComplete));

    const selected: MenuSelectDetail[] = [];
    menu.addEventListener("gz-select", (event) => {
      selected.push((event as CustomEvent<MenuSelectDetail>).detail);
    });

    // Open with ArrowDown on trigger -> focuses first enabled item
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await menu.updateComplete;

    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(items[0]);

    // ArrowDown -> second item (Duplicate)
    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(items[1]);

    // ArrowDown -> skips disabled items[2], lands on items[3] (Delete)
    items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(items[3]);

    // ArrowDown -> wraps back to items[0] (Edit)
    items[3].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(items[0]);

    // ArrowUp -> wraps to last enabled item items[3] (Delete)
    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(document.activeElement).toBe(items[3]);

    // Home -> first enabled item items[0]
    items[3].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(document.activeElement).toBe(items[0]);

    // End -> last enabled item items[3]
    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(document.activeElement).toBe(items[3]);

    // Enter selects focused item and closes menu
    items[3].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await menu.updateComplete;
    expect(selected).toEqual([{ value: "delete" }]);
    expect(menu.open).toBe(false);

    // Open with Space on trigger, then Escape closes and restores focus to trigger
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await menu.updateComplete;
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(items[0]);

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(trigger);

    // Open with Enter on trigger, then Tab closes
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await menu.updateComplete;
    expect(menu.open).toBe(true);

    items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await menu.updateComplete;
    expect(menu.open).toBe(false);
  });

  it("guards against trigger pointerdown light-dismiss race and cleans up on disconnect", async () => {
    const removeDocListenerSpy = vi.spyOn(document, "removeEventListener");
    const { menu, trigger } = buildMenu();
    await menu.updateComplete;

    const panel = menu.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
    const events: string[] = [];
    menu.addEventListener("gz-open", () => events.push("gz-open"));
    menu.addEventListener("gz-close", () => events.push("gz-close"));

    trigger.click();
    await menu.updateComplete;
    expect(menu.open).toBe(true);

    // Simulate native popover="auto" light-dismiss race on trigger click
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    const toggleEvent = new Event("toggle");
    Object.defineProperty(toggleEvent, "newState", { value: "closed" });
    panel?.dispatchEvent(toggleEvent);
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, composed: true }));
    trigger.click();
    await menu.updateComplete;

    expect(menu.open).toBe(false);
    expect(events).toEqual(["gz-open", "gz-close"]);

    menu.show();
    await menu.updateComplete;
    menu.remove();
    expect(removeDocListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
  });

  it("supports prefix typeahead, pointer hover-to-focus sync, accessible-when-disabled, and Escape focus restore", async () => {
    vi.useFakeTimers();
    try {
      const { menu, trigger, items } = buildMenu();
      items[2].accessibleWhenDisabled = true;
      await menu.updateComplete;
      await Promise.all(items.map((item) => item.updateComplete));

      const panel = menu.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
      const selected: MenuSelectDetail[] = [];
      menu.addEventListener("gz-select", (event) => {
        selected.push((event as CustomEvent<MenuSelectDetail>).detail);
      });

      // Open via pointer click -> panel focused, no item pre-focused
      trigger.click();
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(menu.shadowRoot?.activeElement).toBe(panel);

      // Moving pointer over enabled item focuses it; ArrowDown steps from hovered item
      items[0].dispatchEvent(new PointerEvent("pointermove", { bubbles: true, composed: true }));
      expect(document.activeElement).toBe(items[0]);

      items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(document.activeElement).toBe(items[1]);

      // accessible-when-disabled item (Archive) is arrow-navigable with aria-disabled="true"
      items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(document.activeElement).toBe(items[2]);
      expect(items[2].getAttribute("aria-disabled")).toBe("true");

      // Pressing Enter or Space or clicking on accessible-when-disabled item does NOT select or close
      items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      items[2].dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      items[2].click();
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(selected).toEqual([]);

      // Prefix typeahead wrapping from currentIndex + 1: from Archive (2), "d" -> Delete (3), "d" -> Duplicate (1)
      items[2].dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
      expect(document.activeElement).toBe(items[3]);
      items[3].dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
      expect(document.activeElement).toBe(items[1]);

      // Reset buffer after 500ms, then multi-char prefix "de" jumps directly to Delete
      vi.advanceTimersByTime(550);
      items[0].focus();
      items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
      expect(document.activeElement).toBe(items[1]);
      items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true }));
      expect(document.activeElement).toBe(items[3]);

      // Native popover toggle(newState: "closed") without outside pointerdown restores focus to trigger
      const toggleClose = new Event("toggle");
      Object.defineProperty(toggleClose, "newState", { value: "closed" });
      panel?.dispatchEvent(toggleClose);
      await menu.updateComplete;
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(trigger);

      // Outside pointerdown closes WITHOUT stealing focus back to trigger
      const outsideBtn = document.createElement("button");
      outsideBtn.textContent = "Outside";
      document.body.append(outsideBtn);

      trigger.click();
      await menu.updateComplete;
      expect(menu.open).toBe(true);

      outsideBtn.focus();
      outsideBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
      await menu.updateComplete;
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(outsideBtn);

      // Space inside active typeahead matches multi-word labels instead of activating item,
      // and Escape during IME composition does not close the menu.
      const multiMenu = document.createElement("gz-menu") as GzMenu;
      const multiTrigger = document.createElement("button");
      multiTrigger.slot = "trigger";
      multiTrigger.textContent = "File";
      const newTab = document.createElement("gz-menu-item") as GzMenuItem;
      newTab.value = "new-tab";
      newTab.textContent = "New tab";
      const newWindow = document.createElement("gz-menu-item") as GzMenuItem;
      newWindow.value = "new-window";
      newWindow.textContent = "New window";
      multiMenu.append(multiTrigger, newTab, newWindow);
      document.body.append(multiMenu);
      await multiMenu.updateComplete;
      await Promise.all([newTab.updateComplete, newWindow.updateComplete]);

      const multiSelected: MenuSelectDetail[] = [];
      multiMenu.addEventListener("gz-select", (event) => {
        multiSelected.push((event as CustomEvent<MenuSelectDetail>).detail);
      });

      multiTrigger.click();
      await multiMenu.updateComplete;
      const multiPanel = multiMenu.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
      for (const key of ["n", "e", "w", " ", "w"]) {
        multiPanel?.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
        );
      }
      expect(multiMenu.open).toBe(true);
      expect(multiSelected).toEqual([]);
      expect(document.activeElement).toBe(newWindow);

      newWindow.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          isComposing: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      await multiMenu.updateComplete;
      expect(multiMenu.open).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses danger tokens, concentric radius, unified focus highlight on gz-menu-item, separator hairline, and zero margins", () => {
    const menuCss = combinedStyles("gz-menu");
    const itemCss = combinedStyles("gz-menu-item");
    const dividerCss = combinedStyles("gz-menu-divider");

    expect(menuCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(itemCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(dividerCss).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);

    expect(menuCss).toContain("@starting-style");
    expect(menuCss).toContain("transition-behavior: allow-discrete");
    expect(itemCss).toContain(
      "border-radius: max(0px, calc(var(--gz-radius-lg) - var(--gz-space-1)))",
    );
    expect(itemCss).not.toContain(":hover");
    expect(itemCss).toContain("--gz-danger-fg");
    expect(itemCss).toContain("--gz-danger-bg");
    expect(dividerCss).toContain("--gz-border-subtle");
  });

  function buildNestedMenu(): {
    rootMenu: GzMenu;
    rootTrigger: HTMLButtonElement;
    analyticsItem: GzMenuItem;
    submenu: GzMenu;
    submenuTrigger: GzMenuItem;
    workflowsItem: GzMenuItem;
    schedulesItem: GzMenuItem;
    integrationsItem: GzMenuItem;
  } {
    const rootMenu = document.createElement("gz-menu") as GzMenu;
    rootMenu.label = "Products";

    const rootTrigger = document.createElement("button");
    rootTrigger.slot = "trigger";
    rootTrigger.type = "button";
    rootTrigger.textContent = "Products";

    const analyticsItem = document.createElement("gz-menu-item") as GzMenuItem;
    analyticsItem.value = "analytics";
    analyticsItem.textContent = "Analytics";

    const submenu = document.createElement("gz-menu") as GzMenu;
    submenu.label = "Automation";

    const submenuTrigger = document.createElement("gz-menu-item") as GzMenuItem;
    submenuTrigger.slot = "trigger";
    submenuTrigger.value = "automation";
    submenuTrigger.textContent = "Automation";

    const workflowsItem = document.createElement("gz-menu-item") as GzMenuItem;
    workflowsItem.value = "workflows";
    workflowsItem.textContent = "Workflows";

    const schedulesItem = document.createElement("gz-menu-item") as GzMenuItem;
    schedulesItem.value = "schedules";
    schedulesItem.textContent = "Schedules";

    submenu.append(submenuTrigger, workflowsItem, schedulesItem);

    const integrationsItem = document.createElement("gz-menu-item") as GzMenuItem;
    integrationsItem.value = "integrations";
    integrationsItem.textContent = "Integrations";

    rootMenu.append(rootTrigger, analyticsItem, submenu, integrationsItem);
    document.body.append(rootMenu);

    return {
      rootMenu,
      rootTrigger,
      analyticsItem,
      submenu,
      submenuTrigger,
      workflowsItem,
      schedulesItem,
      integrationsItem,
    };
  }

  it("configures submenu trigger ARIA, data-submenu, chevron arrow, and popover='manual'", async () => {
    const {
      rootMenu,
      rootTrigger,
      submenu,
      submenuTrigger,
      analyticsItem,
      workflowsItem,
      schedulesItem,
      integrationsItem,
    } = buildNestedMenu();
    await Promise.all([
      rootMenu.updateComplete,
      submenu.updateComplete,
      analyticsItem.updateComplete,
      submenuTrigger.updateComplete,
      workflowsItem.updateComplete,
      schedulesItem.updateComplete,
      integrationsItem.updateComplete,
    ]);

    expect(submenu.getAttribute("data-submenu")).toBe("true");
    expect(submenu.shadowRoot?.querySelector('[part="panel"]')?.getAttribute("popover")).toBe(
      "manual",
    );
    expect(rootMenu.shadowRoot?.querySelector('[part="panel"]')?.getAttribute("popover")).toBe(
      "auto",
    );

    expect(submenuTrigger.getAttribute("data-submenu")).toBe("true");
    expect(submenuTrigger.getAttribute("data-submenu-open")).toBe("false");
    expect(submenuTrigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(submenuTrigger.getAttribute("aria-expanded")).toBe("false");

    const arrow = submenuTrigger.shadowRoot?.querySelector('[part="submenu-arrow"]');
    expect(arrow).not.toBeNull();
    expect(arrow?.getAttribute("aria-hidden")).toBe("true");
    expect(arrow?.querySelector("svg")).not.toBeNull();
    expect(analyticsItem.shadowRoot?.querySelector('[part="submenu-arrow"]')).toBeNull();

    // Clicking submenu trigger opens submenu without closing root menu or emitting gz-select
    const selected: MenuSelectDetail[] = [];
    rootMenu.addEventListener("gz-select", (event) => {
      selected.push((event as CustomEvent<MenuSelectDetail>).detail);
    });

    rootTrigger.click();
    await rootMenu.updateComplete;
    expect(rootMenu.open).toBe(true);

    submenuTrigger.click();
    await submenu.updateComplete;
    expect(rootMenu.open).toBe(true);
    expect(submenu.open).toBe(true);
    expect(submenuTrigger.getAttribute("aria-expanded")).toBe("true");
    expect(submenuTrigger.getAttribute("data-submenu-open")).toBe("true");
    expect(selected).toEqual([]);
  });

  it("supports nested submenu keyboard navigation (ArrowDown, ArrowRight, ArrowLeft, Escape, Enter, Tab) and leaf selection bubbling", async () => {
    const {
      rootMenu,
      rootTrigger,
      analyticsItem,
      submenu,
      submenuTrigger,
      workflowsItem,
      schedulesItem,
      integrationsItem,
    } = buildNestedMenu();
    await Promise.all([
      rootMenu.updateComplete,
      submenu.updateComplete,
      analyticsItem.updateComplete,
      submenuTrigger.updateComplete,
      workflowsItem.updateComplete,
      schedulesItem.updateComplete,
      integrationsItem.updateComplete,
    ]);

    const selected: MenuSelectDetail[] = [];
    rootMenu.addEventListener("gz-select", (event) => {
      selected.push((event as CustomEvent<MenuSelectDetail>).detail);
    });

    // Open root menu with ArrowDown on trigger -> Analytics focused
    rootTrigger.focus();
    rootTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await rootMenu.updateComplete;
    expect(rootMenu.open).toBe(true);
    expect(document.activeElement).toBe(analyticsItem);

    // ArrowDown traverses leaf -> submenu trigger -> leaf in DOM order
    analyticsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(submenuTrigger);

    submenuTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(integrationsItem);

    // ArrowUp back to submenu trigger
    integrationsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(document.activeElement).toBe(submenuTrigger);

    // ArrowRight opens submenu and focuses its first item (Workflows)
    submenuTrigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await submenu.updateComplete;
    expect(rootMenu.open).toBe(true);
    expect(submenu.open).toBe(true);
    expect(document.activeElement).toBe(workflowsItem);
    expect(selected).toEqual([]);

    // ArrowDown inside submenu moves within submenu without affecting parent
    workflowsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(schedulesItem);

    // ArrowLeft closes ONLY the submenu and returns focus to submenuTrigger while parent stays open
    schedulesItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await submenu.updateComplete;
    expect(submenu.open).toBe(false);
    expect(rootMenu.open).toBe(true);
    expect(document.activeElement).toBe(submenuTrigger);
    expect(submenuTrigger.getAttribute("aria-expanded")).toBe("false");
    expect(submenuTrigger.getAttribute("data-submenu-open")).toBe("false");

    // Enter on submenuTrigger opens submenu and focuses first item without emitting gz-select
    submenuTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await submenu.updateComplete;
    expect(submenu.open).toBe(true);
    expect(rootMenu.open).toBe(true);
    expect(document.activeElement).toBe(workflowsItem);
    expect(selected).toEqual([]);

    // Escape inside submenu closes ONLY the submenu and returns focus to submenuTrigger
    workflowsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await submenu.updateComplete;
    expect(submenu.open).toBe(false);
    expect(rootMenu.open).toBe(true);
    expect(document.activeElement).toBe(submenuTrigger);

    // Space on submenuTrigger opens submenu, then selecting leaf item bubbles gz-select and closes tree
    submenuTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await submenu.updateComplete;
    expect(submenu.open).toBe(true);
    expect(document.activeElement).toBe(workflowsItem);

    workflowsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(schedulesItem);

    schedulesItem.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await Promise.all([submenu.updateComplete, rootMenu.updateComplete]);
    expect(selected).toEqual([{ value: "schedules" }]);
    expect(submenu.open).toBe(false);
    expect(rootMenu.open).toBe(false);
    expect(document.activeElement).toBe(rootTrigger);

    // Tab inside open submenu closes the entire menu tree cleanly
    rootTrigger.click();
    await rootMenu.updateComplete;
    submenuTrigger.focus();
    submenuTrigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await submenu.updateComplete;
    expect(rootMenu.open).toBe(true);
    expect(submenu.open).toBe(true);

    workflowsItem.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await Promise.all([submenu.updateComplete, rootMenu.updateComplete]);
    expect(submenu.open).toBe(false);
    expect(rootMenu.open).toBe(false);

    // Outside click closes both rootMenu and open submenu; pointerdown inside submenu does NOT close rootMenu
    rootTrigger.click();
    await rootMenu.updateComplete;
    submenuTrigger.click();
    await submenu.updateComplete;
    expect(rootMenu.open).toBe(true);
    expect(submenu.open).toBe(true);

    workflowsItem.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    await Promise.all([submenu.updateComplete, rootMenu.updateComplete]);
    expect(rootMenu.open).toBe(true);
    expect(submenu.open).toBe(true);

    const outside = document.createElement("button");
    outside.textContent = "Outside";
    document.body.append(outside);
    outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    await Promise.all([submenu.updateComplete, rootMenu.updateComplete]);
    expect(submenu.open).toBe(false);
    expect(rootMenu.open).toBe(false);
  });

  it("maintains submenu hover via 4-corner safe polygon on diagonal path, closes after 50ms stop, and closes immediately outside", async () => {
    vi.useFakeTimers();
    try {
      const {
        rootMenu,
        rootTrigger,
        analyticsItem,
        submenu,
        submenuTrigger,
        workflowsItem,
        schedulesItem,
        integrationsItem,
      } = buildNestedMenu();
      await Promise.all([
        rootMenu.updateComplete,
        submenu.updateComplete,
        analyticsItem.updateComplete,
        submenuTrigger.updateComplete,
        workflowsItem.updateComplete,
        schedulesItem.updateComplete,
        integrationsItem.updateComplete,
      ]);

      const submenuPanel = submenu.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
      expect(submenuPanel).not.toBeNull();
      if (!submenuPanel) {
        return;
      }

      // Parent menu sits around x=[20..200], submenu opens to the right at x=[204..384], y=[80..240]
      vi.spyOn(submenuPanel, "getBoundingClientRect").mockReturnValue(makeRect(204, 80, 180, 160));

      rootTrigger.click();
      await rootMenu.updateComplete;
      expect(rootMenu.open).toBe(true);

      // 1. Diagonal path: hover submenuTrigger at (100, 100) -> opens submenu, keeps focus on trigger
      submenuTrigger.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 100,
          bubbles: true,
          composed: true,
        }),
      );
      await submenu.updateComplete;
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      // Move diagonally across sibling (Integrations) with a natural curved arc inside the fixed
      // leave-point 4-corner polygon (a shrinking-origin polygon would wrongly drop the second step)
      integrationsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 130,
          clientY: 105,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(20);
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      integrationsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 145,
          clientY: 155,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(20);
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      // Enter the submenu panel -> clears idle timer and focuses hovered submenu item
      workflowsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 230,
          clientY: 180,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(100);
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(workflowsItem);

      // 2. Stop path (50ms): hover submenuTrigger again, move onto sibling inside polygon, stop 50ms
      submenuTrigger.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 100,
          bubbles: true,
          composed: true,
        }),
      );
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      integrationsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 140,
          clientY: 130,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(49);
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      vi.advanceTimersByTime(1);
      await submenu.updateComplete;
      expect(submenu.open).toBe(false);
      expect(document.activeElement).toBe(integrationsItem);

      // 3. Outside polygon onto a sibling (150ms grace): grazing Analytics briefly does not drop
      // the submenu if the pointer recovers into the submenu, and staying switches after 150ms.
      submenuTrigger.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 100,
          bubbles: true,
          composed: true,
        }),
      );
      await submenu.updateComplete;
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(submenuTrigger);

      analyticsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 50,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(80);
      expect(submenu.open).toBe(true);

      // Recovering into the submenu cancels the 150ms hide grace timer
      workflowsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 230,
          clientY: 100,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(200);
      expect(submenu.open).toBe(true);
      expect(document.activeElement).toBe(workflowsItem);

      // Staying on Analytics outside the polygon closes after 150ms and focuses Analytics
      analyticsItem.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 50,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(149);
      expect(submenu.open).toBe(true);
      vi.advanceTimersByTime(1);
      await submenu.updateComplete;
      expect(submenu.open).toBe(false);
      expect(document.activeElement).toBe(analyticsItem);

      // 4. Outside polygon into blank space (300ms grace): tolerates brief overshoot past the panel
      submenuTrigger.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100,
          clientY: 100,
          bubbles: true,
          composed: true,
        }),
      );
      await submenu.updateComplete;
      expect(submenu.open).toBe(true);

      document.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 450,
          clientY: 120,
          bubbles: true,
          composed: true,
        }),
      );
      vi.advanceTimersByTime(250);
      expect(submenu.open).toBe(true);
      vi.advanceTimersByTime(50);
      await submenu.updateComplete;
      expect(submenu.open).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("safe-polygon geometry", () => {
  it("keeps diagonal paths from trigger to submenu bottom-right corner inside the 4-corner hull", () => {
    const rect = { left: 204, right: 384, top: 80, bottom: 240 };
    const polygon = computeSafePolygon([100, 100], rect, 2);

    expect(polygon.length).toBe(5);
    expect(isPointInPolygon([140, 130], polygon)).toBe(true);
    expect(isPointInPolygon([180, 185], polygon)).toBe(true);
    expect(isPointInPolygon([204, 240], polygon)).toBe(true);
    // Point directly on polygon edge (origin -> bottom-left expanded corner [202, 242])
    expect(isPointInPolygon([151, 171], polygon)).toBe(true);
  });

  it("keeps straight paths from far end of a wide trigger to far corner of a submenu inside (4-corner advantage over 2-corner triangle)", () => {
    const rect = { left: 200, right: 400, top: 200, bottom: 320 };
    const origin = [50, 160] as const;
    const polygon = computeSafePolygon(origin, rect, 2);

    // Straight line from (50, 160) to far top-right corner (400, 200) passes through (180, 175).
    // A naive 2-corner triangle using only the two left corners (200, 200) and (200, 320) would reject (180, 175).
    expect(isPointInPolygon([180, 175], polygon)).toBe(true);
    expect(isPointInPolygon([260, 184], polygon)).toBe(true);
    // Straight line from (50, 160) to bottom-left corner (200, 320) also stays inside
    expect(isPointInPolygon([125, 240], polygon)).toBe(true);
  });

  it("rejects points moving straight up, down, or left away from the submenu and validates rect checks", () => {
    const rect = { left: 204, right: 384, top: 80, bottom: 240 };
    const polygon = computeSafePolygon([100, 100], rect, 2);

    expect(isPointInPolygon([100, 50], polygon)).toBe(false);
    expect(isPointInPolygon([100, 140], polygon)).toBe(false);
    expect(isPointInPolygon([60, 100], polygon)).toBe(false);
    expect(isPointInPolygon([150, 50], polygon)).toBe(false);

    expect(isPointInRect([250, 150], rect)).toBe(true);
    expect(isPointInRect([203, 150], rect, 0)).toBe(false);
    expect(isPointInRect([203, 150], rect, 2)).toBe(true);
  });
});

describe("gz-breadcrumb and gz-breadcrumb-item", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nav aria-label, links for non-current items, aria-current='page' on last item, and hides last separator", async () => {
    const breadcrumb = document.createElement("gz-breadcrumb") as GzBreadcrumb;

    const home = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    home.href = "/";
    home.textContent = "Home";

    const settings = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    settings.href = "/settings";
    settings.target = "_blank";
    settings.textContent = "Settings";

    const security = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    security.textContent = "Security";

    breadcrumb.append(home, settings, security);
    document.body.append(breadcrumb);
    await breadcrumb.updateComplete;
    await Promise.all([home.updateComplete, settings.updateComplete, security.updateComplete]);

    const nav = breadcrumb.shadowRoot?.querySelector<HTMLElement>('[part="nav"]');
    const list = breadcrumb.shadowRoot?.querySelector<HTMLElement>('[part="list"]');
    expect(nav?.tagName.toLowerCase()).toBe("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Breadcrumb");
    expect(list?.tagName.toLowerCase()).toBe("ol");

    // Non-last items render <a> and visible chevron separator
    const homeLink = home.shadowRoot?.querySelector<HTMLAnchorElement>('[part="link"]');
    expect(homeLink?.getAttribute("href")).toBe("/");
    expect(homeLink?.hasAttribute("aria-current")).toBe(false);
    expect(home.hasAttribute("data-last")).toBe(false);
    const homeSep = home.shadowRoot?.querySelector<HTMLElement>('[part="separator"]');
    expect(homeSep?.getAttribute("aria-hidden")).toBe("true");
    expect(homeSep?.hidden).toBe(false);
    expect(homeSep?.querySelector("svg")).not.toBeNull();

    const settingsLink = settings.shadowRoot?.querySelector<HTMLAnchorElement>('[part="link"]');
    expect(settingsLink?.getAttribute("target")).toBe("_blank");
    expect(settingsLink?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(settings.hasAttribute("data-last")).toBe(false);

    // Last item renders <span> with aria-current="page" and hidden separator
    expect(security.shadowRoot?.querySelector('[part="link"]')).toBeNull();
    const currentEl = security.shadowRoot?.querySelector<HTMLElement>('[part="current"]');
    expect(currentEl?.tagName.toLowerCase()).toBe("span");
    expect(currentEl?.getAttribute("aria-current")).toBe("page");
    expect(security.hasAttribute("data-last")).toBe(true);
    expect(security.shadowRoot?.querySelector<HTMLElement>('[part="separator"]')?.hidden).toBe(
      true,
    );
  });

  it("supports custom aria-label, explicit current attribute overriding href, and dynamic slot updates", async () => {
    const breadcrumb = document.createElement("gz-breadcrumb") as GzBreadcrumb;
    breadcrumb.label = "Workspace path";

    const first = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    first.href = "/org";
    first.textContent = "Org";

    const second = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    second.href = "/org/billing";
    second.current = true;
    second.textContent = "Billing";

    breadcrumb.append(first, second);
    document.body.append(breadcrumb);
    await breadcrumb.updateComplete;
    await Promise.all([first.updateComplete, second.updateComplete]);

    expect(breadcrumb.shadowRoot?.querySelector("nav")?.getAttribute("aria-label")).toBe(
      "Workspace path",
    );
    // Explicit current renders <span> even when href is present
    expect(second.shadowRoot?.querySelector("a")).toBeNull();
    expect(second.shadowRoot?.querySelector('[part="current"]')?.getAttribute("aria-current")).toBe(
      "page",
    );
    expect(second.hasAttribute("data-last")).toBe(true);

    // Dynamically appending a third item moves data-last to the new last item
    second.current = false;
    const third = document.createElement("gz-breadcrumb-item") as GzBreadcrumbItem;
    third.textContent = "Invoices";
    breadcrumb.append(third);
    breadcrumb.shadowRoot?.querySelector("slot")?.dispatchEvent(new Event("slotchange"));
    await breadcrumb.updateComplete;
    await Promise.all([second.updateComplete, third.updateComplete]);

    expect(second.hasAttribute("data-last")).toBe(false);
    expect(second.shadowRoot?.querySelector("a")?.getAttribute("href")).toBe("/org/billing");
    expect(third.hasAttribute("data-last")).toBe(true);
    expect(third.shadowRoot?.querySelector('[part="current"]')?.getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("contains zero margin rules across gz-breadcrumb and gz-breadcrumb-item", () => {
    expect(combinedStyles("gz-breadcrumb")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
    expect(combinedStyles("gz-breadcrumb-item")).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
  });
});

describe("navigation and overlay CSS invariants", () => {
  it("contains zero margin CSS declarations across all 6 custom elements and no active scale on list items", () => {
    const tags = [
      "gz-drawer",
      "gz-menu",
      "gz-menu-item",
      "gz-menu-divider",
      "gz-breadcrumb",
      "gz-breadcrumb-item",
    ];
    for (const tag of tags) {
      const cssText = combinedStyles(tag);
      expect(cssText.length, `${tag} should define component styles`).toBeGreaterThan(0);
      expect(cssText, `${tag} must not contain margin CSS declarations`).not.toMatch(
        /\bmargin(?:-[a-z-]+)?\s*:/i,
      );
      if (tag !== "gz-drawer") {
        expect(cssText, `${tag} must not use :active transform scale`).not.toMatch(
          /:active[^{]*\{[^}]*scale\(/i,
        );
      }
    }
  });
});
