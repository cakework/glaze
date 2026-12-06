import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export interface TabsChangeDetail {
  value: string;
}

let tabIdCounter = 0;

function nextTabId(prefix: string): string {
  tabIdCounter += 1;
  return `${prefix}-${tabIdCounter}`;
}

export class GzTab extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        height: var(--gz-control-md);
        padding: 0 var(--gz-space-3);
        border-radius: var(--gz-radius-sm);
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        user-select: none;
        cursor: pointer;
        transition:
          color var(--gz-duration-fast) var(--gz-ease-out),
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      :host(:hover:not([disabled]):not([aria-disabled="true"])) {
        color: var(--gz-fg-primary);
      }

      :host([selected]) {
        color: var(--gz-fg-primary);
      }

      :host([selected])::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 2px;
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-accent);
        opacity: var(--gz-tab-selected-indicator-opacity, 1);
        pointer-events: none;
      }

      :host(:focus-visible) {
        outline: 2px solid var(--gz-accent);
        outline-offset: -2px;
        box-shadow: inset 0 0 0 3px var(--gz-focus-ring);
      }

      :host([disabled]),
      :host([aria-disabled="true"]) {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .label {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1_5);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true, attribute: "accessible-when-disabled" })
  accessibleWhenDisabled = false;

  @property({ type: Boolean, reflect: true })
  selected = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "tab");
    }
    if (!this.hasAttribute("slot") && this.parentElement?.localName === "gz-tabs") {
      this.setAttribute("slot", "tab");
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    const disabledChanged =
      changedProperties.has("disabled") && changedProperties.get("disabled") !== undefined;
    const accessibleWhenDisabledChanged =
      changedProperties.has("accessibleWhenDisabled") &&
      changedProperties.get("accessibleWhenDisabled") !== undefined;
    const valueChanged =
      changedProperties.has("value") && changedProperties.get("value") !== undefined;
    if (disabledChanged || accessibleWhenDisabledChanged || valueChanged) {
      const parent = this.closest("gz-tabs") as GzTabs | null;
      parent?.syncTabs();
    }
  }

  protected override render(): TemplateResult {
    return html`<span class="label" part="label"><slot></slot></span>`;
  }
}

export class GzTabPanel extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
      }

      :host(:focus-visible) {
        outline: 2px solid var(--gz-accent);
        outline-offset: -2px;
        box-shadow: inset 0 0 0 3px var(--gz-focus-ring);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: Boolean, reflect: true })
  active = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "tabpanel");
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    const valueChanged =
      changedProperties.has("value") && changedProperties.get("value") !== undefined;
    if (valueChanged) {
      const parent = this.closest("gz-tabs") as GzTabs | null;
      parent?.syncTabs();
    }
  }

  protected override render(): TemplateResult {
    return html`<slot></slot>`;
  }
}

