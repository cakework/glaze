import { getDeepActiveElement } from "./focus.js";
import {
  computeSafePolygon,
  isPointInPolygon,
  isPointInRect,
  type Point,
  type RectLike,
} from "./safe-polygon.js";

export const SAFE_POLYGON_IDLE_MS = 50;
export const SAFE_POLYGON_BUFFER_PX = 6;
export const SUBMENU_SIBLING_HIDE_MS = 150;
export const SUBMENU_OUTSIDE_HIDE_MS = 300;

export interface SubmenuHoverHost<TItem extends HTMLElement, TSubmenu> {
  isOpen(): boolean;
  isPanelEvent(event: Event): boolean;
  getPanelRect(): RectLike | null;
  getActiveSubmenu(): TSubmenu | null;
  isSubmenuOpen(submenu: TSubmenu): boolean;
  getSubmenuPanelRect(submenu: TSubmenu): RectLike | null;
  getSubmenuTriggerItem(submenu: TSubmenu): TItem | null;
  isPointerInSubmenuTree(submenu: TSubmenu, event: Event, point: Point): boolean;
  getMenuItems(): TItem[];
  findMenuItemFromEvent(event: Event): TItem | null;
  findClosestMenuItem(node: Node | null): TItem | null;
  getChildSubmenuForItem(item: TItem): TSubmenu | null;
  isItemInteractive(item: TItem): boolean;
  focusItem(item: TItem): void;
  openSubmenuOnHover(submenu: TSubmenu): void;
  closeActiveSubmenu(): void;
  getOwnerDocument(): Document | null | undefined;
}

export class SubmenuHoverController<TItem extends HTMLElement, TSubmenu> {
  private readonly host: SubmenuHoverHost<TItem, TSubmenu>;
  private safeOrigin: Point | null = null;
  private safeIdleTimer?: ReturnType<typeof setTimeout>;
  private submenuHideTimer?: ReturnType<typeof setTimeout>;
  private submenuHideDelayMs = 0;
  private lastPointerPos: Point | null = null;
  private safePendingItem: TItem | null = null;
  private hasSafePolygonDocListener = false;
  private lastHandledPointerEvent: Event | null = null;

  constructor(host: SubmenuHoverHost<TItem, TSubmenu>) {
    this.host = host;
  }

  isPointerInTree(event: Event, point: Point): boolean {
    if (!this.host.isOpen()) {
      return false;
    }
    if (this.host.isPanelEvent(event)) {
      return true;
    }
    const panelRect = this.host.getPanelRect();
    if (panelRect && isPointInRect(point, panelRect, SAFE_POLYGON_BUFFER_PX)) {
      return true;
    }
    const active = this.host.getActiveSubmenu();
    return active ? this.host.isPointerInSubmenuTree(active, event, point) : false;
  }

  clear(): void {
    this.safeOrigin = null;
    this.lastPointerPos = null;
    this.safePendingItem = null;
    this.lastHandledPointerEvent = null;
    this.clearSafeIdleTimer();
    this.clearSubmenuHideTimer();
    this.removeSafePolygonDocListener();
  }

