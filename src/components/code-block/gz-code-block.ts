import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { defineElement } from "../../internal/define.js";
import { reducedMotionStyles, sharedStyles } from "../../styles/shared.js";
import "../copy-button/gz-copy-button.js";

function normalizeSlottedCode(raw: string): string {
  const normalized = raw.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  while (lines.length > 0 && lines[0].trim() === "") {
    lines.shift();
  }
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") {
    lines.pop();
  }
  if (lines.length === 0) {
    return "";
  }
  let minIndent = Number.POSITIVE_INFINITY;
  for (const line of lines) {
    if (line.trim().length === 0) {
      continue;
    }
    const match = line.match(/^[ \t]*/);
    const indent = match ? match[0].length : 0;
    if (indent < minIndent) {
      minIndent = indent;
    }
  }
  if (!Number.isFinite(minIndent) || minIndent === 0) {
    return lines.join("\n");
  }
  return lines.map((line) => line.slice(minIndent)).join("\n");
}

export class GzCodeBlock extends LitElement {
  static override styles = [
    sharedStyles,
    reducedMotionStyles,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .container {
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow: hidden;
        border: 1px solid var(--gz-border-default);
        border-radius: var(--gz-radius-lg);
        background-color: var(--gz-bg-canvas);
        color: var(--gz-fg-primary);
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--gz-space-3);
        min-height: calc(var(--gz-control-sm) + var(--gz-space-2) + 1px);
        padding: var(--gz-space-1) var(--gz-space-2) var(--gz-space-1) var(--gz-space-4);
        border-bottom: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
        background-color: var(--gz-bg-subtle);
      }

      .meta {
        display: inline-flex;
        align-items: center;
        gap: var(--gz-space-2);
        min-width: 0;
        min-height: var(--gz-control-sm);
      }

      .label {
        font-family: var(--gz-font-sans);
        font-size: var(--gz-text-xs);
        font-weight: 500;
        color: var(--gz-fg-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .language {
        font-family: var(--gz-font-mono);
        font-size: var(--gz-text-xs);
        color: var(--gz-fg-muted);
        white-space: nowrap;
      }

      .body {
        display: flex;
        align-items: flex-start;
        min-width: 0;
        padding: var(--gz-space-3) var(--gz-space-4);
      }

      .code-scroll {
        display: flex;
        align-items: flex-start;
        gap: var(--gz-space-4);
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scrollbar-width: thin;
        scrollbar-color: var(--gz-border-strong) transparent;
      }

      @supports not (scrollbar-color: auto) {
        .code-scroll::-webkit-scrollbar {
          height: var(--gz-space-1_5);
        }

        .code-scroll::-webkit-scrollbar-thumb {
          background-color: var(--gz-border-strong);
          border-radius: var(--gz-radius-full);
        }
      }

      .line-numbers {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        padding-right: var(--gz-space-3);
        border-right: var(--gz-border-hairline, 1px) solid var(--gz-border-subtle);
        text-align: right;
        user-select: none;
        -webkit-user-select: none;
        font-family: var(--gz-font-mono);
        font-size: var(--gz-text-xs);
        font-variant-numeric: tabular-nums;
        line-height: 1.55;
        color: var(--gz-fg-muted);
      }

      .prompt {
        flex-shrink: 0;
        user-select: none;
        -webkit-user-select: none;
        font-family: var(--gz-font-mono);
        font-size: var(--gz-text-xs);
        line-height: 1.55;
        color: var(--gz-fg-muted);
      }

      .pre {
        all: unset;
        box-sizing: border-box;
        display: block;
        flex: 1;
        min-width: 0;
        white-space: pre;
        font-family: var(--gz-font-mono);
        font-size: var(--gz-text-xs);
        font-variant-numeric: tabular-nums;
        line-height: 1.55;
        color: var(--gz-fg-primary);
      }

      .pre code {
        display: block;
      }

      .copy {
        flex-shrink: 0;
      }

      .slot-source {
        display: none;
      }
    `,
  ];

  @property({ type: String })
  code = "";

  @property({ type: String })
  label = "";

  @property({ type: String })
  language = "";

  @property({ type: String })
  prompt = "";

  @property({ type: Boolean })
  copyable = true;

  @property({ type: String, attribute: "copy-label" })
  copyLabel = "Copy";

  @property({ type: String, attribute: "copied-label" })
  copiedLabel = "Copied";

  @property({ type: Boolean, attribute: "line-numbers", reflect: true })
  lineNumbers = false;

  @property({ type: Number, attribute: "start-line" })
  startLine = 1;

  @query(".slot-source slot")
  private sourceSlot?: HTMLSlotElement;

  @state()
  private slottedCode = "";

  protected override willUpdate(): void {
    if (!this.code && !this.slottedCode) {
      this.slottedCode = this.readSlottedCode();
    }
  }

  private readSlottedCode(): string {
    const assigned = this.sourceSlot?.assignedNodes({ flatten: true });
    const nodes = assigned && assigned.length > 0 ? assigned : Array.from(this.childNodes);
    const raw = nodes.map((node) => node.textContent ?? "").join("");
    return normalizeSlottedCode(raw);
  }

  private readonly handleSlotChange = (): void => {
    const next = this.readSlottedCode();
    if (next !== this.slottedCode) {
      this.slottedCode = next;
    }
  };

  private get resolvedCode(): string {
    return this.code ? this.code : this.slottedCode;
  }

  private get resolvedStartLine(): number {
    if (!Number.isFinite(this.startLine)) {
      return 1;
    }
    return Math.max(1, Math.trunc(this.startLine));
  }

  protected override render(): TemplateResult {
    const text = this.resolvedCode;
    const isMultiline = text.trim().includes("\n");
    const showHeader = Boolean(this.label || this.language || this.copyable);
    const lines = text ? text.split("\n") : [];
    const firstLine = this.resolvedStartLine;

    return html`
      <div class="container" part="container" data-multiline=${isMultiline ? "true" : "false"}>
        ${
          showHeader
            ? html`
                <div class="header" part="header">
                  <div class="meta">
                    ${
                      this.label
                        ? html`<span class="label" part="label">${this.label}</span>`
                        : nothing
                    }
                    ${
                      this.language
                        ? html`<span class="language" part="language">${this.language}</span>`
                        : nothing
                    }
                  </div>
                  ${
                    this.copyable
                      ? html`
                          <gz-copy-button
                            class="copy"
                            part="copy"
                            size="sm"
                            .value=${text}
                            .label=${this.copyLabel}
                            .copiedLabel=${this.copiedLabel}
                          ></gz-copy-button>
                        `
                      : nothing
                  }
                </div>
              `
            : nothing
        }

        <div class="body" part="body" data-multiline=${isMultiline ? "true" : "false"}>
          <div class="code-scroll">
            ${
              this.lineNumbers && lines.length > 0
                ? html`
                    <div class="line-numbers" part="line-numbers" aria-hidden="true">
                      ${lines.map((_, index) => html`<span>${firstLine + index}</span>`)}
                    </div>
                  `
                : nothing
            }
            ${
              this.prompt && !isMultiline
                ? html`<span class="prompt" part="prompt" aria-hidden="true">${this.prompt}</span>`
                : nothing
            }
            <pre class="pre" part="pre"><code part="code">${text}</code></pre>
          </div>
        </div>
      </div>
      <div class="slot-source" hidden>
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}

defineElement("gz-code-block", GzCodeBlock);

declare global {
  interface HTMLElementTagNameMap {
    "gz-code-block": GzCodeBlock;
  }
}