export class GzTabs extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-4);
      }

      .tablist-wrap {
        position: relative;
        display: flex;
        align-items: center;
        width: 100%;
        min-width: 0;
        border-bottom: 1px solid var(--gz-border-default);
      }

      .tablist {
        position: relative;
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        min-width: 0;
        gap: var(--gz-space-1);
        overflow-x: auto;
        scrollbar-width: none;
        scroll-padding-inline: var(--gz-space-8);
      }

      .tablist::-webkit-scrollbar {
        display: none;
      }

      .tablist[data-fade-start="true"][data-fade-end="false"] {
        -webkit-mask-image: linear-gradient(to right, transparent 0, black 28px);
        mask-image: linear-gradient(to right, transparent 0, black 28px);
      }

      .tablist[data-fade-start="false"][data-fade-end="true"] {
        -webkit-mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
        mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
      }

      .tablist[data-fade-start="true"][data-fade-end="true"] {
        -webkit-mask-image: linear-gradient(
          to right,
          transparent 0,
          black 28px,
          black calc(100% - 28px),
          transparent 100%
        );
        mask-image: linear-gradient(
          to right,
          transparent 0,
          black 28px,
          black calc(100% - 28px),
          transparent 100%
        );
      }

      .scroll-btn-wrap {
        display: none;
        position: absolute;
        top: calc(50% - 1px);
        z-index: 2;
        align-items: center;
        transform: translateY(-50%);
      }

      .scroll-btn-wrap-start {
        left: 0;
      }

      .scroll-btn-wrap-end {
        right: 0;
      }

      @media (hover: hover) {
        .tablist {
          scroll-padding-inline: 3.5rem;
        }

        .tablist[data-fade-start="true"][data-fade-end="false"] {
          -webkit-mask-image: linear-gradient(
            to right,
            transparent 0,
            transparent 32px,
            black 56px
          );
          mask-image: linear-gradient(to right, transparent 0, transparent 32px, black 56px);
        }

        .tablist[data-fade-start="false"][data-fade-end="true"] {
          -webkit-mask-image: linear-gradient(
            to right,
            black calc(100% - 56px),
            transparent calc(100% - 32px),
            transparent 100%
          );
          mask-image: linear-gradient(
            to right,
            black calc(100% - 56px),
            transparent calc(100% - 32px),
            transparent 100%
          );
        }

        .tablist[data-fade-start="true"][data-fade-end="true"] {
          -webkit-mask-image: linear-gradient(
            to right,
            transparent 0,
            transparent 32px,
            black 56px,
            black calc(100% - 56px),
            transparent calc(100% - 32px),
            transparent 100%
          );
          mask-image: linear-gradient(
            to right,
            transparent 0,
            transparent 32px,
            black 56px,
            black calc(100% - 56px),
            transparent calc(100% - 32px),
            transparent 100%
          );
        }

        .scroll-btn-wrap {
          display: inline-flex;
        }
      }

      .scroll-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-md);
        background-color: var(--gz-bg-subtle);
        color: var(--gz-fg-secondary);
        cursor: pointer;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          opacity var(--gz-duration-fast) var(--gz-ease-out);
      }

      .scroll-btn:hover:not(:disabled) {
        background-color: var(--gz-bg-surface);
        border-color: var(--gz-border-strong);
        color: var(--gz-fg-primary);
      }

      .scroll-btn:active:not(:disabled) {
        background-color: var(--gz-bg-active);
      }

      .scroll-btn:disabled {
        opacity: 0.4;
        cursor: default;
      }

      .tablist[data-has-indicator="true"] {
        --gz-tab-selected-indicator-opacity: 0;
      }

      .indicator {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 2px;
        border-radius: var(--gz-radius-full);
        background-color: var(--gz-accent);
        pointer-events: none;
        opacity: 0;
      }

      .tablist[data-animate="true"] .indicator {
        transition:
          transform var(--gz-duration-base) var(--gz-ease-in-out),
          width var(--gz-duration-base) var(--gz-ease-in-out);
      }

      .tablist[data-has-indicator="true"] .indicator {
        opacity: 1;
      }

      .panels {
        display: block;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = "";

  @property({ type: String })
  label = "";

  @state()
  private canScrollStart = false;

  @state()
  private canScrollEnd = false;

  @state()
  private hoveredScrollButton: "start" | "end" | null = null;

  @query(".tablist")
  private tablistEl?: HTMLDivElement;

  @query(".indicator")
  private indicatorEl?: HTMLDivElement;

  @query('slot[name="tab"]')
  private tabSlotEl?: HTMLSlotElement;

  @query("slot:not([name])")
  private panelSlotEl?: HTMLSlotElement;

  private resizeObserver?: ResizeObserver;
  private indicatorReady = false;
  private lastContainerWidth = 0;
  private animateFrame: number | null = null;
  private previousActiveValue = "";

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.handleClick);
    this.addEventListener("keydown", this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.handleClick);
    this.removeEventListener("keydown", this.handleKeyDown);
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    if (this.animateFrame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.animateFrame);
      this.animateFrame = null;
    }
    this.indicatorReady = false;
    this.lastContainerWidth = 0;
    this.hoveredScrollButton = null;
    super.disconnectedCallback();
  }

  private armIndicatorAnimation(): void {
    if (typeof requestAnimationFrame !== "function") {
      return;
    }
    if (this.animateFrame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.animateFrame);
    }
    this.animateFrame = requestAnimationFrame(() => {
      this.animateFrame = null;
      if (this.isConnected && this.indicatorReady && this.tablistEl) {
        this.tablistEl.dataset.animate = "true";
      }
    });
  }

  protected override willUpdate(): void {
    if (!this.value) {
      const firstEnabled = this.getTabs().find((tab) => !tab.disabled);
      if (firstEnabled) {
        this.value = firstEnabled.value;
      }
    }
  }

  protected override firstUpdated(): void {
    if (typeof ResizeObserver !== "undefined" && this.tablistEl) {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateOverflowState();
        const width = this.tablistEl?.getBoundingClientRect().width ?? 0;
        if (this.indicatorReady && Math.abs(width - this.lastContainerWidth) < 0.5) {
          return;
        }
        this.updateIndicator(undefined, false, true);
      });
      this.resizeObserver.observe(this.tablistEl);
    }
    this.syncTabs();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("value")) {
      this.syncTabs();
    }
  }

  private getTabs(): GzTab[] {
    if (this.tabSlotEl) {
      const assigned = this.tabSlotEl
        .assignedElements({ flatten: true })
        .filter((el): el is GzTab => el instanceof GzTab);
      if (assigned.length > 0) {
        return assigned;
      }
    }
    return Array.from(this.children).filter((el): el is GzTab => el instanceof GzTab);
  }

  private getPanels(): GzTabPanel[] {
    if (this.panelSlotEl) {
      const assigned = this.panelSlotEl
        .assignedElements({ flatten: true })
        .filter((el): el is GzTabPanel => el instanceof GzTabPanel);
      if (assigned.length > 0) {
        return assigned;
      }
    }
    return Array.from(this.children).filter((el): el is GzTabPanel => el instanceof GzTabPanel);
  }

  syncTabs(): void {
    const tabs = this.getTabs();
    const panels = this.getPanels();

    const panelsByValue = new Map<string, GzTabPanel>();
    for (const panel of panels) {
      if (!panel.id) {
        panel.id = nextTabId("gz-tab-panel");
      }
      if (panel.value) {
        panelsByValue.set(panel.value, panel);
      }
    }

    const tabsByValue = new Map<string, GzTab>();
    for (const tab of tabs) {
      if (!tab.id) {
        tab.id = nextTabId("gz-tab");
      }
      if (tab.value) {
        tabsByValue.set(tab.value, tab);
      }
    }

    const activeTab =
      tabs.find((tab) => tab.value === this.value && !tab.disabled) ??
      tabs.find((tab) => !tab.disabled);
    const tabbableTab =
      activeTab ?? tabs.find((tab) => !tab.disabled || tab.accessibleWhenDisabled);
    const activeValue = activeTab?.value ?? "";
    const didSwitch =
      Boolean(this.previousActiveValue) &&
      Boolean(activeValue) &&
      this.previousActiveValue !== activeValue;

    for (const tab of tabs) {
      const isSelected = tab === activeTab;
      const matchingPanel = panelsByValue.get(tab.value);

      if (tab.selected !== isSelected) {
        tab.selected = isSelected;
      }
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
      tab.setAttribute("tabindex", tab === tabbableTab ? "0" : "-1");

      if (tab.disabled) {
        tab.setAttribute("aria-disabled", "true");
      } else {
        tab.removeAttribute("aria-disabled");
      }

      if (matchingPanel) {
        tab.setAttribute("aria-controls", matchingPanel.id);
      } else {
        tab.removeAttribute("aria-controls");
      }
    }

    for (const panel of panels) {
      const isActive = Boolean(activeValue) && panel.value === activeValue;
      const matchingTab = tabsByValue.get(panel.value);

      if (panel.active !== isActive) {
        panel.active = isActive;
      }
      panel.setAttribute("role", "tabpanel");
      panel.hidden = !isActive;
      if (isActive) {
        panel.setAttribute("tabindex", "0");
      } else {
        panel.removeAttribute("tabindex");
      }

      if (matchingTab) {
        panel.setAttribute("aria-labelledby", matchingTab.id);
      } else {
        panel.removeAttribute("aria-labelledby");
      }
    }

    this.previousActiveValue = activeValue;

    this.updateIndicator(activeTab, didSwitch);
  }

  private updateIndicator(selectedTab?: GzTab, animate = false, forceSnap = false): void {
    const tablist = this.tablistEl;
    const indicator = this.indicatorEl;
    if (!tablist || !indicator) {
      return;
    }

    const active =
      selectedTab ??
      this.getTabs().find((tab) => tab.value === this.value && !tab.disabled) ??
      this.getTabs().find((tab) => !tab.disabled);

    if (!active) {
      tablist.dataset.animate = "false";
      tablist.dataset.hasIndicator = "false";
      this.indicatorReady = false;
      indicator.style.transform = "";
      indicator.style.width = "";
      return;
    }

    const listRect = tablist.getBoundingClientRect();
    const tabRect = active.getBoundingClientRect();
    if (tabRect.width > 0 && listRect.width > 0) {
      const left = tabRect.left - listRect.left + tablist.scrollLeft - tablist.clientLeft;
      const shouldSnap = !this.indicatorReady || forceSnap;
      if (shouldSnap) {
        tablist.dataset.animate = "false";
      } else if (animate) {
        tablist.dataset.animate = "true";
      }
      tablist.dataset.hasIndicator = "true";
      indicator.style.transform = `translateX(${left}px)`;
      indicator.style.width = `${tabRect.width}px`;
      this.indicatorReady = true;
      this.lastContainerWidth = listRect.width;
      if (shouldSnap) {
        this.armIndicatorAnimation();
      }
    } else {
      tablist.dataset.animate = "false";
      tablist.dataset.hasIndicator = "false";
      this.indicatorReady = false;
      this.lastContainerWidth = 0;
      indicator.style.transform = "";
      indicator.style.width = "";
    }
  }

  private updateOverflowState(): void {
    const tablist = this.tablistEl;
    if (!tablist) {
      return;
    }

    const maxScroll = Math.max(0, tablist.scrollWidth - tablist.clientWidth);
    const nextStart = tablist.scrollLeft > 1;
    const nextEnd = maxScroll > 1 && tablist.scrollLeft < maxScroll - 1;

    if (this.canScrollStart !== nextStart) {
      this.canScrollStart = nextStart;
    }
    if (this.canScrollEnd !== nextEnd) {
      this.canScrollEnd = nextEnd;
    }
  }

  private scrollTabs(direction: -1 | 1): void {
    const tablist = this.tablistEl;
    if (!tablist) {
      return;
    }
    if (direction < 0 && !this.canScrollStart) {
      return;
    }
    if (direction > 0 && !this.canScrollEnd) {
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const distance = Math.max(120, Math.round(tablist.clientWidth * 0.7));
    const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";

    if (typeof tablist.scrollBy === "function") {
      tablist.scrollBy({ left: direction * distance, behavior });
    } else {
      tablist.scrollLeft += direction * distance;
    }
  }

  private readonly handleScroll = (): void => {
    this.updateOverflowState();
  };

  private handleScrollButtonEnter(side: "start" | "end"): void {
    this.hoveredScrollButton = side;
  }

  private handleScrollButtonLeave(side: "start" | "end"): void {
    if (this.hoveredScrollButton === side) {
      this.hoveredScrollButton = null;
    }
  }

  private handleSlotChange(): void {
    if (!this.value) {
      const firstEnabled = this.getTabs().find((tab) => !tab.disabled);
      if (firstEnabled) {
        this.value = firstEnabled.value;
      }
    }
    this.syncTabs();
    this.updateOverflowState();
  }

  private findEventTab(event: Event): GzTab | undefined {
    const tabs = this.getTabs();
    for (const node of event.composedPath()) {
      if (node instanceof GzTab && tabs.includes(node)) {
        return node;
      }
    }
    const target = event.target instanceof Element ? event.target.closest("gz-tab") : null;
    if (target instanceof GzTab && tabs.includes(target)) {
      return target;
    }
    return undefined;
  }

  private activateTab(tab: GzTab, shouldFocus: boolean): void {
    if (tab.disabled) {
      return;
    }

    const changed = this.value !== tab.value;
    this.value = tab.value;
    this.syncTabs();

    if (shouldFocus) {
      tab.focus();
    }
    tab.scrollIntoView?.({ block: "nearest", inline: "nearest" });

    if (changed) {
      this.dispatchEvent(
        new CustomEvent<TabsChangeDetail>("gz-change", {
          bubbles: true,
          composed: true,
          detail: { value: tab.value },
        }),
      );
    }
  }

  private focusTab(tab: GzTab): void {
    if (!tab.disabled) {
      this.activateTab(tab, true);
      return;
    }
    if (!tab.accessibleWhenDisabled) {
      return;
    }
    for (const item of this.getTabs()) {
      item.setAttribute("tabindex", item === tab ? "0" : "-1");
    }
    tab.focus();
    tab.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const tab = this.findEventTab(event);
    if (!tab || tab.disabled) {
      return;
    }
    this.activateTab(tab, false);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const targetTab = this.findEventTab(event);
    if (!targetTab) {
      return;
    }

    const focusableTabs = this.getTabs().filter(
      (tab) => !tab.disabled || tab.accessibleWhenDisabled,
    );
    if (focusableTabs.length === 0) {
      return;
    }

    const targetIndex = focusableTabs.indexOf(targetTab);
    const currentIndex =
      targetIndex !== -1
        ? targetIndex
        : Math.max(
            0,
            focusableTabs.findIndex((tab) => tab.value === this.value),
          );

    switch (event.key) {
      case "ArrowRight": {
        event.preventDefault();
        const nextIndex = (currentIndex + 1) % focusableTabs.length;
        this.focusTab(focusableTabs[nextIndex]);
        break;
      }
      case "ArrowLeft": {
        event.preventDefault();
        const prevIndex = (currentIndex - 1 + focusableTabs.length) % focusableTabs.length;
        this.focusTab(focusableTabs[prevIndex]);
        break;
      }
      case "Home": {
        event.preventDefault();
        this.focusTab(focusableTabs[0]);
        break;
      }
      case "End": {
        event.preventDefault();
        this.focusTab(focusableTabs[focusableTabs.length - 1]);
        break;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        if (!targetTab.disabled) {
          this.activateTab(targetTab, true);
        }
        break;
      }
      default:
        break;
    }
  };

  protected override render(): TemplateResult {
    const showStartButton = this.canScrollStart || this.hoveredScrollButton === "start";
    const showEndButton = this.canScrollEnd || this.hoveredScrollButton === "end";

    return html`
      <div class="tablist-wrap" part="tablist-wrap">
        ${
          showStartButton
            ? html`
                <span
                  class="scroll-btn-wrap scroll-btn-wrap-start"
                  @pointerenter=${() => this.handleScrollButtonEnter("start")}
                  @pointerleave=${() => this.handleScrollButtonLeave("start")}
                >
                  <button
                    class="scroll-btn scroll-btn-start"
                    part="scroll-button"
                    type="button"
                    tabindex="-1"
                    aria-hidden="true"
                    ?disabled=${!this.canScrollStart}
                    @pointerenter=${() => this.handleScrollButtonEnter("start")}
                    @pointerleave=${() => this.handleScrollButtonLeave("start")}
                    @click=${() => this.scrollTabs(-1)}
                  >
                    ${icons.chevronLeft}
                  </button>
                </span>
              `
            : nothing
        }
        <div
          class="tablist"
          part="tablist"
          role="tablist"
          aria-label=${this.label || nothing}
          data-overflow-start=${this.canScrollStart ? "true" : "false"}
          data-overflow-end=${this.canScrollEnd ? "true" : "false"}
          data-fade-start=${showStartButton ? "true" : "false"}
          data-fade-end=${showEndButton ? "true" : "false"}
          @scroll=${this.handleScroll}
        >
          <slot name="tab" @slotchange=${this.handleSlotChange}></slot>
          <div class="indicator" part="indicator" aria-hidden="true"></div>
        </div>
        ${
          showEndButton
            ? html`
                <span
                  class="scroll-btn-wrap scroll-btn-wrap-end"
                  @pointerenter=${() => this.handleScrollButtonEnter("end")}
                  @pointerleave=${() => this.handleScrollButtonLeave("end")}
                >
                  <button
                    class="scroll-btn scroll-btn-end"
                    part="scroll-button"
                    type="button"
                    tabindex="-1"
                    aria-hidden="true"
                    ?disabled=${!this.canScrollEnd}
                    @pointerenter=${() => this.handleScrollButtonEnter("end")}
                    @pointerleave=${() => this.handleScrollButtonLeave("end")}
                    @click=${() => this.scrollTabs(1)}
                  >
                    ${icons.chevronRight}
                  </button>
                </span>
              `
            : nothing
        }
      </div>
      <div class="panels" part="panels">
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}

defineElement("gz-tab", GzTab);
defineElement("gz-tab-panel", GzTabPanel);
defineElement("gz-tabs", GzTabs);

declare global {
  interface HTMLElementTagNameMap {
    "gz-tabs": GzTabs;
    "gz-tab": GzTab;
    "gz-tab-panel": GzTabPanel;
  }
}
