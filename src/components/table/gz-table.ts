import { css, html, LitElement, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";

export type TableDensity = "compact" | "comfortable";

export const tableLightStyles = `
gz-table > table {
  width: 100%;
  border-collapse: collapse;
  border-spacing: 0;
  font-family: var(--gz-font-sans);
  font-size: var(--gz-text-sm);
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  color: var(--gz-fg-primary);
  text-align: left;
}

gz-table > table th {
  padding: var(--gz-space-2_5) var(--gz-space-4);
  font-size: var(--gz-text-xs);
  font-weight: 600;
  color: var(--gz-fg-secondary);
  background-color: var(--gz-bg-subtle);
  border-bottom: var(--gz-border-hairline, 1px) solid var(--gz-border-default);
  text-align: left;
  text-wrap: balance;
  white-space: nowrap;
}

gz-table > table td {
  padding: var(--gz-space-3) var(--gz-space-4);
  border-bottom: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
  vertical-align: middle;
}

gz-table > table tbody tr:last-child td {
  border-bottom: 0;
}

@media (hover: hover) and (pointer: fine) {
  gz-table > table tbody tr:hover td {
    background-color: var(--gz-bg-hover);
  }
}

gz-table[density="compact"] > table th {
  padding: var(--gz-space-1_5) var(--gz-space-3);
}

gz-table[density="compact"] > table td {
  padding: var(--gz-space-2) var(--gz-space-3);
}

gz-table[sticky-header] > table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
}

gz-table[bordered] > table th + th,
gz-table[bordered] > table td + td {
  border-left: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
}
`;

const lightSheetsByDocument = new WeakMap<Document, CSSStyleSheet>();

function ensureLightTableStyles(root: Node): void {
  const isDocument = root.nodeType === Node.DOCUMENT_NODE;
  const isShadowRoot = root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && "host" in root;
  if (!isDocument && !isShadowRoot) {
    return;
  }

  const styleRoot = root as Document | ShadowRoot;
  const doc = isDocument ? (styleRoot as Document) : (styleRoot.ownerDocument ?? document);
  const StyleSheetCtor =
    doc.defaultView?.CSSStyleSheet ??
    (typeof CSSStyleSheet !== "undefined" ? CSSStyleSheet : undefined);

  if (
    "adoptedStyleSheets" in styleRoot &&
    typeof StyleSheetCtor !== "undefined" &&
    typeof StyleSheetCtor.prototype.replaceSync === "function"
  ) {
    let sheet = lightSheetsByDocument.get(doc);
    if (!sheet) {
      sheet = new StyleSheetCtor();
      sheet.replaceSync(tableLightStyles);
      lightSheetsByDocument.set(doc, sheet);
    }
    if (!styleRoot.adoptedStyleSheets.includes(sheet)) {
      styleRoot.adoptedStyleSheets = [...styleRoot.adoptedStyleSheets, sheet];
    }
    return;
  }

  const container = isDocument ? (styleRoot as Document).head : (styleRoot as ShadowRoot);
  if (!container || container.querySelector("style[data-gz-table-styles]")) {
    return;
  }
  const style = doc.createElement("style");
  style.dataset.gzTableStyles = "";
  style.textContent = tableLightStyles;
  container.append(style);
}

export class GzTable extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        min-width: 0;
        max-width: 100%;
      }

      .wrapper {
        width: 100%;
        min-height: 0;
        max-height: 100%;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        -webkit-overflow-scrolling: touch;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-canvas);
        scrollbar-width: thin;
        scrollbar-color: var(--gz-border-strong) transparent;
      }

      @supports not (scrollbar-color: auto) {
        .wrapper::-webkit-scrollbar {
          width: var(--gz-space-1_5);
          height: var(--gz-space-1_5);
        }

        .wrapper::-webkit-scrollbar-thumb {
          background-color: var(--gz-border-strong);
          border-radius: var(--gz-radius-full);
        }
      }

      :host([sticky-header]) .wrapper {
        overflow: auto;
      }

      ::slotted(table) {
        width: 100%;
        border-collapse: collapse;
        border-spacing: 0;
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-sm);
        font-variant-numeric: tabular-nums;
        color: var(--gz-fg-primary);
        text-align: left;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  density: TableDensity = "comfortable";

  @property({ type: Boolean, attribute: "sticky-header", reflect: true })
  stickyHeader = false;

  @property({ type: Boolean, reflect: true })
  bordered = false;

  override connectedCallback(): void {
    super.connectedCallback();
    ensureLightTableStyles(this.getRootNode());
  }

  protected override render(): TemplateResult {
    return html`
      <div class="wrapper" part="wrapper">
        <slot></slot>
      </div>
    `;
  }
}

defineElement("gz-table", GzTable);

declare global {
  interface HTMLElementTagNameMap {
    "gz-table": GzTable;
  }
}
