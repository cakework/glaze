import { html, nothing, type TemplateResult } from "lit";
import { icons } from "../../src/icons/icons.js";
import {
  type BadgeVariant,
  type CheckboxChangeDetail,
  type GzDialog,
  type GzDrawer,
  type InputEventDetail,
  type MenuSelectDetail,
  type PaginationChangeDetail,
  type RadioGroupChangeDetail,
  type SegmentedChangeDetail,
  type SelectChangeDetail,
  type SwitchChangeDetail,
  type TabsChangeDetail,
  type TextareaEventDetail,
  toast,
} from "../../src/index.js";
import { getComponentDoc } from "../data/components.js";
import { EXAMPLES, type ExampleDoc, type ExampleSlug, getExampleDoc } from "../data/examples.js";
import { renderPrimaryColorPopover } from "./foundations.js";
import { renderInlineToc, renderSnippet, type TocHeading } from "./introduction.js";

type PreviewViewport = "desktop" | "compact";
type PreviewScope = "inline" | "full";
type DeploymentStatus = "Ready" | "Building" | "Failed";
type BillingInterval = "monthly" | "annual";
type AuthMode = "register" | "signin";
type SettingsTab = "general" | "notifications" | "api-keys" | "danger";

interface DeploymentItem {
  readonly id: string;
  readonly service: string;
  readonly commit: string;
  readonly branch: string;
  readonly environment: "Production" | "Staging" | "Preview";
  readonly status: DeploymentStatus;
  readonly duration: string;
  readonly updated: string;
}

interface WorkspaceOption {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly plan: string;
}

interface ApiTokenItem {
  readonly id: string;
  readonly name: string;
  readonly masked: string;
  readonly value: string;
  readonly scope: string;
  readonly scopeVariant: BadgeVariant;
  readonly lastUsed: string;
}

const PATTERN_HEADINGS: readonly TocHeading[] = [
  { id: "live-preview", label: "Live preview" },
  { id: "layout-structure", label: "Layout structure" },
  { id: "components-used", label: "Components used" },
  { id: "layout-markup", label: "Layout markup" },
  { id: "layout-css", label: "Layout CSS" },
];

const PREVIEW_SWITCHER_ITEMS: readonly { readonly slug: ExampleSlug; readonly label: string }[] = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "landing", label: "Landing" },
  { slug: "auth", label: "Registration" },
  { slug: "settings", label: "Settings" },
];

const WORKSPACES: readonly WorkspaceOption[] = [
  { id: "core", name: "Cakework Core", initials: "CC", plan: "Team" },
  { id: "billing", name: "Billing Platform", initials: "BP", plan: "Team" },
  { id: "internal", name: "Internal Tools", initials: "IT", plan: "Starter" },
];

const DASHBOARD_NAV_GROUPS: readonly {
  readonly title: string;
  readonly items: readonly { readonly id: string; readonly label: string }[];
}[] = [
  {
    title: "Workspace",
    items: [
      { id: "overview", label: "Overview" },
      { id: "deployments", label: "Deployments" },
      { id: "environments", label: "Environments" },
    ],
  },
  {
    title: "Organization",
    items: [
      { id: "team", label: "Team" },
      { id: "billing", label: "Billing" },
    ],
  },
];

function getDashboardSubtitle(navId: string, workspaceName: string): string {
  switch (navId) {
    case "overview":
      return `Workspace metrics, recent activity, and service health for ${workspaceName}.`;
    case "environments":
      return `Compare production, staging, and preview environments in ${workspaceName}.`;
    case "team":
      return `Review members, roles, and access activity for ${workspaceName}.`;
    case "billing":
      return `Monitor build-minute quota, seat usage, and invoices for ${workspaceName}.`;
    default:
      return `Track hermetic builds, rollouts, and cluster status across ${workspaceName}.`;
  }
}

const INITIAL_DEPLOYMENTS: readonly DeploymentItem[] = [
  {
    id: "dep_01jf9m",
    service: "api-gateway",
    commit: "8c41e9a",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "36s",
    updated: "4m ago",
  },
  {
    id: "dep_01jf9h",
    service: "console-web",
    commit: "3f22b7d",
    branch: "feat/tokens",
    environment: "Staging",
    status: "Building",
    duration: "19s",
    updated: "11m ago",
  },
  {
    id: "dep_01jf9b",
    service: "edge-router",
    commit: "a90c14f",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "41s",
    updated: "28m ago",
  },
  {
    id: "dep_01jf8y",
    service: "webhook-worker",
    commit: "d45e78c",
    branch: "fix/retry-backoff",
    environment: "Preview",
    status: "Failed",
    duration: "14s",
    updated: "1h ago",
  },
  {
    id: "dep_01jf8r",
    service: "billing-sync",
    commit: "1b7e620",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "45s",
    updated: "2h ago",
  },
  {
    id: "dep_01jf8k",
    service: "auth-broker",
    commit: "7e5a03b",
    branch: "release/2.4",
    environment: "Staging",
    status: "Ready",
    duration: "39s",
    updated: "3h ago",
  },
  {
    id: "dep_01jf8d",
    service: "console-web",
    commit: "5c11a8e",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "34s",
    updated: "5h ago",
  },
  {
    id: "dep_01jf7w",
    service: "nix-cache-proxy",
    commit: "904d2f1",
    branch: "perf/zstd",
    environment: "Preview",
    status: "Failed",
    duration: "22s",
    updated: "7h ago",
  },
  {
    id: "dep_01jf7p",
    service: "api-gateway",
    commit: "e2087c4",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "37s",
    updated: "9h ago",
  },
  {
    id: "dep_01jf7g",
    service: "audit-ingestor",
    commit: "6a30b1c",
    branch: "chore/schema",
    environment: "Staging",
    status: "Building",
    duration: "27s",
    updated: "12h ago",
  },
  {
    id: "dep_01jf6v",
    service: "edge-router",
    commit: "44b91e0",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "40s",
    updated: "1d ago",
  },
  {
    id: "dep_01jf6k",
    service: "billing-sync",
    commit: "c187d5a",
    branch: "main",
    environment: "Production",
    status: "Ready",
    duration: "43s",
    updated: "1d ago",
  },
];

const INITIAL_TOKENS: readonly ApiTokenItem[] = [
  {
    id: "tok_ci",
    name: "CI Release Pipeline",
    masked: "cw_live_9f2a••••e81c",
    value: "cw_live_9f2a74c0b81d44a1e81c",
    scope: "Deployments: Write",
    scopeVariant: "success",
    lastUsed: "3m ago",
  },
  {
    id: "tok_metrics",
    name: "Prometheus Exporter",
    masked: "cw_live_4b10••••73d9",
    value: "cw_live_4b1089f2c10e77b473d9",
    scope: "Metrics: Read",
    scopeVariant: "neutral",
    lastUsed: "18m ago",
  },
  {
    id: "tok_preview",
    name: "Preview Bot",
    masked: "cw_live_7c88••••19a4",
    value: "cw_live_7c8832d5f02a61c819a4",
    scope: "Previews: Write",
    scopeVariant: "warning",
    lastUsed: "2d ago",
  },
];

const SETTINGS_NAV_ITEMS: readonly { readonly value: SettingsTab; readonly label: string }[] = [
  { value: "general", label: "General" },
  { value: "notifications", label: "Notifications" },
  { value: "api-keys", label: "API Keys" },
  { value: "danger", label: "Danger Zone" },
];

const PAGE_SIZE = 5;

let previewViewport: PreviewViewport = "desktop";

const dashboardState = {
  workspaceId: "core",
  activeNav: "deployments",
  loading: false,
  query: "",
  statusFilter: "all" as "all" | "ready" | "building" | "failed",
  page: 1,
  deployCounter: 1,
  deployments: [...INITIAL_DEPLOYMENTS],
};

const landingState = {
  billing: "annual" as BillingInterval,
};

const authState = {
  mode: "register" as AuthMode,
  fullName: "",
  email: "",
  password: "",
  workspaceType: "team",
  acceptedTerms: false,
  registerSubmitted: false,
  signInEmail: "mina@example.com",
  signInPassword: "",
  rememberMe: true,
  signInSubmitted: false,
};

const settingsState = {
  tab: "general" as SettingsTab,
  bannerDismissed: false,
  workspaceName: "Cakework Core",
  region: "ap-northeast-1",
  bio: "Primary production workspace for customer-facing APIs, web consoles, and hermetic Nix release pipelines.",
  notifyFailures: true,
  notifySecurity: true,
  notifyWeekly: false,
  digestFrequency: "daily",
  alertQueueDelay: true,
  alertCertRenewal: true,
  alertRoleChange: false,
  tokens: [...INITIAL_TOKENS],
  tokenCounter: 1,
  deleteConfirmSlug: "",
};

