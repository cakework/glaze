import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export class GzBreadcrumbItem extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.4;
      }

      .item {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1_5);
      }

      .link {
        position: relative;
        color: var(--gz-fg-secondary);
        text-decoration: none;
        border-radius: var(--gz-radius-sm);
        touch-action: manipulation;
        transition: color var(--gz-duration-fast) var(--gz-ease-out);
      }

      .link::before {
        content: "";
        position: absolute;
        inset: -10px -4px;
      }

      @media (hover: hover) and (pointer: fine) {
        .link:hover {
          color: var(--gz-fg-primary);
          text-decoration: underline;
          text-decoration-thickness: 0.09em;
          text-decoration-skip-ink: auto;
          text-underline-offset: 0.2em;
        }
      }

      .link:active {
        color: var(--gz-fg-primary);
      }

      .link:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .current {
        color: var(--gz-fg-emphasis);
        font-weight: 500;
      }

      .separator {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--gz-fg-muted);
        pointer-events: none;
      }

      .separator svg {
        width: 14px;
        height: 14px;
      }

      :host([data-last]) .separator,
      .separator[hidden] {
        display: none;
      }
    `,
  ];

  @property({ type: String })
  href = "";

  @property({ type: String })
  target = "";

  @property({ type: Boolean, reflect: true })
  current = false;

  @state()
  private autoCurrent = false;

  @state()
  private isLast = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "listitem");
    }
    const parent = this.closest("gz-breadcrumb") as GzBreadcrumb | null;
    parent?.syncItems();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("current") && changedProperties.get("current") !== undefined) {
      const parent = this.closest("gz-breadcrumb") as GzBreadcrumb | null;
      parent?.syncItems();
    }
  }

  syncPosition(isLast: boolean, isAutoCurrent: boolean): void {
    this.isLast = isLast;
    this.autoCurrent = isAutoCurrent;
    this.toggleAttribute("data-last", isLast);
  }

  protected override render(): TemplateResult {
    const isCurrent = this.current || this.autoCurrent;
    const isLink = Boolean(this.href) && !this.current;

    return html`
      <span class="item" part="item">
        ${
          isLink
            ? html`
                <a
                  class="link"
                  part="link"
                  href=${this.href}
                  target=${this.target || nothing}
                  rel=${this.target === "_blank" ? "noopener noreferrer" : nothing}
                  aria-current=${isCurrent ? "page" : nothing}
                >
                  <slot></slot>
                </a>
              `
            : html`
                <span class="current" part="current" aria-current=${isCurrent ? "page" : nothing}>
                  <slot></slot>
                </span>
              `
        }
        <span class="separator" part="separator" aria-hidden="true" ?hidden=${this.isLast}>
          ${icons.chevronRight}
        </span>
      </span>
    `;
  }
}

export class GzBreadcrumb extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      nav {
        display: block;
      }

      ol {
        all: unset;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--gz-space-1_5);
        list-style: none;
      }
    `,
  ];

  @property({ type: String })
  label = "Breadcrumb";

  @query("slot")
  private defaultSlot?: HTMLSlotElement;

  protected override firstUpdated(): void {
    this.syncItems();
  }

  syncItems(): void {
    const items = this.getItems();
    const hasExplicitCurrent = items.some((item) => item.current);

    items.forEach((item, index) => {
      const isLast = index === items.length - 1;
      const isAutoCurrent = !hasExplicitCurrent && isLast;
      if (typeof item.syncPosition === "function") {
        item.syncPosition(isLast, isAutoCurrent);
      } else {
        item.toggleAttribute("data-last", isLast);
      }
    });
  }

  private getItems(): GzBreadcrumbItem[] {
    if (!this.defaultSlot) {
      return Array.from(this.children).filter(
        (el): el is GzBreadcrumbItem => el.localName === "gz-breadcrumb-item",
      );
    }
    return this.defaultSlot
      .assignedElements({ flatten: true })
      .filter((el): el is GzBreadcrumbItem => el.localName === "gz-breadcrumb-item");
  }

  private handleSlotChange(): void {
    this.syncItems();
  }

  protected override render(): TemplateResult {
    return html`
      <nav part="nav" aria-label=${this.label}>
        <ol part="list">
          <slot @slotchange=${this.handleSlotChange}></slot>
        </ol>
      </nav>
    `;
  }
}

defineElement("gz-breadcrumb-item", GzBreadcrumbItem);
defineElement("gz-breadcrumb", GzBreadcrumb);

declare global {
  interface HTMLElementTagNameMap {
    "gz-breadcrumb": GzBreadcrumb;
    "gz-breadcrumb-item": GzBreadcrumbItem;
  }
}
