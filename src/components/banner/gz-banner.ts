import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { icons } from "../../icons/icons.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type BannerVariant = "neutral" | "accent" | "success" | "warning" | "danger";

export class GzBanner extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      :host([dismissed]) {
        display: none !important;
      }

      .banner {
        display: flex;
        align-items: flex-start;
        gap: var(--gz-space-3);
        padding: var(--gz-space-3) var(--gz-space-4);
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-subtle);
        color: var(--gz-fg-primary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        line-height: 1.5;
        --gz-banner-icon-color: var(--gz-fg-secondary);
        opacity: 1;
        transform: translateY(0);
        transition-property: opacity, transform;
        transition-duration: var(--gz-duration-base);
        transition-timing-function: var(--gz-ease-out);
      }

      @starting-style {
        .banner {
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        @starting-style {
          .banner {
            opacity: 0;
            transform: translateY(-2px);
          }
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .banner {
          transition-duration: 100ms !important;
        }
      }

      :host([variant="accent"]) .banner {
        background-color: var(--gz-accent-bg);
        border-color: var(--gz-accent-border);
        --gz-banner-icon-color: var(--gz-accent-text);
      }

      :host([variant="success"]) .banner {
        background-color: var(--gz-success-bg);
        border-color: var(--gz-success-border);
        --gz-banner-icon-color: var(--gz-success-fg);
      }

      :host([variant="warning"]) .banner {
        background-color: var(--gz-warning-bg);
        border-color: var(--gz-warning-border);
        --gz-banner-icon-color: var(--gz-warning-fg);
      }

      :host([variant="danger"]) .banner {
        background-color: var(--gz-danger-bg);
        border-color: var(--gz-danger-border);
        --gz-banner-icon-color: var(--gz-danger-fg);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-height: 1.5em;
        height: 1lh;
        color: var(--gz-banner-icon-color);
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-1);
        flex: 1;
        min-width: 0;
      }

      .heading {
        font-weight: 600;
        color: var(--gz-fg-emphasis);
        text-wrap: balance;
      }

      .body {
        color: var(--gz-fg-secondary);
        text-wrap: pretty;
      }

      .dismiss-wrap {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-height: 1.5em;
        height: 1lh;
      }

      .dismiss {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--gz-space-6);
        height: var(--gz-space-6);
        padding: 0;
        border: 0;
        border-radius: var(--gz-radius-sm);
        background-color: transparent;
        color: var(--gz-fg-secondary);
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
        transition:
          background-color var(--gz-duration-fast) var(--gz-ease-out),
          color var(--gz-duration-fast) var(--gz-ease-out),
          transform var(--gz-duration-fast) var(--gz-ease-out);
      }

      @media (prefers-reduced-motion: no-preference) {
        .dismiss:active {
          transform: scale(0.94);
        }
      }

      .dismiss::before {
        content: "";
        position: absolute;
        inset: -10px;
      }

      @media (hover: hover) and (pointer: fine) {
        .dismiss:hover {
          background-color: var(--gz-bg-hover);
          color: var(--gz-fg-primary);
        }
      }

      .dismiss:active {
        background-color: var(--gz-bg-active);
        transition-duration: var(--gz-duration-press);
      }

      .dismiss:focus-visible {
        outline: 2px solid var(--gz-accent);
        outline-offset: 2px;
        box-shadow: 0 0 0 3px var(--gz-focus-ring);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  variant: BannerVariant = "neutral";

  @property({ type: String })
  heading = "";

  @property({ type: Boolean, reflect: true })
  dismissible = false;

  @property({ type: Boolean, reflect: true })
  dismissed = false;

  private get ariaRole(): "alert" | "status" {
    return this.variant === "danger" || this.variant === "warning" ? "alert" : "status";
  }

  private get leadingIcon(): TemplateResult {
    switch (this.variant) {
      case "success":
        return icons.checkCircle;
      case "warning":
        return icons.alertTriangle;
      case "danger":
        return icons.alertCircle;
      default:
        return icons.info;
    }
  }

  private handleDismiss(): void {
    this.dismissed = true;
    this.dispatchEvent(
      new CustomEvent("gz-dismiss", {
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override render(): TemplateResult | typeof nothing {
    if (this.dismissed) {
      return nothing;
    }

    return html`
      <div class="banner" part="banner" role=${this.ariaRole}>
        <span class="icon" part="icon" aria-hidden="true">${this.leadingIcon}</span>
        <div class="content" part="content">
          ${this.heading ? html`<div class="heading" part="heading">${this.heading}</div>` : nothing}
          <div class="body" part="body"><slot></slot></div>
        </div>
        ${
          this.dismissible
            ? html`
                <span class="dismiss-wrap">
                  <button
                    class="dismiss"
                    part="dismiss"
                    type="button"
                    aria-label="Dismiss"
                    @click=${this.handleDismiss}
                  >
                    ${icons.close}
                  </button>
                </span>
              `
            : nothing
        }
      </div>
    `;
  }
}

defineElement("gz-banner", GzBanner);

declare global {
  interface HTMLElementTagNameMap {
    "gz-banner": GzBanner;
  }
}
