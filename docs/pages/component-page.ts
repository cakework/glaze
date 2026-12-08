import { html, nothing, type TemplateResult } from "lit";
import type { SegmentedChangeDetail } from "../../src/index.js";
import {
  COMPONENTS,
  type ComponentCategory,
  type ComponentDoc,
  getComponentDoc,
} from "../data/components.js";
import { renderOverviewDemo, renderUsageMatrix } from "../demos/component-demos.js";
import type { ComponentTab } from "../router.js";
import { renderInlineToc, renderSnippet, type TocHeading } from "./introduction.js";

let selectedCategory: "All" | ComponentCategory = "All";

const CATEGORIES: readonly ("All" | ComponentCategory)[] = [
  "All",
  "Actions",
  "Forms",
  "Surfaces",
  "Navigation",
  "Overlays",
  "Feedback",
  "Theme",
];

function getTabTitleSuffix(tab: ComponentTab): string {
  switch (tab) {
    case "overview":
      return "Overview";
    case "usage":
      return "Usage";
    case "accessibility":
      return "Accessibility";
  }
}

function getTabHeadings(tab: ComponentTab): readonly TocHeading[] {
  switch (tab) {
    case "overview":
      return [
        { id: "interactive-example", label: "Interactive example" },
        { id: "use-cases", label: "Use cases" },
        { id: "cautions", label: "Cautions" },
        { id: "related-components", label: "Related components" },
      ];
    case "usage":
      return [
        { id: "variants-and-states", label: "Variants and states" },
        { id: "anatomy", label: "Anatomy" },
        { id: "attributes", label: "Attributes and properties" },
        { id: "slots-and-events", label: "Slots and events" },
        { id: "design-tokens", label: "Design tokens" },
      ];
    case "accessibility":
      return [
        { id: "keyboard-interaction", label: "Keyboard interaction" },
        { id: "semantics-and-aria", label: "Semantics and ARIA" },
        { id: "good-and-avoid", label: "Recommended and Avoid" },
      ];
  }
}

export function renderComponentsIndexPage(refresh: () => void): TemplateResult {
  const filtered =
    selectedCategory === "All"
      ? COMPONENTS
      : COMPONENTS.filter((component) => component.category === selectedCategory);

  return html`
    <article class="doc-article">
      <header class="page-header">
        <h1>Components</h1>
        <p class="lead">
          ${COMPONENTS.length} component families registering 39 custom elements.
        </p>
        <div class="row">
          <gz-segmented
            size="sm"
            label="Filter components by category"
            .value=${selectedCategory}
            @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
              selectedCategory = event.detail.value as "All" | ComponentCategory;
              refresh();
            }}
          >
            ${CATEGORIES.map(
              (category) => html`
                <gz-segmented-item value=${category}>${category}</gz-segmented-item>
              `,
            )}
          </gz-segmented>
        </div>
      </header>

      <section class="doc-section" aria-label="Component directory">
        <div class="grid-2">
          ${filtered.map(
            (component) => html`
              <a class="directory-card" href=${`#/components/${component.slug}`}>
                <div class="row-between">
                  <span class="directory-card-title">${component.name}</span>
                  <gz-badge variant="neutral">${component.category}</gz-badge>
                </div>
                <span class="tag-code">${component.tag}</span>
                <p class="directory-card-copy">${component.summary}</p>
              </a>
            `,
          )}
        </div>
      </section>
    </article>
  `;
}

function renderOverviewTab(doc: ComponentDoc, refresh: () => void): TemplateResult {
  const relatedDocs = doc.related
    .map((slug) => getComponentDoc(slug))
    .filter((item): item is ComponentDoc => item !== undefined);

  return html`
    <section class="doc-section" aria-labelledby="interactive-example">
      <h2 id="interactive-example">Interactive example</h2>
      ${renderOverviewDemo(doc.slug, refresh)}
      ${renderSnippet(doc.snippet, "Copy", { label: doc.name, language: "html" })}
    </section>

    <section class="doc-section" aria-labelledby="use-cases">
      <h2 id="use-cases">Use cases</h2>
      <div class="gz-prose">
        <ul>
          ${doc.useCases.map((item) => html`<li>${item}</li>`)}
        </ul>
      </div>
    </section>

    <section class="doc-section" aria-labelledby="cautions">
      <h2 id="cautions">Cautions</h2>
      <div class="gz-prose">
        <ul>
          ${doc.cautions.map((item) => html`<li>${item}</li>`)}
        </ul>
      </div>
    </section>

    <section class="doc-section" aria-labelledby="related-components">
      <h2 id="related-components">Related components</h2>
      <div class="grid-3">
        ${relatedDocs.map(
          (item) => html`
            <a class="directory-card" href=${`#/components/${item.slug}`}>
              <span class="directory-card-title">${item.name}</span>
              <span class="tag-code">${item.tag}</span>
              <p class="directory-card-copy">${item.summary}</p>
            </a>
          `,
        )}
      </div>
    </section>
  `;
}