  handleHostPointer(event: PointerEvent | MouseEvent): void {
    if (!this.host.isOpen()) {
      return;
    }

    const point: Point = [event.clientX, event.clientY];
    const activeSub = this.host.getActiveSubmenu();
    if (
      activeSub &&
      this.host.isSubmenuOpen(activeSub) &&
      this.host.isPointerInSubmenuTree(activeSub, event, point)
    ) {
      if (event.type === "pointermove") {
        this.lastHandledPointerEvent = event;
      }
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      return;
    }

    const item = this.host.findMenuItemFromEvent(event);
    if (!item || !this.host.isItemInteractive(item)) {
      return;
    }

    if (event.type === "pointermove") {
      this.lastHandledPointerEvent = event;
    }

    const childSubmenu = this.host.getChildSubmenuForItem(item);

    if (activeSub && this.host.isSubmenuOpen(activeSub) && childSubmenu !== activeSub) {
      if (this.shouldKeepActiveSubmenuForPoint(point)) {
        this.advanceSafePolygon(point, item);
        return;
      }
      this.scheduleSubmenuHide(SUBMENU_SIBLING_HIDE_MS, point, item);
      return;
    }

    if (getDeepActiveElement(this.host.getOwnerDocument() ?? undefined) !== item) {
      this.host.focusItem(item);
    }

    if (childSubmenu) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      this.safeOrigin = point;
      this.lastPointerPos = point;
      this.host.openSubmenuOnHover(childSubmenu);
      this.ensureSafePolygonDocListener();
    }
  }

  private clearSafeIdleTimer(): void {
    if (this.safeIdleTimer !== undefined) {
      clearTimeout(this.safeIdleTimer);
      this.safeIdleTimer = undefined;
    }
  }

  private clearSubmenuHideTimer(): void {
    if (this.submenuHideTimer !== undefined) {
      clearTimeout(this.submenuHideTimer);
      this.submenuHideTimer = undefined;
      this.submenuHideDelayMs = 0;
    }
  }

  private ensureSafePolygonDocListener(): void {
    if (this.hasSafePolygonDocListener || typeof document === "undefined") {
      return;
    }
    this.hasSafePolygonDocListener = true;
    document.addEventListener("pointermove", this.handleDocumentPointerMove);
  }

  private removeSafePolygonDocListener(): void {
    if (!this.hasSafePolygonDocListener || typeof document === "undefined") {
      return;
    }
    this.hasSafePolygonDocListener = false;
    document.removeEventListener("pointermove", this.handleDocumentPointerMove);
  }

  private shouldKeepActiveSubmenuForPoint(point: Point): boolean {
    const active = this.host.getActiveSubmenu();
    if (!active || !this.host.isSubmenuOpen(active) || !this.safeOrigin) {
      return false;
    }
    const panelRect = this.host.getSubmenuPanelRect(active);
    if (!panelRect) {
      return false;
    }
    const polygon = computeSafePolygon(this.safeOrigin, panelRect, SAFE_POLYGON_BUFFER_PX);
    return isPointInPolygon(point, polygon);
  }

  private advanceSafePolygon(point: Point, pendingItem: TItem | null): void {
    // Keep safeOrigin anchored at the trigger exit point so natural curved diagonal paths
    // do not shrink the corridor out from under the pointer.
    this.lastPointerPos = point;
    this.safePendingItem = pendingItem;
    this.clearSubmenuHideTimer();
    this.ensureSafePolygonDocListener();
    this.clearSafeIdleTimer();
    this.safeIdleTimer = setTimeout(() => {
      this.safeIdleTimer = undefined;
      this.handleSafePolygonIdle();
    }, SAFE_POLYGON_IDLE_MS);
  }

  private scheduleSubmenuHide(delayMs: number, point: Point, pendingItem: TItem | null): void {
    this.lastPointerPos = point;
    this.safePendingItem = pendingItem;
    this.clearSafeIdleTimer();
    this.ensureSafePolygonDocListener();

    // Do not keep pushing back an already-running hide timer on every pointermove,
    // unless transitioning from a longer blank-space delay to a shorter sibling delay.
    if (this.submenuHideTimer !== undefined && this.submenuHideDelayMs <= delayMs) {
      return;
    }

    this.clearSubmenuHideTimer();
    this.submenuHideDelayMs = delayMs;
    this.submenuHideTimer = setTimeout(() => {
      this.submenuHideTimer = undefined;
      this.submenuHideDelayMs = 0;
      this.completePendingSubmenuSwitch();
    }, delayMs);
  }

  private findItemAtPoint(point: Point): TItem | null {
    const items = this.host.getMenuItems();
    if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
      const el = document.elementFromPoint(point[0], point[1]);
      const item = this.host.findClosestMenuItem(el);
      if (item && items.includes(item)) {
        return item;
      }
    }
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && isPointInRect(point, rect, 0)) {
        return item;
      }
    }
    return null;
  }

  private handleSafePolygonIdle(): void {
    if (!this.host.isOpen()) {
      this.clear();
      return;
    }

    const items = this.host.getMenuItems();
    const activeSub = this.host.getActiveSubmenu();
    const activeTrigger = activeSub ? this.host.getSubmenuTriggerItem(activeSub) : null;
    const resolvedItem =
      (this.safePendingItem?.isConnected && items.includes(this.safePendingItem)
        ? this.safePendingItem
        : null) ?? (this.lastPointerPos ? this.findItemAtPoint(this.lastPointerPos) : null);

    // If the pointer stopped in empty gap space (not over a sibling item), fall back to the
    // forgiving outside hide delay instead of snapping shut after 50 ms.
    if (!resolvedItem || resolvedItem === activeTrigger) {
      if (this.lastPointerPos) {
        this.scheduleSubmenuHide(SUBMENU_OUTSIDE_HIDE_MS, this.lastPointerPos, null);
      }
      return;
    }

    this.completePendingSubmenuSwitch();
  }

  private completePendingSubmenuSwitch(): void {
    if (!this.host.isOpen()) {
      this.clear();
      return;
    }

    const pendingItem = this.safePendingItem;
    const lastPos = this.lastPointerPos;
    this.host.closeActiveSubmenu();

    const items = this.host.getMenuItems();
    const resolvedItem =
      (pendingItem?.isConnected && items.includes(pendingItem) ? pendingItem : null) ??
      (lastPos ? this.findItemAtPoint(lastPos) : null);

    if (!resolvedItem || !this.host.isItemInteractive(resolvedItem)) {
      return;
    }

    if (getDeepActiveElement(this.host.getOwnerDocument() ?? undefined) !== resolvedItem) {
      this.host.focusItem(resolvedItem);
    }

    const nextSubmenu = this.host.getChildSubmenuForItem(resolvedItem);
    if (nextSubmenu) {
      this.safeOrigin = lastPos;
      this.lastPointerPos = lastPos;
      this.host.openSubmenuOnHover(nextSubmenu);
      this.ensureSafePolygonDocListener();
    }
  }

  private readonly handleDocumentPointerMove = (event: PointerEvent): void => {
    if (event === this.lastHandledPointerEvent) {
      this.lastHandledPointerEvent = null;
      return;
    }

    const activeSub = this.host.getActiveSubmenu();
    if (!this.host.isOpen() || !activeSub || !this.host.isSubmenuOpen(activeSub)) {
      this.clear();
      return;
    }

    const point: Point = [event.clientX, event.clientY];
    if (this.host.isPointerInSubmenuTree(activeSub, event, point)) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      return;
    }

    const activeTrigger = this.host.getSubmenuTriggerItem(activeSub);
    if (activeTrigger && event.composedPath().includes(activeTrigger)) {
      this.safePendingItem = null;
      this.clearSafeIdleTimer();
      this.clearSubmenuHideTimer();
      this.safeOrigin = point;
      this.lastPointerPos = point;
      return;
    }

    if (this.shouldKeepActiveSubmenuForPoint(point)) {
      this.advanceSafePolygon(point, null);
      return;
    }

    this.scheduleSubmenuHide(SUBMENU_OUTSIDE_HIDE_MS, point, null);
  };
}