function formatFallbackComponentName(slug: string): string {
  return slug
    .split("-")
    .map((segment) => (segment ? `${segment[0].toUpperCase()}${segment.slice(1)}` : ""))
    .join(" ");
}

function resolveComponentLink(slug: string): {
  readonly href: string;
  readonly name: string;
  readonly tag: string;
} {
  const doc =
    getComponentDoc(slug) ??
    (slug === "radio-group" ? getComponentDoc("radio") : undefined) ??
    (slug === "radio" ? getComponentDoc("radio-group") : undefined);

  if (doc) {
    return {
      href: `#/components/${doc.slug}`,
      name: doc.name,
      tag: doc.tag,
    };
  }

  return {
    href: `#/components/${slug}`,
    name: formatFallbackComponentName(slug),
    tag: `<gz-${slug}>`,
  };
}

function getStatusBadgeVariant(status: DeploymentStatus): BadgeVariant {
  switch (status) {
    case "Ready":
      return "success";
    case "Building":
      return "warning";
    case "Failed":
      return "danger";
  }
}

function copyTextWithFeedback(value: string, label: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(value).catch(() => {});
  }
  toast.show({
    title: "Copied to clipboard",
    description: `${label} (${value})`,
    variant: "success",
  });
}

function renderDashboardSidebarContent(scope: PreviewScope, refresh: () => void): TemplateResult {
  const currentWorkspace =
    WORKSPACES.find((item) => item.id === dashboardState.workspaceId) ?? WORKSPACES[0];
  const drawerId = `ex-dash-drawer-${scope}`;

  return html`
    <div class="ex-sidebar-inner">
      <div class="ex-sidebar-top">
        <gz-menu
          label="Switch workspace"
          placement="bottom-start"
          @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
            const next = WORKSPACES.find((item) => item.id === event.detail.value);
            if (!next) {
              return;
            }
            dashboardState.workspaceId = next.id;
            toast.show({
              title: "Workspace switched",
              description: `Active workspace set to ${next.name}.`,
              variant: "neutral",
            });
            refresh();
          }}
        >
          <button slot="trigger" type="button" class="ex-workspace-trigger">
            <span class="ex-workspace-trigger-main">
              <gz-avatar
                size="sm"
                shape="rounded"
                initials=${currentWorkspace.initials}
                name=${currentWorkspace.name}
              ></gz-avatar>
              <span class="ex-workspace-meta">
                <span class="ex-workspace-name">${currentWorkspace.name}</span>
                <span class="ex-workspace-plan">${currentWorkspace.plan} plan</span>
              </span>
            </span>
            <span class="ex-icon-muted" aria-hidden="true">${icons.chevronDown}</span>
          </button>
          ${WORKSPACES.map(
            (ws) => html`
              <gz-menu-item value=${ws.id}>
                <span>${ws.name}</span>
                <span slot="suffix">${ws.plan}</span>
              </gz-menu-item>
            `,
          )}
        </gz-menu>

        <nav class="ex-sidebar-nav" aria-label="Dashboard sections">
          ${DASHBOARD_NAV_GROUPS.map(
            (group) => html`
              <div class="ex-nav-group">
                <span class="ex-nav-group-title">${group.title}</span>
                <div class="ex-nav-list">
                  ${group.items.map(
                    (item) => html`
                      <button
                        type="button"
                        class="ex-nav-item"
                        aria-current=${dashboardState.activeNav === item.id ? "page" : nothing}
                        @click=${() => {
                          dashboardState.activeNav = item.id;
                          const drawer = document.getElementById(drawerId) as GzDrawer | null;
                          if (drawer?.open) {
                            drawer.close("navigate");
                          }
                          refresh();
                        }}
                      >
                        ${item.label}
                      </button>
                    `,
                  )}
                </div>
              </div>
            `,
          )}
        </nav>
      </div>

      <div class="ex-sidebar-footer">
        <div class="ex-user-row">
          <div class="ex-user-identity">
            <gz-avatar size="sm" name="Mina Sato"></gz-avatar>
            <div class="ex-user-meta">
              <span class="ex-user-name">Mina Sato</span>
              <span class="ex-user-email">mina@example.com</span>
            </div>
          </div>
          <gz-menu
            label="Account actions"
            placement="top-end"
            @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
              const labels: Record<string, string> = {
                profile: "Sample preview: selected Profile from the account menu.",
                shortcuts: "Sample preview: selected Shortcuts from the account menu.",
                signout: "Sample preview: selected Sign out. Session stays active.",
              };
              toast.show({
                title: event.detail.value === "signout" ? "Sign out selected" : "Account menu",
                description:
                  labels[event.detail.value] ?? "Sample preview: selected an account action.",
                variant: event.detail.value === "signout" ? "warning" : "neutral",
              });
            }}
          >
            <gz-button
              slot="trigger"
              variant="ghost"
              size="sm"
              aria-label="Open account menu"
            >
              ${icons.moreHorizontal}
            </gz-button>
            <gz-menu-item value="profile">Profile</gz-menu-item>
            <gz-menu-item value="shortcuts">
              <span>Shortcuts</span>
              <span slot="suffix">?</span>
            </gz-menu-item>
            <gz-menu-divider></gz-menu-divider>
            <gz-menu-item value="signout" variant="danger">Sign out</gz-menu-item>
          </gz-menu>
        </div>
      </div>
    </div>
  `;
}

