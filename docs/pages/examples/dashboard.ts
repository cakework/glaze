import { html, nothing, type TemplateResult } from "lit";
import { icons } from "../../../src/icons/icons.js";
import {
  type BadgeVariant,
  type GzDrawer,
  type InputEventDetail,
  type MenuSelectDetail,
  type PaginationChangeDetail,
  type SegmentedChangeDetail,
  type SwitchChangeDetail,
  toast,
} from "../../../src/index.js";
import type { PreviewScope } from "../examples.js";

type DeploymentStatus = "Ready" | "Building" | "Failed";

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

const PAGE_SIZE = 5;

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

export function renderDashboardExample(scope: PreviewScope, refresh: () => void): TemplateResult {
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
            <h3 class="ex-page-title ex-dash-title">${activeNavLabel}</h3>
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
                <div class="ex-metric-strip" aria-busy="true" aria-label="Loading metrics">
                  ${[1, 2, 3].map(
                    () => html`
                      <div class="ex-metric-cell">
                        <gz-skeleton width="45%" height="0.75rem"></gz-skeleton>
                        <gz-skeleton width="60%" height="1.5rem"></gz-skeleton>
                        <gz-skeleton lines="1" width="85%"></gz-skeleton>
                      </div>
                    `,
                  )}
                </div>
              `
            : html`
                <div class="ex-metric-strip" role="region" aria-label="Workspace metrics">
                  <div class="ex-metric-cell">
                    <div class="ex-metric-head">
                      <span class="ex-metric-label">Recent deployments</span>
                      <span class="ex-mono-muted">${readyCount} ready</span>
                    </div>
                    <span class="ex-metric-value">${dashboardState.deployments.length}</span>
                    <span class="ex-metric-meta">
                      ${buildingCount} building, ${failedCount} failed in history
                    </span>
                  </div>

                  <div class="ex-metric-cell">
                    <div class="ex-metric-head">
                      <span class="ex-metric-label">Build minutes</span>
                      <span class="ex-mono-muted">38s median</span>
                    </div>
                    <gz-progress
                      value="68"
                      size="sm"
                      label="Monthly build quota"
                      show-value
                    ></gz-progress>
                    <span class="ex-metric-meta">3,400 of 5,000 build minutes used</span>
                  </div>

                  <div class="ex-metric-cell">
                    <div class="ex-metric-head">
                      <span class="ex-metric-label">Latest production</span>
                      <gz-badge
                        variant=${getStatusBadgeVariant(latestProduction.status)}
                        dot
                      >
                        ${latestProduction.status}
                      </gz-badge>
                    </div>
                    <span class="ex-metric-value ex-metric-code">${latestProduction.commit}</span>
                    <span class="ex-metric-meta">
                      ${latestProduction.service} (${latestProduction.updated})
                    </span>
                  </div>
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
                  <gz-table density="compact" bordered>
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
