import type { Placement } from "@floating-ui/dom";
import { html, nothing, type TemplateResult } from "lit";
import {
  type AccordionToggleDetail,
  type AvatarShape,
  type AvatarSize,
  type DividerOrientation,
  type DrawerCloseDetail,
  type DrawerPlacement,
  type DrawerSize,
  type GzDrawer,
  type MenuSelectDetail,
  type PaginationChangeDetail,
  type ProgressSize,
  type ProgressVariant,
  type RadioGroupChangeDetail,
  type RadioOrientation,
  type SegmentedChangeDetail,
  type SkeletonVariant,
  type SwitchChangeDetail,
  toast,
} from "../../src/index.js";

const AVATAR_SAMPLE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#18181b"/><circle cx="32" cy="24" r="11" fill="#e4e4e7"/><path d="M14 56c2-11 10-16 18-16s16 5 18 16" fill="#a1a1aa"/></svg>',
)}`;

interface BreadcrumbStep {
  readonly label: string;
  readonly href: string;
}

const BREADCRUMB_TRAIL: readonly BreadcrumbStep[] = [
  { label: "Workspaces", href: "#/components/breadcrumb" },
  { label: "cakework-core", href: "#/components/breadcrumb" },
  { label: "Production", href: "#/components/breadcrumb" },
  { label: "Webhooks", href: "#/components/breadcrumb" },
];

const extraState = {
  accordionMultiple: false,
  accordionLastToggle: "",

  avatarSize: "md" as AvatarSize,
  avatarShape: "circle" as AvatarShape,
  avatarUseImage: false,
  avatarCustomInitials: false,

  breadcrumbDepth: 4,
  breadcrumbLastClick: "",

  dividerOrientation: "horizontal" as DividerOrientation,
  dividerShowLabel: true,

  drawerPlacement: "right" as DrawerPlacement,
  drawerSize: "md" as DrawerSize,
  drawerDismissible: true,
  drawerStatus: "",

  emptyCompact: false,
  emptyShowIcon: true,
  emptyShowActions: true,
  emptyLastAction: "",

  menuPlacement: "bottom-start" as Placement,
  menuOpenState: "Closed",
  menuLastSelect: "",
  nestedMenuLastSelect: "",

  paginationPage: 4,
  paginationTotalPages: 12,
  paginationSiblingCount: 1,
  paginationCompact: false,

  progressValue: 64,
  progressVariant: "default" as ProgressVariant,
  progressSize: "md" as ProgressSize,
  progressShowValue: true,
  progressIndeterminate: false,

  radioOrientation: "vertical" as RadioOrientation,
  radioValue: "canary",
  radioError: false,
  radioDisabled: false,
  radioFormJson: "",

  skeletonVariant: "text" as SkeletonVariant,
  skeletonLines: 3,
  skeletonLoading: true,

  codeBlockMultiline: true,
  codeBlockShowTitle: true,
  codeBlockLineNumbers: true,
  codeBlockStartLine: 1,
  codeBlockCopyable: true,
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

function renderWebhookIcon(): TemplateResult {
  return html`
    <svg
      slot="icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" />
      <path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" />
      <path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" />
    </svg>
  `;
}

function renderSearchIcon(): TemplateResult {
  return html`
    <svg
      slot="icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  `;
}

function renderMenuPrefixIcon(kind: "edit" | "copy" | "trash"): TemplateResult {
  if (kind === "edit") {
    return html`
      <svg
        slot="prefix"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    `;
  }
  if (kind === "copy") {
    return html`
      <svg
        slot="prefix"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect width="14" height="14" x="8" y="8" rx="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
    `;
  }
  return html`
    <svg
      slot="prefix"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </svg>
  `;
}

