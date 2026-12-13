import { html, nothing, type TemplateResult } from "lit";
import {
  getSurfaceTint,
  type InputEventDetail,
  resetSurfaceTint,
  type SegmentedChangeDetail,
  type SwitchChangeDetail,
  setSurfaceTint,
  toast,
} from "../../src/index.js";
import { COMPONENTS } from "../data/components.js";

export interface TocHeading {
  readonly id: string;
  readonly label: string;
}

export interface SnippetOptions {
  readonly label?: string;
  readonly language?: string;
  readonly lineNumbers?: boolean;
  readonly startLine?: number;
}

export function renderSnippet(
  code: string,
  copyLabel = "Copy",
  options: SnippetOptions = {},
): TemplateResult {
  return html`
    <gz-code-block
      .code=${code}
      .copyLabel=${copyLabel}
      .label=${options.label ?? ""}
      .language=${options.language ?? ""}
      ?line-numbers=${Boolean(options.lineNumbers)}
      .startLine=${options.startLine ?? 1}
    ></gz-code-block>
  `;
}

export function renderInlineToc(
  headings: readonly TocHeading[],
  routeHref: string,
  onJump: (id: string) => void,
): TemplateResult | typeof nothing {
  if (headings.length === 0) {
    return nothing;
  }
  return html`
    <nav class="inline-toc" aria-label="On this page">
      <span class="toc-title">On this page</span>
      <ul class="toc-list">
        ${headings.map(
          (heading) => html`
            <li>
              <a
                class="toc-link"
                href=${routeHref}
                @click=${(event: MouseEvent) => {
                  event.preventDefault();
                  onJump(heading.id);
                }}
              >
                ${heading.label}
              </a>
            </li>
          `,
        )}
      </ul>
    </nav>
  `;
}

const OVERVIEW_HEADINGS: readonly TocHeading[] = [
  { id: "design-principles", label: "Design principles" },
  { id: "whats-included", label: "What Glaze provides" },
  { id: "explore-documentation", label: "Explore documentation" },
];

const GETTING_STARTED_HEADINGS: readonly TocHeading[] = [
  { id: "install-npm", label: "Install from npm" },
  { id: "nix-flake", label: "Nix flake input" },
  { id: "bundled-apps", label: "Bundled JavaScript and TypeScript apps" },
  { id: "bundler-free", label: "Bundler-free internal tools" },
  { id: "theme-flash", label: "Preventing theme flash" },
];

const NPM_INSTALL_SNIPPET = `pnpm add @cakeworkco/glaze`;

const NIX_FLAKE_SNIPPET = `{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    glaze.url = "github:cakework/glaze";
  };
}`;

const BUNDLED_SNIPPET = `import "@cakeworkco/glaze/tokens.css";
import "@cakeworkco/glaze/fonts.css";
import "@cakeworkco/glaze/base.css";
import { initTheme, toast } from "@cakeworkco/glaze";

initTheme();`;

const TREE_SHAKEN_SNIPPET = `import "@cakeworkco/glaze/tokens.css";
import "@cakeworkco/glaze/fonts.css";
import "@cakeworkco/glaze/components/button/gz-button";
import "@cakeworkco/glaze/components/dialog/gz-dialog";`;

const BUNDLER_FREE_HTML_SNIPPET = `<link rel="stylesheet" href="/static/glaze/glaze.css" />
<script type="module" src="/static/glaze/glaze.js"></script>

<script type="module">
  window.Glaze.initTheme();
  window.Glaze.toast.show({
    title: "Saved",
    description: "Configuration updated.",
    variant: "success",
  });
</script>`;

const ANTI_FOUC_SNIPPET = `<script>
  (() => {
    try {
      const mode = localStorage.getItem("gz-theme");
      if (mode === "light" || mode === "dark") {
        document.documentElement.dataset.theme = mode;
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute("content", mode);
      }
    } catch {}
  })();
</script>`;

type CornersPreset = "default" | "sharp" | "soft";

let specimenChannel = "production-eu-1";
let specimenRollback = true;
let specimenPublished = false;

function getActiveCornersPreset(): CornersPreset {
  const value = document.documentElement.dataset.corners;
  if (value === "sharp" || value === "soft") {
    return value;
  }
  return "default";
}

function getActiveTintQuickPreset(): string {
  const active = getSurfaceTint();
  if (!active) {
    return "neutral";
  }
  const normalized = active.color.toLowerCase();
  if (normalized === "#2563eb") {
    return "cobalt";
  }
  if (normalized === "#15803d") {
    return "forest";
  }
  return "";
}

function formatRootCharacterAttributes(corners: CornersPreset): string {
  return corners !== "default" ? `<html data-corners="${corners}">` : "<html> (default)";
}