function renderUsageTab(doc: ComponentDoc, refresh: () => void): TemplateResult {
  return html`
    <section class="doc-section" aria-labelledby="variants-and-states">
      <h2 id="variants-and-states">Variants and states</h2>
      ${renderUsageMatrix(doc.slug, refresh)}
    </section>

    <section class="doc-section" aria-labelledby="anatomy">
      <h2 id="anatomy">Anatomy</h2>
      <gz-table>
        <table>
          <thead>
            <tr>
              <th scope="col">Part / Slot</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            ${doc.anatomy.map(
              (item) => html`
                <tr>
                  <td class="mono">${item.part}</td>
                  <td>${item.description}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </gz-table>
    </section>

    <section class="doc-section" aria-labelledby="attributes">
      <h2 id="attributes">Attributes and properties</h2>
      <gz-table>
        <table>
          <thead>
            <tr>
              <th scope="col">Attribute</th>
              <th scope="col">Type</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            ${doc.attributes.map(
              (attr) => html`
                <tr>
                  <td class="mono">${attr.name}</td>
                  <td class="mono">${attr.type}</td>
                  <td class="mono">${attr.defaultValue}</td>
                  <td>${attr.description}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </gz-table>
    </section>

    <section class="doc-section" aria-labelledby="slots-and-events">
      <h2 id="slots-and-events">Slots and events</h2>
      <div class="stack-lg">
        <div class="stack">
          <h3>Slots</h3>
          ${
            doc.slots.length > 0
              ? html`
                  <gz-table>
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Slot</th>
                          <th scope="col">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${doc.slots.map(
                          (slot) => html`
                            <tr>
                              <td class="mono">${slot.name}</td>
                              <td>${slot.description}</td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </gz-table>
                `
              : html`<p class="muted">No slots. Configure via attributes and properties.</p>`
          }
        </div>

        <div class="stack">
          <h3>Events</h3>
          ${
            doc.events.length > 0
              ? html`
                  <gz-table>
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Event</th>
                          <th scope="col">Detail</th>
                          <th scope="col">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${doc.events.map(
                          (event) => html`
                            <tr>
                              <td class="mono">${event.name}</td>
                              <td class="mono">${event.detail}</td>
                              <td>${event.description}</td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </gz-table>
                `
              : html`<p class="muted">No custom events.</p>`
          }
        </div>
      </div>
    </section>

    <section class="doc-section" aria-labelledby="design-tokens">
      <h2 id="design-tokens">Design tokens</h2>
      <p class="muted">
        Override on the element, a parent container, or <code>:root</code>.
      </p>
      <div class="token-chip-list">
        ${doc.tokens.map((token) => html`<span class="tag-code">${token}</span>`)}
      </div>
    </section>
  `;
}

function renderAccessibilityTab(doc: ComponentDoc): TemplateResult {
  return html`
    <section class="doc-section" aria-labelledby="keyboard-interaction">
      <h2 id="keyboard-interaction">Keyboard interaction</h2>
      <gz-table>
        <table>
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            ${doc.keyboard.map(
              (row) => html`
                <tr>
                  <td class="mono">${row.key}</td>
                  <td>${row.action}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </gz-table>
    </section>

    <section class="doc-section" aria-labelledby="semantics-and-aria">
      <h2 id="semantics-and-aria">Semantics and ARIA</h2>
      <div class="gz-prose">
        <ul>
          ${doc.ariaNotes.map((note) => html`<li>${note}</li>`)}
        </ul>
      </div>
    </section>

    <section class="doc-section" aria-labelledby="good-and-avoid">
      <h2 id="good-and-avoid">Recommended and Avoid</h2>
      <div class="stack-lg">
        ${doc.practices.map(
          (pair) => html`
            <div class="stack">
              <h3>${pair.title}</h3>
              <div class="practice-grid">
                <div class="practice-card practice-card-good">
                  <div class="practice-header practice-header-good">Recommended</div>
                  <div class="practice-body">
                    <p class="card-copy">${pair.good}</p>
                    ${
                      pair.goodCode
                        ? html`<pre class="practice-code"><code>${pair.goodCode}</code></pre>`
                        : nothing
                    }
                  </div>
                </div>
                <div class="practice-card practice-card-bad">
                  <div class="practice-header practice-header-bad">Avoid</div>
                  <div class="practice-body">
                    <p class="card-copy">${pair.bad}</p>
                    ${
                      pair.badCode
                        ? html`<pre class="practice-code"><code>${pair.badCode}</code></pre>`
                        : nothing
                    }
                  </div>
                </div>
              </div>
            </div>
          `,
        )}
      </div>
    </section>
  `;
}

export function renderComponentPage(
  slug: string,
  tab: ComponentTab,
  routeHref: string,
  onJump: (id: string) => void,
  refresh: () => void,
): TemplateResult {
  const doc = getComponentDoc(slug);
  if (!doc) {
    return renderComponentsIndexPage(refresh);
  }

  const headings = getTabHeadings(tab);

  return html`
    <article class="doc-article">
      <header class="page-header">
        <gz-breadcrumb>
          <gz-breadcrumb-item href="#/components">Components</gz-breadcrumb-item>
          <gz-breadcrumb-item current>${doc.name}</gz-breadcrumb-item>
        </gz-breadcrumb>
        <div class="component-title-group">
          <h1>${doc.name} (${getTabTitleSuffix(tab)})</h1>
          <span class="tag-code">${doc.tag}</span>
        </div>
        <p class="lead">${doc.summary}</p>
      </header>

      <nav class="subpage-tabs" aria-label="Component documentation sections">
        <a
          href=${`#/components/${doc.slug}`}
          aria-current=${tab === "overview" ? "page" : nothing}
        >
          Overview
        </a>
        <a
          href=${`#/components/${doc.slug}/usage`}
          aria-current=${tab === "usage" ? "page" : nothing}
        >
          Usage
        </a>
        <a
          href=${`#/components/${doc.slug}/accessibility`}
          aria-current=${tab === "accessibility" ? "page" : nothing}
        >
          Accessibility
        </a>
        <span class="subpage-tabs-indicator" aria-hidden="true"></span>
      </nav>

      ${renderInlineToc(headings, routeHref, onJump)}

      ${
        tab === "overview"
          ? renderOverviewTab(doc, refresh)
          : tab === "usage"
            ? renderUsageTab(doc, refresh)
            : renderAccessibilityTab(doc)
      }
    </article>
  `;
}
