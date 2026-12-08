import {
  autoUpdate,
  computePosition,
  flip,
  type Middleware,
  offset,
  type Placement,
  shift,
} from "@floating-ui/dom";
import { type CSSResult, css } from "lit";

export interface PopoverCapableElement extends HTMLElement {
  showPopover(): void;
  hidePopover(): void;
}

export function supportsPopover(el: HTMLElement): el is PopoverCapableElement {
  return (
    typeof (el as Partial<PopoverCapableElement>).showPopover === "function" &&
    typeof (el as Partial<PopoverCapableElement>).hidePopover === "function"
  );
}

export function isPopoverOpen(el: HTMLElement): boolean {
  try {
    return el.matches(":popover-open");
  } catch {
    return false;
  }
}

export function showPopoverSafe(el: HTMLElement): void {
  if (supportsPopover(el) && !isPopoverOpen(el)) {
    try {
      el.showPopover();
    } catch {
      // Fallback to .is-open fixed positioning when native popover throws
    }
  }
}

export function hidePopoverSafe(el: HTMLElement): void {
  if (supportsPopover(el) && isPopoverOpen(el)) {
    try {
      el.hidePopover();
    } catch {
      // Ignore native popover hide errors
    }
  }
}

export interface TriggerClickSuppressor {
  arm(doc: Document | null | undefined): void;
  consume(): boolean;
  clear(): void;
}

export function createTriggerClickSuppressor(): TriggerClickSuppressor {
  let suppressed = false;
  let resetTimer: ReturnType<typeof setTimeout> | undefined;
  let boundDoc: Document | null = null;

  function removePointerUpListeners(): void {
    if (!boundDoc) {
      return;
    }
    boundDoc.removeEventListener("pointerup", handlePointerEnd, true);
    boundDoc.removeEventListener("pointercancel", handlePointerEnd, true);
    boundDoc = null;
  }

  function handlePointerEnd(): void {
    removePointerUpListeners();
    if (resetTimer !== undefined) {
      clearTimeout(resetTimer);
    }
    resetTimer = setTimeout(() => {
      resetTimer = undefined;
      suppressed = false;
    }, 0);
  }

  const clear = (): void => {
    suppressed = false;
    if (resetTimer !== undefined) {
      clearTimeout(resetTimer);
      resetTimer = undefined;
    }
    removePointerUpListeners();
  };

  const arm = (doc: Document | null | undefined): void => {
    if (resetTimer !== undefined) {
      clearTimeout(resetTimer);
      resetTimer = undefined;
    }
    suppressed = true;
    removePointerUpListeners();
    if (!doc) {
      return;
    }
    boundDoc = doc;
    doc.addEventListener("pointerup", handlePointerEnd, {
      capture: true,
      once: true,
    });
    doc.addEventListener("pointercancel", handlePointerEnd, {
      capture: true,
      once: true,
    });
  };

  const consume = (): boolean => {
    if (!suppressed) {
      return false;
    }
    clear();
    return true;
  };

  return { arm, consume, clear };
}

export interface FloatingPositionOptions {
  placement: Placement | (() => Placement);
  offset?: number | (() => number);
  shiftPadding?: number;
  middleware?: Middleware[];
  isOpen: () => boolean;
}

export async function updateFloatingPosition(
  trigger: HTMLElement,
  panel: HTMLElement,
  options: FloatingPositionOptions,
): Promise<void> {
  if (!options.isOpen()) {
    return;
  }

  const placementValue =
    typeof options.placement === "function" ? options.placement() : options.placement;
  const offsetValue =
    typeof options.offset === "function" ? options.offset() : (options.offset ?? 6);
  const middleware = options.middleware ?? [
    offset(offsetValue),
    flip(),
    shift({ padding: options.shiftPadding ?? 8 }),
  ];

  const { x, y, placement } = await computePosition(trigger, panel, {
    placement: placementValue,
    strategy: "fixed",
    middleware,
  });

  if (!options.isOpen()) {
    return;
  }

  panel.style.left = `${x}px`;
  panel.style.top = `${y}px`;
  panel.dataset.placement = placement;
}

