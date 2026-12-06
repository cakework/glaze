import type { Placement } from "@floating-ui/dom";
import { html, nothing, type TemplateResult } from "lit";
import {
  type BadgeVariant,
  type BannerVariant,
  type ButtonSize,
  type ButtonVariant,
  type CardPadding,
  type CardVariant,
  type CheckboxChangeDetail,
  type CopyButtonSize,
  type CopyEventDetail,
  type DialogCloseDetail,
  type DialogSize,
  type GzDialog,
  type GzPopover,
  getResolvedTheme,
  getTheme,
  type InputSize,
  type SegmentedChangeDetail,
  type SegmentedSize,
  type SelectSize,
  type SwitchChangeDetail,
  type TableDensity,
  type TabsChangeDetail,
  type TextareaSize,
  toast,
} from "../../src/index.js";
import { renderExtraOverviewDemo, renderExtraUsageMatrix } from "./component-demos-extra.js";

interface DeploymentRow {
  readonly id: string;
  readonly commit: string;
  readonly environment: string;
  readonly status: "Ready" | "Building" | "Failed";
  readonly badge: BadgeVariant;
  readonly duration: string;
  readonly timestamp: string;
}

const DEPLOYMENTS: readonly DeploymentRow[] = [
  {
    id: "dep_01jf8a",
    commit: "9f84b2c",
    environment: "Production",
    status: "Ready",
    badge: "success",
    duration: "42s",
    timestamp: "2026-12-06 06:54",
  },
  {
    id: "dep_01jf7x",
    commit: "4c19e0a",
    environment: "Staging",
    status: "Building",
    badge: "warning",
    duration: "19s",
    timestamp: "2026-12-06 06:41",
  },
  {
    id: "dep_01jf7p",
    commit: "e2107d3",
    environment: "Production",
    status: "Ready",
    badge: "success",
    duration: "48s",
    timestamp: "2026-12-06 05:18",
  },
  {
    id: "dep_01jf6k",
    commit: "a7b441f",
    environment: "Preview",
    status: "Failed",
    badge: "danger",
    duration: "14s",
    timestamp: "2026-12-06 04:02",
  },
  {
    id: "dep_01jf5m",
    commit: "1b66c8e",
    environment: "Production",
    status: "Ready",
    badge: "success",
    duration: "44s",
    timestamp: "2026-12-05 22:30",
  },
  {
    id: "dep_01jf4d",
    commit: "7d3e92a",
    environment: "Staging",
    status: "Ready",
    badge: "success",
    duration: "39s",
    timestamp: "2026-12-05 19:15",
  },
];

const RANGE_LABELS: Record<string, string> = {
  "24h": "Last 24 hours · 184 deliveries",
  "7d": "Last 7 days · 1,420 deliveries",
  "30d": "Last 30 days · 6,118 deliveries",
  "90d": "Last 90 days · 19,405 deliveries",
};

interface OverflowTabDef {
  readonly value: string;
  readonly label: string;
  readonly summary: string;
  readonly disabled?: boolean;
}

const OVERFLOW_TABS: readonly OverflowTabDef[] = [
  {
    value: "overview",
    label: "Overview",
    summary: "Service health, recent commits, and active rollout metrics.",
  },
  {
    value: "deployments",
    label: "Deployments",
    summary: "Production and staging build history with release durations.",
  },
  {
    value: "environment",
    label: "Environment",
    summary: "Encrypted runtime variables scoped per deployment target.",
  },
  {
    value: "domains",
    label: "Domains",
    summary: "Custom TLS certificates and edge routing rules.",
  },
  {
    value: "webhooks",
    label: "Webhooks",
    summary: "Signed JSON event endpoints and delivery retry status.",
  },
  {
    value: "integrations",
    label: "Integrations",
    summary: "Connected Git repositories, alert channels, and SIEM sinks.",
  },
  {
    value: "access",
    label: "Access control",
    summary: "Role assignments, SSO enforcement, and service accounts.",
  },
  {
    value: "audit",
    label: "Audit log",
    summary: "Immutable security event stream (Enterprise plan).",
    disabled: true,
  },
  {
    value: "billing",
    label: "Billing",
    summary: "Current cycle usage, metered bandwidth, and invoice history.",
  },
];

const demoState = {
  buttonVariant: "primary" as ButtonVariant,
  buttonSize: "md" as ButtonSize,
  buttonDisabled: false,
  buttonLoading: false,
  buttonClicks: 0,

  copySize: "sm" as CopyButtonSize,
  copyDisabled: false,
  lastCopied: "",

  segmentedSize: "md" as SegmentedSize,
  segmentedValue: "7d",

  inputSize: "md" as InputSize,
  inputError: false,
  inputDisabled: false,
  inputClearable: true,
  inputFormJson: "",

  textareaSize: "md" as TextareaSize,
  textareaError: false,
  textareaDisabled: false,
  textareaAutoResize: true,
  textareaFormJson: "",

  selectSize: "md" as SelectSize,
  selectError: false,
  selectDisabled: false,
  selectFormJson: "",

  checkboxDeploy: true,
  checkboxInvoice: false,
  checkboxDisabled: false,
  checkboxFormJson: "",

  switchRetries: true,
  switchRedact: false,
  switchDisabled: false,
  switchFormJson: "",

  cardVariant: "default" as CardVariant,
  cardPadding: "md" as CardPadding,

  badgeVariant: "success" as BadgeVariant,
  badgeDot: true,

  bannerVariant: "warning" as BannerVariant,
  bannerDismissed: false,

  activeTab: "general",
  overflowTab: "overview",

  tableDensity: "comfortable" as TableDensity,
  tableSticky: false,

  dialogSize: "md" as DialogSize,
  dialogDismissible: true,
  dialogOutcome: "",

  popoverPlacement: "bottom-start" as Placement,
  popoverStatus: "Closed",

  tooltipPlacement: "top" as Placement,
  tooltipDelay: 250,

  themeLastEvent: "",
};

function serializeFormData(form: HTMLFormElement): string {
  const data = new FormData(form);
  const payload: Record<string, string | string[]> = {};
  for (const [key, value] of data.entries()) {
    const str = String(value);
    const existing = payload[key];
    if (existing === undefined) {
      payload[key] = str;
    } else if (Array.isArray(existing)) {
      existing.push(str);
    } else {
      payload[key] = [existing, str];
    }
  }
  return JSON.stringify(payload, null, 2);
}

function createFormSubmitHandler(
  onPayload: (json: string) => void,
  refresh: () => void,
): (event: SubmitEvent) => void {
  return (event: SubmitEvent): void => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    if (!form.reportValidity()) {
      return;
    }
    onPayload(serializeFormData(form));
    refresh();
  };
}