function renderDashboardExample(scope: PreviewScope, refresh: () => void): TemplateResult {
  const currentWorkspace =
    WORKSPACES.find((item) => item.id === dashboardState.workspaceId) ?? WORKSPACES[0];
  const activeNavLabel =
    DASHBOARD_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === dashboardState.activeNav)
      ?.label ?? "Deployments";
  const drawerId = `ex-dash-drawer-${scope}`;

  const normalizedQuery = dashboardState.query.trim().toLowerCase();
  const filtered = dashboardState.deployments.filter((item) => {
    const matchesStatus =
      dashboardState.statusFilter === "all" ||
      item.status.toLowerCase() === dashboardState.statusFilter;
    if (!matchesStatus) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack =
      `${item.id} ${item.service} ${item.commit} ${item.branch} ${item.environment} ${item.status}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, dashboardState.page), totalPages);
  if (safePage !== dashboardState.page) {
    dashboardState.page = safePage;
  }
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  const readyCount = dashboardState.deployments.filter((item) => item.status === "Ready").length;
  const buildingCount = dashboardState.deployments.filter(
    (item) => item.status === "Building",
  ).length;
  const failedCount = dashboardState.deployments.filter((item) => item.status === "Failed").length;
  const latestProduction =
    dashboardState.deployments.find((item) => item.environment === "Production") ??
    dashboardState.deployments[0];

  return html`
    <div class="ex-app-shell">
      <div class="ex-mobile-topbar">
        <div class="ex-mobile-topbar-left">
          <gz-button
            variant="secondary"
            size="sm"
            aria-label="Open navigation menu"
            @click=${() => {
              const drawer = document.getElementById(drawerId) as GzDrawer | null;
              drawer?.show();
            }}
          >
            <span slot="prefix">${icons.menu}</span>
            Menu
          </gz-button>
          <span class="ex-mobile-workspace-name">${currentWorkspace.name}</span>
        </div>
        <gz-avatar size="sm" name="Mina Sato"></gz-avatar>
      </div>

      <aside class="ex-app-sidebar" aria-label="Workspace navigation">
        ${renderDashboardSidebarContent(scope, refresh)}
      </aside>

      <div class="ex-app-main">
        <gz-breadcrumb label="Workspace breadcrumb">
          <gz-breadcrumb-item>${currentWorkspace.name}</gz-breadcrumb-item>
          <gz-breadcrumb-item current>${activeNavLabel}</gz-breadcrumb-item>
        </gz-breadcrumb>

        <header class="ex-page-head">
          <div class="ex-page-head-copy">
            <h3 class="ex-page-title">${activeNavLabel}</h3>
            <p class="ex-page-subtitle">
              ${getDashboardSubtitle(dashboardState.activeNav, currentWorkspace.name)}
            </p>
          </div>
          <div class="ex-page-head-actions">
            <gz-switch
              .checked=${dashboardState.loading}
              @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                dashboardState.loading = event.detail.checked;
                refresh();
              }}
            >
              Loading state
            </gz-switch>
            <gz-button
              variant="primary"
              size="sm"
              @click=${() => {
                const count = dashboardState.deployCounter;
                dashboardState.deployCounter += 1;
                const newId = `dep_01jfa${count}`;
                dashboardState.deployments = [
                  {
                    id: newId,
                    service: "api-gateway",
                    commit: `f${count}9e2a4`,
                    branch: "main",
                    environment: "Production",
                    status: "Building",
                    duration: "0s",
                    updated: "Just now",
                  },
                  ...dashboardState.deployments,
                ];
                dashboardState.page = 1;
                toast.show({
                  title: "Deployment queued",
                  description: `Started ${newId} on Production.`,
                  variant: "success",
                });
                refresh();
              }}
            >
              New deployment
            </gz-button>
          </div>
        </header>

        ${
          dashboardState.loading
            ? html`
                <div class="ex-kpi-grid" aria-busy="true" aria-label="Loading metrics">
                  ${[1, 2, 3].map(
                    () => html`
                      <gz-card>
                        <div class="ex-kpi-stack">
                          <gz-skeleton width="45%" height="0.75rem"></gz-skeleton>
                          <gz-skeleton width="60%" height="1.5rem"></gz-skeleton>
                          <gz-skeleton lines="1" width="85%"></gz-skeleton>
                        </div>
                      </gz-card>
                    `,
                  )}
                </div>
              `
            : html`
                <div class="ex-kpi-grid">
                  <gz-card>
                    <div class="ex-kpi-stack">
                      <div class="ex-kpi-head">
                        <span class="ex-kpi-label">Recent deployments</span>
                        <span class="ex-mono-muted">${readyCount} ready</span>
                      </div>
                      <span class="ex-kpi-value">${dashboardState.deployments.length}</span>
                      <span class="ex-kpi-meta">
                        ${buildingCount} building, ${failedCount} failed in history
                      </span>
                    </div>
                  </gz-card>

                  <gz-card>
                    <div class="ex-kpi-stack">
                      <div class="ex-kpi-head">
                        <span class="ex-kpi-label">Build minutes</span>
                        <span class="ex-mono-muted">38s median</span>
                      </div>
                      <gz-progress
                        value="68"
                        size="sm"
                        label="Monthly build quota"
                        show-value
                      ></gz-progress>
                      <span class="ex-kpi-meta">3,400 of 5,000 build minutes used</span>
                    </div>
                  </gz-card>

                  <gz-card>
                    <div class="ex-kpi-stack">
                      <div class="ex-kpi-head">
                        <span class="ex-kpi-label">Latest production</span>
                        <gz-badge
                          variant=${getStatusBadgeVariant(latestProduction.status)}
                          dot
                        >
                          ${latestProduction.status}
                        </gz-badge>
                      </div>
                      <span class="ex-kpi-value ex-kpi-code">${latestProduction.commit}</span>
                      <span class="ex-kpi-meta">
                        ${latestProduction.service} (${latestProduction.updated})
                      </span>
                    </div>
                  </gz-card>
                </div>
              `
        }

        <div class="ex-toolbar">
          <div class="ex-toolbar-search">
            <gz-input
              size="sm"
              clearable
              placeholder="Filter deployments..."
              .value=${dashboardState.query}
              @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                dashboardState.query = event.detail.value;
                dashboardState.page = 1;
                refresh();
              }}
            ></gz-input>
          </div>
          <gz-segmented
            size="sm"
            label="Filter deployments by status"
            .value=${dashboardState.statusFilter}
            @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
              dashboardState.statusFilter = event.detail.value as
                | "all"
                | "ready"
                | "building"
                | "failed";
              dashboardState.page = 1;
              refresh();
            }}
          >
            <gz-segmented-item value="all">All</gz-segmented-item>
            <gz-segmented-item value="ready">Ready</gz-segmented-item>
            <gz-segmented-item value="building">Building</gz-segmented-item>
            <gz-segmented-item value="failed">Failed</gz-segmented-item>
          </gz-segmented>
        </div>

        ${
          dashboardState.loading
            ? html`
                <gz-card aria-busy="true" aria-label="Loading deployments">
                  <div class="ex-skeleton-table">
                    ${[1, 2, 3, 4, 5].map(
                      () => html`
                        <div class="ex-skeleton-row">
                          <gz-skeleton width="26%"></gz-skeleton>
                          <gz-skeleton width="20%"></gz-skeleton>
                          <gz-skeleton width="16%"></gz-skeleton>
                          <gz-skeleton width="14%"></gz-skeleton>
                        </div>
                      `,
                    )}
                  </div>
                </gz-card>
              `
            : filtered.length === 0
              ? html`
                  <gz-empty-state
                    heading="No matching deployments"
                    description="No deployments matched your current search or status filter."
                  >
                    <span slot="icon">${icons.search}</span>
                    <gz-button
                      slot="actions"
                      variant="secondary"
                      size="sm"
                      @click=${() => {
                        dashboardState.query = "";
                        dashboardState.statusFilter = "all";
                        dashboardState.page = 1;
                        refresh();
                      }}
                    >
                      Clear filters
                    </gz-button>
                  </gz-empty-state>
                `
              : html`
                  <gz-table density="compact">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Deployment</th>
                          <th scope="col">Environment</th>
                          <th scope="col">Status</th>
                          <th scope="col">Duration</th>
                          <th scope="col">Updated</th>
                          <th scope="col" class="ex-col-actions">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${pageItems.map(
                          (row) => html`
                            <tr>
                              <td>
                                <div class="ex-cell-stack">
                                  <span class="ex-cell-primary">${row.service}</span>
                                  <span class="ex-mono-muted">${row.id} · ${row.commit}</span>
                                </div>
                              </td>
                              <td>
                                <div class="ex-cell-stack">
                                  <span>${row.environment}</span>
                                  <span class="ex-mono-muted">${row.branch}</span>
                                </div>
                              </td>
                              <td>
                                <gz-badge variant=${getStatusBadgeVariant(row.status)} dot>
                                  ${row.status}
                                </gz-badge>
                              </td>
                              <td class="ex-mono">${row.duration}</td>
                              <td class="ex-text-muted">${row.updated}</td>
                              <td class="ex-col-actions">
                                <gz-menu
                                  label=${`Actions for ${row.id}`}
                                  placement="bottom-end"
                                  @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
                                    if (event.detail.value === "copy") {
                                      copyTextWithFeedback(row.id, "Deployment ID");
                                      return;
                                    }
                                    if (event.detail.value === "logs") {
                                      toast.show({
                                        title: `Logs · ${row.service}`,
                                        description: `Sample preview: selected build logs for ${row.id} (${row.commit}).`,
                                        variant: "neutral",
                                      });
                                      return;
                                    }
                                    if (event.detail.value === "rollback") {
                                      toast.show({
                                        title: "Rollback selected",
                                        description: `Sample preview: selected rollback for ${row.environment} before ${row.id}.`,
                                        variant: "warning",
                                      });
                                    }
                                  }}
                                >
                                  <gz-button
                                    slot="trigger"
                                    variant="ghost"
                                    size="sm"
                                    aria-label=${`Open actions for ${row.id}`}
                                  >
                                    ${icons.moreHorizontal}
                                  </gz-button>
                                  <gz-menu-item value="logs">Inspect logs</gz-menu-item>
                                  <gz-menu-item value="copy">Copy ID</gz-menu-item>
                                  <gz-menu-divider></gz-menu-divider>
                                  <gz-menu-item value="rollback" variant="danger">
                                    Rollback
                                  </gz-menu-item>
                                </gz-menu>
                              </td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </gz-table>

                  <div class="ex-table-footer">
                    <span class="ex-table-summary">
                      Showing ${startIndex + 1}-${Math.min(startIndex + PAGE_SIZE, filtered.length)}
                      of ${filtered.length} deployments
                    </span>
                    <gz-pagination
                      .page=${safePage}
                      .totalPages=${totalPages}
                      label="Deployments pagination"
                      @gz-change=${(event: CustomEvent<PaginationChangeDetail>) => {
                        dashboardState.page = event.detail.page;
                        refresh();
                      }}
                    ></gz-pagination>
                  </div>
                `
        }
      </div>

      <gz-drawer id=${drawerId} placement="left" size="sm" heading="Workspace">
        ${renderDashboardSidebarContent(scope, refresh)}
      </gz-drawer>
    </div>
  `;
}