function renderIndexArrow(): TemplateResult {
  return html`
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9"></path>
      <path d="M9 4.5L12.5 8 9 11.5"></path>
    </svg>
  `;
}

export function renderOverviewPage(
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  const activeCorners = getActiveCornersPreset();
  const activeTint = getActiveTintQuickPreset();
  const channelLabel = specimenChannel.trim() || "production-eu-1";

  return html`
    <article class="doc-article">
      <header class="page-header">
        <h1>Glaze</h1>
        <p class="lead">
          <code>@cakeworkco/glaze</code> is Cakework's Lit web component library and CSS token
          system. Tactile controls, native browser overlays, and self-hosted fonts packaged for
          offline Nix builds.
        </p>
        <div class="row">
          <gz-button variant="primary" href="#/introduction/getting-started">
            Get started
          </gz-button>
          <gz-button variant="secondary" href="#/components">
            Browse ${COMPONENTS.length} components
          </gz-button>
          <gz-button variant="ghost" href="#/examples">
            Sample layouts
            <span slot="suffix" aria-hidden="true">${renderIndexArrow()}</span>
          </gz-button>
        </div>
      </header>

      <section class="overview-specimen" aria-label="Material and character specimen">
        <div class="overview-specimen-controls">
          <div class="overview-specimen-control">
            <span class="control-label">Corners</span>
            <gz-segmented
              size="sm"
              label="Corner radius preset"
              .value=${activeCorners}
              @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                const next = event.detail.value;
                if (next === "sharp" || next === "soft") {
                  document.documentElement.dataset.corners = next;
                } else {
                  delete document.documentElement.dataset.corners;
                }
                refresh();
              }}
            >
              <gz-segmented-item value="default">Default</gz-segmented-item>
              <gz-segmented-item value="sharp">Sharp</gz-segmented-item>
              <gz-segmented-item value="soft">Soft</gz-segmented-item>
            </gz-segmented>
          </div>

          <div class="overview-specimen-control">
            <span class="control-label">Surface tint</span>
            <gz-segmented
              size="sm"
              label="Surface tint preset"
              .value=${activeTint}
              @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                const next = event.detail.value;
                if (next === "cobalt") {
                  setSurfaceTint({ color: "#2563eb", strength: "subtle" });
                } else if (next === "forest") {
                  setSurfaceTint({ color: "#15803d", strength: "subtle" });
                } else {
                  resetSurfaceTint();
                }
                refresh();
              }}
            >
              <gz-segmented-item value="neutral">Neutral</gz-segmented-item>
              <gz-segmented-item value="cobalt">Cobalt</gz-segmented-item>
              <gz-segmented-item value="forest">Forest</gz-segmented-item>
            </gz-segmented>
          </div>
        </div>

        <div class="overview-specimen-canvas">
          <div class="overview-specimen-header">
            <span class="overview-specimen-title">Release channel ${channelLabel}</span>
            <gz-badge
              variant=${specimenPublished ? "accent" : specimenRollback ? "success" : "warning"}
            >
              ${specimenPublished ? "Queued" : specimenRollback ? "Rollback armed" : "Manual"}
            </gz-badge>
          </div>

          <div class="overview-specimen-form">
            <gz-input
              label="Target channel"
              size="sm"
              clearable
              placeholder="production-eu-1"
              .value=${specimenChannel}
              @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                specimenChannel = event.detail.value;
                specimenPublished = false;
                refresh();
              }}
            ></gz-input>
            <div class="row">
              <gz-button
                size="sm"
                @click=${() => {
                  specimenPublished = true;
                  toast.show({
                    title: `Release queued for ${channelLabel}`,
                    description: specimenRollback
                      ? "Automatic rollback armed on health check failure."
                      : "Manual rollback mode active.",
                    variant: "success",
                  });
                  refresh();
                }}
              >
                Publish release
              </gz-button>
              <gz-button
                size="sm"
                variant="secondary"
                @click=${() => {
                  specimenChannel = "production-eu-1";
                  specimenRollback = true;
                  specimenPublished = false;
                  refresh();
                }}
              >
                Reset
              </gz-button>
            </div>
          </div>

          <div class="overview-specimen-footer">
            <gz-switch
              ?checked=${specimenRollback}
              @gz-change=${(event: CustomEvent<SwitchChangeDetail>) => {
                specimenRollback = event.detail.checked;
                specimenPublished = false;
                refresh();
              }}
            >
              Auto-rollback on error
            </gz-switch>
            <span class="mono small-muted">
              ${formatRootCharacterAttributes(activeCorners)}
            </span>
          </div>
        </div>
      </section>

      ${renderInlineToc(OVERVIEW_HEADINGS, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="design-principles">
        <h2 id="design-principles">Design principles</h2>
        <div class="spec-ledger">
          <div class="spec-ledger-row">
            <span class="spec-ledger-title">Monochrome by default</span>
            <p class="spec-ledger-copy">
              Pure neutral Light and Dark surfaces with crisp ink contrast. Reserve semantic colors
              for status, or set <code>--gz-primary</code> and <code>--gz-surface-tint</code> for
              custom accents.
            </p>
          </div>
          <div class="spec-ledger-row">
            <span class="spec-ledger-title">Built on browser APIs</span>
            <p class="spec-ledger-copy">
              Uses <code>ElementInternals</code>, native <code>&lt;dialog&gt;</code>, the Popover
              API, and light-DOM <code>&lt;table&gt;</code> markup.
            </p>
          </div>
          <div class="spec-ledger-row">
            <span class="spec-ledger-title">Zero-margin composition</span>
            <p class="spec-ledger-copy">
              Components own padding only. Space siblings from the parent with CSS <code>gap</code>
              and <code>--gz-space-*</code>.
            </p>
          </div>
          <div class="spec-ledger-row">
            <span class="spec-ledger-title">Offline Nix packaging</span>
            <p class="spec-ledger-copy">
              Fonts ship inside the package. Nix builds produce the npm package, tarball, and
              catalog with zero network fetches.
            </p>
          </div>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="whats-included">
        <h2 id="whats-included">What Glaze provides</h2>
        <div class="gz-prose">
          <p>
            Import ES modules in bundled apps, or load the prebuilt static bundle in server-rendered
            HTML.
          </p>
          <ul>
            <li>
              Stylesheets: <code>tokens.css</code> (theme variables and corner presets),
              <code>fonts.css</code> (Geist Variable and Geist Mono Variable), and optional
              <code>base.css</code> (page defaults and <code>.gz-prose</code>).
            </li>
            <li>
              Components: ${COMPONENTS.length} families registering 39 <code>gz-*</code> custom
              elements, importable individually or from <code>@cakeworkco/glaze</code>.
            </li>
            <li>
              Static bundle: <code>bundle/glaze.js</code>, <code>bundle/glaze.css</code>, and
              <code>bundle/fonts/</code> with <code>window.Glaze</code> for bundler-free apps.
            </li>
          </ul>
        </div>
      </section>

      <section class="doc-section" aria-labelledby="explore-documentation">
        <h2 id="explore-documentation">Explore documentation</h2>
        <div class="directory-index">
          <a class="directory-index-row" href="#/introduction/getting-started">
            <span class="directory-index-title">Getting Started</span>
            <span class="directory-index-copy">
              Install from the Nix flake, bundle with ES modules, or load the static bundle.
            </span>
            <span class="directory-index-cue">Setup ${renderIndexArrow()}</span>
          </a>
          <a class="directory-index-row" href="#/foundations/color">
            <span class="directory-index-title">Foundations</span>
            <span class="directory-index-copy">
              Color tokens, WCAG AA contrast ratios, typography, spacing, and motion.
            </span>
            <span class="directory-index-cue">Tokens ${renderIndexArrow()}</span>
          </a>
          <a class="directory-index-row" href="#/examples">
            <span class="directory-index-title">Examples</span>
            <span class="directory-index-copy">
              Dashboard, landing, authentication, and settings sample layouts.
            </span>
            <span class="directory-index-cue">4 layouts ${renderIndexArrow()}</span>
          </a>
          <a class="directory-index-row" href="#/components">
            <span class="directory-index-title">Components</span>
            <span class="directory-index-copy">
              ${COMPONENTS.length} components with live demos, API tables, and keyboard notes.
            </span>
            <span class="directory-index-cue">
              ${COMPONENTS.length} families ${renderIndexArrow()}
            </span>
          </a>
        </div>
      </section>
    </article>
  `;
}