function renderFormOutput(json: string): TemplateResult | typeof nothing {
  if (!json) {
    return nothing;
  }
  return html`
    <div class="output-panel" role="status" aria-live="polite">
      <span class="control-label">Submitted FormData</span>
      <pre><code>${json}</code></pre>
    </div>
  `;
}

export function renderOverviewDemo(slug: string, refresh: () => void): TemplateResult {
  switch (slug) {
    case "button":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Button variant"
                .value=${demoState.buttonVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.buttonVariant = e.detail.value as ButtonVariant;
                  refresh();
                }}
              >
                <gz-segmented-item value="primary">Primary</gz-segmented-item>
                <gz-segmented-item value="secondary">Secondary</gz-segmented-item>
                <gz-segmented-item value="ghost">Ghost</gz-segmented-item>
                <gz-segmented-item value="danger">Danger</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Button size"
                .value=${demoState.buttonSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.buttonSize = e.detail.value as ButtonSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.buttonDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.buttonDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disabled
                </gz-switch>
                <gz-switch
                  .checked=${demoState.buttonLoading}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.buttonLoading = e.detail.checked;
                    refresh();
                  }}
                >
                  Loading
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="row-between">
            <div class="row">
              <gz-button
                .variant=${demoState.buttonVariant}
                .size=${demoState.buttonSize}
                ?disabled=${demoState.buttonDisabled}
                ?loading=${demoState.buttonLoading}
                @click=${() => {
                  demoState.buttonClicks += 1;
                  refresh();
                }}
              >
                Create release
              </gz-button>
              <gz-tooltip content="Select at least one item first">
                <gz-button
                  variant="secondary"
                  .size=${demoState.buttonSize}
                  disabled
                  accessible-when-disabled
                >
                  Archive selected
                </gz-button>
              </gz-tooltip>
              <span class="small-muted">Clicks: ${demoState.buttonClicks}</span>
            </div>
          </div>
        </div>
      `;

    case "copy-button":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Copy button size"
                .value=${demoState.copySize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.copySize = e.detail.value as CopyButtonSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.copyDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.copyDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disabled
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="snippet">
            <pre><code>whsec_9b7f4c1a8e2d50f3a91c6e4b</code></pre>
            <gz-copy-button
              .size=${demoState.copySize}
              ?disabled=${demoState.copyDisabled}
              value="whsec_9b7f4c1a8e2d50f3a91c6e4b"
              label="Copy secret"
              copied-label="Secret copied"
              @gz-copy=${(e: CustomEvent<CopyEventDetail>) => {
                demoState.lastCopied = e.detail.value;
                refresh();
              }}
            ></gz-copy-button>
          </div>
          <span class="mono small-muted">
            ${demoState.lastCopied ? `gz-copy: ${demoState.lastCopied}` : "gz-copy: (none)"}
          </span>
        </div>
      `;

    case "segmented":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Segmented control size"
                .value=${demoState.segmentedSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.segmentedSize = e.detail.value as SegmentedSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <div class="row-between">
            <gz-segmented
              label="Delivery window"
              .size=${demoState.segmentedSize}
              .value=${demoState.segmentedValue}
              @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                demoState.segmentedValue = e.detail.value;
                refresh();
              }}
            >
              <gz-segmented-item value="24h">24h</gz-segmented-item>
              <gz-segmented-item value="7d">7d</gz-segmented-item>
              <gz-segmented-item value="30d">30d</gz-segmented-item>
              <gz-segmented-item value="90d">90d</gz-segmented-item>
              <gz-segmented-item value="all" disabled>All</gz-segmented-item>
            </gz-segmented>
            <span class="mono small-muted">
              ${RANGE_LABELS[demoState.segmentedValue] ?? demoState.segmentedValue}
            </span>
          </div>
        </div>
      `;

    case "input":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Input size"
                .value=${demoState.inputSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.inputSize = e.detail.value as InputSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.inputClearable}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.inputClearable = e.detail.checked;
                    refresh();
                  }}
                >
                  Clearable
                </gz-switch>
                <gz-switch
                  .checked=${demoState.inputError}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.inputError = e.detail.checked;
                    refresh();
                  }}
                >
                  Error
                </gz-switch>
                <gz-switch
                  .checked=${demoState.inputDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.inputDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disabled
                </gz-switch>
              </div>
            </div>
          </div>
          <form
            class="stack"
            @submit=${createFormSubmitHandler((json) => {
              demoState.inputFormJson = json;
            }, refresh)}
            @reset=${() => {
              demoState.inputFormJson = "";
              refresh();
            }}
          >
            <gz-input
              name="endpoint"
              type="url"
              label="Endpoint URL"
              value="https://hooks.example.com/releases"
              placeholder="https://example.com/webhooks"
              hint="HTTPS endpoint that receives signed JSON payloads."
              .size=${demoState.inputSize}
              .error=${demoState.inputError ? "Endpoint must use HTTPS with a valid hostname." : ""}
              ?clearable=${demoState.inputClearable}
              ?disabled=${demoState.inputDisabled}
              required
            ></gz-input>
            <div class="row">
              <gz-button type="submit" size="sm" ?disabled=${demoState.inputDisabled}>
                Submit form
              </gz-button>
              <gz-button
                type="reset"
                variant="secondary"
                size="sm"
                ?disabled=${demoState.inputDisabled}
              >
                Reset
              </gz-button>
            </div>
          </form>
          ${renderFormOutput(demoState.inputFormJson)}
        </div>
      `;

    case "textarea":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Textarea size"
                .value=${demoState.textareaSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.textareaSize = e.detail.value as TextareaSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.textareaAutoResize}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.textareaAutoResize = e.detail.checked;
                    refresh();
                  }}
                >
                  Auto-resize
                </gz-switch>
                <gz-switch
                  .checked=${demoState.textareaError}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.textareaError = e.detail.checked;
                    refresh();
                  }}
                >
                  Error
                </gz-switch>
                <gz-switch
                  .checked=${demoState.textareaDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.textareaDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disabled
                </gz-switch>
              </div>
            </div>
          </div>
          <form
            class="stack"
            @submit=${createFormSubmitHandler((json) => {
              demoState.textareaFormJson = json;
            }, refresh)}
            @reset=${() => {
              demoState.textareaFormJson = "";
              refresh();
            }}
          >
            <gz-textarea
              name="notes"
              label="Delivery note"
              value="Verify X-Cakework-Signature-256 before processing release payloads."
              placeholder="Optional runbook note for on-call engineers..."
              hint="Up to 240 characters."
              rows="2"
              maxlength="240"
              .size=${demoState.textareaSize}
              .error=${demoState.textareaError ? "Note exceeds the 240-character limit." : ""}
              ?auto-resize=${demoState.textareaAutoResize}
              ?disabled=${demoState.textareaDisabled}
              required
            ></gz-textarea>
            <div class="row">
              <gz-button type="submit" size="sm" ?disabled=${demoState.textareaDisabled}>
                Submit form
              </gz-button>
              <gz-button
                type="reset"
                variant="secondary"
                size="sm"
                ?disabled=${demoState.textareaDisabled}
              >
                Reset
              </gz-button>
            </div>
          </form>
          ${renderFormOutput(demoState.textareaFormJson)}
        </div>
      `;

    case "select":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Select size"
                .value=${demoState.selectSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.selectSize = e.detail.value as SelectSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.selectError}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.selectError = e.detail.checked;
                    refresh();
                  }}
                >
                  Error
                </gz-switch>
                <gz-switch
                  .checked=${demoState.selectDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.selectDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disabled
                </gz-switch>
              </div>
            </div>
          </div>
          <form
            class="stack"
            @submit=${createFormSubmitHandler((json) => {
              demoState.selectFormJson = json;
            }, refresh)}
            @reset=${() => {
              demoState.selectFormJson = "";
              refresh();
            }}
          >
            <gz-select
              name="region"
              label="Delivery region"
              placeholder="Choose a region"
              value="us-east-1"
              hint="Outbound IP range used for webhook traffic."
              .size=${demoState.selectSize}
              .error=${demoState.selectError ? "Select an active delivery region." : ""}
              ?disabled=${demoState.selectDisabled}
              required
            >
              <optgroup label="Americas">
                <option value="us-east-1">US East (Virginia)</option>
                <option value="us-west-2">US West (Oregon)</option>
              </optgroup>
              <optgroup label="Europe & Asia">
                <option value="eu-central-1">EU Central (Frankfurt)</option>
                <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
              </optgroup>
            </gz-select>
            <div class="row">
              <gz-button type="submit" size="sm" ?disabled=${demoState.selectDisabled}>
                Submit form
              </gz-button>
              <gz-button
                type="reset"
                variant="secondary"
                size="sm"
                ?disabled=${demoState.selectDisabled}
              >
                Reset
              </gz-button>
            </div>
          </form>
          ${renderFormOutput(demoState.selectFormJson)}
        </div>
      `;

    case "checkbox": {
      const allChecked = demoState.checkboxDeploy && demoState.checkboxInvoice;
      const isIndeterminate =
        (demoState.checkboxDeploy || demoState.checkboxInvoice) && !allChecked;

      return html`
        <div class="stage">
          <div class="controls-bar">
            <gz-switch
              .checked=${demoState.checkboxDisabled}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                demoState.checkboxDisabled = e.detail.checked;
                refresh();
              }}
            >
              Disable fieldset
            </gz-switch>
          </div>
          <form
            class="stack"
            @submit=${createFormSubmitHandler((json) => {
              demoState.checkboxFormJson = json;
            }, refresh)}
            @reset=${() => {
              demoState.checkboxDeploy = true;
              demoState.checkboxInvoice = false;
              demoState.checkboxFormJson = "";
              refresh();
            }}
          >
            <fieldset class="form-fieldset" ?disabled=${demoState.checkboxDisabled}>
              <div class="stack">
                <gz-checkbox
                  .checked=${allChecked}
                  .indeterminate=${isIndeterminate}
                  @gz-change=${(e: CustomEvent<CheckboxChangeDetail>) => {
                    demoState.checkboxDeploy = e.detail.checked;
                    demoState.checkboxInvoice = e.detail.checked;
                    refresh();
                  }}
                >
                  All workspace events
                </gz-checkbox>
                <gz-checkbox
                  name="events"
                  value="deploy.succeeded"
                  checked
                  .checked=${demoState.checkboxDeploy}
                  @gz-change=${(e: CustomEvent<CheckboxChangeDetail>) => {
                    demoState.checkboxDeploy = e.detail.checked;
                    refresh();
                  }}
                >
                  Deployment succeeded
                  <span slot="description">Sent when a production build finishes promoting.</span>
                </gz-checkbox>
                <gz-checkbox
                  name="events"
                  value="invoice.finalized"
                  .checked=${demoState.checkboxInvoice}
                  @gz-change=${(e: CustomEvent<CheckboxChangeDetail>) => {
                    demoState.checkboxInvoice = e.detail.checked;
                    refresh();
                  }}
                >
                  Invoice finalized
                  <span slot="description">Sent once monthly usage billing closes.</span>
                </gz-checkbox>
              </div>
            </fieldset>
            <div class="row">
              <gz-button type="submit" size="sm" ?disabled=${demoState.checkboxDisabled}>
                Submit form
              </gz-button>
              <gz-button
                type="reset"
                variant="secondary"
                size="sm"
                ?disabled=${demoState.checkboxDisabled}
              >
                Reset
              </gz-button>
            </div>
          </form>
          ${renderFormOutput(demoState.checkboxFormJson)}
        </div>
      `;
    }

    case "switch":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <gz-switch
              .checked=${demoState.switchDisabled}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                demoState.switchDisabled = e.detail.checked;
                refresh();
              }}
            >
              Disable fieldset
            </gz-switch>
          </div>
          <form
            class="stack"
            @submit=${createFormSubmitHandler((json) => {
              demoState.switchFormJson = json;
            }, refresh)}
            @reset=${() => {
              demoState.switchRetries = true;
              demoState.switchRedact = false;
              demoState.switchFormJson = "";
              refresh();
            }}
          >
            <fieldset class="form-fieldset" ?disabled=${demoState.switchDisabled}>
              <div class="stack">
                <gz-switch
                  name="retries"
                  value="enabled"
                  checked
                  .checked=${demoState.switchRetries}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.switchRetries = e.detail.checked;
                    refresh();
                  }}
                >
                  Automatic exponential retries
                  <span slot="description">Retry 5xx responses up to 6 times over 24 hours.</span>
                </gz-switch>
                <gz-switch
                  name="redact_headers"
                  value="enabled"
                  .checked=${demoState.switchRedact}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.switchRedact = e.detail.checked;
                    refresh();
                  }}
                >
                  Redact authorization headers in logs
                  <span slot="description">Store status codes without request headers.</span>
                </gz-switch>
              </div>
            </fieldset>
            <div class="row">
              <gz-button type="submit" size="sm" ?disabled=${demoState.switchDisabled}>
                Submit form
              </gz-button>
              <gz-button
                type="reset"
                variant="secondary"
                size="sm"
                ?disabled=${demoState.switchDisabled}
              >
                Reset
              </gz-button>
            </div>
          </form>
          ${renderFormOutput(demoState.switchFormJson)}
        </div>
      `;

    case "card":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Card variant"
                .value=${demoState.cardVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.cardVariant = e.detail.value as CardVariant;
                  refresh();
                }}
              >
                <gz-segmented-item value="default">Default</gz-segmented-item>
                <gz-segmented-item value="subtle">Subtle</gz-segmented-item>
                <gz-segmented-item value="elevated">Elevated</gz-segmented-item>
                <gz-segmented-item value="tinted">Tinted</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Padding</span>
              <gz-segmented
                size="sm"
                label="Card padding"
                .value=${demoState.cardPadding}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.cardPadding = e.detail.value as CardPadding;
                  refresh();
                }}
              >
                <gz-segmented-item value="none">none</gz-segmented-item>
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <gz-card .variant=${demoState.cardVariant} .padding=${demoState.cardPadding}>
            <span slot="header" class="card-title">Usage billing</span>
            <gz-badge slot="header" variant="success" dot>Active</gz-badge>
            <p class="card-copy">
              Current billing cycle ends on December 31 with metered bandwidth enabled across all
              production clusters.
            </p>
            <gz-button slot="footer" variant="secondary" size="sm">Manage plan</gz-button>
          </gz-card>
        </div>
      `;

    case "badge":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Badge variant"
                .value=${demoState.badgeVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.badgeVariant = e.detail.value as BadgeVariant;
                  refresh();
                }}
              >
                <gz-segmented-item value="neutral">Neutral</gz-segmented-item>
                <gz-segmented-item value="accent">Accent</gz-segmented-item>
                <gz-segmented-item value="success">Success</gz-segmented-item>
                <gz-segmented-item value="warning">Warning</gz-segmented-item>
                <gz-segmented-item value="danger">Danger</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.badgeDot}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.badgeDot = e.detail.checked;
                    refresh();
                  }}
                >
                  Leading dot
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="row">
            <gz-badge .variant=${demoState.badgeVariant} ?dot=${demoState.badgeDot}>
              ${
                demoState.badgeVariant === "accent"
                  ? "Pinned"
                  : demoState.badgeVariant === "success"
                    ? "Ready"
                    : demoState.badgeVariant === "warning"
                      ? "Degraded"
                      : demoState.badgeVariant === "danger"
                        ? "Failed"
                        : "Queued"
              }
            </gz-badge>
          </div>
        </div>
      `;

    case "banner":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Banner variant"
                .value=${demoState.bannerVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.bannerVariant = e.detail.value as BannerVariant;
                  demoState.bannerDismissed = false;
                  refresh();
                }}
              >
                <gz-segmented-item value="neutral">Neutral</gz-segmented-item>
                <gz-segmented-item value="accent">Accent</gz-segmented-item>
                <gz-segmented-item value="success">Success</gz-segmented-item>
                <gz-segmented-item value="warning">Warning</gz-segmented-item>
                <gz-segmented-item value="danger">Danger</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          ${
            demoState.bannerDismissed
              ? html`
                  <div class="row">
                    <span class="small-muted">Dismissed (gz-dismiss).</span>
                    <gz-button
                      variant="secondary"
                      size="sm"
                      @click=${() => {
                        demoState.bannerDismissed = false;
                        refresh();
                      }}
                    >
                      Restore banner
                    </gz-button>
                  </div>
                `
              : html`
                  <gz-banner
                    .variant=${demoState.bannerVariant}
                    heading=${
                      demoState.bannerVariant === "accent"
                        ? "Edge routing available"
                        : demoState.bannerVariant === "success"
                          ? "Domain verified"
                          : demoState.bannerVariant === "warning"
                            ? "Approaching monthly quota"
                            : demoState.bannerVariant === "danger"
                              ? "Webhook delivery paused"
                              : "Scheduled maintenance"
                    }
                    dismissible
                    @gz-dismiss=${() => {
                      demoState.bannerDismissed = true;
                      refresh();
                    }}
                  >
                    ${
                      demoState.bannerVariant === "accent"
                        ? "Pin workloads to eu-central-1 in project settings to lower regional latency."
                        : demoState.bannerVariant === "success"
                          ? "TLS certificates for api.example.com are active and renewing automatically."
                          : demoState.bannerVariant === "warning"
                            ? "This workspace has used 86% of its included webhook deliveries for December."
                            : demoState.bannerVariant === "danger"
                              ? "Delivery paused after consecutive 502 responses."
                              : "Read replicas in eu-central-1 will restart on Sunday between 02:00 and 02:30 UTC."
                    }
                  </gz-banner>
                `
          }
        </div>
      `;

    case "tabs":
      return html`
        <div class="stack">
          <div class="stage-canvas">
            <gz-tabs
              label="Project settings"
              .value=${demoState.activeTab}
              @gz-change=${(e: CustomEvent<TabsChangeDetail>) => {
                if (e.target !== e.currentTarget) {
                  return;
                }
                demoState.activeTab = e.detail.value;
                refresh();
              }}
            >
              <gz-tab slot="tab" value="general">General</gz-tab>
              <gz-tab slot="tab" value="members">Members</gz-tab>
              <gz-tab slot="tab" value="keys">API keys</gz-tab>
              <gz-tab slot="tab" value="audit" disabled accessible-when-disabled>Audit log</gz-tab>

              <gz-tab-panel value="general">
                <div class="stack-sm">
                  <span class="card-title">Workspace identity</span>
                  <p class="muted">
                    Production deployments use the slug <code>cakework-core</code> and route through
                    the default us-east-1 ingress.
                  </p>
                </div>
              </gz-tab-panel>
              <gz-tab-panel value="members">
                <div class="stack-sm">
                  <span class="card-title">Team access</span>
                  <p class="muted">
                    6 engineers hold deploy permissions with SSO enforced for every role.
                  </p>
                </div>
              </gz-tab-panel>
              <gz-tab-panel value="keys">
                <div class="stack-sm">
                  <span class="card-title">Scoped tokens</span>
                  <p class="muted">
                    2 service tokens are active for CI runners in this workspace.
                  </p>
                </div>
              </gz-tab-panel>
            </gz-tabs>
            <span class="mono small-muted">value: ${demoState.activeTab}</span>
          </div>
          <div class="stage-canvas">
            <span class="control-label">Overflow scrolling</span>
            <div class="tabs-overflow-demo">
              <gz-tabs
                label="Workspace sections"
                .value=${demoState.overflowTab}
                @gz-change=${(e: CustomEvent<TabsChangeDetail>) => {
                  if (e.target !== e.currentTarget) {
                    return;
                  }
                  demoState.overflowTab = e.detail.value;
                  refresh();
                }}
              >
                ${OVERFLOW_TABS.map(
                  (tab) => html`
                    <gz-tab
                      slot="tab"
                      value=${tab.value}
                      ?disabled=${Boolean(tab.disabled)}
                      ?accessible-when-disabled=${Boolean(tab.disabled)}
                    >
                      ${tab.label}
                    </gz-tab>
                  `,
                )}
                ${OVERFLOW_TABS.filter((tab) => !tab.disabled).map(
                  (tab) => html`
                    <gz-tab-panel value=${tab.value}>
                      <p class="muted">${tab.summary}</p>
                    </gz-tab-panel>
                  `,
                )}
              </gz-tabs>
            </div>
          </div>
        </div>
      `;

    case "table":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Density</span>
              <gz-segmented
                size="sm"
                label="Table density"
                .value=${demoState.tableDensity}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.tableDensity = e.detail.value as TableDensity;
                  refresh();
                }}
              >
                <gz-segmented-item value="comfortable">Comfortable</gz-segmented-item>
                <gz-segmented-item value="compact">Compact</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.tableSticky}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.tableSticky = e.detail.checked;
                    refresh();
                  }}
                >
                  Sticky header (fixed height)
                </gz-switch>
              </div>
            </div>
          </div>
          <gz-table
            class=${demoState.tableSticky ? "table-scroll-demo" : ""}
            .density=${demoState.tableDensity}
            ?sticky-header=${demoState.tableSticky}
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Deployment</th>
                  <th scope="col">Commit</th>
                  <th scope="col">Environment</th>
                  <th scope="col">Status</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Created</th>
                </tr>
              </thead>
              <tbody>
                ${DEPLOYMENTS.map(
                  (row) => html`
                    <tr>
                      <td class="mono">${row.id}</td>
                      <td class="mono">${row.commit}</td>
                      <td>${row.environment}</td>
                      <td>
                        <gz-badge variant=${row.badge} dot>${row.status}</gz-badge>
                      </td>
                      <td class="mono">${row.duration}</td>
                      <td class="mono">${row.timestamp}</td>
                    </tr>
                  `,
                )}
              </tbody>
            </table>
          </gz-table>
        </div>
      `;

    case "dialog":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Dialog size"
                .value=${demoState.dialogSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.dialogSize = e.detail.value as DialogSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${demoState.dialogDismissible}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    demoState.dialogDismissible = e.detail.checked;
                    refresh();
                  }}
                >
                  Dismissible (Esc / backdrop)
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="row-between">
            <gz-button
              variant="secondary"
              @click=${() => {
                document.querySelector<GzDialog>("#demo-rotate-dialog")?.show();
              }}
            >
              Open modal dialog
            </gz-button>
            <span class="mono small-muted">
              ${
                demoState.dialogOutcome
                  ? `gz-close: "${demoState.dialogOutcome}"`
                  : "gz-close: (none)"
              }
            </span>
          </div>
          <gz-dialog
            id="demo-rotate-dialog"
            heading="Rotate webhook signing secret"
            .size=${demoState.dialogSize}
            .dismissible=${demoState.dialogDismissible}
            @gz-close=${(e: CustomEvent<DialogCloseDetail>) => {
              demoState.dialogOutcome = e.detail.returnValue || "(dismissed)";
              if (e.detail.returnValue === "confirm") {
                toast.show({
                  title: "Signing secret rotated",
                  description: "Previous secret remains valid for 24 hours.",
                  variant: "success",
                });
              }
              refresh();
            }}
          >
            <div class="dialog-body-stack">
              <p>
                The new secret activates immediately while the previous one remains valid for 24
                hours.
              </p>
              <gz-input
                label="Confirmation note"
                placeholder="Optional audit log reason"
                hint="Recorded in workspace security history."
              ></gz-input>
            </div>
            <gz-button
              slot="footer"
              variant="secondary"
              @click=${() => {
                document.querySelector<GzDialog>("#demo-rotate-dialog")?.close("cancel");
              }}
            >
              Cancel
            </gz-button>
            <gz-button
              slot="footer"
              variant="danger"
              @click=${() => {
                document.querySelector<GzDialog>("#demo-rotate-dialog")?.close("confirm");
              }}
            >
              Rotate secret
            </gz-button>
          </gz-dialog>
        </div>
      `;

    case "popover":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Placement</span>
              <gz-segmented
                size="sm"
                label="Popover placement"
                .value=${demoState.popoverPlacement}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.popoverPlacement = e.detail.value as Placement;
                  refresh();
                }}
              >
                <gz-segmented-item value="bottom-start">bottom-start</gz-segmented-item>
                <gz-segmented-item value="bottom">bottom</gz-segmented-item>
                <gz-segmented-item value="top-start">top-start</gz-segmented-item>
                <gz-segmented-item value="right">right</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <div class="row-between">
            <gz-popover
              id="demo-filter-popover"
              .placement=${demoState.popoverPlacement}
              @gz-open=${() => {
                demoState.popoverStatus = "Open (gz-open)";
                refresh();
              }}
              @gz-close=${() => {
                demoState.popoverStatus = "Closed (gz-close)";
                refresh();
              }}
            >
              <gz-button slot="trigger" variant="secondary">Filter deliveries</gz-button>
              <div class="popover-menu">
                <span class="card-title">Response status</span>
                <gz-checkbox checked>2xx Succeeded</gz-checkbox>
                <gz-checkbox checked>4xx Client error</gz-checkbox>
                <gz-checkbox>5xx Retrying</gz-checkbox>
                <div class="row">
                  <gz-button
                    size="sm"
                    @click=${() => {
                      document.querySelector<GzPopover>("#demo-filter-popover")?.hide();
                    }}
                  >
                    Apply
                  </gz-button>
                  <gz-button
                    size="sm"
                    variant="ghost"
                    @click=${() => {
                      document.querySelector<GzPopover>("#demo-filter-popover")?.hide();
                    }}
                  >
                    Close
                  </gz-button>
                </div>
              </div>
            </gz-popover>
            <span class="mono small-muted">State: ${demoState.popoverStatus}</span>
          </div>
        </div>
      `;

    case "tooltip":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Placement</span>
              <gz-segmented
                size="sm"
                label="Tooltip placement"
                .value=${demoState.tooltipPlacement}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.tooltipPlacement = e.detail.value as Placement;
                  refresh();
                }}
              >
                <gz-segmented-item value="top">top</gz-segmented-item>
                <gz-segmented-item value="right">right</gz-segmented-item>
                <gz-segmented-item value="bottom">bottom</gz-segmented-item>
                <gz-segmented-item value="left">left</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Delay</span>
              <gz-segmented
                size="sm"
                label="Tooltip delay"
                .value=${String(demoState.tooltipDelay)}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  demoState.tooltipDelay = Number(e.detail.value);
                  refresh();
                }}
              >
                <gz-segmented-item value="0">0ms</gz-segmented-item>
                <gz-segmented-item value="250">250ms</gz-segmented-item>
                <gz-segmented-item value="500">500ms</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <div class="stack-sm">
            <div class="row">
              <gz-tooltip
                content="Copies the SHA-256 commit digest"
                .placement=${demoState.tooltipPlacement}
                .delay=${demoState.tooltipDelay}
              >
                <gz-button variant="secondary" size="sm">Copy digest</gz-button>
              </gz-tooltip>
              <gz-tooltip
                content="Opens full build logs for dep_01jf8a"
                .placement=${demoState.tooltipPlacement}
                .delay=${demoState.tooltipDelay}
              >
                <gz-button variant="secondary" size="sm">Build logs</gz-button>
              </gz-tooltip>
              <gz-tooltip
                content="Promotes this build to production traffic"
                .placement=${demoState.tooltipPlacement}
                .delay=${demoState.tooltipDelay}
              >
                <gz-button variant="secondary" size="sm">Promote</gz-button>
              </gz-tooltip>
            </div>
            <span class="small-muted">
              Move between buttons to skip the delay, or press Esc to dismiss.
            </span>
          </div>
        </div>
      `;

    case "toast":
      return html`
        <div class="stage">
          <div class="row">
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                toast.show({
                  title: "Build queued",
                  description: "Commit 9f84b2c is waiting for an available runner.",
                  variant: "neutral",
                });
              }}
            >
              Neutral toast
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                toast.show({
                  title: "Deployment promoted",
                  description: "Release dep_01jf8a is now serving production traffic.",
                  variant: "success",
                });
              }}
            >
              Success toast
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                toast.show({
                  title: "Rate limit threshold",
                  description: "80% of per-minute API budget consumed.",
                  variant: "warning",
                });
              }}
            >
              Warning toast
            </gz-button>
            <gz-button
              variant="danger"
              size="sm"
              @click=${() => {
                toast.show({
                  title: "Health check failed",
                  description: "Ingress returned HTTP 503 for 3 consecutive probes.",
                  variant: "danger",
                });
              }}
            >
              Danger toast
            </gz-button>
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() => {
                toast.clear();
              }}
            >
              Clear all
            </gz-button>
          </div>
          <span class="small-muted">Hover or focus a toast to pause its timer.</span>
        </div>
      `;

    case "theme-toggle":
      return html`
        <div class="stage">
          <div class="row-between">
            <gz-theme-toggle
              show-labels
              label="Playground color theme"
              @gz-theme-change=${(e: CustomEvent<{ mode: string; resolved: string }>) => {
                demoState.themeLastEvent = `mode="${e.detail.mode}", resolved="${e.detail.resolved}"`;
                refresh();
              }}
            ></gz-theme-toggle>
            <span class="mono small-muted">
              ${
                demoState.themeLastEvent ||
                `Current: mode="${getTheme()}", resolved="${getResolvedTheme()}"`
              }
            </span>
          </div>
          <div class="theme-preview-split">
            <div class="theme-preview-surface" data-theme="light">
              <div class="row-between">
                <span class="card-title">Light subtree</span>
                <gz-badge variant="success" dot>Ready</gz-badge>
              </div>
              <p class="card-copy">Scoped with <code>data-theme="light"</code>.</p>
              <div class="row">
                <gz-button size="sm">Deploy</gz-button>
                <gz-button size="sm" variant="secondary">Inspect</gz-button>
              </div>
            </div>
            <div class="theme-preview-surface" data-theme="dark">
              <div class="row-between">
                <span class="card-title">Dark subtree</span>
                <gz-badge variant="success" dot>Ready</gz-badge>
              </div>
              <p class="card-copy">Scoped with <code>data-theme="dark"</code>.</p>
              <div class="row">
                <gz-button size="sm">Deploy</gz-button>
                <gz-button size="sm" variant="secondary">Inspect</gz-button>
              </div>
            </div>
          </div>
        </div>
      `;

    default:
      return renderExtraOverviewDemo(slug, refresh);
  }
}