export function startFloatingPosition(
  trigger: HTMLElement,
  panel: HTMLElement,
  options: FloatingPositionOptions,
): () => void {
  let active = true;
  const guardedOptions: FloatingPositionOptions = {
    ...options,
    isOpen: () => active && options.isOpen(),
  };

  const cleanup = autoUpdate(trigger, panel, () => {
    void updateFloatingPosition(trigger, panel, guardedOptions);
  });

  return () => {
    active = false;
    cleanup();
  };
}

export const floatingPanelBaseStyles: CSSResult = css`
  .panel {
    position: fixed;
    inset: auto;
    left: 0;
    top: 0;
    z-index: var(--gz-z-dropdown, 100);
    display: none;
    border: 0;
    border-radius: var(--gz-radius-lg);
    background-color: var(--gz-bg-elevated);
    color: var(--gz-fg-primary);
    box-shadow: var(--gz-shadow-md);
    font-family: var(--gz-font-sans);
    font-size: var(--gz-text-sm);
    line-height: 1.5;
    transform-origin: top center;
    opacity: 0;
    transition-property: opacity, transform, display, overlay;
    transition-duration: var(--gz-duration-fast);
    transition-timing-function: var(--gz-ease-out);
    transition-behavior: allow-discrete;
  }

  .panel[data-placement="top"] {
    transform-origin: bottom center;
  }

  .panel[data-placement="top-start"] {
    transform-origin: bottom left;
  }

  .panel[data-placement="top-end"] {
    transform-origin: bottom right;
  }

  .panel[data-placement="bottom"] {
    transform-origin: top center;
  }

  .panel[data-placement="bottom-start"] {
    transform-origin: top left;
  }

  .panel[data-placement="bottom-end"] {
    transform-origin: top right;
  }

  .panel[data-placement="left"] {
    transform-origin: right center;
  }

  .panel[data-placement="left-start"] {
    transform-origin: right top;
  }

  .panel[data-placement="left-end"] {
    transform-origin: right bottom;
  }

  .panel[data-placement="right"] {
    transform-origin: left center;
  }

  .panel[data-placement="right-start"] {
    transform-origin: left top;
  }

  .panel[data-placement="right-end"] {
    transform-origin: left bottom;
  }

  @media (forced-colors: active) {
    .panel {
      outline: 1px solid CanvasText;
      outline-offset: -1px;
    }
  }

  .panel:focus {
    outline: none;
  }

  .panel.is-open {
    display: block;
    opacity: 1;
    transition-duration: var(--gz-duration-base);
    transition-timing-function: var(--gz-ease-out);
  }

  .panel:popover-open {
    display: block;
    opacity: 1;
    transition-duration: var(--gz-duration-base);
    transition-timing-function: var(--gz-ease-out);
  }

  @starting-style {
    .panel.is-open {
      opacity: 0;
    }

    .panel:popover-open {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .panel {
      --_gz-panel-x: 0px;
      --_gz-panel-y: -4px;
      transform: translate(var(--_gz-panel-x), var(--_gz-panel-y)) scale(0.96);
    }

    .panel[data-placement^="top"] {
      --_gz-panel-x: 0px;
      --_gz-panel-y: 4px;
    }

    .panel[data-placement^="bottom"] {
      --_gz-panel-x: 0px;
      --_gz-panel-y: -4px;
    }

    .panel[data-placement^="left"] {
      --_gz-panel-x: 4px;
      --_gz-panel-y: 0px;
    }

    .panel[data-placement^="right"] {
      --_gz-panel-x: -4px;
      --_gz-panel-y: 0px;
    }

    .panel.is-open {
      transform: translate(0, 0) scale(1);
    }

    .panel:popover-open {
      transform: translate(0, 0) scale(1);
    }

    @starting-style {
      .panel.is-open {
        transform: translate(var(--_gz-panel-x), var(--_gz-panel-y)) scale(0.96);
      }

      .panel:popover-open {
        transform: translate(var(--_gz-panel-x), var(--_gz-panel-y)) scale(0.96);
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .panel,
    .panel.is-open {
      transition-duration: 100ms !important;
    }

    .panel:popover-open {
      transition-duration: 100ms !important;
    }
  }
`;
