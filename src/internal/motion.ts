export interface ElementSize {
  width: number;
  height?: number;
}

export interface AnimateElementSizeOptions {
  duration?: number;
  easing?: string;
  previous?: Animation | null;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function animateElementSize(
  el: HTMLElement,
  from: ElementSize,
  to: ElementSize,
  options?: AnimateElementSizeOptions,
): Animation | null {
  if (options?.previous && typeof options.previous.cancel === "function") {
    options.previous.cancel();
  }

  if (prefersReducedMotion() || typeof el.animate !== "function") {
    return null;
  }

  if (from.width <= 0 || to.width <= 0) {
    return null;
  }

  const widthChanged = Math.abs(from.width - to.width) >= 0.5;
  const heightChanged =
    from.height !== undefined &&
    to.height !== undefined &&
    from.height > 0 &&
    to.height > 0 &&
    Math.abs(from.height - to.height) >= 0.5;

  if (!widthChanged && !heightChanged) {
    return null;
  }

  const fromFrame: Keyframe = {};
  const toFrame: Keyframe = {};

  if (widthChanged) {
    fromFrame.width = `${from.width}px`;
    toFrame.width = `${to.width}px`;
  }

  if (heightChanged && from.height !== undefined && to.height !== undefined) {
    fromFrame.height = `${from.height}px`;
    toFrame.height = `${to.height}px`;
  }

  const animation =
    el.animate([fromFrame, toFrame], {
      duration: options?.duration ?? 240,
      easing: options?.easing ?? "cubic-bezier(0.4, 0, 0.2, 1)",
    }) ?? null;
  animation?.finished?.catch(() => {});
  return animation;
}
