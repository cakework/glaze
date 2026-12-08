import {
  containsDeep,
  getDeepActiveElement,
  isEventInsideOpenOverlay,
  restoreFocus,
} from "./focus.js";

interface NativeDialogCloseDetail {
  returnValue: string;
}

function isPointerOutsideRect(event: MouseEvent, rect: DOMRect): boolean {
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

function supportsClosedBy(): boolean {
  return typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;
}

export interface NativeDialogHost extends HTMLElement {
  open: boolean;
  dismissible: boolean;
}

export interface NativeDialogControllerOptions {
  getDialog: () => HTMLDialogElement | undefined;
  emitOpenEvent?: boolean;
  fallbackOnEmptyReturnValue?: boolean;
}

export class NativeDialogController {
  private readonly host: NativeDialogHost;
  private readonly getDialog: () => HTMLDialogElement | undefined;
  private readonly emitOpenEvent: boolean;
  private readonly fallbackOnEmptyReturnValue: boolean;
  private isDialogOpen = false;
  private pendingOpenEvent = false;
  private pressedOutside = false;
  private previouslyFocused: HTMLElement | null = null;

  constructor(host: NativeDialogHost, options: NativeDialogControllerOptions) {
    this.host = host;
    this.getDialog = options.getDialog;
    this.emitOpenEvent = options.emitOpenEvent ?? false;
    this.fallbackOnEmptyReturnValue = options.fallbackOnEmptyReturnValue ?? false;
  }

  get isOpen(): boolean {
    return this.isDialogOpen;
  }

  handleConnected(): void {
    if (this.host.open && this.getDialog() && !this.isDialogOpen) {
      this.openNativeDialog(false);
    }
  }

  handleDisconnected(): void {
    this.pressedOutside = false;
    this.isDialogOpen = false;
    this.pendingOpenEvent = false;
    this.previouslyFocused = null;
  }

  handleFirstUpdated(): void {
    if (this.host.open) {
      const emitEvent = this.pendingOpenEvent;
      this.pendingOpenEvent = false;
      this.openNativeDialog(emitEvent);
    }
  }

  handleOpenChanged(): void {
    if (this.host.open) {
      if (!this.isDialogOpen || !this.emitOpenEvent) {
        this.pendingOpenEvent = false;
        this.openNativeDialog(true);
      }
    } else if (this.isDialogOpen) {
      this.close();
    }
  }

  show(): void {
    if (this.emitOpenEvent && this.host.open && this.isDialogOpen) {
      return;
    }
    this.host.open = true;
    if (this.getDialog()) {
      this.openNativeDialog(true);
    } else if (this.emitOpenEvent) {
      this.pendingOpenEvent = true;
    }
  }

  close(returnValue?: string): void {
    const dialog = this.getDialog();
    const wasOpen = this.isDialogOpen || Boolean(dialog?.open) || this.host.open;
    if (!wasOpen) {
      return;
    }

    const resolvedValue =
      returnValue !== undefined
        ? returnValue || (this.fallbackOnEmptyReturnValue ? (dialog?.returnValue ?? "") : "")
        : (dialog?.returnValue ?? "");
    const previousFocus = this.previouslyFocused;
    this.previouslyFocused = null;
    this.isDialogOpen = false;
    this.pendingOpenEvent = false;
    this.pressedOutside = false;

    if (dialog) {
      if (dialog.open) {
        if (typeof dialog.close === "function") {
          dialog.close(returnValue);
        } else {
          dialog.removeAttribute("open");
        }
      }
      dialog.returnValue = "";
    }

    this.host.open = false;
    restoreFocus(previousFocus);
    this.emitClose(resolvedValue);
  }

  private openNativeDialog(emitEvent: boolean): void {
    const dialog = this.getDialog();
    if (!dialog || !this.host.isConnected) {
      return;
    }

    const wasOpen = this.isDialogOpen;
    if (!wasOpen) {
      const active = getDeepActiveElement(this.host.ownerDocument);
      this.previouslyFocused =
        active && active !== this.host.ownerDocument?.body && !containsDeep(this.host, active)
          ? active
          : null;
    }

    if (!dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }

    this.isDialogOpen = true;

    if (this.emitOpenEvent && emitEvent && !wasOpen) {
      this.host.dispatchEvent(
        new CustomEvent("gz-open", {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  private emitClose(returnValue: string): void {
    this.host.dispatchEvent(
      new CustomEvent<NativeDialogCloseDetail>("gz-close", {
        bubbles: true,
        composed: true,
        detail: { returnValue },
      }),
    );
  }

  readonly handleCloseButtonClick = (): void => {
    if (!this.host.dismissible) {
      return;
    }
    this.close("");
  };

  readonly handleNativeCancel = (event: Event): void => {
    const cancelEvent = new CustomEvent("gz-cancel", {
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    if (!this.host.dismissible) {
      event.preventDefault();
      this.host.dispatchEvent(cancelEvent);
      return;
    }

    const allowed = this.host.dispatchEvent(cancelEvent);
    if (!allowed) {
      event.preventDefault();
    }
  };

  readonly handleNativeClose = (): void => {
    const dialog = this.getDialog();
    if (!this.isDialogOpen || dialog?.open) {
      if (dialog && !dialog.open) {
        dialog.returnValue = "";
      }
      return;
    }

    const returnValue = dialog?.returnValue ?? "";
    const previousFocus = this.previouslyFocused;
    this.previouslyFocused = null;
    if (dialog) {
      dialog.returnValue = "";
    }
    this.isDialogOpen = false;
    this.pressedOutside = false;
    this.host.open = false;
    restoreFocus(previousFocus);
    this.emitClose(returnValue);
  };

  readonly handlePointerDown = (event: PointerEvent): void => {
    const dialog = this.getDialog();
    if (
      !dialog ||
      !this.host.dismissible ||
      !this.host.open ||
      supportsClosedBy() ||
      isEventInsideOpenOverlay(event, dialog)
    ) {
      this.pressedOutside = false;
      return;
    }
    this.pressedOutside = isPointerOutsideRect(event, dialog.getBoundingClientRect());
  };

  readonly handlePointerUp = (event: PointerEvent): void => {
    const dialog = this.getDialog();
    if (
      !dialog ||
      !this.host.dismissible ||
      !this.host.open ||
      supportsClosedBy() ||
      isEventInsideOpenOverlay(event, dialog)
    ) {
      this.pressedOutside = false;
      return;
    }
    const shouldDismiss =
      this.pressedOutside && isPointerOutsideRect(event, dialog.getBoundingClientRect());
    this.pressedOutside = false;
    if (!shouldDismiss) {
      return;
    }

    const cancelEvent = new CustomEvent("gz-cancel", {
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (this.host.dispatchEvent(cancelEvent)) {
      this.close("");
    }
  };

  readonly handlePointerCancel = (): void => {
    this.pressedOutside = false;
  };
}
