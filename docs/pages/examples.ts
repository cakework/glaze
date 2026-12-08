import { html, nothing, type TemplateResult } from "lit";
import { icons } from "../../src/icons/icons.js";
import type { MenuSelectDetail, SegmentedChangeDetail } from "../../src/index.js";
import { getComponentDoc } from "../data/components.js";
import { EXAMPLES, type ExampleDoc, type ExampleSlug, getExampleDoc } from "../data/examples.js";
import { renderAuthExample } from "./examples/auth.js";
import { renderDashboardExample } from "./examples/dashboard.js";
import { renderLandingExample } from "./examples/landing.js";
import { renderSettingsExample } from "./examples/settings.js";
import { renderPrimaryColorPopover } from "./foundations.js";
import { renderInlineToc, renderSnippet, type TocHeading } from "./introduction.js";

type PreviewViewport = "desktop" | "compact";
export type PreviewScope = "inline" | "full";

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

let previewViewport: PreviewViewport = "desktop";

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
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/examples">Examples</gz-breadcrumb-item>
          <gz-breadcrumb-item current>${example.name}</gz-breadcrumb-item>
        </gz-breadcrumb>

        <div class="component-title-group">
          <h1>${example.name}</h1>
          <gz-badge variant="neutral">${example.category}</gz-badge>
        </div>

        <p class="lead">${example.summary}</p>

        <div class="example-action-bar">
          <gz-button variant="primary" href=${`#/examples/${example.slug}/preview`}>
            Open full screen
          </gz-button>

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
            <gz-button variant="ghost" size="sm" href=${`#/examples/${example.slug}`}>
              <span slot="prefix" class="ex-inline-icon" aria-hidden="true">${icons.chevronLeft}</span>
              Back to docs
            </gz-button>

            <gz-menu
              class="example-switcher-menu"
              placement="bottom-start"
              label="Switch sample page"
              @gz-select=${(event: CustomEvent<MenuSelectDetail>) => {
                window.location.hash = `#/examples/${event.detail.value}/preview`;
              }}
            >
              <gz-button
                slot="trigger"
                variant="secondary"
                size="sm"
                label=${`Sample page: ${activeSwitcher.label}`}
              >
                ${activeSwitcher.label}
                <span slot="suffix" class="example-switcher-chevron" aria-hidden="true">
                  ${icons.chevronDown}
                </span>
              </gz-button>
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
