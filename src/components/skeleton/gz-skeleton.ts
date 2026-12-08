import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type SkeletonVariant = "text" | "block" | "circle";

export class GzSkeleton extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
      }

      :host([variant="circle"]) {
        display: inline-flex;
      }

      .group {
        display: flex;
        flex-direction: column;
        gap: var(--gz-space-2);
        width: 100%;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
      }

      .bone {
        position: relative;
        display: block;
        width: 100%;
        height: 0.875rem;
        border-radius: var(--gz-radius-sm);
        background-color: var(--gz-bg-surface);
        overflow: hidden;
      }

      .bone::after {
        content: "";
        position: absolute;
        inset: 0;
        background-image: linear-gradient(
          90deg,
          transparent 0%,
          var(--gz-bg-hover) 50%,
          transparent 100%
        );
        transform: translateX(-100%);
        pointer-events: none;
      }

      :host([variant="block"]) .bone {
        height: 5rem;
        border-radius: var(--gz-radius-md);
      }

      :host([variant="circle"]) .bone {
        width: var(--gz-control-md);
        height: var(--gz-control-md);
        border-radius: var(--gz-radius-full);
      }

      .bone.last {
        width: 72%;
      }

      @media (prefers-reduced-motion: no-preference) {
        .bone::after {
          animation: gz-skeleton-shimmer 1.6s var(--gz-ease-in-out) infinite;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .bone::after {
          display: none;
          animation: none;
        }
      }

      @keyframes gz-skeleton-shimmer {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(100%);
        }
      }
    `,
  ];

  @property({ type: String, reflect: true })
  variant: SkeletonVariant = "text";

  @property({ type: String })
  width = "";

  @property({ type: String })
  height = "";

  @property({ type: Number })
  lines = 1;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("aria-hidden")) {
      this.setAttribute("aria-hidden", "true");
    }
  }

  private get safeLineCount(): number {
    if (this.variant !== "text") {
      return 1;
    }
    if (!Number.isFinite(this.lines) || this.lines < 1) {
      return 1;
    }
    return Math.floor(this.lines);
  }

  private buildBoneStyle(isMultiLine: boolean): string | typeof nothing {
    const declarations: string[] = [];
    if (!isMultiLine && this.width) {
      declarations.push(`width: ${this.width}`);
    }
    if (this.height) {
      declarations.push(`height: ${this.height}`);
    } else if (this.variant === "circle" && this.width) {
      declarations.push(`height: ${this.width}`);
    }
    return declarations.length > 0 ? declarations.join("; ") : nothing;
  }

  protected override render(): TemplateResult {
    const count = this.safeLineCount;
    const isMultiLine = this.variant === "text" && count > 1;
    const groupStyle = isMultiLine && this.width ? `width: ${this.width}` : nothing;
    const boneStyle = this.buildBoneStyle(isMultiLine);
    const indices = Array.from({ length: count }, (_, idx) => idx);

    return html`
      <div class="group" part="group" aria-hidden="true" style=${groupStyle}>
        ${indices.map((index) => {
          const isLast = isMultiLine && index === count - 1;
          return html`
            <span
              class=${isLast ? "bone last" : "bone"}
              part="bone"
              style=${boneStyle}
            ></span>
          `;
        })}
      </div>
    `;
  }
}

defineElement("gz-skeleton", GzSkeleton);

declare global {
  interface HTMLElementTagNameMap {
    "gz-skeleton": GzSkeleton;
  }
}