export function renderExtraOverviewDemo(slug: string, refresh: () => void): TemplateResult {
  switch (slug) {
    case "accordion":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <gz-switch
              .checked=${extraState.accordionMultiple}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                extraState.accordionMultiple = e.detail.checked;
                refresh();
              }}
            >
              Allow multiple open
            </gz-switch>
          </div>
          <gz-accordion
            ?multiple=${extraState.accordionMultiple}
            @gz-toggle=${(e: CustomEvent<AccordionToggleDetail>) => {
              extraState.accordionLastToggle = `value="${e.detail.value}", open=${String(e.detail.open)}`;
              refresh();
            }}
          >
            <gz-accordion-item value="signatures" heading="Webhook signatures" open>
              Verify the <code>X-Cakework-Signature-256</code> HMAC header against your workspace
              signing secret before processing payloads.
            </gz-accordion-item>
            <gz-accordion-item value="retries" heading="Retry schedule">
              Failed 5xx responses retry with exponential backoff up to six attempts over 24 hours.
            </gz-accordion-item>
            <gz-accordion-item value="ip-allowlist" heading="Outbound IP ranges">
              All production deliveries originate from dedicated static egress addresses per region.
            </gz-accordion-item>
            <gz-accordion-item value="legacy" heading="Legacy v1 endpoints (deprecated)" disabled>
              Deprecated endpoints cannot be configured on new workspaces.
            </gz-accordion-item>
          </gz-accordion>
          <span class="mono small-muted">
            ${
              extraState.accordionLastToggle
                ? `gz-toggle: ${extraState.accordionLastToggle}`
                : "Use ArrowUp / ArrowDown to move focus."
            }
          </span>
        </div>
      `;

    case "avatar":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Avatar size"
                .value=${extraState.avatarSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.avatarSize = e.detail.value as AvatarSize;
                  refresh();
                }}
              >
                <gz-segmented-item value="sm">sm</gz-segmented-item>
                <gz-segmented-item value="md">md</gz-segmented-item>
                <gz-segmented-item value="lg">lg</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Shape</span>
              <gz-segmented
                size="sm"
                label="Avatar shape"
                .value=${extraState.avatarShape}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.avatarShape = e.detail.value as AvatarShape;
                  refresh();
                }}
              >
                <gz-segmented-item value="circle">circle</gz-segmented-item>
                <gz-segmented-item value="rounded">rounded</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.avatarUseImage}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.avatarUseImage = e.detail.checked;
                    refresh();
                  }}
                >
                  Image src
                </gz-switch>
                <gz-switch
                  .checked=${extraState.avatarCustomInitials}
                  ?disabled=${extraState.avatarUseImage}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.avatarCustomInitials = e.detail.checked;
                    refresh();
                  }}
                >
                  Custom initials (CW)
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="row-between">
            <div class="row">
              <gz-avatar
                name="Mina Sato"
                .src=${extraState.avatarUseImage ? AVATAR_SAMPLE_SVG : ""}
                .initials=${extraState.avatarCustomInitials ? "CW" : ""}
                .size=${extraState.avatarSize}
                .shape=${extraState.avatarShape}
              ></gz-avatar>
              <div class="avatar-meta">
                <span class="card-title">Mina Sato</span>
                <span class="small-muted">Release maintainer · cakework-core</span>
              </div>
            </div>
          </div>
        </div>
      `;

    case "breadcrumb": {
      const visibleTrail = BREADCRUMB_TRAIL.slice(0, extraState.breadcrumbDepth);
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Trail depth</span>
              <gz-segmented
                size="sm"
                label="Breadcrumb depth"
                .value=${String(extraState.breadcrumbDepth)}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.breadcrumbDepth = Number(e.detail.value);
                  refresh();
                }}
              >
                <gz-segmented-item value="2">2 levels</gz-segmented-item>
                <gz-segmented-item value="3">3 levels</gz-segmented-item>
                <gz-segmented-item value="4">4 levels</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <div class="stage-canvas">
            <gz-breadcrumb label="Workspace hierarchy">
              ${visibleTrail.map((step, index) => {
                const isLast = index === visibleTrail.length - 1;
                if (isLast) {
                  return html`<gz-breadcrumb-item>${step.label}</gz-breadcrumb-item>`;
                }
                return html`
                  <gz-breadcrumb-item
                    href=${step.href}
                    @click=${(event: MouseEvent) => {
                      event.preventDefault();
                      extraState.breadcrumbDepth = index + 1;
                      extraState.breadcrumbLastClick = step.label;
                      refresh();
                    }}
                  >
                    ${step.label}
                  </gz-breadcrumb-item>
                `;
              })}
            </gz-breadcrumb>
          </div>
          <span class="mono small-muted">
            ${
              extraState.breadcrumbLastClick
                ? `Navigated to "${extraState.breadcrumbLastClick}"`
                : "Click any ancestor link to step back."
            }
          </span>
        </div>
      `;
    }

    case "divider":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Orientation</span>
              <gz-segmented
                size="sm"
                label="Divider orientation"
                .value=${extraState.dividerOrientation}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.dividerOrientation = e.detail.value as DividerOrientation;
                  refresh();
                }}
              >
                <gz-segmented-item value="horizontal">horizontal</gz-segmented-item>
                <gz-segmented-item value="vertical">vertical</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.dividerShowLabel}
                  ?disabled=${extraState.dividerOrientation === "vertical"}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.dividerShowLabel = e.detail.checked;
                    refresh();
                  }}
                >
                  Inline label
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="stage-canvas">
            ${
              extraState.dividerOrientation === "horizontal"
                ? html`
                    <div class="stack">
                      <span class="card-title">Primary authentication</span>
                      <gz-divider>
                        ${extraState.dividerShowLabel ? "Or continue with" : nothing}
                      </gz-divider>
                      <span class="small-muted">
                        Single sign-on via SAML 2.0 or hardware passkey.
                      </span>
                    </div>
                  `
                : html`
                    <div class="row">
                      <span class="card-title">Production</span>
                      <gz-divider orientation="vertical"></gz-divider>
                      <span class="small-muted">us-east-1</span>
                      <gz-divider orientation="vertical"></gz-divider>
                      <gz-badge variant="success" dot>Ready</gz-badge>
                    </div>
                  `
            }
          </div>
        </div>
      `;

    case "drawer":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Placement</span>
              <gz-segmented
                size="sm"
                label="Drawer placement"
                .value=${extraState.drawerPlacement}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.drawerPlacement = e.detail.value as DrawerPlacement;
                  refresh();
                }}
              >
                <gz-segmented-item value="left">left</gz-segmented-item>
                <gz-segmented-item value="right">right</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Drawer size"
                .value=${extraState.drawerSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.drawerSize = e.detail.value as DrawerSize;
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
                  .checked=${extraState.drawerDismissible}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.drawerDismissible = e.detail.checked;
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
                document.querySelector<GzDrawer>("#demo-inspect-drawer")?.show();
              }}
            >
              Open drawer
            </gz-button>
            <span class="mono small-muted">${extraState.drawerStatus || "gz-close: (none)"}</span>
          </div>
          <gz-drawer
            id="demo-inspect-drawer"
            heading="Deployment inspector"
            .placement=${extraState.drawerPlacement}
            .size=${extraState.drawerSize}
            .dismissible=${extraState.drawerDismissible}
            @gz-open=${() => {
              extraState.drawerStatus = `Open (${extraState.drawerPlacement}, ${extraState.drawerSize})`;
              refresh();
            }}
            @gz-close=${(e: CustomEvent<DrawerCloseDetail>) => {
              const reason = e.detail.returnValue || "(dismissed)";
              extraState.drawerStatus = `gz-close: "${reason}"`;
              if (e.detail.returnValue === "save") {
                toast.show({
                  title: "Deployment policy saved",
                  description: "Updated health-check timeout for production.",
                  variant: "success",
                });
              }
              refresh();
            }}
          >
            <div class="dialog-body-stack">
              <div class="row-between">
                <span class="mono">dep_01jf8a</span>
                <gz-badge variant="success" dot>Ready</gz-badge>
              </div>
              <p>
                Configure rollout safeguards for <code>cakework-core</code> before promoting new
                builds to production traffic.
              </p>
              <gz-input
                label="Health check path"
                value="/healthz"
                hint="Polled every 10 seconds during canary cutover."
              ></gz-input>
              <gz-switch checked>Pause rollout automatically on 5xx spikes</gz-switch>
            </div>
            <gz-button
              slot="footer"
              variant="secondary"
              @click=${() => {
                document.querySelector<GzDrawer>("#demo-inspect-drawer")?.close("cancel");
              }}
            >
              Cancel
            </gz-button>
            <gz-button
              slot="footer"
              @click=${() => {
                document.querySelector<GzDrawer>("#demo-inspect-drawer")?.close("save");
              }}
            >
              Save policy
            </gz-button>
          </gz-drawer>
        </div>
      `;

    case "empty-state":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <gz-switch
              .checked=${extraState.emptyCompact}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                extraState.emptyCompact = e.detail.checked;
                refresh();
              }}
            >
              Compact
            </gz-switch>
            <gz-switch
              .checked=${extraState.emptyShowIcon}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                extraState.emptyShowIcon = e.detail.checked;
                refresh();
              }}
            >
              Show icon
            </gz-switch>
            <gz-switch
              .checked=${extraState.emptyShowActions}
              @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                extraState.emptyShowActions = e.detail.checked;
                refresh();
              }}
            >
              Show actions
            </gz-switch>
          </div>
          <gz-empty-state
            ?compact=${extraState.emptyCompact}
            heading="No webhooks configured"
            description="Create an HTTPS endpoint to receive signed JSON delivery events for this workspace."
          >
            ${extraState.emptyShowIcon ? renderWebhookIcon() : nothing}
            ${
              extraState.emptyShowActions
                ? html`
                    <gz-button
                      slot="actions"
                      size="sm"
                      @click=${() => {
                        extraState.emptyLastAction = "Triggered Create webhook";
                        toast.show({
                          title: "New webhook",
                          description: "Add an HTTPS endpoint and signing secret.",
                          variant: "neutral",
                        });
                        refresh();
                      }}
                    >
                      Create webhook
                    </gz-button>
                    <gz-button
                      slot="actions"
                      variant="secondary"
                      size="sm"
                      @click=${() => {
                        extraState.emptyLastAction = "Triggered View guide";
                        refresh();
                      }}
                    >
                      View guide
                    </gz-button>
                  `
                : nothing
            }
          </gz-empty-state>
          ${
            extraState.emptyLastAction
              ? html`<span class="mono small-muted">${extraState.emptyLastAction}</span>`
              : nothing
          }
        </div>
      `;

    case "menu":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Placement</span>
              <gz-segmented
                size="sm"
                label="Menu placement"
                .value=${extraState.menuPlacement}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.menuPlacement = e.detail.value as Placement;
                  refresh();
                }}
              >
                <gz-segmented-item value="bottom-start">bottom-start</gz-segmented-item>
                <gz-segmented-item value="bottom-end">bottom-end</gz-segmented-item>
                <gz-segmented-item value="top-start">top-start</gz-segmented-item>
                <gz-segmented-item value="right-start">right-start</gz-segmented-item>
              </gz-segmented>
            </div>
          </div>
          <div class="row-between">
            <gz-menu
              label="Deployment actions"
              .placement=${extraState.menuPlacement}
              @gz-open=${() => {
                extraState.menuOpenState = "Open (gz-open)";
                refresh();
              }}
              @gz-close=${() => {
                extraState.menuOpenState = "Closed (gz-close)";
                refresh();
              }}
              @gz-select=${(e: CustomEvent<MenuSelectDetail>) => {
                extraState.menuLastSelect = e.detail.value;
                refresh();
              }}
            >
              <gz-button slot="trigger" variant="secondary">Deployment actions</gz-button>
              <gz-menu-item value="promote">
                ${renderMenuPrefixIcon("edit")}
                Promote to production
                <span slot="suffix" class="kbd-group"><kbd>⌘</kbd><kbd>P</kbd></span>
              </gz-menu-item>
              <gz-menu-item value="copy-id">
                ${renderMenuPrefixIcon("copy")}
                Copy deployment ID
                <span slot="suffix" class="kbd-group"><kbd>⌘</kbd><kbd>C</kbd></span>
              </gz-menu-item>
              <gz-menu-item value="rollback" disabled accessible-when-disabled>
                Rollback release
              </gz-menu-item>
              <gz-menu-divider></gz-menu-divider>
              <gz-menu-item value="delete" variant="danger">
                ${renderMenuPrefixIcon("trash")}
                Delete deployment
                <span slot="suffix" class="kbd-group"><kbd>⌘</kbd><kbd>⌫</kbd></span>
              </gz-menu-item>
            </gz-menu>
            <span class="mono small-muted">
              ${extraState.menuOpenState}${
                extraState.menuLastSelect ? ` · gz-select: "${extraState.menuLastSelect}"` : ""
              }
            </span>
          </div>
          <gz-divider></gz-divider>
          <div class="stack">
            <div class="stack-sm">
              <span class="control-label">Nested submenu</span>
              <span class="small-muted">
                Hover Deployments and move diagonally toward Deploy targets without closing the
                submenu.
              </span>
            </div>
            <div class="row-between">
              <gz-menu
                label="Workspace"
                @gz-select=${(e: CustomEvent<MenuSelectDetail>) => {
                  extraState.nestedMenuLastSelect = e.detail.value;
                  refresh();
                }}
              >
                <gz-button slot="trigger" variant="secondary">Workspace</gz-button>
                <gz-menu-item value="overview">Overview</gz-menu-item>
                <gz-menu label="Deployments">
                  <gz-menu-item slot="trigger" value="deployments">Deployments</gz-menu-item>
                  <gz-menu-item value="promote-build">Promote build</gz-menu-item>
                  <gz-menu-item value="view-logs">View logs</gz-menu-item>
                  <gz-menu-item value="env-vars">Environment variables</gz-menu-item>
                  <gz-menu-item value="webhook-retries">Webhook retries</gz-menu-item>
                  <gz-menu label="Deploy targets">
                    <gz-menu-item slot="trigger" value="deploy-targets">
                      Deploy targets
                    </gz-menu-item>
                    <gz-menu-item value="target-production">Production</gz-menu-item>
                    <gz-menu-item value="target-staging">Staging</gz-menu-item>
                    <gz-menu-item value="target-preview">Preview</gz-menu-item>
                  </gz-menu>
                </gz-menu>
                <gz-menu-item value="notifications">Notifications</gz-menu-item>
                <gz-menu-item value="permissions">Permissions</gz-menu-item>
                <gz-menu-item value="audit-log">Audit log</gz-menu-item>
                <gz-menu-divider></gz-menu-divider>
                <gz-menu label="Export">
                  <gz-menu-item slot="trigger" value="export">Export</gz-menu-item>
                  <gz-menu-item value="export-csv">CSV</gz-menu-item>
                  <gz-menu-item value="export-json">JSON</gz-menu-item>
                  <gz-menu-item value="export-md">Markdown</gz-menu-item>
                </gz-menu>
                <gz-menu-item value="settings">Workspace settings</gz-menu-item>
              </gz-menu>
              <span class="mono small-muted">
                ${
                  extraState.nestedMenuLastSelect
                    ? `gz-select: "${extraState.nestedMenuLastSelect}"`
                    : "gz-select: (none)"
                }
              </span>
            </div>
          </div>
        </div>
      `;

    case "pagination": {
      const startItem = (extraState.paginationPage - 1) * 10 + 1;
      const endItem = extraState.paginationPage * 10;
      const totalItems = extraState.paginationTotalPages * 10;

      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Total pages</span>
              <gz-segmented
                size="sm"
                label="Pagination total pages"
                .value=${String(extraState.paginationTotalPages)}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  const nextTotal = Number(e.detail.value);
                  extraState.paginationTotalPages = nextTotal;
                  if (extraState.paginationPage > nextTotal) {
                    extraState.paginationPage = nextTotal;
                  }
                  refresh();
                }}
              >
                <gz-segmented-item value="5">5</gz-segmented-item>
                <gz-segmented-item value="12">12</gz-segmented-item>
                <gz-segmented-item value="24">24</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Siblings</span>
              <gz-segmented
                size="sm"
                label="Pagination sibling count"
                .value=${String(extraState.paginationSiblingCount)}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.paginationSiblingCount = Number(e.detail.value);
                  refresh();
                }}
              >
                <gz-segmented-item value="0">0</gz-segmented-item>
                <gz-segmented-item value="1">1</gz-segmented-item>
                <gz-segmented-item value="2">2</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.paginationCompact}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.paginationCompact = e.detail.checked;
                    refresh();
                  }}
                >
                  Compact
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="row-between">
            <gz-pagination
              label="Playground deployments pagination"
              .page=${extraState.paginationPage}
              .totalPages=${extraState.paginationTotalPages}
              .siblingCount=${extraState.paginationSiblingCount}
              ?compact=${extraState.paginationCompact}
              @gz-change=${(e: CustomEvent<PaginationChangeDetail>) => {
                extraState.paginationPage = e.detail.page;
                refresh();
              }}
            ></gz-pagination>
            <span class="mono small-muted">Showing ${startItem}-${endItem} of ${totalItems}</span>
          </div>
        </div>
      `;
    }

    case "progress":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Progress variant"
                .value=${extraState.progressVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.progressVariant = e.detail.value as ProgressVariant;
                  refresh();
                }}
              >
                <gz-segmented-item value="default">Default</gz-segmented-item>
                <gz-segmented-item value="success">Success</gz-segmented-item>
                <gz-segmented-item value="warning">Warning</gz-segmented-item>
                <gz-segmented-item value="danger">Danger</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Size</span>
              <gz-segmented
                size="sm"
                label="Progress size"
                .value=${extraState.progressSize}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.progressSize = e.detail.value as ProgressSize;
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
                  .checked=${extraState.progressShowValue}
                  ?disabled=${extraState.progressIndeterminate}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.progressShowValue = e.detail.checked;
                    refresh();
                  }}
                >
                  Show value
                </gz-switch>
                <gz-switch
                  .checked=${extraState.progressIndeterminate}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.progressIndeterminate = e.detail.checked;
                    refresh();
                  }}
                >
                  Indeterminate
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="stack">
            <gz-progress
              label="Uploading release bundle"
              .value=${extraState.progressValue}
              .variant=${extraState.progressVariant}
              .size=${extraState.progressSize}
              ?show-value=${extraState.progressShowValue}
              ?indeterminate=${extraState.progressIndeterminate}
            ></gz-progress>
            <div class="row-between">
              <div class="row">
                <gz-button
                  size="sm"
                  variant="secondary"
                  ?disabled=${extraState.progressIndeterminate || extraState.progressValue <= 0}
                  @click=${() => {
                    extraState.progressValue = 0;
                    refresh();
                  }}
                >
                  0%
                </gz-button>
                <gz-button
                  size="sm"
                  variant="secondary"
                  ?disabled=${extraState.progressIndeterminate || extraState.progressValue <= 0}
                  @click=${() => {
                    extraState.progressValue = Math.max(0, extraState.progressValue - 15);
                    refresh();
                  }}
                >
                  -15%
                </gz-button>
                <gz-button
                  size="sm"
                  variant="secondary"
                  ?disabled=${extraState.progressIndeterminate || extraState.progressValue >= 100}
                  @click=${() => {
                    extraState.progressValue = Math.min(100, extraState.progressValue + 15);
                    refresh();
                  }}
                >
                  +15%
                </gz-button>
                <gz-button
                  size="sm"
                  variant="secondary"
                  ?disabled=${extraState.progressIndeterminate || extraState.progressValue >= 100}
                  @click=${() => {
                    extraState.progressValue = 100;
                    refresh();
                  }}
                >
                  100%
                </gz-button>
              </div>
              <span class="mono small-muted">
                ${
                  extraState.progressIndeterminate
                    ? "Indeterminate (aria-valuenow omitted)"
                    : `${extraState.progressValue} / 100`
                }
              </span>
            </div>
          </div>
        </div>
      `;

    case "radio-group":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Orientation</span>
              <gz-segmented
                size="sm"
                label="Radio group orientation"
                .value=${extraState.radioOrientation}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.radioOrientation = e.detail.value as RadioOrientation;
                  refresh();
                }}
              >
                <gz-segmented-item value="vertical">vertical</gz-segmented-item>
                <gz-segmented-item value="horizontal">horizontal</gz-segmented-item>
              </gz-segmented>
            </div>
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.radioError}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.radioError = e.detail.checked;
                    refresh();
                  }}
                >
                  Error
                </gz-switch>
                <gz-switch
                  .checked=${extraState.radioDisabled}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.radioDisabled = e.detail.checked;
                    refresh();
                  }}
                >
                  Disable fieldset
                </gz-switch>
              </div>
            </div>
          </div>
          <form
            class="stack"
            @submit=${(event: SubmitEvent) => {
              event.preventDefault();
              const form = event.currentTarget as HTMLFormElement;
              if (!form.reportValidity()) {
                return;
              }
              extraState.radioFormJson = serializeFormData(form);
              refresh();
            }}
            @reset=${() => {
              extraState.radioValue = "canary";
              extraState.radioFormJson = "";
              refresh();
            }}
          >
            <fieldset class="form-fieldset" ?disabled=${extraState.radioDisabled}>
              <gz-radio-group
                name="strategy"
                label="Rollout strategy"
                hint="Controls how production traffic shifts to a verified release."
                value="canary"
                .value=${extraState.radioValue}
                .orientation=${extraState.radioOrientation}
                .error=${extraState.radioError ? "Select an active rollout strategy." : ""}
                required
                @gz-change=${(e: CustomEvent<RadioGroupChangeDetail>) => {
                  extraState.radioValue = e.detail.value;
                  refresh();
                }}
              >
                <gz-radio value="instant">
                  Instant cutover
                  <span slot="description">Route 100% of traffic once health checks pass.</span>
                </gz-radio>
                <gz-radio value="canary">
                  Canary (10% to 100%)
                  <span slot="description">Shift 10% of requests for 15 minutes before full promotion.</span>
                </gz-radio>
                <gz-radio value="blue-green" disabled>
                  Blue-green (Enterprise)
                  <span slot="description">Keep a warm standby cluster for instant rollback.</span>
                </gz-radio>
              </gz-radio-group>
            </fieldset>
            <div class="row-between">
              <div class="row">
                <gz-button type="submit" size="sm" ?disabled=${extraState.radioDisabled}>
                  Submit form
                </gz-button>
                <gz-button
                  type="reset"
                  variant="secondary"
                  size="sm"
                  ?disabled=${extraState.radioDisabled}
                >
                  Reset
                </gz-button>
              </div>
              <span class="mono small-muted">value: "${extraState.radioValue}"</span>
            </div>
          </form>
          ${renderFormOutput(extraState.radioFormJson)}
        </div>
      `;

    case "code-block": {
      const sampleCode = extraState.codeBlockMultiline
        ? `import "@cakeworkco/glaze/tokens.css";
import "@cakeworkco/glaze/fonts.css";
import { initTheme } from "@cakeworkco/glaze";

initTheme();`
        : "nix run github:cakework/cloud -- deploy";

      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.codeBlockMultiline}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.codeBlockMultiline = e.detail.checked;
                    refresh();
                  }}
                >
                  Multi-line
                </gz-switch>
                <gz-switch
                  .checked=${extraState.codeBlockShowTitle}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.codeBlockShowTitle = e.detail.checked;
                    refresh();
                  }}
                >
                  Title
                </gz-switch>
                <gz-switch
                  .checked=${extraState.codeBlockLineNumbers}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.codeBlockLineNumbers = e.detail.checked;
                    refresh();
                  }}
                >
                  Line numbers
                </gz-switch>
                <gz-switch
                  .checked=${extraState.codeBlockCopyable}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.codeBlockCopyable = e.detail.checked;
                    refresh();
                  }}
                >
                  Copyable
                </gz-switch>
              </div>
            </div>
            ${
              extraState.codeBlockLineNumbers
                ? html`
                    <div class="control-group">
                      <span class="control-label">Start line</span>
                      <gz-segmented
                        size="sm"
                        label="Starting line number"
                        .value=${String(extraState.codeBlockStartLine)}
                        @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                          extraState.codeBlockStartLine = Number(e.detail.value);
                          refresh();
                        }}
                      >
                        <gz-segmented-item value="1">1</gz-segmented-item>
                        <gz-segmented-item value="12">12</gz-segmented-item>
                        <gz-segmented-item value="42">42</gz-segmented-item>
                      </gz-segmented>
                    </div>
                  `
                : nothing
            }
          </div>
          <gz-code-block
            .code=${sampleCode}
            .label=${extraState.codeBlockShowTitle ? (extraState.codeBlockMultiline ? "src/main.ts" : "Deploy CLI") : ""}
            .language=${extraState.codeBlockShowTitle ? (extraState.codeBlockMultiline ? "ts" : "sh") : ""}
            .prompt=${extraState.codeBlockMultiline ? "" : "$"}
            ?line-numbers=${extraState.codeBlockLineNumbers}
            .startLine=${extraState.codeBlockStartLine}
            .copyable=${extraState.codeBlockCopyable}
          ></gz-code-block>
        </div>
      `;
    }

    case "skeleton":
      return html`
        <div class="stage">
          <div class="controls-bar">
            <div class="control-group">
              <span class="control-label">Variant</span>
              <gz-segmented
                size="sm"
                label="Skeleton variant"
                .value=${extraState.skeletonVariant}
                @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                  extraState.skeletonVariant = e.detail.value as SkeletonVariant;
                  refresh();
                }}
              >
                <gz-segmented-item value="text">text</gz-segmented-item>
                <gz-segmented-item value="block">block</gz-segmented-item>
                <gz-segmented-item value="circle">circle</gz-segmented-item>
              </gz-segmented>
            </div>
            ${
              extraState.skeletonVariant === "text"
                ? html`
                    <div class="control-group">
                      <span class="control-label">Lines</span>
                      <gz-segmented
                        size="sm"
                        label="Skeleton line count"
                        .value=${String(extraState.skeletonLines)}
                        @gz-change=${(e: CustomEvent<SegmentedChangeDetail>) => {
                          extraState.skeletonLines = Number(e.detail.value);
                          refresh();
                        }}
                      >
                        <gz-segmented-item value="1">1</gz-segmented-item>
                        <gz-segmented-item value="2">2</gz-segmented-item>
                        <gz-segmented-item value="3">3</gz-segmented-item>
                        <gz-segmented-item value="4">4</gz-segmented-item>
                      </gz-segmented>
                    </div>
                  `
                : nothing
            }
            <div class="control-group">
              <span class="control-label">Options</span>
              <div class="control-switches">
                <gz-switch
                  .checked=${extraState.skeletonLoading}
                  @gz-change=${(e: CustomEvent<SwitchChangeDetail>) => {
                    extraState.skeletonLoading = e.detail.checked;
                    refresh();
                  }}
                >
                  Loading state
                </gz-switch>
              </div>
            </div>
          </div>
          <div class="stage-canvas" aria-busy=${extraState.skeletonLoading ? "true" : "false"}>
            ${
              extraState.skeletonLoading
                ? extraState.skeletonVariant === "text"
                  ? html`
                      <gz-skeleton
                        variant="text"
                        .lines=${extraState.skeletonLines}
                      ></gz-skeleton>
                    `
                  : extraState.skeletonVariant === "block"
                    ? html`<gz-skeleton variant="block" height="5.5rem"></gz-skeleton>`
                    : html`
                        <div class="row">
                          <gz-skeleton variant="circle" width="2.5rem"></gz-skeleton>
                          <gz-skeleton variant="text" lines="2" width="14rem"></gz-skeleton>
                        </div>
                      `
                : html`
                    <div class="row">
                      <gz-avatar name="Mina Sato" size="md"></gz-avatar>
                      <div class="avatar-meta">
                        <span class="card-title">Release dep_01jf8a promoted</span>
                        <span class="small-muted">
                          Serving production traffic across us-east-1 and eu-central-1.
                        </span>
                      </div>
                    </div>
                  `
            }
          </div>
          <span class="mono small-muted">
            aria-busy="${extraState.skeletonLoading ? "true" : "false"}"
          </span>
        </div>
      `;

    default:
      return html``;
  }
}

export function renderExtraUsageMatrix(slug: string, _refresh: () => void): TemplateResult {
  switch (slug) {
    case "accordion":
      return html`
        <div class="grid-2">
          <div class="stack-sm">
            <span class="control-label">Single open (default)</span>
            <gz-accordion>
              <gz-accordion-item value="a" heading="Signing secrets" open>
                Secrets rotate with a 24-hour overlap window.
              </gz-accordion-item>
              <gz-accordion-item value="b" heading="Timeout policy">
                Webhook requests time out after 10 seconds.
              </gz-accordion-item>
              <gz-accordion-item value="c" heading="Static egress IPs" disabled>
                Unavailable on this plan.
              </gz-accordion-item>
            </gz-accordion>
          </div>
          <div class="stack-sm">
            <span class="control-label">Multiple open</span>
            <gz-accordion multiple>
              <gz-accordion-item value="x" heading="Build logs" open>
                Retained for 30 days on standard workspaces.
              </gz-accordion-item>
              <gz-accordion-item value="y" heading="Audit trail" open>
                Streams workspace audit events to your SIEM.
              </gz-accordion-item>
            </gz-accordion>
          </div>
        </div>
      `;

    case "avatar":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">circle sizes</span>
              <div class="row">
                <gz-avatar name="Mina Sato" size="sm"></gz-avatar>
                <gz-avatar name="Mina Sato" size="md"></gz-avatar>
                <gz-avatar name="Mina Sato" size="lg"></gz-avatar>
                <gz-avatar name="Kenji Mori" src=${AVATAR_SAMPLE_SVG} size="md"></gz-avatar>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">rounded shape</span>
              <div class="row">
                <gz-avatar name="Cakework Core" initials="CW" shape="rounded" size="sm"></gz-avatar>
                <gz-avatar name="Cakework Core" initials="CW" shape="rounded" size="md"></gz-avatar>
                <gz-avatar name="Cakework Core" initials="CW" shape="rounded" size="lg"></gz-avatar>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">fallbacks</span>
              <div class="row">
                <gz-avatar name="Nadia Okafor"></gz-avatar>
                <gz-avatar name="Glaze"></gz-avatar>
                <gz-avatar initials="GZ" alt="Glaze Design System"></gz-avatar>
                <gz-avatar></gz-avatar>
              </div>
            </div>
          </div>
        </div>
      `;

    case "breadcrumb":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">auto current</span>
              <gz-breadcrumb label="Auto current breadcrumb">
                <gz-breadcrumb-item href="#/components/breadcrumb">Workspaces</gz-breadcrumb-item>
                <gz-breadcrumb-item href="#/components/breadcrumb">cakework-core</gz-breadcrumb-item>
                <gz-breadcrumb-item>Webhooks</gz-breadcrumb-item>
              </gz-breadcrumb>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">explicit current</span>
              <gz-breadcrumb label="Explicit current breadcrumb">
                <gz-breadcrumb-item href="#/components/breadcrumb">Settings</gz-breadcrumb-item>
                <gz-breadcrumb-item current>Signing secrets</gz-breadcrumb-item>
              </gz-breadcrumb>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">deep trail</span>
              <gz-breadcrumb label="Deep hierarchy breadcrumb">
                <gz-breadcrumb-item href="#/components/breadcrumb">Organization</gz-breadcrumb-item>
                <gz-breadcrumb-item href="#/components/breadcrumb">Projects</gz-breadcrumb-item>
                <gz-breadcrumb-item href="#/components/breadcrumb">cakework-core</gz-breadcrumb-item>
                <gz-breadcrumb-item href="#/components/breadcrumb">Production</gz-breadcrumb-item>
                <gz-breadcrumb-item>dep_01jf8a</gz-breadcrumb-item>
              </gz-breadcrumb>
            </div>
          </div>
        </div>
      `;

    case "divider":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">horizontal</span>
              <gz-divider></gz-divider>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">with label</span>
              <gz-divider>Deployment settings</gz-divider>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">vertical</span>
              <div class="row">
                <span>Production</span>
                <gz-divider orientation="vertical"></gz-divider>
                <span>us-east-1</span>
                <gz-divider orientation="vertical"></gz-divider>
                <span>42s build</span>
              </div>
            </div>
          </div>
        </div>
      `;

    case "drawer":
      return html`
        <div class="stage">
          <div class="row">
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-left")?.show();
              }}
            >
              Left · sm (18rem)
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-md")?.show();
              }}
            >
              Right · md (24rem)
            </gz-button>
            <gz-button
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-lg")?.show();
              }}
            >
              Right · lg (32rem)
            </gz-button>
          </div>
          <gz-drawer id="usage-drawer-left" heading="Navigation" placement="left" size="sm">
            <p>
              Switch between <code>cakework-core</code>, <code>cakework-edge</code>, and billing
              settings.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-left")?.close("close");
              }}
            >
              Close
            </gz-button>
          </gz-drawer>
          <gz-drawer id="usage-drawer-md" heading="Delivery details" placement="right" size="md">
            <p>
              Attempt 1 of 6 returned HTTP 200 in 148 ms from
              <code>https://hooks.example.com/releases</code>.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-md")?.close("close");
              }}
            >
              Close
            </gz-button>
          </gz-drawer>
          <gz-drawer id="usage-drawer-lg" heading="Webhook payload inspector" placement="right" size="lg">
            <p>
              Inspect the signed JSON body, request headers, and response latency for delivery
              <code>dlv_01jf8a4c</code>.
            </p>
            <gz-button
              slot="footer"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#usage-drawer-lg")?.close("close");
              }}
            >
              Close
            </gz-button>
          </gz-drawer>
        </div>
      `;

    case "empty-state":
      return html`
        <div class="grid-2">
          <gz-empty-state
            heading="No API keys yet"
            description="Generate a scoped token to authenticate CI runners and webhook tools."
          >
            ${renderWebhookIcon()}
            <gz-button slot="actions" size="sm">Create API key</gz-button>
          </gz-empty-state>
          <gz-empty-state
            compact
            heading="No matching results"
            description="Adjust or clear your search query to show all workspace deployments."
          >
            ${renderSearchIcon()}
            <gz-button slot="actions" variant="secondary" size="sm">Clear search</gz-button>
          </gz-empty-state>
        </div>
      `;

    case "menu":
      return html`
        <div class="stage">
          <div class="row">
            <gz-menu label="Standard menu" placement="bottom-start">
              <gz-button slot="trigger" variant="secondary" size="sm">Default menu</gz-button>
              <gz-menu-item value="edit">
                Edit
                <span slot="suffix" class="kbd-group"><kbd>⌘</kbd><kbd>E</kbd></span>
              </gz-menu-item>
              <gz-menu-item value="duplicate">
                Duplicate
                <span slot="suffix" class="kbd-group"><kbd>⌘</kbd><kbd>D</kbd></span>
              </gz-menu-item>
              <gz-menu-item value="archive" disabled accessible-when-disabled>
                Archive (locked)
              </gz-menu-item>
              <gz-menu-divider></gz-menu-divider>
              <gz-menu-item value="delete" variant="danger">Delete</gz-menu-item>
            </gz-menu>
            <gz-menu label="Icon menu" placement="bottom-end">
              <gz-button slot="trigger" variant="secondary" size="sm">With prefix icons</gz-button>
              <gz-menu-item value="edit">
                ${renderMenuPrefixIcon("edit")}
                Rename workspace
              </gz-menu-item>
              <gz-menu-item value="copy">
                ${renderMenuPrefixIcon("copy")}
                Copy workspace ID
              </gz-menu-item>
              <gz-menu-divider></gz-menu-divider>
              <gz-menu-item value="delete" variant="danger">
                ${renderMenuPrefixIcon("trash")}
                Delete workspace
              </gz-menu-item>
            </gz-menu>
            <gz-menu label="Top menu" placement="top-start">
              <gz-button slot="trigger" variant="ghost" size="sm">top-start</gz-button>
              <gz-menu-item value="docs">API reference</gz-menu-item>
              <gz-menu-item value="status">System status</gz-menu-item>
            </gz-menu>
            <gz-menu label="Workspace actions" placement="bottom-start">
              <gz-button slot="trigger" variant="secondary" size="sm">Nested submenu</gz-button>
              <gz-menu-item value="logs">View logs</gz-menu-item>
              <gz-menu label="Export">
                <gz-menu-item slot="trigger" value="export">Export</gz-menu-item>
                <gz-menu-item value="export-csv">CSV</gz-menu-item>
                <gz-menu-item value="export-json">JSON</gz-menu-item>
                <gz-menu-item value="export-md">Markdown</gz-menu-item>
              </gz-menu>
              <gz-menu-divider></gz-menu-divider>
              <gz-menu-item value="permissions">Permissions</gz-menu-item>
            </gz-menu>
          </div>
        </div>
      `;

    case "pagination":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">middle page</span>
              <gz-pagination page="6" total-pages="12" label="Middle page example"></gz-pagination>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">first page</span>
              <gz-pagination page="1" total-pages="12" label="First page example"></gz-pagination>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">last page</span>
              <gz-pagination page="12" total-pages="12" label="Last page example"></gz-pagination>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">compact</span>
              <gz-pagination
                page="4"
                total-pages="12"
                compact
                label="Compact pagination example"
              ></gz-pagination>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">sibling-count=2</span>
              <gz-pagination
                page="6"
                total-pages="15"
                sibling-count="2"
                label="Expanded sibling pagination example"
              ></gz-pagination>
            </div>
          </div>
        </div>
      `;

    case "progress":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">default</span>
              <gz-progress label="Build progress" value="64" show-value></gz-progress>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">success</span>
              <gz-progress
                label="Verification complete"
                value="100"
                variant="success"
                show-value
              ></gz-progress>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">warning</span>
              <gz-progress
                label="Monthly webhook quota"
                value="82"
                variant="warning"
                show-value
              ></gz-progress>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">danger</span>
              <gz-progress
                label="Storage threshold"
                value="96"
                variant="danger"
                show-value
              ></gz-progress>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">size="sm"</span>
              <gz-progress label="Compact upload" size="sm" value="48" show-value></gz-progress>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">indeterminate</span>
              <gz-progress label="Provisioning cluster" indeterminate></gz-progress>
            </div>
          </div>
        </div>
      `;

    case "radio-group":
      return html`
        <div class="stage">
          <div class="grid-2">
            <gz-radio-group name="usage-vertical" label="Vertical with descriptions" value="pro">
              <gz-radio value="starter">
                Starter
                <span slot="description">Up to 10,000 webhook deliveries per month.</span>
              </gz-radio>
              <gz-radio value="pro">
                Pro
                <span slot="description">Unlimited retries and static egress IPs.</span>
              </gz-radio>
              <gz-radio value="enterprise" disabled>
                Enterprise (contact sales)
              </gz-radio>
            </gz-radio-group>
            <div class="stack">
              <gz-radio-group
                name="usage-horizontal"
                label="Horizontal layout"
                orientation="horizontal"
                value="us"
              >
                <gz-radio value="us">US East</gz-radio>
                <gz-radio value="eu">EU Central</gz-radio>
                <gz-radio value="ap">Asia Pacific</gz-radio>
              </gz-radio-group>
              <gz-radio-group
                name="usage-error"
                label="Validation error"
                error="Choose a deployment environment."
                required
              >
                <gz-radio value="staging">Staging</gz-radio>
                <gz-radio value="production">Production</gz-radio>
              </gz-radio-group>
              <gz-radio-group name="usage-disabled" label="Disabled group" value="locked" disabled>
                <gz-radio value="locked">Managed TLS</gz-radio>
                <gz-radio value="custom">Custom certificate</gz-radio>
              </gz-radio-group>
            </div>
          </div>
        </div>
      `;

    case "code-block":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">Single-line CLI</span>
              <gz-code-block label="Terminal" prompt="$" code="nix flake check"></gz-code-block>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">Titled snippet</span>
              <gz-code-block
                label="Build commands"
                language="sh"
                .code=${`pnpm build:lib
pnpm build:types
pnpm test`}
              ></gz-code-block>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">Custom start-line</span>
              <gz-code-block
                label="flake.nix"
                language="nix"
                line-numbers
                start-line="42"
                .code=${`{
  inputs.glaze.url = "github:cakework/glaze";
}`}
              ></gz-code-block>
            </div>
          </div>
        </div>
      `;

    case "skeleton":
      return html`
        <div class="stage">
          <div class="stack">
            <div class="matrix-row">
              <span class="matrix-label">text (1 line)</span>
              <gz-skeleton variant="text" width="16rem"></gz-skeleton>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">text (3 lines)</span>
              <gz-skeleton variant="text" lines="3"></gz-skeleton>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">block</span>
              <gz-skeleton variant="block" height="4.5rem"></gz-skeleton>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">circle</span>
              <div class="row">
                <gz-skeleton variant="circle" width="1.75rem"></gz-skeleton>
                <gz-skeleton variant="circle" width="2.25rem"></gz-skeleton>
                <gz-skeleton variant="circle" width="3rem"></gz-skeleton>
              </div>
            </div>
            <div class="matrix-row">
              <span class="matrix-label">composed card</span>
              <gz-card variant="default">
                <div class="stack" aria-busy="true">
                  <div class="row">
                    <gz-skeleton variant="circle" width="2.25rem"></gz-skeleton>
                    <gz-skeleton variant="text" lines="2" width="14rem"></gz-skeleton>
                  </div>
                  <gz-skeleton variant="block" height="3.5rem"></gz-skeleton>
                </div>
              </gz-card>
            </div>
          </div>
        </div>
      `;

    default:
      return html``;
  }
}
