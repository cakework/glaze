import { html, nothing, type TemplateResult } from "lit";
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
  { id: "nix-flake", label: "Private Nix flake input" },
  { id: "bundled-apps", label: "Bundled JavaScript and TypeScript apps" },
  { id: "bundler-free", label: "Bundler-free internal tools" },
  { id: "theme-flash", label: "Preventing theme flash" },
];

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

export function renderOverviewPage(
  routeHref: string,
  onJump: (id: string) => void,
): TemplateResult {
  return html`
    <article class="doc-article">
      <header class="page-header">
        <h1>Glaze</h1>
        <p class="lead">
          <code>@cakeworkco/glaze</code> is Cakework's Lit web component library and CSS token
          package. Ships Light and Dark themes, self-hosted fonts, and ${COMPONENTS.length}
          component families for offline Nix builds.
        </p>
        <div class="row">
          <a class="action-link action-link-primary" href="#/introduction/getting-started">
            Get started
          </a>
          <a class="action-link" href="#/examples">
            Explore sample pages
          </a>
          <a class="action-link" href="#/components">
            Browse ${COMPONENTS.length} components
          </a>
        </div>
      </header>

      ${renderInlineToc(OVERVIEW_HEADINGS, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="design-principles">
        <h2 id="design-principles">Design principles</h2>
        <div class="grid-2">
          <gz-card variant="default">
            <h3 slot="header" class="card-title">Monochrome by default</h3>
            <p class="card-copy">
              Neutral surfaces and ink in Light and Dark themes. Reserve semantic colors for status,
              or set <code>--gz-primary</code> for a custom accent.
            </p>
          </gz-card>
          <gz-card variant="default">
            <h3 slot="header" class="card-title">Built on browser APIs</h3>
            <p class="card-copy">
              Uses <code>ElementInternals</code>, native <code>&lt;dialog&gt;</code>, the Popover
              API, and light-DOM <code>&lt;table&gt;</code> markup.
            </p>
          </gz-card>
          <gz-card variant="default">
            <h3 slot="header" class="card-title">Zero-margin composition</h3>
            <p class="card-copy">
              Components own padding only. Space siblings from the parent with CSS <code>gap</code>
              and <code>--gz-space-*</code>.
            </p>
          </gz-card>
          <gz-card variant="default">
            <h3 slot="header" class="card-title">Offline Nix packaging</h3>
            <p class="card-copy">
              Fonts ship inside the package. Nix builds produce the npm package, tarball, and
              catalog with zero network fetches.
            </p>
          </gz-card>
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
              Stylesheets: <code>tokens.css</code> (theme variables), <code>fonts.css</code> (Inter
              and JetBrains Mono), and optional <code>base.css</code> (page defaults and
              <code>.gz-prose</code>).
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
        <div class="grid-2">
          <a class="directory-card" href="#/introduction/getting-started">
            <span class="directory-card-title">Getting Started</span>
            <p class="directory-card-copy">
              Install from the Nix flake, bundle with ES modules, or load the static bundle.
            </p>
          </a>
          <a class="directory-card" href="#/foundations/color">
            <span class="directory-card-title">Foundations</span>
            <p class="directory-card-copy">
              Color tokens, contrast ratios, typography, spacing, and motion.
            </p>
          </a>
          <a class="directory-card" href="#/examples">
            <span class="directory-card-title">Examples</span>
            <p class="directory-card-copy">
              Dashboard, landing, authentication, and settings sample layouts.
            </p>
          </a>
          <a class="directory-card" href="#/components">
            <span class="directory-card-title">Components</span>
            <p class="directory-card-copy">
              ${COMPONENTS.length} components with live demos, API tables, and keyboard notes.
            </p>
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
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="#/">Introduction</a>
          <span aria-hidden="true">/</span>
          <span>Getting Started</span>
        </nav>
        <h1>Getting Started</h1>
        <p class="lead">
          Install <code>@cakeworkco/glaze</code> from the Nix flake for bundled apps, or copy
          <code>bundle/</code> for static HTML.
        </p>
      </header>

      ${renderInlineToc(GETTING_STARTED_HEADINGS, routeHref, onJump)}

      <section class="doc-section" aria-labelledby="nix-flake">
        <h2 id="nix-flake">Private Nix flake input</h2>
        <div class="gz-prose">
          <p>
            Exports three packages for <code>aarch64-darwin</code>, <code>x86_64-darwin</code>,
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
                <td>Unpacked npm package with <code>package.json</code>, <code>README.md</code>, <code>dist/</code>, <code>bundle/</code>, and <code>custom-elements.json</code>.</td>
              </tr>
              <tr>
                <td class="mono">packages.&lt;system&gt;.tarball</td>
                <td>Offline archive at <code>$out/cakeworkco-glaze-0.1.0.tgz</code> for package managers.</td>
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
