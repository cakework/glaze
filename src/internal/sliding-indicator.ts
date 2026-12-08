export interface SlidingIndicatorOptions {
  getContainer: () => HTMLElement | null | undefined;
  getIndicator: () => HTMLElement | null | undefined;
  getActiveElement: () => HTMLElement | null | undefined;
  onResize?: () => void;
}

export interface SlidingIndicatorUpdateOptions {
  activeElement?: HTMLElement | null;
  animate?: boolean;
  forceSnap?: boolean;
}

const WIDTH_JITTER_THRESHOLD_PX = 0.5;

export class SlidingIndicatorController {
  readonly #host: HTMLElement;
  readonly #options: SlidingIndicatorOptions;
  #resizeObserver?: ResizeObserver;
  #observedContainer: HTMLElement | null = null;
  #observedActive: HTMLElement | null = null;
  #fontsReadyBound = false;
  #ready = false;
  #lastContainerWidth = 0;
  #lastActiveLeft = 0;
  #lastActiveWidth = 0;
  #animateFrame: number | null = null;

  constructor(host: HTMLElement, options: SlidingIndicatorOptions) {
    this.#host = host;
    this.#options = options;
  }

  observe(): void {
    this.#bindFontsReady();
    const container = this.#options.getContainer();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    if (!container) {
      this.#resizeObserver?.disconnect();
      this.#resizeObserver = undefined;
      this.#observedContainer = null;
      this.#observedActive = null;
      return;
    }
    if (this.#observedContainer === container && this.#resizeObserver) {
      return;
    }
    if (this.#observedContainer && this.#observedContainer !== container) {
      this.#cancelAnimationFrame();
      this.#ready = false;
      this.#lastContainerWidth = 0;
      this.#lastActiveLeft = 0;
      this.#lastActiveWidth = 0;
    }
    this.#resizeObserver?.disconnect();
    this.#observedActive = null;
    this.#resizeObserver = new ResizeObserver(() => {
      this.#options.onResize?.();
      const currentContainer = this.#options.getContainer();
      const active = this.#options.getActiveElement();
      const containerRect = currentContainer?.getBoundingClientRect();
      const activeRect = active?.getBoundingClientRect();
      const width = containerRect?.width ?? 0;
      const activeLeft =
        currentContainer && containerRect && activeRect
          ? activeRect.left -
            containerRect.left -
            currentContainer.clientLeft +
            currentContainer.scrollLeft
          : 0;
      const activeWidth = activeRect?.width ?? 0;
      if (
        this.#ready &&
        Math.abs(width - this.#lastContainerWidth) < WIDTH_JITTER_THRESHOLD_PX &&
        Math.abs(activeLeft - this.#lastActiveLeft) < WIDTH_JITTER_THRESHOLD_PX &&
        Math.abs(activeWidth - this.#lastActiveWidth) < WIDTH_JITTER_THRESHOLD_PX
      ) {
        return;
      }
      this.update({ forceSnap: true });
    });
    this.#resizeObserver.observe(container);
    this.#observedContainer = container;
  }

  update(options: SlidingIndicatorUpdateOptions = {}): void {
    const container = this.#options.getContainer();
    const indicator = this.#options.getIndicator();
    if (!container || !indicator) {
      return;
    }

    const active =
      options.activeElement !== undefined
        ? options.activeElement
        : this.#options.getActiveElement();
    this.#syncObservedActive(active ?? null);
    if (!active) {
      this.#clear(container, indicator);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (activeRect.width <= 0 || containerRect.width <= 0) {
      this.#clear(container, indicator);
      return;
    }

    const left = activeRect.left - containerRect.left - container.clientLeft + container.scrollLeft;
    const shouldSnap = !this.#ready || Boolean(options.forceSnap);
    if (shouldSnap) {
      container.dataset.animate = "false";
    } else if (options.animate) {
      container.dataset.animate = "true";
    }
    container.dataset.hasIndicator = "true";
    indicator.style.transform = `translateX(${left}px)`;
    indicator.style.width = `${activeRect.width}px`;
    this.#ready = true;
    this.#lastContainerWidth = containerRect.width;
    this.#lastActiveLeft = left;
    this.#lastActiveWidth = activeRect.width;
    if (shouldSnap) {
      this.#armAnimation();
    }
  }

  disconnect(): void {
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = undefined;
    this.#observedContainer = null;
    this.#observedActive = null;
    this.#cancelAnimationFrame();
    this.#ready = false;
    this.#lastContainerWidth = 0;
    this.#lastActiveLeft = 0;
    this.#lastActiveWidth = 0;
  }

  #bindFontsReady(): void {
    if (this.#fontsReadyBound || typeof document === "undefined" || !document.fonts?.ready) {
      return;
    }
    this.#fontsReadyBound = true;
    void document.fonts.ready.then(() => {
      if (this.#host.isConnected) {
        this.update({ forceSnap: true });
      }
    });
  }

  #syncObservedActive(active: HTMLElement | null): void {
    if (!this.#resizeObserver || active === this.#observedActive) {
      return;
    }
    if (this.#observedActive) {
      this.#resizeObserver.unobserve(this.#observedActive);
    }
    this.#observedActive = active;
    if (active) {
      this.#resizeObserver.observe(active);
    }
  }

  #clear(container: HTMLElement, indicator: HTMLElement): void {
    this.#cancelAnimationFrame();
    container.dataset.animate = "false";
    container.dataset.hasIndicator = "false";
    this.#ready = false;
    this.#lastContainerWidth = 0;
    this.#lastActiveLeft = 0;
    this.#lastActiveWidth = 0;
    indicator.style.transform = "";
    indicator.style.width = "";
  }

  #cancelAnimationFrame(): void {
    if (this.#animateFrame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.#animateFrame);
      this.#animateFrame = null;
    }
  }

  #armAnimation(): void {
    if (typeof requestAnimationFrame !== "function") {
      return;
    }
    this.#cancelAnimationFrame();
    this.#animateFrame = requestAnimationFrame(() => {
      this.#animateFrame = null;
      const container = this.#options.getContainer();
      if (this.#host.isConnected && this.#ready && container) {
        container.dataset.animate = "true";
      }
    });
  }
}
