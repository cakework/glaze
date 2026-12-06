import "./gz-toast.js";
import type { GzToaster, ToastOptions, ToastVariant } from "./gz-toast.js";

export type { ToastOptions, ToastVariant };

function findToaster(): GzToaster | null {
  if (typeof document === "undefined") {
    return null;
  }
  return document.querySelector<GzToaster>("gz-toaster");
}

function ensureToaster(): GzToaster | null {
  if (typeof document === "undefined") {
    return null;
  }
  const existing = findToaster();
  if (existing) {
    return existing;
  }
  const toaster = document.createElement("gz-toaster") as GzToaster;
  document.body.append(toaster);
  return toaster;
}

export const toast = {
  show(options: ToastOptions): string {
    const toaster = ensureToaster();
    if (!toaster) {
      return options.id ?? "";
    }
    return toaster.add(options);
  },

  dismiss(id: string): void {
    findToaster()?.dismiss(id);
  },

  clear(): void {
    findToaster()?.clear();
  },
};
