const FOCUSABLE_CUSTOM_TAGS = new Set([
  "gz-button",
  "gz-input",
  "gz-select",
  "gz-textarea",
  "gz-checkbox",
  "gz-switch",
  "gz-radio",
]);

const OVERLAY_HOST_TAGS = new Set(["gz-menu", "gz-popover"]);

let lastFocusReturnAt = -Infinity;

export function getDeepActiveElement(root: Document | ShadowRoot = document): HTMLElement | null {
  let active: Element | null = root?.activeElement ?? null;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active instanceof HTMLElement ? active : null;
}

export function containsDeep(container: Node, target: Node | null): boolean {
  let current: Node | null = target;
  while (current) {
    if (current === container) {
      return true;
    }
    if (current.parentNode) {
      current = current.parentNode;
    } else if (typeof ShadowRoot !== "undefined" && current instanceof ShadowRoot) {
      current = current.host;
    } else {
      return false;
    }
  }
  return false;
}

function matchesPopoverOpen(element: Element): boolean {
  try {
    return element.matches(":popover-open");
  } catch {
    return false;
  }
}

function isOpenOverlayElement(element: Element): boolean {
  if (matchesPopoverOpen(element)) {
    return true;
  }

  if (
    element.hasAttribute("popover") &&
    (element.classList.contains("is-open") || element.getAttribute("data-open") === "true")
  ) {
    return true;
  }

  if (OVERLAY_HOST_TAGS.has(element.localName)) {
    const host = element as HTMLElement & { open?: boolean };
    return (
      host.open === true ||
      element.hasAttribute("open") ||
      Boolean(element.shadowRoot?.querySelector(".panel.is-open"))
    );
  }

  if (element.localName === "gz-tooltip") {
    return Boolean(
      element.shadowRoot?.querySelector('.tooltip.is-open, .tooltip[data-open="true"]'),
    );
  }

  return false;
}

export function isEventInsideOpenOverlay(event: Event, excludeElement?: Element): boolean {
  for (const node of event.composedPath()) {
    if (node === excludeElement) {
      break;
    }
    if (node instanceof Element && isOpenOverlayElement(node)) {
      return true;
    }
  }
  return false;
}

export function markFocusReturn(): void {
  lastFocusReturnAt = performance.now();
}

export function wasFocusRecentlyReturned(windowMs = 200): boolean {
  if (lastFocusReturnAt === -Infinity) {
    return false;
  }
  const elapsed = performance.now() - lastFocusReturnAt;
  return elapsed >= 0 && elapsed <= windowMs;
}

export function _resetFocusReturn(): void {
  lastFocusReturnAt = -Infinity;
}

export function restoreFocus(element: HTMLElement | null): void {
  if (!element?.isConnected || typeof element.focus !== "function") {
    return;
  }
  markFocusReturn();
  try {
    element.focus({ preventScroll: true });
  } catch {
    element.focus();
  }
}

function isElementVisible(element: HTMLElement): boolean {
  if (
    element.hidden ||
    element.hasAttribute("inert") ||
    element.getAttribute("aria-hidden") === "true"
  ) {
    return false;
  }
  if (typeof getComputedStyle === "function") {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
  }
  return true;
}

function isElementDisabled(element: HTMLElement): boolean {
  if (element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true") {
    return true;
  }
  return (element as HTMLElement & { disabled?: boolean }).disabled === true;
}

function parseTabIndex(element: HTMLElement): number | null {
  const attr = element.getAttribute("tabindex");
  if (attr === null) {
    return null;
  }
  const parsed = Number.parseInt(attr, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function isTabbableElement(element: HTMLElement): boolean {
  if (isElementDisabled(element)) {
    return false;
  }

  const tabIndex = parseTabIndex(element);
  if (tabIndex !== null) {
    return tabIndex >= 0;
  }

  const tag = element.localName;
  if (FOCUSABLE_CUSTOM_TAGS.has(tag)) {
    return true;
  }

  switch (tag) {
    case "button":
    case "select":
    case "textarea":
    case "iframe":
    case "summary":
      return true;
    case "input":
      return (element as HTMLInputElement).type !== "hidden";
    case "a":
    case "area":
      return element.hasAttribute("href");
    case "audio":
    case "video":
      return element.hasAttribute("controls");
    default:
      break;
  }

  const contentEditable = element.getAttribute("contenteditable");
  return contentEditable !== null && contentEditable !== "false";
}

function isAutofocusCandidate(element: HTMLElement): boolean {
  if (!element.hasAttribute("autofocus") || isElementDisabled(element)) {
    return false;
  }
  return isTabbableElement(element) || parseTabIndex(element) !== null;
}

export interface FindFirstFocusableOptions {
  exclude?: (element: HTMLElement) => boolean;
}

export function findFirstFocusable(
  root: HTMLElement,
  options?: FindFirstFocusableOptions,
): HTMLElement | null {
  let firstAutofocus: HTMLElement | null = null;
  let firstTabbable: HTMLElement | null = null;
  const visited = new Set<Element>();

  const walkChildren = (nodes: Iterable<Element>): void => {
    for (const node of nodes) {
      if (firstAutofocus) {
        return;
      }
      if (visited.has(node)) {
        continue;
      }
      visited.add(node);

      if (typeof HTMLSlotElement !== "undefined" && node instanceof HTMLSlotElement) {
        walkChildren(node.assignedElements({ flatten: true }));
        continue;
      }

      if (!(node instanceof HTMLElement)) {
        continue;
      }

      if (options?.exclude?.(node)) {
        continue;
      }

      if (!isElementVisible(node)) {
        continue;
      }

      if (isAutofocusCandidate(node)) {
        firstAutofocus = node;
        return;
      }

      if (!firstTabbable && isTabbableElement(node)) {
        firstTabbable = node;
      }

      walkChildren(Array.from(node.children));
    }
  };

  walkChildren(Array.from(root.children));
  return firstAutofocus ?? firstTabbable;
}