export function renderUsageMatrix(slug: string, refresh: () => void): TemplateResult {
  switch (slug) {
    case "button": {
      const variants: readonly ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];
      const sizes: readonly ButtonSize[] = ["sm", "md", "lg"];
      return html`
        <div class="stage">
          <div class="stack">
            ${variants.map(
              (variant) => html`
                <div class="matrix-row">
                  <span class="matrix-label">${variant}</span>
                  <div class="row">
                    ${sizes.map(
                      (size) => html`
                        <gz-button .variant=${variant} .size=${size}>${size}</gz-button>
                      `,
                    )}
                    <gz-button .variant=${variant} size="sm" disabled>Disabled</gz-button>
                    <gz-button .variant=${variant} size="sm" loading>Saving</gz-button>
                  </div>
                </div>
              `,
            )}
            <div class="matrix-row">
              <span class="matrix-label">accessible disabled</span>
              <div class="row">
                <gz-tooltip content="Select at least one item first">
                  <gz-button variant="secondary" size="sm" disabled accessible-when-disabled>
                    Archive selected
                  </gz-button>
                </gz-tooltip>
                <span class="small-muted">
                  Focusable with aria-disabled="true" for keyboard tooltips.
                </span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    case "copy-button":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">sm (default)</span>
              <div class="row">
                <gz-copy-button size="sm" value="pnpm add @cakeworkco/glaze" label="Copy"></gz-copy-button>
                <gz-copy-button
                  size="sm"
                  value="nix flake check"
                  label="Copy command"
                  copied-label="Command copied"
                ></gz-copy-button>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">md</span>
              <div class="row">
                <gz-copy-button size="md" value="https://example.com" label="Copy URL"></gz-copy-button>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">disabled</span>
              <div class="row">
                <gz-copy-button size="sm" value="disabled" label="Copy" disabled></gz-copy-button>
                <gz-copy-button size="md" value="disabled" label="Copy URL" disabled></gz-copy-button>
              </div>
            </div>
          </div>
        </div>
      `;

    case "segmented":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">sm</span>
              <gz-segmented size="sm" value="day" label="Small range">
                <gz-segmented-item value="day">Day</gz-segmented-item>
                <gz-segmented-item value="week">Week</gz-segmented-item>
                <gz-segmented-item value="month">Month</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">md (default)</span>
              <gz-segmented size="md" value="list" label="View layout">
                <gz-segmented-item value="list">List</gz-segmented-item>
                <gz-segmented-item value="grid">Grid</gz-segmented-item>
                <gz-segmented-item value="raw" disabled>Raw</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">disabled group</span>
              <gz-segmented size="sm" value="prod" label="Disabled environment" disabled>
                <gz-segmented-item value="dev">Dev</gz-segmented-item>
                <gz-segmented-item value="prod">Prod</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
        </div>
      `;

    case "input":
      return html`
        <div class="stage">
          <div class="grid-3">
            <gz-input size="sm" label="Small" value="cakework-core"></gz-input>
            <gz-input size="md" label="Medium (default)" value="cakework-core"></gz-input>
            <gz-input size="lg" label="Large" value="cakework-core"></gz-input>
          </div>
          <div class="grid-2">
            <gz-input
              type="password"
              label="Password toggle"
              value="glaze_secret_key"
              password-toggle
            ></gz-input>
            <gz-input
              label="Error state"
              value="http://insecure.example.com"
              error="Must use https://"
            ></gz-input>
          </div>
          <div class="grid-2">
            <gz-input label="Read-only" value="org_01jf8a9c" readonly></gz-input>
            <gz-input label="Workspace slug" value="cakework-core" disabled></gz-input>
          </div>
        </div>
      `;

    case "textarea":
      return html`
        <div class="stage">
          <div class="grid-3">
            <gz-textarea
              size="sm"
              label="Small"
              rows="2"
              value="Rotated edge TLS cert in us-east-1."
            ></gz-textarea>
            <gz-textarea
              size="md"
              label="Medium (default)"
              rows="2"
              value="Pinned Node 22.14 on build runners after cache miss spike."
            ></gz-textarea>
            <gz-textarea
              size="lg"
              label="Large"
              rows="2"
              value="Cut over eu-central-1 read replicas to NVMe volumes with zero dropped requests."
            ></gz-textarea>
          </div>
          <div class="grid-2">
            <gz-textarea
              label="Error state"
              rows="2"
              value="502 on ingress"
              error="Provide at least 20 characters for the incident summary."
            ></gz-textarea>
            <gz-textarea
              label="Disabled"
              rows="2"
              value="INC-204 resolved at 04:18 UTC after rollback to dep_01jf7p."
              disabled
            ></gz-textarea>
          </div>
        </div>
      `;

    case "select":
      return html`
        <div class="stage">
          <div class="grid-3">
            <gz-select size="sm" label="Small" value="us-east-1">
              <option value="us-east-1">US East</option>
              <option value="eu-central-1">EU Central</option>
            </gz-select>
            <gz-select size="md" label="Medium (default)" value="us-east-1">
              <option value="us-east-1">US East</option>
              <option value="eu-central-1">EU Central</option>
            </gz-select>
            <gz-select size="lg" label="Large" value="us-east-1">
              <option value="us-east-1">US East</option>
              <option value="eu-central-1">EU Central</option>
            </gz-select>
          </div>
          <div class="grid-2">
            <gz-select
              label="Placeholder with error"
              placeholder="Choose an environment"
              error="Environment is required."
            >
              <option value="staging">Staging</option>
              <option value="production">Production</option>
            </gz-select>
            <gz-select label="Disabled" value="production" disabled>
              <option value="production">Production (locked)</option>
            </gz-select>
          </div>
        </div>
      `;

    case "checkbox":
      return html`
        <div class="stage">
          <div class="grid-2">
            <div class="stack">
              <gz-checkbox>Unchecked</gz-checkbox>
              <gz-checkbox checked>Checked</gz-checkbox>
              <gz-checkbox indeterminate>Indeterminate</gz-checkbox>
            </div>
            <div class="stack">
              <gz-checkbox disabled>Disabled unchecked</gz-checkbox>
              <gz-checkbox checked disabled>Disabled checked</gz-checkbox>
              <gz-checkbox checked>
                With description
                <span slot="description">Send deployment receipts to the billing contact.</span>
              </gz-checkbox>
            </div>
          </div>
        </div>
      `;

    case "switch":
      return html`
        <div class="stage">
          <div class="grid-2">
            <div class="stack">
              <gz-switch>Off (default)</gz-switch>
              <gz-switch checked>On</gz-switch>
            </div>
            <div class="stack">
              <gz-switch disabled>Disabled off</gz-switch>
              <gz-switch checked disabled>Disabled on</gz-switch>
            </div>
          </div>
        </div>
      `;

    case "card":
      return html`
        <div class="grid-2">
          <gz-card variant="default">
            <span slot="header" class="card-title">Webhook policy</span>
            <p class="card-copy">
              Retry failed 5xx deliveries up to 6 times across us-east-1 and eu-central-1.
            </p>
            <gz-button slot="footer" variant="secondary" size="sm">Configure</gz-button>
          </gz-card>
          <gz-card variant="subtle">
            <span slot="header" class="card-title">Build metadata</span>
            <p class="card-copy">
              Commit 9f84b2c finished in 42s with 3 encrypted runtime variables loaded.
            </p>
            <gz-button slot="footer" variant="ghost" size="sm">Inspect</gz-button>
          </gz-card>
          <gz-card variant="elevated">
            <span slot="header" class="card-title">Release dep_01jf8a</span>
            <p class="card-copy">
              Health checks passed on staging. Ready to route production traffic.
            </p>
            <gz-button slot="footer" variant="primary" size="sm">Promote</gz-button>
          </gz-card>
          <gz-card variant="tinted">
            <span slot="header" class="card-title">Scale plan</span>
            <p class="card-copy">
              Selected tier with dedicated runners, 90-day audit retention, and priority support.
            </p>
            <gz-button slot="footer" variant="primary" size="sm">Manage plan</gz-button>
          </gz-card>
        </div>
      `;

    case "badge":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">Default</span>
              <div class="row">
                <gz-badge variant="neutral">Draft</gz-badge>
                <gz-badge variant="accent">Pinned</gz-badge>
                <gz-badge variant="success">Deployed</gz-badge>
                <gz-badge variant="warning">Pending</gz-badge>
                <gz-badge variant="danger">Revoked</gz-badge>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">With dot</span>
              <div class="row">
                <gz-badge variant="neutral" dot>Queued</gz-badge>
                <gz-badge variant="accent" dot>Pinned</gz-badge>
                <gz-badge variant="success" dot>Healthy</gz-badge>
                <gz-badge variant="warning" dot>Degraded</gz-badge>
                <gz-badge variant="danger" dot>Offline</gz-badge>
              </div>
            </div>
          </div>
        </div>
      `;

    case "banner":
      return html`
        <div class="stack">
          <gz-banner variant="neutral" heading="Scheduled maintenance">
            Read replicas restart on Sunday between 02:00 and 02:30 UTC.
          </gz-banner>
          <gz-banner variant="accent" heading="Edge routing available">
            Pin workloads to eu-central-1 in project settings to lower regional latency.
          </gz-banner>
          <gz-banner variant="success" heading="Domain verified">
            TLS certificates for api.example.com are active.
          </gz-banner>
          <gz-banner variant="warning" heading="Approaching monthly quota" dismissible>
            This workspace has used 86% of its included webhook deliveries.
          </gz-banner>
          <gz-banner variant="danger" heading="Webhook delivery paused">
            Consecutive 502 responses caused delivery to pause.
          </gz-banner>
        </div>
      `;

    case "tabs":
      return html`
        <div class="stage-canvas">
          <gz-tabs value="overview" label="Deployment details">
            <gz-tab slot="tab" value="overview">Overview</gz-tab>
            <gz-tab slot="tab" value="logs">
              Build logs <gz-badge variant="neutral">42s</gz-badge>
            </gz-tab>
            <gz-tab slot="tab" value="env">Environment</gz-tab>
            <gz-tab slot="tab" value="rollback" disabled>Rollback</gz-tab>
            <gz-tab-panel value="overview">
              <p class="muted">Deployment dep_01jf8a promoted to us-east-1.</p>
            </gz-tab-panel>
            <gz-tab-panel value="logs">
              <p class="mono muted">06:54:02 Built bundle in 42s with zero warnings.</p>
            </gz-tab-panel>
            <gz-tab-panel value="env">
              <p class="muted">3 encrypted runtime secrets injected at boot.</p>
            </gz-tab-panel>
          </gz-tabs>
        </div>
      `;

    case "table":
      return html`
        <div class="stack">
          <div class="stack-sm">
            <span class="control-label">Comfortable density (default)</span>
            <gz-table density="comfortable">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Deployment</th>
                    <th scope="col">Status</th>
                    <th scope="col">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  ${DEPLOYMENTS.slice(0, 3).map(
                    (row) => html`
                      <tr>
                        <td class="mono">${row.id}</td>
                        <td><gz-badge variant=${row.badge} dot>${row.status}</gz-badge></td>
                        <td class="mono">${row.duration}</td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </gz-table>
          </div>
          <div class="stack-sm">
            <span class="control-label">Compact density</span>
            <gz-table density="compact">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Deployment</th>
                    <th scope="col">Status</th>
                    <th scope="col">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  ${DEPLOYMENTS.slice(0, 3).map(
                    (row) => html`
                      <tr>
                        <td class="mono">${row.id}</td>
                        <td><gz-badge variant=${row.badge} dot>${row.status}</gz-badge></td>
                        <td class="mono">${row.duration}</td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </gz-table>
          </div>
        </div>
      `;

    case "dialog":
      return html`
        <div class="stage">
          <div class="row">
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-sm")?.show();
              }}
            >
              Small (24rem)
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-md")?.show();
              }}
            >
              Medium (32rem)
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-lg")?.show();
              }}
            >
              Large (44rem)
            </gz-button>
          </div>
          <gz-dialog id="usage-dialog-sm" heading="Revoke token" size="sm">
            <p>
              Revoking <code>ci_deploy_04</code> immediately blocks any runner using this token from
              pushing new releases.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-sm")?.close("cancel");
              }}
            >
              Close
            </gz-button>
          </gz-dialog>
          <gz-dialog id="usage-dialog-md" heading="Edit webhook policy" size="md">
            <p>
              Update the retry window, request timeout, and signing secret overlap for deliveries
              sent from <code>cakework-core</code>.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-md")?.close("cancel");
              }}
            >
              Close
            </gz-button>
          </gz-dialog>
          <gz-dialog id="usage-dialog-lg" heading="Inspect payload schema" size="lg">
            <p>
              All <code>deploy.succeeded</code> events include the deployment ID, commit SHA, target
              region, and ISO 8601 timestamp signed with HMAC-SHA256.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDialog>("#usage-dialog-lg")?.close("cancel");
              }}
            >
              Close
            </gz-button>
          </gz-dialog>
        </div>
      `;

    case "popover":
      return html`
        <div class="stage">
          <div class="row">
            <gz-popover placement="bottom-start">
              <gz-button slot="trigger" variant="secondary" size="sm">bottom-start</gz-button>
              <div class="stack-sm">
                <span class="card-title">Deployment notes</span>
                <span class="small-muted">Promoted commit 9f84b2c to us-east-1.</span>
              </div>
            </gz-popover>
            <gz-popover placement="top">
              <gz-button slot="trigger" variant="secondary" size="sm">top</gz-button>
              <div class="stack-sm">
                <span class="card-title">Runner status</span>
                <span class="small-muted">4 of 6 build workers available.</span>
              </div>
            </gz-popover>
            <gz-popover placement="right" offset="10">
              <gz-button slot="trigger" variant="secondary" size="sm">right (offset 10)</gz-button>
              <div class="stack-sm">
                <span class="card-title">Webhook secret</span>
                <span class="small-muted">Rotates automatically every 90 days.</span>
              </div>
            </gz-popover>
          </div>
        </div>
      `;

    case "tooltip":
      return html`
        <div class="stage">
          <div class="row">
            <gz-tooltip content="Copy commit SHA" placement="top">
              <gz-button variant="ghost" size="sm">Top</gz-button>
            </gz-tooltip>
            <gz-tooltip content="Open build logs" placement="right">
              <gz-button variant="ghost" size="sm">Right</gz-button>
            </gz-tooltip>
            <gz-tooltip content="Promote to production" placement="bottom">
              <gz-button variant="ghost" size="sm">Bottom</gz-button>
            </gz-tooltip>
            <gz-tooltip content="Rollback deployment" placement="left">
              <gz-button variant="ghost" size="sm">Left</gz-button>
            </gz-tooltip>
            <gz-tooltip content="Saves the current release notes" disabled>
              <gz-button variant="ghost" size="sm">Save draft (tooltip off)</gz-button>
            </gz-tooltip>
          </div>
        </div>
      `;

    case "toast":
      return html`
        <div class="stage">
          <div class="grid-2">
            <gz-toast
              variant="neutral"
              heading="Build queued"
              description="Commit 9f84b2c is waiting for a runner."
              duration="0"
              .dismissible=${false}
            ></gz-toast>
            <gz-toast
              variant="success"
              heading="Deployment promoted"
              description="Release dep_01jf8a is now serving traffic."
              duration="0"
              .dismissible=${false}
            ></gz-toast>
            <gz-toast
              variant="warning"
              heading="Rate limit threshold"
              description="80% of per-minute API budget consumed."
              duration="0"
              .dismissible=${false}
            ></gz-toast>
            <gz-toast
              variant="danger"
              heading="Health check failed"
              description="Ingress returned HTTP 503 three times."
              duration="0"
              .dismissible=${false}
            ></gz-toast>
          </div>
        </div>
      `;

    case "theme-toggle":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">Compact (default)</span>
              <gz-theme-toggle label="Compact theme toggle"></gz-theme-toggle>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">With labels</span>
              <gz-theme-toggle show-labels label="Labeled theme toggle"></gz-theme-toggle>
            </div>
          </div>
        </div>
      `;

    default:
      return renderExtraUsageMatrix(slug, refresh);
  }
}
