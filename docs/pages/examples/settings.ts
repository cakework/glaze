import { html, nothing, type TemplateResult } from "lit";
import { icons } from "../../../src/icons/icons.js";
import {
  type BadgeVariant,
  type CheckboxChangeDetail,
  type GzDialog,
  type GzDrawer,
  type InputEventDetail,
  type MenuSelectDetail,
  type RadioGroupChangeDetail,
  type SelectChangeDetail,
  type SwitchChangeDetail,
  type TabsChangeDetail,
  type TextareaEventDetail,
  toast,
} from "../../../src/index.js";
import type { PreviewScope } from "../examples.js";

type SettingsTab = "general" | "notifications" | "api-keys" | "danger";

interface ApiTokenItem {
  readonly id: string;
  readonly name: string;
  readonly masked: string;
  readonly value: string;
  readonly scope: string;
  readonly scopeVariant: BadgeVariant;
  readonly lastUsed: string;
}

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

export function renderSettingsExample(scope: PreviewScope, refresh: () => void): TemplateResult {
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
