export type ExampleSlug = "dashboard" | "landing" | "auth" | "settings";

export interface ExampleDoc {
  readonly slug: ExampleSlug;
  readonly name: string;
  readonly category: string;
  readonly summary: string;
  readonly componentsUsed: readonly string[];
  readonly layoutNotes: readonly string[];
  readonly htmlSnippet: string;
  readonly cssSnippet: string;
}

export const EXAMPLES: readonly ExampleDoc[] = [
  {
    slug: "dashboard",
    name: "Workspace Dashboard",
    category: "Application",
    summary:
      "Fixed 15rem sidebar shell with KPI cards, filtered deployment table, pagination, and skeleton loading.",
    componentsUsed: [
      "avatar",
      "badge",
      "breadcrumb",
      "button",
      "card",
      "drawer",
      "empty-state",
      "input",
      "menu",
      "pagination",
      "progress",
      "segmented",
      "skeleton",
      "switch",
      "table",
      "toast",
    ],
    layoutNotes: [
      "Desktop shell uses grid-template-columns: 15rem minmax(0, 1fr) and min-width: 0 on .app-main so wide tables do not overflow.",
      "Below 900px, .app-sidebar hides and the top bar opens the same navigation inside a left gz-drawer.",
      "KPI cards use repeat(3, minmax(0, 1fr)) and collapse to one column below 900px.",
      "The results container swaps between gz-table, gz-skeleton, and gz-empty-state based on loading state and filter matches.",
    ],
    htmlSnippet: `<div class="app-shell">
  <aside class="app-sidebar" aria-label="Workspace navigation">
    <gz-menu label="Switch workspace">
      <gz-button slot="trigger" variant="ghost" size="sm">
        <gz-avatar size="sm" shape="rounded" initials="CC"></gz-avatar>
        <span>Cakework Core</span>
      </gz-button>
      <gz-menu-item value="core">Cakework Core</gz-menu-item>
      <gz-menu-item value="billing">Billing Platform</gz-menu-item>
    </gz-menu>
    <nav class="app-nav">
      <a class="app-nav-link" aria-current="page" href="#">Deployments</a>
      <a class="app-nav-link" href="#">Environments</a>
      <a class="app-nav-link" href="#">Team</a>
    </nav>
  </aside>

  <div class="app-main">
    <gz-breadcrumb>
      <gz-breadcrumb-item>Cakework Core</gz-breadcrumb-item>
      <gz-breadcrumb-item current>Deployments</gz-breadcrumb-item>
    </gz-breadcrumb>

    <div class="kpi-grid">
      <gz-card>...</gz-card>
      <gz-card>...</gz-card>
      <gz-card>...</gz-card>
    </div>

    <div class="toolbar">
      <gz-input size="sm" clearable placeholder="Filter deployments..."></gz-input>
      <gz-segmented size="sm" value="all" label="Deployment status">
        <gz-segmented-item value="all">All</gz-segmented-item>
        <gz-segmented-item value="ready">Ready</gz-segmented-item>
        <gz-segmented-item value="failed">Failed</gz-segmented-item>
      </gz-segmented>
    </div>

    <gz-table><table>...</table></gz-table>
    <gz-pagination page="1" total-pages="3"></gz-pagination>
  </div>
</div>

<gz-drawer id="mobile-sidebar" placement="left" size="sm" heading="Navigation">
  ...
</gz-drawer>`,
    cssSnippet: `.app-shell {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
  min-height: 100dvh;
  background-color: var(--gz-bg-canvas);
}

.app-sidebar {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--gz-space-5);
  padding: var(--gz-space-4);
  border-right: 1px solid var(--gz-border-subtle);
  background-color: var(--gz-bg-subtle);
}

.app-main {
  display: flex;
  flex-direction: column;
  gap: var(--gz-space-5);
  min-width: 0;
  padding: var(--gz-space-6);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gz-space-4);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--gz-space-3);
}

@media (max-width: 900px) {
  .app-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  .app-sidebar {
    display: none;
  }

  .kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}`,
  },
  {
    slug: "landing",
    name: "Product Landing Page",
    category: "Marketing",
    summary:
      "Sticky 68rem product page with hero CLI snippet, three-column spec grid, billing toggle, and FAQ accordion.",
    componentsUsed: ["accordion", "button", "card", "code-block", "divider", "segmented", "toast"],
    layoutNotes: [
      "Sticky header spans full width with backdrop-filter: blur(12px), while inner sections share a 68rem max-width.",
      "Capabilities and pricing use repeat(3, minmax(0, 1fr)) and stack to one column below 820px.",
      "Pricing amounts use font-variant-numeric: tabular-nums so toggling monthly and annual rates causes zero horizontal shift.",
    ],
    htmlSnippet: `<div class="landing-page">
  <header class="landing-header">
    <div class="landing-container header-bar">
      <span class="brand">Cakework Cloud</span>
      <nav class="landing-nav" aria-label="Product sections">
        <button type="button">Capabilities</button>
        <button type="button">Pricing</button>
        <button type="button">FAQ</button>
      </nav>
      <div class="header-actions">
        <gz-button variant="ghost" size="sm">Sign in</gz-button>
        <gz-button variant="primary" size="sm">Start free</gz-button>
      </div>
    </div>
  </header>

  <main class="landing-main">
    <section class="landing-container hero">
      <h1>Build and deploy Nix flakes across your team.</h1>
      <p>Push a commit to build reproducible artifacts, spin up branch previews, and roll back by hash.</p>
      <div class="hero-actions">
        <gz-button variant="primary">Start free</gz-button>
        <gz-button variant="secondary">Read architecture</gz-button>
      </div>
      <gz-code-block prompt="$" code="nix run github:cakework/cloud -- init"></gz-code-block>
    </section>

    <section class="landing-container feature-grid">
      <div class="spec-column">...</div>
      <div class="spec-column">...</div>
      <div class="spec-column">...</div>
    </section>

    <section class="landing-container">
      <gz-accordion>
        <gz-accordion-item value="nix" heading="How does offline Nix caching work?" open>
          ...
        </gz-accordion-item>
      </gz-accordion>
    </section>
  </main>
</div>`,
    cssSnippet: `.landing-page {
  display: flex;
  flex-direction: column;
  background-color: var(--gz-bg-canvas);
  color: var(--gz-fg-primary);
}

.landing-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  padding: var(--gz-space-3) var(--gz-space-6);
  background-color: color-mix(in srgb, var(--gz-bg-canvas) 88%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--gz-border-subtle);
}

.landing-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--gz-space-12);
  padding: var(--gz-space-12) var(--gz-space-6);
}

.landing-container {
  display: flex;
  flex-direction: column;
  gap: var(--gz-space-5);
  width: 100%;
  max-width: 68rem;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gz-space-4);
}

@media (max-width: 820px) {
  .feature-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}`,
  },
  {
    slug: "auth",
    name: "Registration and Sign-In",
    category: "Authentication",
    summary:
      "Two-column auth shell with account registration, sign-in toggle, step progress, and client-side validation.",
    componentsUsed: [
      "button",
      "card",
      "checkbox",
      "divider",
      "input",
      "progress",
      "radio-group",
      "segmented",
      "toast",
    ],
    layoutNotes: [
      "Desktop uses grid-template-columns: minmax(0, 1fr) minmax(0, 27rem) inside a 64rem container.",
      "Below 860px, the grid collapses to one column with --gz-space-6 gap.",
      'Both forms set novalidate on <form> and pass errors to gz-input error attributes plus a role="alert" terms message.',
    ],
    htmlSnippet: `<div class="auth-shell">
  <section class="auth-context">
    <span class="brand">Cakework Cloud</span>
    <h1>Set up a workspace for your team.</h1>
    <ul class="auth-checklist">
      <li>Private Nix binary cache included with every workspace</li>
      <li>Separate preview, staging, and production environments</li>
    </ul>
    <gz-divider></gz-divider>
    <dl class="auth-facts">
      <dt>Regions</dt>
      <dd>ap-northeast-1, us-east-1, eu-central-1</dd>
    </dl>
  </section>

  <gz-card variant="elevated">
    <form class="auth-form" novalidate>
      <gz-segmented value="register" label="Authentication mode">
        <gz-segmented-item value="register">Create account</gz-segmented-item>
        <gz-segmented-item value="signin">Sign in</gz-segmented-item>
      </gz-segmented>
      <gz-progress value="50" label="Step 1 of 2" show-value size="sm"></gz-progress>
      <gz-divider>Or continue with email</gz-divider>
      <gz-input label="Full name" required></gz-input>
      <gz-input type="email" label="Work email" required></gz-input>
      <gz-input type="password" label="Password" password-toggle required></gz-input>
      <gz-radio-group label="Workspace type" value="team">
        <gz-radio value="team">Team workspace</gz-radio>
        <gz-radio value="personal">Personal sandbox</gz-radio>
      </gz-radio-group>
      <gz-divider></gz-divider>
      <gz-checkbox required>I accept the terms of service</gz-checkbox>
      <gz-button type="submit" variant="primary">Create account</gz-button>
    </form>
  </gz-card>
</div>`,
    cssSnippet: `.auth-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 27rem);
  align-items: center;
  gap: var(--gz-space-10);
  width: 100%;
  max-width: 64rem;
  padding: var(--gz-space-8) var(--gz-space-6);
}

.auth-context {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--gz-space-5);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--gz-space-4);
}

@media (max-width: 860px) {
  .auth-shell {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gz-space-6);
    padding: var(--gz-space-6) var(--gz-space-4);
  }
}`,
  },
  {
    slug: "settings",
    name: "Workspace Settings",
    category: "Configuration",
    summary:
      "15rem sidebar settings console with synced tabs, API token management, and slug-confirmed deletion dialog.",
    componentsUsed: [
      "avatar",
      "badge",
      "banner",
      "breadcrumb",
      "button",
      "card",
      "checkbox",
      "copy-button",
      "dialog",
      "divider",
      "drawer",
      "empty-state",
      "input",
      "menu",
      "radio-group",
      "select",
      "switch",
      "table",
      "tabs",
      "textarea",
      "toast",
    ],
    layoutNotes: [
      "Desktop shell uses grid-template-columns: 15rem minmax(0, 1fr) and collapses to a left gz-drawer below 900px.",
      "Sidebar links and gz-tabs share one active section state. Check event.target === event.currentTarget in gz-change so nested controls do not switch tabs.",
      "Workspace deletion disables the danger button inside gz-dialog until the input matches the workspace slug.",
    ],
    htmlSnippet: `<div class="settings-shell">
  <aside class="settings-sidebar" aria-label="Settings sections">
    <nav class="settings-nav">
      <button type="button" aria-current="page">General</button>
      <button type="button">Notifications</button>
      <button type="button">API Keys</button>
      <button type="button">Danger Zone</button>
    </nav>
  </aside>

  <div class="settings-main">
    <gz-breadcrumb>
      <gz-breadcrumb-item>Workspace</gz-breadcrumb-item>
      <gz-breadcrumb-item current>Settings</gz-breadcrumb-item>
    </gz-breadcrumb>

    <gz-banner variant="neutral" heading="Audit logging enabled" dismissible>
      Changes to tokens and workspace settings are recorded for 90 days.
    </gz-banner>

    <gz-tabs value="general" label="Settings tabs">
      <gz-tab slot="tab" value="general">General</gz-tab>
      <gz-tab slot="tab" value="notifications">Notifications</gz-tab>
      <gz-tab slot="tab" value="api-keys">API Keys</gz-tab>
      <gz-tab slot="tab" value="danger">Danger Zone</gz-tab>

      <gz-tab-panel value="general">
        <gz-card>
          <gz-input label="Workspace name" value="Cakework Core"></gz-input>
          <gz-select label="Primary region" value="ap-northeast-1">
            <option value="ap-northeast-1">Tokyo (ap-northeast-1)</option>
            <option value="us-east-1">Virginia (us-east-1)</option>
          </gz-select>
          <gz-textarea label="Description" auto-resize></gz-textarea>
          <gz-button slot="footer" variant="primary">Save changes</gz-button>
        </gz-card>
      </gz-tab-panel>
    </gz-tabs>
  </div>
</div>

<gz-dialog id="delete-workspace-dialog" heading="Delete workspace" size="sm">
  <p>This permanently deletes deployments and API keys.</p>
  <gz-button slot="footer" variant="secondary">Cancel</gz-button>
  <gz-button slot="footer" variant="danger">Delete permanently</gz-button>
</gz-dialog>`,
    cssSnippet: `.settings-shell {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
  min-height: 100dvh;
  background-color: var(--gz-bg-canvas);
}

.settings-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--gz-space-4);
  padding: var(--gz-space-5) var(--gz-space-4);
  border-right: 1px solid var(--gz-border-subtle);
  background-color: var(--gz-bg-subtle);
}

.settings-main {
  display: flex;
  flex-direction: column;
  gap: var(--gz-space-5);
  width: 100%;
  min-width: 0;
  padding: var(--gz-space-6);
}

@media (max-width: 900px) {
  .settings-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  .settings-sidebar {
    display: none;
  }
}`,
  },
];

const EXAMPLES_BY_SLUG: ReadonlyMap<string, ExampleDoc> = new Map(
  EXAMPLES.map((example) => [example.slug, example]),
);

export function getExampleDoc(slug: string): ExampleDoc | undefined {
  return EXAMPLES_BY_SLUG.get(slug);
}