export function renderGettingStartedPage(
  routeHref: string,
  onJump: (id: string) => void,
): TemplateResult {
  return html`
    <article class="doc-article">
      <header class="page-header">
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/">Introduction</gz-breadcrumb-item>
          <gz-breadcrumb-item current>Getting Started</gz-breadcrumb-item>
        </gz-breadcrumb>
        <h1>Getting Started</h1>
        <p class="lead">
          Install <code>@cakeworkco/glaze</code> from npm for bundled apps, or consume
          <code>packages.&lt;system&gt;.assets</code> from the Nix flake for static HTML.
        </p>
      </header>

      ${renderInlineToc(GETTING_STARTED_HEADINGS, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="install-npm">
        <h2 id="install-npm">Install from npm</h2>
        <div class="gz-prose">
          <p>
            Install the published package with your JavaScript package manager.
          </p>
        </div>
        ${renderSnippet(NPM_INSTALL_SNIPPET, "Copy", { label: "Shell", language: "bash" })}
      </section>

      <section class="doc-section" aria-labelledby="nix-flake">
        <h2 id="nix-flake">Nix flake input</h2>
        <div class="gz-prose">
          <p>
            Exports four packages for <code>aarch64-darwin</code>, <code>x86_64-darwin</code>,
            <code>aarch64-linux</code>, and <code>x86_64-linux</code>.
          </p>
        </div>
        ${renderSnippet(NIX_FLAKE_SNIPPET, "Copy", { label: "flake.nix", language: "nix" })}
        <gz-table>
          <table>
            <thead>
              <tr>
                <th scope="col">Flake output</th>
                <th scope="col">Contents</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="mono">packages.&lt;system&gt;.default</td>
                <td>Unpacked npm package with <code>package.json</code>, <code>README.md</code>, <code>LICENSE</code>, <code>dist/</code>, <code>bundle/</code>, and <code>custom-elements.json</code>.</td>
              </tr>
              <tr>
                <td class="mono">packages.&lt;system&gt;.assets</td>
                <td>Static bundle directory (<code>glaze.js</code>, <code>glaze.css</code>, <code>base.css</code>, <code>fonts/</code>) for server-rendered apps.</td>
              </tr>
              <tr>
                <td class="mono">packages.&lt;system&gt;.tarball</td>
                <td>Offline archive at <code>$out/cakeworkco-glaze-&lt;version&gt;.tgz</code> for package managers.</td>
              </tr>
              <tr>
                <td class="mono">packages.&lt;system&gt;.catalog</td>
                <td>Static documentation site with <code>index.html</code> and bundled assets.</td>
              </tr>
            </tbody>
          </table>
        </gz-table>
      </section>

      <section class="doc-section" aria-labelledby="bundled-apps">
        <h2 id="bundled-apps">Bundled JavaScript and TypeScript apps</h2>
        <div class="gz-prose">
          <p>
            Import <code>tokens.css</code> and <code>fonts.css</code> once at startup.
            <code>base.css</code> is optional (page defaults, headings, links,
            <code>&lt;kbd&gt;</code>, <code>.gz-prose</code>).
          </p>
        </div>
        ${renderSnippet(BUNDLED_SNIPPET, "Copy", { label: "src/main.ts", language: "ts" })}
        <div class="gz-prose">
          <p>
            Import individual modules for smaller bundles. Each file registers its own custom
            element.
          </p>
        </div>
        ${renderSnippet(TREE_SHAKEN_SNIPPET, "Copy", { label: "Tree-shaken imports", language: "ts" })}
      </section>

      <section class="doc-section" aria-labelledby="bundler-free">
        <h2 id="bundler-free">Bundler-free internal tools</h2>
        <div class="gz-prose">
          <p>
            Copy <code>bundle/glaze.js</code>, <code>bundle/glaze.css</code>, and
            <code>bundle/fonts/</code> together. Keep <code>fonts/</code> beside
            <code>glaze.css</code> so font URLs resolve offline.
          </p>
          <p>
            <code>glaze.css</code> omits <code>base.css</code> so existing page styles stay
            untouched. <code>glaze.js</code> registers all 39 elements and attaches
            <code>window.Glaze</code>:
          </p>
          <ul>
            <li>
              Theme: <code>initTheme</code>, <code>setTheme</code>, <code>getTheme</code>,
              <code>getResolvedTheme</code>, <code>subscribeTheme</code>
            </li>
            <li>
              Primary color: <code>resolvePrimaryPalette</code>, <code>getPrimaryColor</code>,
              <code>setPrimaryColor</code>, <code>resetPrimaryColor</code>,
              <code>subscribePrimaryColor</code>
            </li>
            <li>
              Surface tint: <code>resolveSurfaceTint</code>, <code>getSurfaceTint</code>,
              <code>setSurfaceTint</code>, <code>resetSurfaceTint</code>,
              <code>subscribeSurfaceTint</code>
            </li>
            <li>Notifications: <code>toast</code></li>
          </ul>
        </div>
        ${renderSnippet(BUNDLER_FREE_HTML_SNIPPET, "Copy", { label: "index.html", language: "html" })}
      </section>

      <section class="doc-section" aria-labelledby="theme-flash">
        <h2 id="theme-flash">Preventing theme flash</h2>
        <div class="gz-prose">
          <p>
            Put this inline script in <code>&lt;head&gt;</code> before stylesheets to apply saved
            <code>gz-theme</code> before first paint.
          </p>
        </div>
        ${renderSnippet(ANTI_FOUC_SNIPPET, "Copy", { label: "head-theme-init.html", language: "html" })}
      </section>
    </article>
  `;
}
