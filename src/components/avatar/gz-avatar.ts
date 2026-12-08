import { css, html, LitElement, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type AvatarSize = "sm" | "md" | "lg";
export type AvatarShape = "circle" | "rounded";

function computeInitials(initials: string, name: string): string {
  const custom = initials.trim();
  if (custom.length > 0) {
    return custom.slice(0, 2).toUpperCase();
  }

  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return "?";
  }

  const parts = trimmedName.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? "";
    const last = parts[parts.length - 1]?.[0] ?? "";
    return `${first}${last}`.toUpperCase();
  }

  return (parts[0] ?? "").slice(0, 2).toUpperCase();
}

export class GzAvatar extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        flex-shrink: 0;
      }

      .avatar {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--gz-control-md);
        height: var(--gz-control-md);
        border-radius: var(--gz-radius-full);
        border: 1px solid var(--gz-border-default);
        background-color: var(--gz-bg-surface);
        color: var(--gz-fg-secondary);
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 600;
        letter-spacing: 0.02em;
        line-height: 1;
        overflow: hidden;
        user-select: none;
        -webkit-user-select: none;
        flex-shrink: 0;
      }

      :host([size="sm"]) .avatar {
        width: var(--gz-control-sm);
        height: var(--gz-control-sm);
        font-size: var(--gz-text-xs);
      }

      :host([size="lg"]) .avatar {
        width: var(--gz-space-12);
        height: var(--gz-space-12);
        font-size: var(--gz-text-base);
      }

      :host([shape="rounded"]) .avatar {
        border-radius: var(--gz-radius-md);
      }

      .avatar[data-has-image="true"] {
        border: 0;
        outline: 1px solid var(--gz-border-default);
        outline-offset: -1px;
      }

      .image {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .initials {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
    `,
  ];

  @property({ type: String })
  src = "";

  @property({ type: String })
  alt = "";

  @property({ type: String })
  name = "";

  @property({ type: String })
  initials = "";

  @property({ type: String, reflect: true })
  size: AvatarSize = "md";

  @property({ type: String, reflect: true })
  shape: AvatarShape = "circle";

  @state()
  private imageFailed = false;

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has("src")) {
      this.imageFailed = false;
    }
  }

  private handleImageError(): void {
    this.imageFailed = true;
  }

  protected override render(): TemplateResult {
    const hasSrc = this.src.trim().length > 0 && !this.imageFailed;
    const accessibleLabel = this.alt.trim() || this.name.trim();

    if (hasSrc) {
      return html`
        <span class="avatar" part="avatar" data-has-image="true">
          <img
            class="image"
            part="image"
            src=${this.src}
            alt=${accessibleLabel}
            decoding="async"
            @error=${this.handleImageError}
          />
        </span>
      `;
    }

    const displayInitials = computeInitials(this.initials, this.name);
    const fallbackLabel = accessibleLabel || displayInitials;

    return html`
      <span class="avatar" part="avatar" role="img" aria-label=${fallbackLabel}>
        <span class="initials" part="initials" aria-hidden="true">${displayInitials}</span>
      </span>
    `;
  }
}

defineElement("gz-avatar", GzAvatar);

declare global {
  interface HTMLElementTagNameMap {
    "gz-avatar": GzAvatar;
  }
}