function scrollLandingSection(scope: PreviewScope, section: string): void {
  const target = document.getElementById(`ex-land-${section}-${scope}`);
  if (!target) {
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderLandingExample(scope: PreviewScope, refresh: () => void): TemplateResult {
  const isAnnual = landingState.billing === "annual";
  const installCommand = "nix run github:cakework/cloud -- init";

  const features: readonly {
    readonly title: string;
    readonly copy: string;
  }[] = [
    {
      title: "Hermetic Nix builds",
      copy: "Lock every runtime, compiler, and native dependency to a content-addressed flake graph with repeatable outputs.",
    },
    {
      title: "Atomic rollbacks by hash",
      copy: "Every build remains immutable and addressable. Switch production routing back to any previous build hash.",
    },
    {
      title: "Isolated branch previews",
      copy: "Provision short-lived preview environments per pull request with scoped secrets and separate state.",
    },
  ];

  const pricingTiers: readonly {
    readonly id: string;
    readonly name: string;
    readonly price: string;
    readonly unit: string;
    readonly copy: string;
    readonly featured?: boolean;
    readonly cta: string;
    readonly ctaVariant: "primary" | "secondary";
    readonly points: readonly string[];
  }[] = [
    {
      id: "starter",
      name: "Starter",
      price: "$0",
      unit: "per month",
      copy: "For individual engineers shipping side projects and prototypes.",
      cta: "Start free",
      ctaVariant: "secondary",
      points: [
        "1,000 build minutes / month",
        "2 active preview environments",
        "7-day build log retention",
      ],
    },
    {
      id: "team",
      name: "Team",
      price: isAnnual ? "$24" : "$29",
      unit: "per seat / month",
      copy: "For product teams running continuous production deployments.",
      featured: true,
      cta: "Start 14-day trial",
      ctaVariant: "primary",
      points: [
        "10,000 build minutes / month",
        "Unlimited branch previews",
        "90-day audit trail & SSO",
      ],
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: "Custom",
      unit: "annual contract",
      copy: "Dedicated Nix builders, regional data residency, and contract uptime targets.",
      cta: "Contact sales",
      ctaVariant: "secondary",
      points: [
        "Self-hosted or VPC runners",
        "SAML + SCIM provisioning",
        "Direct engineering support",
      ],
    },
  ];

  return html`
    <div class="ex-landing">
      <header class="ex-land-header">
        <div class="ex-land-container ex-land-header-inner">
          <div class="ex-land-brand">
            <span class="ex-brand-mark" aria-hidden="true"></span>
            <span class="ex-brand-name">Cakework Cloud</span>
          </div>

          <nav class="ex-land-nav" aria-label="Product navigation">
            <button
              type="button"
              class="ex-land-nav-link"
              @click=${() => scrollLandingSection(scope, "features")}
            >
              Capabilities
            </button>
            <button
              type="button"
              class="ex-land-nav-link"
              @click=${() => scrollLandingSection(scope, "pricing")}
            >
              Pricing
            </button>
            <button
              type="button"
              class="ex-land-nav-link"
              @click=${() => scrollLandingSection(scope, "faq")}
            >
              FAQ
            </button>
          </nav>

          <div class="ex-land-header-actions">
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() =>
                toast.show({
                  title: "Sign in",
                  description: "Sample preview: opens workspace sign-in in a live app.",
                  variant: "neutral",
                })}
            >
              Sign in
            </gz-button>
            <gz-button
              variant="primary"
              size="sm"
              @click=${() =>
                toast.show({
                  title: "Start free",
                  description:
                    "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                  variant: "success",
                })}
            >
              Start free
            </gz-button>
          </div>
        </div>
      </header>

      <div class="ex-land-body">
        <section class="ex-land-container ex-land-hero">
          <h3 class="ex-land-title">
            Build and deploy Nix flakes across your team.
          </h3>
          <p class="ex-land-subtitle">
            Push a commit to build reproducible artifacts, spin up isolated branch previews, and
            roll back any release by hash.
          </p>
          <div class="ex-land-hero-actions">
            <gz-button
              variant="primary"
              @click=${() =>
                toast.show({
                  title: "Start free",
                  description:
                    "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                  variant: "success",
                })}
            >
              Start free
            </gz-button>
            <gz-button
              variant="secondary"
              @click=${() => scrollLandingSection(scope, "features")}
            >
              Read architecture
            </gz-button>
          </div>
          <div class="ex-land-install-wrap">
            <gz-code-block label="CLI" prompt="$" .code=${installCommand}></gz-code-block>
          </div>
        </section>

        <div class="ex-land-container">
          <gz-divider></gz-divider>
        </div>

        <section
          id=${`ex-land-features-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Capabilities"
        >
          <div class="ex-land-section-head">
            <h4 class="ex-land-heading">How Cakework Cloud runs builds</h4>
          </div>
          <div class="ex-land-grid-3">
            ${features.map(
              (feature) => html`
                <div class="ex-spec-column">
                  <h5 class="ex-feature-title">${feature.title}</h5>
                  <p class="ex-feature-copy">${feature.copy}</p>
                </div>
              `,
            )}
          </div>
        </section>

        <section
          id=${`ex-land-pricing-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Pricing"
        >
          <div class="ex-land-pricing-head">
            <div class="ex-land-section-head">
              <h4 class="ex-land-heading">Pricing</h4>
              <p class="ex-feature-copy">Start free and pay per active seat as build volume grows.</p>
            </div>
            <gz-segmented
              size="sm"
              label="Billing interval"
              .value=${landingState.billing}
              @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                landingState.billing = event.detail.value as BillingInterval;
                refresh();
              }}
            >
              <gz-segmented-item value="monthly">Monthly</gz-segmented-item>
              <gz-segmented-item value="annual">Annual (Save 17%)</gz-segmented-item>
            </gz-segmented>
          </div>

          <div class="ex-land-grid-3">
            ${pricingTiers.map(
              (tier) => html`
                <gz-card
                  class=${tier.featured ? "ex-price-card ex-price-featured" : "ex-price-card"}
                >
                  <div class="ex-price-stack">
                    <div class="ex-price-top">
                      <span class="ex-price-name">${tier.name}</span>
                    </div>
                    <div class="ex-price-figure">
                      <span class="ex-price-amount">${tier.price}</span>
                      <span class="ex-price-unit">${tier.unit}</span>
                    </div>
                    <p class="ex-feature-copy">${tier.copy}</p>
                    <gz-divider></gz-divider>
                    <ul class="ex-check-list">
                      ${tier.points.map(
                        (point) => html`
                          <li>
                            <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
                            <span>${point}</span>
                          </li>
                        `,
                      )}
                    </ul>
                  </div>
                  <gz-button
                    slot="footer"
                    variant=${tier.ctaVariant}
                    size="sm"
                    @click=${() =>
                      toast.show({
                        title: tier.id === "starter" ? "Start free" : `${tier.name} plan`,
                        description:
                          tier.id === "enterprise"
                            ? "Sample preview: selected Enterprise sales contact."
                            : tier.id === "starter"
                              ? "Sample preview: selected the Starter plan (1,000 monthly build minutes)."
                              : `Sample preview: selected the ${tier.name} plan (${landingState.billing} billing).`,
                        variant: tier.id === "enterprise" ? "neutral" : "success",
                      })}
                  >
                    ${tier.cta}
                  </gz-button>
                </gz-card>
              `,
            )}
          </div>
        </section>

        <section
          id=${`ex-land-faq-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Frequently asked questions"
        >
          <div class="ex-land-section-head">
            <h4 class="ex-land-heading">Frequently asked questions</h4>
          </div>
          <gz-accordion>
            <gz-accordion-item value="nix-cache" heading="How does offline Nix caching work?" open>
              Every build output is signed and mirrored to a private binary cache tied to your
              workspace. Subsequent builds reuse verified store paths without fetching external
              registries.
            </gz-accordion-item>
            <gz-accordion-item value="self-hosted" heading="Can we run self-hosted build runners?">
              Yes. Enterprise workspaces connect private Linux or Apple Silicon runners over mutual
              TLS so source code and build artifacts stay inside your VPC.
            </gz-accordion-item>
            <gz-accordion-item value="regions" heading="Which deployment regions are available?">
              Standard workspaces deploy to Tokyo (ap-northeast-1), Virginia (us-east-1), and
              Frankfurt (eu-central-1) with automatic health-checked failover.
            </gz-accordion-item>
            <gz-accordion-item value="audit" heading="How are audit logs exported?">
              Audit events stream as structured JSON over webhooks or hourly object-storage exports
              compatible with S3 and GCS buckets.
            </gz-accordion-item>
          </gz-accordion>
        </section>

        <section class="ex-land-container" aria-label="Get started">
          <gz-card variant="subtle" padding="lg">
            <div class="ex-cta-band">
              <div class="ex-cta-copy">
                <h4 class="ex-land-heading">Ready to connect a repository?</h4>
                <p class="ex-feature-copy">
                  Start on the free tier with 1,000 monthly build minutes or talk through
                  self-hosted runners with our team.
                </p>
              </div>
              <div class="ex-land-hero-actions">
                <gz-button
                  variant="primary"
                  @click=${() =>
                    toast.show({
                      title: "Start free",
                      description:
                        "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                      variant: "success",
                    })}
                >
                  Start free
                </gz-button>
                <gz-button
                  variant="secondary"
                  @click=${() =>
                    toast.show({
                      title: "Book demo",
                      description: "Sample preview: opens a demo request form in a live app.",
                      variant: "neutral",
                    })}
                >
                  Book demo
                </gz-button>
              </div>
            </div>
          </gz-card>
        </section>
      </div>
    </div>
  `;
}

function renderAuthExample(_scope: PreviewScope, refresh: () => void): TemplateResult {
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authState.email.trim());
  const passwordValid = authState.password.length >= 8;
  const stepOneReady = authState.fullName.trim().length > 0 && emailValid && passwordValid;

  const fullNameError =
    authState.registerSubmitted && authState.fullName.trim().length === 0
      ? "Enter your full name."
      : "";
  const emailError =
    authState.registerSubmitted && !emailValid ? "Enter a valid work email address." : "";
  const passwordError =
    authState.registerSubmitted && !passwordValid
      ? "Use at least 8 characters for your password."
      : "";
  const termsError =
    authState.registerSubmitted && !authState.acceptedTerms
      ? "Accept the terms of service to continue."
      : "";

  const signInEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authState.signInEmail.trim());
  const signInEmailError =
    authState.signInSubmitted && !signInEmailValid ? "Enter a valid email address." : "";
  const signInPasswordError =
    authState.signInSubmitted && authState.signInPassword.length === 0
      ? "Enter your account password."
      : "";

  return html`
    <div class="ex-auth-canvas">
      <div class="ex-auth-shell">
        <section class="ex-auth-context" aria-label="Platform overview">
          <div class="ex-land-brand">
            <span class="ex-brand-mark" aria-hidden="true"></span>
            <span class="ex-brand-name">Cakework Cloud</span>
          </div>

          <h3 class="ex-auth-headline">Set up a workspace for your team.</h3>

          <p class="ex-feature-copy">
            Create an account to connect repositories, manage deployment environments, and issue
            scoped API credentials.
          </p>

          <ul class="ex-check-list">
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Private Nix binary cache included with every workspace</span>
            </li>
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Separate preview, staging, and production environments</span>
            </li>
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Audit log retention and scoped API tokens</span>
            </li>
          </ul>

          <gz-divider></gz-divider>

          <dl class="ex-auth-facts">
            <div class="ex-auth-fact">
              <dt>Regions</dt>
              <dd class="ex-mono-muted">ap-northeast-1, us-east-1, eu-central-1</dd>
            </div>
            <div class="ex-auth-fact">
              <dt>Authentication</dt>
              <dd class="ex-mono-muted">Passkey, GitHub, Google SSO, SAML 2.0</dd>
            </div>
          </dl>
        </section>

        <gz-card variant="elevated" class="ex-auth-card">
          <div class="ex-auth-card-body">
            <div class="ex-auth-mode-row">
              <gz-segmented
                size="sm"
                label="Authentication mode"
                .value=${authState.mode}
                @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                  authState.mode = event.detail.value as AuthMode;
                  refresh();
                }}
              >
                <gz-segmented-item value="register">Create account</gz-segmented-item>
                <gz-segmented-item value="signin">Sign in</gz-segmented-item>
              </gz-segmented>
            </div>

            ${
              authState.mode === "register"
                ? html`
                    <div class="ex-auth-header">
                      <h4 class="ex-auth-card-title">Create your workspace</h4>
                      <gz-progress
                        size="sm"
                        .value=${stepOneReady ? 100 : 50}
                        variant=${stepOneReady && authState.acceptedTerms ? "success" : "default"}
                        label=${
                          stepOneReady
                            ? "Step 2 of 2 · Workspace setup"
                            : "Step 1 of 2 · Account details"
                        }
                        show-value
                      ></gz-progress>
                    </div>

                    <div class="ex-social-grid">
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "GitHub OAuth",
                            description: "Sample preview: continue with your GitHub account.",
                            variant: "neutral",
                          })}
                      >
                        Continue with GitHub
                      </gz-button>
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "Google Workspace",
                            description: "Sample preview: continue with Google Workspace SSO.",
                            variant: "neutral",
                          })}
                      >
                        Continue with Google
                      </gz-button>
                    </div>

                    <gz-divider>Or continue with email</gz-divider>

                    <form
                      class="ex-form-stack"
                      novalidate
                      @submit=${(event: SubmitEvent) => {
                        event.preventDefault();
                        authState.registerSubmitted = true;
                        if (
                          authState.fullName.trim().length > 0 &&
                          emailValid &&
                          passwordValid &&
                          authState.acceptedTerms
                        ) {
                          toast.show({
                            title: "Account created",
                            description: `Sample preview: ${
                              authState.workspaceType === "team"
                                ? "Team workspace"
                                : "Personal sandbox"
                            } is ready for ${authState.fullName.trim()}.`,
                            variant: "success",
                          });
                        } else {
                          toast.show({
                            title: "Review highlighted fields",
                            description: "Complete all required registration fields to continue.",
                            variant: "danger",
                          });
                        }
                        refresh();
                      }}
                    >
                      <gz-input
                        label="Full name"
                        name="fullName"
                        placeholder="Aoi Takahashi"
                        required
                        .value=${authState.fullName}
                        .error=${fullNameError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.fullName = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="email"
                        label="Work email"
                        name="email"
                        placeholder="aoi@example.com"
                        required
                        .value=${authState.email}
                        .error=${emailError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.email = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="password"
                        label="Password"
                        name="password"
                        placeholder="At least 8 characters"
                        hint="Use a passphrase or password manager."
                        password-toggle
                        required
                        .value=${authState.password}
                        .error=${passwordError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.password = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-radio-group
                        label="Workspace type"
                        name="workspaceType"
                        .value=${authState.workspaceType}
                        @gz-change=${(event: CustomEvent<RadioGroupChangeDetail>) => {
                          authState.workspaceType = event.detail.value;
                          refresh();
                        }}
                      >
                        <gz-radio value="team">
                          Team workspace
                          <span slot="description">
                            Shared environments, RBAC policies, and audit logs.
                          </span>
                        </gz-radio>
                        <gz-radio value="personal">
                          Personal sandbox
                          <span slot="description">
                            Single-user workspace for solo experiments and prototypes.
                          </span>
                        </gz-radio>
                      </gz-radio-group>

                      <gz-divider></gz-divider>

                      <div class="ex-checkbox-block">
                        <gz-checkbox
                          name="terms"
                          required
                          .checked=${authState.acceptedTerms}
                          @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                            authState.acceptedTerms = event.detail.checked;
                            refresh();
                          }}
                        >
                          I accept the Terms of Service and Privacy Policy
                        </gz-checkbox>
                        ${
                          termsError
                            ? html`<span class="ex-inline-error" role="alert">${termsError}</span>`
                            : nothing
                        }
                      </div>

                      <gz-button type="submit" variant="primary">Create account</gz-button>
                    </form>
                  `
                : html`
                    <div class="ex-auth-header">
                      <h4 class="ex-auth-card-title">Sign in to Cakework Cloud</h4>
                      <p class="ex-page-subtitle">
                        Use single sign-on or your workspace email credentials.
                      </p>
                    </div>

                    <div class="ex-social-grid">
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "GitHub OAuth",
                            description: "Sample preview: sign in with your GitHub account.",
                            variant: "success",
                          })}
                      >
                        Continue with GitHub
                      </gz-button>
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "Google Workspace",
                            description: "Sample preview: sign in with Google Workspace SSO.",
                            variant: "success",
                          })}
                      >
                        Continue with Google
                      </gz-button>
                    </div>

                    <gz-divider>Or sign in with email</gz-divider>

                    <form
                      class="ex-form-stack"
                      novalidate
                      @submit=${(event: SubmitEvent) => {
                        event.preventDefault();
                        authState.signInSubmitted = true;
                        if (signInEmailValid && authState.signInPassword.length > 0) {
                          toast.show({
                            title: "Signed in",
                            description: `Sample preview: signed in as ${authState.signInEmail.trim()}.`,
                            variant: "success",
                          });
                        } else {
                          toast.show({
                            title: "Sign in failed",
                            description: "Enter both your work email and password.",
                            variant: "danger",
                          });
                        }
                        refresh();
                      }}
                    >
                      <gz-input
                        type="email"
                        label="Work email"
                        name="signInEmail"
                        placeholder="mina@example.com"
                        required
                        .value=${authState.signInEmail}
                        .error=${signInEmailError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.signInEmail = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="password"
                        label="Password"
                        name="signInPassword"
                        placeholder="Enter password"
                        password-toggle
                        required
                        .value=${authState.signInPassword}
                        .error=${signInPasswordError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.signInPassword = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-checkbox
                        name="rememberMe"
                        .checked=${authState.rememberMe}
                        @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                          authState.rememberMe = event.detail.checked;
                          refresh();
                        }}
                      >
                        Keep this browser signed in for 30 days
                      </gz-checkbox>

                      <gz-button type="submit" variant="primary">Sign in</gz-button>
                    </form>
                  `
            }
          </div>
        </gz-card>
      </div>
    </div>
  `;
}

function renderSettingsSidebarContent(scope: PreviewScope, refresh: () => void): TemplateResult {
  const drawerId = `ex-settings-drawer-${scope}`;

  return html`
    <div class="ex-sidebar-inner">
      <div class="ex-sidebar-top">
        <div class="ex-settings-ws-head">
          <gz-avatar size="sm" shape="rounded" initials="CC" name="Cakework Core"></gz-avatar>
          <div class="ex-workspace-meta">
            <span class="ex-workspace-name">${settingsState.workspaceName || "Cakework Core"}</span>
            <span class="ex-workspace-plan">Workspace settings</span>
          </div>
        </div>

        <nav class="ex-sidebar-nav" aria-label="Settings sections">
          <div class="ex-nav-group">
            <span class="ex-nav-group-title">Configuration</span>
            <div class="ex-nav-list">
              ${SETTINGS_NAV_ITEMS.map(
                (item) => html`
                  <button
                    type="button"
                    class=${
                      item.value === "danger" ? "ex-nav-item ex-nav-item-danger" : "ex-nav-item"
                    }
                    aria-current=${settingsState.tab === item.value ? "page" : nothing}
                    @click=${() => {
                      settingsState.tab = item.value;
                      const drawer = document.getElementById(drawerId) as GzDrawer | null;
                      if (drawer?.open) {
                        drawer.close("navigate");
                      }
                      refresh();
                    }}
                  >
                    ${item.label}
                  </button>
                `,
              )}
            </div>
          </div>
        </nav>
      </div>

      <div class="ex-sidebar-footer">
        <div class="ex-user-identity">
          <gz-avatar size="sm" name="Kenji Watanabe"></gz-avatar>
          <div class="ex-user-meta">
            <span class="ex-user-name">Kenji Watanabe</span>
            <span class="ex-user-email">Workspace Owner</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderSettingsExample(scope: PreviewScope, refresh: () => void): TemplateResult {
  const drawerId = `ex-settings-drawer-${scope}`;
  const dialogId = `ex-settings-delete-dialog-${scope}`;
  const activeTabLabel =
    SETTINGS_NAV_ITEMS.find((item) => item.value === settingsState.tab)?.label ?? "General";
  const deleteMatches = settingsState.deleteConfirmSlug.trim() === "cakework-core";

  return html`
    <div class="ex-app-shell">
      <div class="ex-mobile-topbar">
        <div class="ex-mobile-topbar-left">
          <gz-button
            variant="secondary"
            size="sm"
            aria-label="Open settings navigation"
            @click=${() => {
              const drawer = document.getElementById(drawerId) as GzDrawer | null;
              drawer?.show();
            }}
          >
            <span slot="prefix">${icons.menu}</span>
            Sections
          </gz-button>
          <span class="ex-mobile-workspace-name">Settings</span>
        </div>
        <gz-avatar size="sm" name="Kenji Watanabe"></gz-avatar>
      </div>

      <aside class="ex-app-sidebar" aria-label="Settings navigation">
        ${renderSettingsSidebarContent(scope, refresh)}
      </aside>

      <div class="ex-app-main">
        <gz-breadcrumb label="Settings breadcrumb">
          <gz-breadcrumb-item>Workspace</gz-breadcrumb-item>
          <gz-breadcrumb-item>Settings</gz-breadcrumb-item>
          <gz-breadcrumb-item current>${activeTabLabel}</gz-breadcrumb-item>
        </gz-breadcrumb>

        <header class="ex-page-head">
          <div class="ex-page-head-copy">
            <h3 class="ex-page-title">Workspace settings</h3>
            <p class="ex-page-subtitle">
              Update workspace details, alert preferences, API tokens, and deletion settings.
            </p>
          </div>
          ${
            settingsState.bannerDismissed
              ? html`
                  <div class="ex-page-head-actions">
                    <gz-button
                      variant="secondary"
                      size="sm"
                      @click=${() => {
                        settingsState.bannerDismissed = false;
                        refresh();
                      }}
                    >
                      Restore audit notice
                    </gz-button>
                  </div>
                `
              : nothing
          }
        </header>

        ${
          settingsState.bannerDismissed
            ? nothing
            : html`
                <gz-banner
                  variant="neutral"
                  heading="Audit logging enabled"
                  dismissible
                  @gz-dismiss=${() => {
                    settingsState.bannerDismissed = true;
                    refresh();
                  }}
                >
                  Configuration updates and API token rotations are retained in the workspace audit
                  log for 90 days.
                </gz-banner>
              `
        }

        <gz-tabs
          label="Workspace settings tabs"
          .value=${settingsState.tab}
          @gz-change=${(event: CustomEvent<TabsChangeDetail>) => {
            if (event.target !== event.currentTarget) {
              return;
            }
            settingsState.tab = event.detail.value as SettingsTab;
            refresh();
          }}
        >
          <gz-tab slot="tab" value="general">General</gz-tab>
          <gz-tab slot="tab" value="notifications">Notifications</gz-tab>
          <gz-tab slot="tab" value="api-keys">API Keys</gz-tab>
          <gz-tab slot="tab" value="danger">Danger Zone</gz-tab>

          <gz-tab-panel value="general">
            <gz-card>
              <div class="ex-form-stack">
                <div class="ex-profile-row">
                  <div class="ex-profile-identity">
                    <gz-avatar size="lg" name="Kenji Watanabe"></gz-avatar>
                    <div class="ex-user-meta">
                      <span class="ex-profile-name">Kenji Watanabe</span>
                      <span class="ex-user-email">Workspace Owner · kenji@example.com</span>
                    </div>
                  </div>
                  <gz-button
                    variant="secondary"
                    size="sm"
                    @click=${() =>
                      toast.show({
                        title: "Avatar sync",
                        description:
                          "Sample preview: requested a profile photo sync from your SSO directory.",
                        variant: "neutral",
                      })}
                  >
                    Sync avatar
                  </gz-button>
                </div>

                <gz-divider></gz-divider>

                <gz-input
                  label="Workspace name"
                  required
                  .value=${settingsState.workspaceName}
                  @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                    settingsState.workspaceName = event.detail.value;
                    refresh();
                  }}
                ></gz-input>

                <gz-select
                  label="Primary deployment region"
                  hint="New services default to this cluster unless overridden in flake metadata."
                  .value=${settingsState.region}
                  @gz-change=${(event: CustomEvent<SelectChangeDetail>) => {
                    settingsState.region = event.detail.value;
                    refresh();
                  }}
                >
                  <option value="ap-northeast-1">Tokyo (ap-northeast-1)</option>
                  <option value="us-east-1">Virginia (us-east-1)</option>
                  <option value="eu-central-1">Frankfurt (eu-central-1)</option>
                </gz-select>

                <gz-textarea
                  label="Workspace description"
                  auto-resize
                  rows="3"
                  .value=${settingsState.bio}
                  @gz-input=${(event: CustomEvent<TextareaEventDetail>) => {
                    settingsState.bio = event.detail.value;
                    refresh();
                  }}
                ></gz-textarea>
              </div>

              <gz-button
                slot="footer"
                variant="ghost"
                size="sm"
                @click=${() => {
                  settingsState.workspaceName = "Cakework Core";
                  settingsState.region = "ap-northeast-1";
                  settingsState.bio =
                    "Primary production workspace for customer-facing APIs, web consoles, and hermetic Nix release pipelines.";
                  toast.show({
                    title: "Changes reverted",
                    description: "Restored saved workspace profile values.",
                    variant: "neutral",
                  });
                  refresh();
                }}
              >
                Reset
              </gz-button>
              <gz-button
                slot="footer"
                variant="primary"
                size="sm"
                @click=${() => {
                  toast.show({
                    title: "Workspace saved",
                    description: `Updated ${settingsState.workspaceName || "Cakework Core"} (${settingsState.region}).`,
                    variant: "success",
                  });
                }}
              >
                Save changes
              </gz-button>
            </gz-card>
          </gz-tab-panel>

          <gz-tab-panel value="notifications">
            <gz-card>
              <div class="ex-form-stack">
                <div class="ex-settings-group">
                  <h4 class="ex-settings-group-title">Delivery channels</h4>
                  <gz-switch
                    .checked=${settingsState.notifyFailures}
                    @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                      settingsState.notifyFailures = event.detail.checked;
                      refresh();
                    }}
                  >
                    Deployment failures
                    <span slot="description">
                      Send immediate alerts when a production or staging build exits non-zero.
                    </span>
                  </gz-switch>

                  <gz-switch
                    .checked=${settingsState.notifySecurity}
                    @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                      settingsState.notifySecurity = event.detail.checked;
                      refresh();
                    }}
                  >
                    Security advisories
                    <span slot="description">
                      Notify owners when API keys rotate or new SSO sessions are authorized.
                    </span>
                  </gz-switch>

                  <gz-switch
                    .checked=${settingsState.notifyWeekly}
                    @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                      settingsState.notifyWeekly = event.detail.checked;
                      refresh();
                    }}
                  >
                    Weekly usage summary
                    <span slot="description">
                      Receive build-minute usage and cache hit rates every Monday.
                    </span>
                  </gz-switch>
                </div>

                <gz-divider></gz-divider>

                <gz-radio-group
                  label="Digest frequency"
                  .value=${settingsState.digestFrequency}
                  @gz-change=${(event: CustomEvent<RadioGroupChangeDetail>) => {
                    settingsState.digestFrequency = event.detail.value;
                    refresh();
                  }}
                >
                  <gz-radio value="realtime">
                    Real-time
                    <span slot="description">Deliver each alert as soon as it fires.</span>
                  </gz-radio>
                  <gz-radio value="daily">
                    Daily digest
                    <span slot="description">Bundle non-critical updates at 09:00 UTC.</span>
                  </gz-radio>
                  <gz-radio value="weekly">
                    Weekly digest
                    <span slot="description">Consolidate low-priority events on Mondays.</span>
                  </gz-radio>
                </gz-radio-group>

                <gz-divider></gz-divider>

                <div class="ex-settings-group">
                  <h4 class="ex-settings-group-title">Alert events</h4>
                  <gz-checkbox
                    .checked=${settingsState.alertQueueDelay}
                    @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                      settingsState.alertQueueDelay = event.detail.checked;
                      refresh();
                    }}
                  >
                    Build queue wait exceeds 60 seconds
                  </gz-checkbox>
                  <gz-checkbox
                    .checked=${settingsState.alertCertRenewal}
                    @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                      settingsState.alertCertRenewal = event.detail.checked;
                      refresh();
                    }}
                  >
                    TLS certificate renewal failures
                  </gz-checkbox>
                  <gz-checkbox
                    .checked=${settingsState.alertRoleChange}
                    @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                      settingsState.alertRoleChange = event.detail.checked;
                      refresh();
                    }}
                  >
                    Workspace role permission updates
                  </gz-checkbox>
                </div>
              </div>

              <gz-button
                slot="footer"
                variant="primary"
                size="sm"
                @click=${() => {
                  toast.show({
                    title: "Preferences updated",
                    description: `Notification cadence set to ${settingsState.digestFrequency}.`,
                    variant: "success",
                  });
                }}
              >
                Save preferences
              </gz-button>
            </gz-card>
          </gz-tab-panel>

          <gz-tab-panel value="api-keys">
            <div class="ex-form-stack">
              <div class="ex-toolbar">
                <p class="ex-page-subtitle">
                  Scoped credentials authenticate CI pipelines and metrics exporters.
                </p>
                <gz-button
                  variant="primary"
                  size="sm"
                  @click=${() => {
                    const idx = settingsState.tokenCounter;
                    settingsState.tokenCounter += 1;
                    const suffix = String(1000 + idx * 137).slice(-4);
                    const newToken: ApiTokenItem = {
                      id: `tok_new_${idx}`,
                      name: `Automation Key ${idx}`,
                      masked: `cw_live_3a${idx}f••••${suffix}`,
                      value: `cw_live_3a${idx}f88d10c92b4a${suffix}`,
                      scope: "Deployments: Read",
                      scopeVariant: "neutral",
                      lastUsed: "Never",
                    };
                    settingsState.tokens = [newToken, ...settingsState.tokens];
                    toast.show({
                      title: "API token created",
                      description: `Issued ${newToken.name} with read-only deployment scope.`,
                      variant: "success",
                    });
                    refresh();
                  }}
                >
                  Create token
                </gz-button>
              </div>

              ${
                settingsState.tokens.length === 0
                  ? html`
                      <gz-empty-state
                        compact
                        heading="No active API tokens"
                        description="Create a scoped token to authenticate CI runners or scripts."
                      >
                        <gz-button
                          slot="actions"
                          variant="primary"
                          size="sm"
                          @click=${() => {
                            settingsState.tokens = [...INITIAL_TOKENS];
                            toast.show({
                              title: "Sample tokens restored",
                              description: "Restored the default sample workspace tokens.",
                              variant: "success",
                            });
                            refresh();
                          }}
                        >
                          Restore sample tokens
                        </gz-button>
                      </gz-empty-state>
                    `
                  : html`
                      <gz-table density="compact">
                        <table>
                          <thead>
                            <tr>
                              <th scope="col">Name</th>
                              <th scope="col">Token</th>
                              <th scope="col">Scope</th>
                              <th scope="col">Last used</th>
                              <th scope="col" class="ex-col-actions">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${settingsState.tokens.map(
                              (token) => html`
                                <tr>
                                  <td class="ex-cell-primary">${token.name}</td>
                                  <td>
                                    <div class="ex-token-cell">
                                      <code class="ex-mono">${token.masked}</code>
                                      <gz-copy-button
                                        size="sm"
                                        label="Copy"
                                        .value=${token.value}
                                      ></gz-copy-button>
                                    </div>
                                  </td>
                                  <td>
                                    <gz-badge variant=${token.scopeVariant}>
                                      ${token.scope}
                                    </gz-badge>
                                  </td>
                                  <td class="ex-text-muted">${token.lastUsed}</td>
                                  <td class="ex-col-actions">
                                    <gz-menu
                                      label=${`Token actions for ${token.name}`}
                                      placement="bottom-end"
                                      @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
                                        if (event.detail.value === "rotate") {
                                          const rotatedSuffix = Math.random()
                                            .toString(16)
                                            .slice(2, 6);
                                          settingsState.tokens = settingsState.tokens.map((item) =>
                                            item.id === token.id
                                              ? {
                                                  ...item,
                                                  masked: `cw_live_rot9••••${rotatedSuffix}`,
                                                  value: `cw_live_rot94f2a881e${rotatedSuffix}`,
                                                  lastUsed: "Rotated now",
                                                }
                                              : item,
                                          );
                                          toast.show({
                                            title: "Key rotated",
                                            description: `Generated a new secret for ${token.name}.`,
                                            variant: "success",
                                          });
                                          refresh();
                                          return;
                                        }
                                        if (event.detail.value === "revoke") {
                                          settingsState.tokens = settingsState.tokens.filter(
                                            (item) => item.id !== token.id,
                                          );
                                          toast.show({
                                            title: "Token revoked",
                                            description: `${token.name} can no longer access the API.`,
                                            variant: "warning",
                                          });
                                          refresh();
                                        }
                                      }}
                                    >
                                      <gz-button
                                        slot="trigger"
                                        variant="ghost"
                                        size="sm"
                                        aria-label=${`Manage ${token.name}`}
                                      >
                                        ${icons.moreHorizontal}
                                      </gz-button>
                                      <gz-menu-item value="rotate">Rotate key</gz-menu-item>
                                      <gz-menu-divider></gz-menu-divider>
                                      <gz-menu-item value="revoke" variant="danger">
                                        Revoke
                                      </gz-menu-item>
                                    </gz-menu>
                                  </td>
                                </tr>
                              `,
                            )}
                          </tbody>
                        </table>
                      </gz-table>
                    `
              }
            </div>
          </gz-tab-panel>

          <gz-tab-panel value="danger">
            <gz-card class="ex-danger-card">
              <div class="ex-danger-row">
                <div class="ex-page-head-copy">
                  <h4 class="ex-settings-group-title">Delete workspace</h4>
                  <p class="ex-page-subtitle">
                    Permanently remove <strong>${settingsState.workspaceName || "Cakework Core"}</strong>,
                    all deployment history, environment secrets, and active API tokens. This action
                    cannot be undone.
                  </p>
                </div>
                <gz-button
                  variant="danger"
                  size="sm"
                  @click=${() => {
                    settingsState.deleteConfirmSlug = "";
                    refresh();
                    const dialog = document.getElementById(dialogId) as GzDialog | null;
                    dialog?.show();
                  }}
                >
                  Delete workspace
                </gz-button>
              </div>
            </gz-card>
          </gz-tab-panel>
        </gz-tabs>
      </div>

      <gz-drawer id=${drawerId} placement="left" size="sm" heading="Settings">
        ${renderSettingsSidebarContent(scope, refresh)}
      </gz-drawer>

      <gz-dialog id=${dialogId} heading="Delete workspace" size="sm">
        <div class="ex-form-stack">
          <p class="ex-dialog-copy">
            Deleting <strong>cakework-core</strong> revokes all API keys and tears down active
            production deployments immediately.
          </p>
          <gz-input
            label="Type cakework-core to confirm"
            placeholder="cakework-core"
            .value=${settingsState.deleteConfirmSlug}
            @gz-input=${(event: CustomEvent<InputEventDetail>) => {
              settingsState.deleteConfirmSlug = event.detail.value;
              refresh();
            }}
          ></gz-input>
        </div>
        <gz-button
          slot="footer"
          variant="secondary"
          size="sm"
          @click=${() => {
            const dialog = document.getElementById(dialogId) as GzDialog | null;
            dialog?.close("cancel");
          }}
        >
          Cancel
        </gz-button>
        <gz-button
          slot="footer"
          variant="danger"
          size="sm"
          ?disabled=${!deleteMatches}
          @click=${() => {
            const dialog = document.getElementById(dialogId) as GzDialog | null;
            dialog?.close("confirm");
            settingsState.deleteConfirmSlug = "";
            toast.show({
              title: "Delete workspace",
              description:
                "Sample preview: confirmed deletion dialog for cakework-core. Sample data stays intact.",
              variant: "danger",
            });
            refresh();
          }}
        >
          Delete permanently
        </gz-button>
      </gz-dialog>
    </div>
  `;
}

function renderSamplePage(
  slug: ExampleSlug,
  scope: PreviewScope,
  refresh: () => void,
): TemplateResult {
  switch (slug) {
    case "dashboard":
      return renderDashboardExample(scope, refresh);
    case "landing":
      return renderLandingExample(scope, refresh);
    case "auth":
      return renderAuthExample(scope, refresh);
    case "settings":
      return renderSettingsExample(scope, refresh);
  }
}

function renderExampleCard(example: ExampleDoc): TemplateResult {
  return html`
    <div class="example-index-card">
      <div class="example-index-card-top">
        <div class="row-between">
          <a class="example-index-card-title" href=${`#/examples/${example.slug}`}>
            ${example.name}
          </a>
          <gz-badge variant="neutral">${example.category}</gz-badge>
        </div>
        <p class="directory-card-copy">${example.summary}</p>
      </div>

      <div class="example-index-card-meta">
        <span class="tag-code">${example.componentsUsed.length} components</span>
        <div class="example-index-card-actions">
          <a class="example-card-link" href=${`#/examples/${example.slug}`}>View pattern</a>
          <a class="example-card-link example-card-link-strong" href=${`#/examples/${example.slug}/preview`}>
            Open full screen
          </a>
        </div>
      </div>
    </div>
  `;
}

export function renderExamplesIndexPage(): TemplateResult {
  return html`
    <article class="doc-article">
      <header class="page-header">
        <h1>Examples</h1>
        <p class="lead">Four full-page layouts built with Glaze components and CSS gap.</p>
      </header>

      <section class="doc-section" aria-label="Sample pages">
        <div class="grid-2">
          ${EXAMPLES.map((example) => renderExampleCard(example))}
        </div>
      </section>
    </article>
  `;
}

export function renderExamplePatternPage(
  slug: ExampleSlug,
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  const example = getExampleDoc(slug) ?? EXAMPLES[0];

  return html`
    <article class="doc-article">
      <header class="page-header">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/examples">Examples</a>
          <span aria-hidden="true">/</span>
          <span>${example.name}</span>
        </nav>

        <div class="component-title-group">
          <h1>${example.name}</h1>
          <gz-badge variant="neutral">${example.category}</gz-badge>
        </div>

        <p class="lead">${example.summary}</p>

        <div class="example-action-bar">
          <a
            class="action-link action-link-primary"
            href=${`#/examples/${example.slug}/preview`}
          >
            Open full screen
          </a>

          <div class="control-group">
            <span class="control-label">Preview width</span>
            <gz-segmented
              size="sm"
              label="Preview viewport width"
              .value=${previewViewport}
              @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                previewViewport = event.detail.value as PreviewViewport;
                refresh();
              }}
            >
              <gz-segmented-item value="desktop">Desktop</gz-segmented-item>
              <gz-segmented-item value="compact">Compact</gz-segmented-item>
            </gz-segmented>
          </div>
        </div>
      </header>

      ${renderInlineToc(PATTERN_HEADINGS, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="live-preview">
        <h2 id="live-preview">Live preview</h2>
        <div class="example-frame" data-viewport=${previewViewport}>
          <div class="example-frame-surface">
            ${renderSamplePage(example.slug, "inline", refresh)}
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="layout-structure">
        <h2 id="layout-structure">Layout structure</h2>
        <div class="gz-prose">
          <ul>
            ${example.layoutNotes.map((note) => html`<li>${note}</li>`)}
          </ul>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="components-used">
        <h2 id="components-used">Components used</h2>
        <div class="example-components-grid">
          ${example.componentsUsed.map((componentSlug) => {
            const resolved = resolveComponentLink(componentSlug);
            return html`
              <a class="example-component-chip" href=${resolved.href}>
                <span class="example-component-name">${resolved.name}</span>
                <span class="tag-code">${resolved.tag}</span>
              </a>
            `;
          })}
        </div>
      </section>

      <section class="doc-section" aria-labelledby="layout-markup">
        <h2 id="layout-markup">Layout markup</h2>
        ${renderSnippet(example.htmlSnippet, "Copy HTML", { label: `${example.slug}.html`, language: "html", lineNumbers: true })}
      </section>

      <section class="doc-section" aria-labelledby="layout-css">
        <h2 id="layout-css">Layout CSS</h2>
        ${renderSnippet(example.cssSnippet, "Copy CSS", { label: `${example.slug}.css`, language: "css", lineNumbers: true })}
      </section>
    </article>
  `;
}

export function renderExampleFullPreview(
  slug: ExampleSlug,
  refresh: () => void,
  showLabels = true,
): TemplateResult {
  const example = getExampleDoc(slug) ?? EXAMPLES[0];
  const activeSwitcher =
    PREVIEW_SWITCHER_ITEMS.find((item) => item.slug === example.slug) ?? PREVIEW_SWITCHER_ITEMS[0];

  return html`
    <div class="example-full-preview">
      <header class="example-preview-bar">
        <div class="example-preview-bar-inner">
          <div class="example-preview-left">
            <a class="example-back-link" href=${`#/examples/${example.slug}`}>
              <span class="ex-inline-icon" aria-hidden="true">${icons.chevronLeft}</span>
              <span>Back to docs</span>
            </a>

            <gz-menu
              class="example-switcher-menu"
              placement="bottom-start"
              label="Switch sample page"
              @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
                window.location.hash = `#/examples/${event.detail.value}/preview`;
              }}
            >
              <button
                slot="trigger"
                type="button"
                class="example-switcher-trigger"
                aria-label=${`Sample page: ${activeSwitcher.label}`}
              >
                <span>${activeSwitcher.label}</span>
                <span class="example-switcher-chevron" aria-hidden="true">
                  ${icons.chevronDown}
                </span>
              </button>
              ${PREVIEW_SWITCHER_ITEMS.map(
                (item) => html`
                  <gz-menu-item value=${item.slug}>
                    ${item.label}
                    ${
                      item.slug === example.slug
                        ? html`<span slot="suffix" class="ex-inline-icon" aria-hidden="true"
                            >${icons.check}</span
                          >`
                        : nothing
                    }
                  </gz-menu-item>
                `,
              )}
            </gz-menu>
          </div>

          <div class="example-preview-actions">
            ${renderPrimaryColorPopover(refresh, showLabels)}
            <gz-theme-toggle ?show-labels=${showLabels} label="Color theme"></gz-theme-toggle>
          </div>
        </div>
      </header>

      <div class="example-full-stage">
        ${renderSamplePage(example.slug, "full", refresh)}
      </div>
    </div>
  `;
}
