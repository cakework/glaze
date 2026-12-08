import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export interface PaginationChangeDetail {
  page: number;
}

type PaginationItem = number | "ellipsis";

function buildPaginationItems(
  current: number,
  total: number,
  siblingCount: number,
): PaginationItem[] {
  const pages = new Set<number>([1, total]);
  const start = Math.max(1, current - siblingCount);
  const end = Math.min(total, current + siblingCount);
  for (let p = start; p <= end; p += 1) {
    pages.add(p);
  }

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const items: PaginationItem[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const pageNum = sorted[i];
    const prev = sorted[i - 1];
    if (prev !== undefined) {
      const gap = pageNum - prev;
      if (gap === 2) {
        items.push(prev + 1);
      } else if (gap > 2) {
        items.push("ellipsis");
      }
    }
    items.push(pageNum);
  }

  return items;
}

export class GzPagination extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
      }

      .nav {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-1);
        font-family: var(--gz-font-sans);
      }

      .btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: var(--gz-control-sm);
        height: var(--gz-control-sm);
        padding: 0 var(--gz-space-2);
        border: 1px solid transparent;
        border-radius: var(--gz-radius-md);
        background-color: transparent;
        color: var(--gz-fg-secondary);
        font-family: inherit;
        font-size: var(--gz-text-sm);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          border-color var(--gz-duration-fast) var(--gz-ease-out),
          box-shadow var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (prefers-reduced-motion: no-preference) {
        .btn:active:not(:disabled) {
          transform: scale(0.97);
        }
      }

      .btn::before {
        content: "";
        position: absolute;
        inset: -7px -2px;
      }

      .nav-btn {
        padding: 0;
        border-color: var(--gz-border-default);
        background-color: var(--gz-bg-elevated);
        background-image: var(--gz-surface-gradient);
        box-shadow: var(--gz-shadow-xs);
        color: var(--gz-fg-primary);
      }

      @media (hover: hover) and (pointer: fine) {
        .btn:hover:not(:disabled):not(.active) {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }

        .nav-btn:hover:not(:disabled) {
          background-image: none;
          border-color: var(--gz-border-strong);
        }
      }

      .btn:active:not(:disabled):not(.active) {
        background-color: var(--gz-bg-active);
        transition-duration: var(--gz-duration-press);
      }

      .nav-btn:active:not(:disabled) {
        background-image: none;
        border-color: var(--gz-border-strong);
        box-shadow: var(--gz-shadow-inset);
        transition-duration: var(--gz-duration-press);
      }

      .btn.active {
        background-color: var(--gz-accent);
        background-image: var(--gz-glaze-sheen);
        color: var(--gz-accent-fg);
        border-color: color-mix(in oklab, var(--gz-accent) 92%, #000000);
        box-shadow: var(--gz-shadow-solid);
      }

      @media (hover: hover) and (pointer: fine) {
        .btn.active:hover {
          background-color: var(--gz-accent-hover);
          border-color: color-mix(in oklab, var(--gz-accent-hover) 92%, #000000);
        }
      }

      .btn.active:active {
        background-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        background-image: none;
        border-color: color-mix(in oklab, var(--gz-accent) 88%, var(--gz-accent-fg));
        box-shadow: var(--gz-shadow-solid-active);
        transition-duration: var(--gz-duration-press);
      }

      .btn:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }

      .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .ellipsis {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--gz-control-sm);
        height: var(--gz-control-sm);
        color: var(--gz-fg-muted);
        user-select: none;
      }

      .summary {
        padding: 0 var(--gz-space-2);
        font-size: var(--gz-text-sm);
        color: var(--gz-fg-secondary);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
    `,
  ];

  @property({ type: Number, reflect: true })
  page = 1;

  @property({ type: Number, attribute: "total-pages", reflect: true })
  totalPages = 1;

  @property({ type: Number, attribute: "sibling-count" })
  siblingCount = 1;

  @property({ type: Boolean, reflect: true })
  compact = false;

  @property({ type: String })
  label = "Pagination";

  private get safeTotalPages(): number {
    return Number.isFinite(this.totalPages) && this.totalPages >= 1
      ? Math.floor(this.totalPages)
      : 1;
  }

  private get safePage(): number {
    if (!Number.isFinite(this.page)) {
      return 1;
    }
    return Math.min(Math.max(1, Math.floor(this.page)), this.safeTotalPages);
  }

  private get safeSiblingCount(): number {
    if (!Number.isFinite(this.siblingCount) || this.siblingCount < 0) {
      return 1;
    }
    return Math.floor(this.siblingCount);
  }

  private goToPage(target: number): void {
    const next = Math.min(Math.max(1, Math.floor(target)), this.safeTotalPages);
    if (next === this.safePage) {
      return;
    }
    this.page = next;
    this.dispatchEvent(
      new CustomEvent<PaginationChangeDetail>("gz-change", {
        detail: { page: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override render(): TemplateResult {
    const current = this.safePage;
    const total = this.safeTotalPages;
    const items = this.compact ? [] : buildPaginationItems(current, total, this.safeSiblingCount);

    return html`
      <nav class="nav" part="nav" aria-label=${this.label}>
        <button
          type="button"
          class="btn nav-btn"
          part="prev"
          aria-label="Previous page"
          ?disabled=${current <= 1}
          @click=${() => this.goToPage(current - 1)}
        >
          ${icons.chevronLeft}
        </button>

        ${
          this.compact
            ? html`
                <span class="summary" part="summary" aria-live="polite">
                  Page ${current} of ${total}
                </span>
              `
            : items.map((item) => {
                if (item === "ellipsis") {
                  return html`
                    <span class="ellipsis" part="ellipsis" aria-hidden="true">
                      ${icons.moreHorizontal}
                    </span>
                  `;
                }
                const isActive = item === current;
                return html`
                  <button
                    type="button"
                    class=${isActive ? "btn page-btn active" : "btn page-btn"}
                    part="page"
                    aria-label=${`Page ${item}`}
                    aria-current=${isActive ? "page" : nothing}
                    @click=${() => this.goToPage(item)}
                  >
                    ${item}
                  </button>
                `;
              })
        }

        <button
          type="button"
          class="btn nav-btn"
          part="next"
          aria-label="Next page"
          ?disabled=${current >= total}
          @click=${() => this.goToPage(current + 1)}
        >
          ${icons.chevronRight}
        </button>
      </nav>
    `;
  }
}

defineElement("gz-pagination", GzPagination);

declare global {
  interface HTMLElementTagNameMap {
    "gz-pagination": GzPagination;
  }
}
