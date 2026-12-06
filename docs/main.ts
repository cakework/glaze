import "../src/styles/tokens.css";
import "../src/styles/fonts.css";
import "../src/styles/base.css";
import "./styles.css";
import "./examples.css";
import { html, nothing, render, type TemplateResult } from "lit";
import {
  type GzDrawer,
  type InputEventDetail,
  initTheme,
  subscribePrimaryColor,
  subscribeSurfaceTint,
} from "../src/index.js";
import { renderComponentPage, renderComponentsIndexPage } from "./pages/component-page.js";
import {
  renderExampleFullPreview,
  renderExamplePatternPage,
  renderExamplesIndexPage,
} from "./pages/examples.js";
import { renderFoundationPage, renderPrimaryColorPopover } from "./pages/foundations.js";
import {
  renderGettingStartedPage,
  renderOverviewPage,
  type TocHeading,
} from "./pages/introduction.js";
import {
  type DocsRoute,
  getPageTitle,
  getPrevNext,
  getRouteHref,
  getRoutePageId,
  NAV_GROUPS,
  type NavGroup,
  parseRoute,
} from "./router.js";

initTheme();

const appRoot = document.getElementById("app");
if (!appRoot) {
  throw new Error("Missing #app mount container.");
}

let currentRoute: DocsRoute = parseRoute(window.location.hash);
let sidebarFilter = "";
let isMobileViewport =
  typeof window.matchMedia === "function" && window.matchMedia("(max-width: 760px)").matches;
let tocHeadings: TocHeading[] = [];
let activeTocId = "";

let tocObserver: IntersectionObserver | null = null;
let scrollLockTarget: string | null = null;
let scrollSettleTimer: number | null = null;
let scrollMaxTimer: number | null = null;

let subpageTabsObserver: ResizeObserver | null = null;
let observedSubpageTabsNav: HTMLElement | null = null;
let subpageIndicatorReady = false;
let lastSubpageTabsWidth = 0;
let subpageAnimateFrame: number | null = null;
let lastSubpageSlug = "";
let lastSubpageTab = "";

function resetSubpageTabsObserver(): void {
  subpageTabsObserver?.disconnect();
  subpageTabsObserver = null;
  observedSubpageTabsNav = null;
  if (subpageAnimateFrame !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(subpageAnimateFrame);
    subpageAnimateFrame = null;
  }
  subpageIndicatorReady = false;
  lastSubpageTabsWidth = 0;
  lastSubpageSlug = "";
  lastSubpageTab = "";
}

function armSubpageTabsAnimation(nav: HTMLElement): void {
  if (typeof requestAnimationFrame !== "function") {
    return;
  }
  if (subpageAnimateFrame !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(subpageAnimateFrame);
  }
  subpageAnimateFrame = requestAnimationFrame(() => {
    subpageAnimateFrame = null;
    if (nav.isConnected && subpageIndicatorReady) {
      nav.dataset.animate = "true";
    }
  });
}

function syncSubpageTabs(forceSnap = false): void {
  const nav = appRoot?.querySelector<HTMLElement>(".subpage-tabs") ?? null;
  const indicator = nav?.querySelector<HTMLElement>(".subpage-tabs-indicator") ?? null;

  if (currentRoute.kind !== "component" || !nav || !indicator) {
    resetSubpageTabsObserver();
    return;
  }

  const activeLink = nav.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
  if (!activeLink) {
    nav.dataset.animate = "false";
    nav.dataset.hasIndicator = "false";
    subpageIndicatorReady = false;
    indicator.style.transform = "";
    indicator.style.width = "";
    return;
  }

  const isNewNav = nav !== observedSubpageTabsNav;
  if (isNewNav) {
    subpageTabsObserver?.disconnect();
    subpageTabsObserver = null;
    observedSubpageTabsNav = nav;
    if (typeof ResizeObserver !== "undefined") {
      subpageTabsObserver = new ResizeObserver(() => {
        const width = nav.getBoundingClientRect().width;
        if (subpageIndicatorReady && Math.abs(width - lastSubpageTabsWidth) < 0.5) {
          return;
        }
        syncSubpageTabs(true);
      });
      subpageTabsObserver.observe(nav);
    }
  }

  const navRect = nav.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();

  if (linkRect.width > 0 && navRect.width > 0) {
    const left = linkRect.left - navRect.left + nav.scrollLeft - nav.clientLeft;
    const switchedComponent = Boolean(lastSubpageSlug) && lastSubpageSlug !== currentRoute.slug;
    const switchedTab =
      lastSubpageSlug === currentRoute.slug &&
      Boolean(lastSubpageTab) &&
      lastSubpageTab !== currentRoute.tab;
    const shouldSnap = isNewNav || !subpageIndicatorReady || switchedComponent || forceSnap;

    if (shouldSnap) {
      nav.dataset.animate = "false";
    } else if (switchedTab) {
      nav.dataset.animate = "true";
    }

    nav.dataset.hasIndicator = "true";
    indicator.style.transform = `translateX(${left}px)`;
    indicator.style.width = `${linkRect.width}px`;
    subpageIndicatorReady = true;
    lastSubpageTabsWidth = navRect.width;

    if (shouldSnap) {
      armSubpageTabsAnimation(nav);
    }
  } else {
    nav.dataset.animate = "false";
    nav.dataset.hasIndicator = "false";
    subpageIndicatorReady = false;
    lastSubpageTabsWidth = 0;
    indicator.style.transform = "";
    indicator.style.width = "";
  }

  lastSubpageSlug = currentRoute.slug;
  lastSubpageTab = currentRoute.tab;
}

function clearScrollLock(): void {
  scrollLockTarget = null;
  if (scrollSettleTimer !== null) {
    window.clearTimeout(scrollSettleTimer);
    scrollSettleTimer = null;
  }
  if (scrollMaxTimer !== null) {
    window.clearTimeout(scrollMaxTimer);
    scrollMaxTimer = null;
  }
}

function lockScrollTo(id: string): void {
  clearScrollLock();
  scrollLockTarget = id;
  scrollSettleTimer = window.setTimeout(clearScrollLock, 180);
  scrollMaxTimer = window.setTimeout(clearScrollLock, 900);
}

function setActiveToc(id: string): void {
  if (activeTocId === id) {
    return;
  }
  activeTocId = id;
  const links = appRoot?.querySelectorAll<HTMLAnchorElement>(".docs-toc-aside .toc-link");
  if (!links) {
    return;
  }
  for (const link of links) {
    if (link.dataset.tocId === id) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

function jumpToHeading(id: string): void {
  const target = document.getElementById(id);
  if (!target) {
    return;
  }
  lockScrollTo(id);
  setActiveToc(id);
  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
}

function closeMobileNav(): void {
  const drawer = document.querySelector<GzDrawer>("#mobile-nav-drawer");
  if (drawer?.open) {
    drawer.close("navigate");
  }
}

function filterNavGroups(query: string): readonly NavGroup[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return NAV_GROUPS;
  }
  const filtered: NavGroup[] = [];
  for (const group of NAV_GROUPS) {
    const items = group.items.filter((item) => {
      const haystack = `${item.label} ${item.group} ${item.keywords ?? ""}`.toLowerCase();
      return haystack.includes(normalized);
    });
    if (items.length > 0) {
      filtered.push({
        id: group.id,
        title: group.title,
        items,
      });
    }
  }
  return filtered;
}

function renderSidebarNav(
  activePageId: string,
  groups: readonly NavGroup[],
  closeDrawerOnClick: boolean,
): TemplateResult {
  if (groups.length === 0) {
    return html`<p class="small-muted">No matching pages.</p>`;
  }

  return html`
    <nav class="sidebar-nav" aria-label="Documentation navigation">
      ${groups.map(
        (group) => html`
          <div class="sidebar-group">
            <span class="sidebar-group-title">${group.title}</span>
            <ul class="sidebar-list">
              ${group.items.map(
                (item) => html`
                  <li>
                    <a
                      class="sidebar-link"
                      href=${item.href}
                      aria-current=${item.id === activePageId ? "page" : nothing}
                      @click=${() => {
                        if (closeDrawerOnClick) {
                          closeMobileNav();
                        }
                      }}
                    >
                      ${item.label}
                    </a>
                  </li>
                `,
              )}
            </ul>
          </div>
        `,
      )}
    </nav>
  `;
}

function renderPageContent(route: DocsRoute): TemplateResult {
  const routeHref = getRouteHref(route);
  switch (route.kind) {
    case "intro":
      return route.page === "overview"
        ? renderOverviewPage(routeHref, jumpToHeading)
        : renderGettingStartedPage(routeHref, jumpToHeading);
    case "foundation":
      return renderFoundationPage(route.page, routeHref, jumpToHeading, renderApp);
    case "components-index":
      return renderComponentsIndexPage(renderApp);
    case "component":
      return renderComponentPage(route.slug, route.tab, routeHref, jumpToHeading, renderApp);
    case "examples-index":
      return renderExamplesIndexPage();
    case "example":
      return renderExamplePatternPage(route.slug, routeHref, jumpToHeading, renderApp);
    case "example-preview":
      return renderExampleFullPreview(route.slug, renderApp, !isMobileViewport);
  }
}

function renderPagination(route: DocsRoute): TemplateResult | typeof nothing {
  const { prev, next } = getPrevNext(route);
  if (!prev && !next) {
    return nothing;
  }

  return html`
    <nav class="page-pagination" aria-label="Page navigation">
      ${
        prev
          ? html`
              <a class="pagination-card" href=${prev.href}>
                <span class="pagination-direction">Previous</span>
                <span class="pagination-title">${prev.label}</span>
              </a>
            `
          : html`<div></div>`
      }
      ${
        next
          ? html`
              <a class="pagination-card pagination-card-next" href=${next.href}>
                <span class="pagination-direction">Next</span>
                <span class="pagination-title">${next.label}</span>
              </a>
            `
          : html`<div></div>`
      }
    </nav>
  `;
}

function renderRightToc(routeHref: string): TemplateResult {
  return html`
    <aside class="docs-toc-aside" aria-label="On this page">
      ${
        tocHeadings.length > 0
          ? html`
              <span class="toc-title">On this page</span>
              <ul class="toc-list">
                ${tocHeadings.map(
                  (heading) => html`
                    <li>
                      <a
                        class="toc-link"
                        data-toc-id=${heading.id}
                        href=${routeHref}
                        aria-current=${activeTocId === heading.id ? "true" : nothing}
                        @click=${(event: MouseEvent) => {
                          event.preventDefault();
                          jumpToHeading(heading.id);
                        }}
                      >
                        ${heading.label}
                      </a>
                    </li>
                  `,
                )}
              </ul>
            `
          : nothing
      }
    </aside>
  `;
}

function syncTocFromDom(): void {
  tocObserver?.disconnect();
  tocObserver = null;

  if (currentRoute.kind === "example-preview") {
    tocHeadings = [];
    activeTocId = "";
    return;
  }

  const main = appRoot?.querySelector<HTMLElement>(".docs-main");
  const headings = main
    ? Array.from(main.querySelectorAll<HTMLHeadingElement>("h2[id]")).map((el) => ({
        id: el.id,
        label: el.textContent?.trim() ?? el.id,
      }))
    : [];

  const changed =
    headings.length !== tocHeadings.length ||
    headings.some(
      (item, index) =>
        item.id !== tocHeadings[index]?.id || item.label !== tocHeadings[index]?.label,
    );

  if (changed) {
    tocHeadings = headings;
    activeTocId = headings[0]?.id ?? "";
    renderShellOnly();
  } else if (!activeTocId && headings[0]) {
    activeTocId = headings[0].id;
  }

  if (headings.length === 0 || typeof IntersectionObserver === "undefined") {
    return;
  }

  const visibleIds = new Set<string>();
  const headingIds = headings.map((h) => h.id);

  tocObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleIds.add(entry.target.id);
        } else {
          visibleIds.delete(entry.target.id);
        }
      }
      if (scrollLockTarget !== null) {
        return;
      }
      const nextActive = headingIds.find((id) => visibleIds.has(id));
      if (nextActive) {
        setActiveToc(nextActive);
      }
    },
    {
      rootMargin: "-14% 0px -65% 0px",
      threshold: 0,
    },
  );

  for (const id of headingIds) {
    const el = document.getElementById(id);
    if (el) {
      tocObserver.observe(el);
    }
  }
}

function handleFilterInput(event: CustomEvent<InputEventDetail>): void {
  sidebarFilter = event.detail.value;
  renderShellOnly();
}

function renderShellOnly(): void {
  if (!appRoot) {
    return;
  }

  document.title = getPageTitle(currentRoute);

  if (currentRoute.kind === "example-preview") {
    render(renderExampleFullPreview(currentRoute.slug, renderApp, !isMobileViewport), appRoot);
    return;
  }

  const activePageId = getRoutePageId(currentRoute);
  const routeHref = getRouteHref(currentRoute);
  const filteredGroups = filterNavGroups(sidebarFilter);

  const template: TemplateResult = html`
    <div class="docs-app">
      <header class="site-header">
        <div class="site-header-inner">
          <div class="header-brand-cluster">
            <gz-button
              class="mobile-menu-trigger"
              variant="secondary"
              size="sm"
              @click=${() => {
                document.querySelector<GzDrawer>("#mobile-nav-drawer")?.show();
              }}
            >
              Menu
            </gz-button>
            <a class="brand-link" href="#/">
              <span class="wordmark">Glaze</span>
              <span class="brand-byline">by Cakework</span>
              <span class="version-pill">v0.1.0</span>
            </a>
          </div>

          <div class="header-actions">
            ${renderPrimaryColorPopover(renderApp, !isMobileViewport)}
            <gz-theme-toggle
              ?show-labels=${!isMobileViewport}
              label="Color theme"
            ></gz-theme-toggle>
          </div>
        </div>
      </header>

      <div class="docs-body">
        <div class="docs-layout" data-wide=${currentRoute.kind === "example" ? "true" : nothing}>
          <aside class="docs-sidebar" aria-label="Documentation sidebar">
            <gz-input
              size="sm"
              clearable
              placeholder="Filter pages..."
              .value=${sidebarFilter}
              @gz-input=${handleFilterInput}
            ></gz-input>
            ${renderSidebarNav(activePageId, filteredGroups, false)}
          </aside>

          <main class="docs-main">
            ${renderPageContent(currentRoute)}
            ${renderPagination(currentRoute)}
          </main>

          ${renderRightToc(routeHref)}
        </div>
      </div>

      <gz-drawer id="mobile-nav-drawer" heading="Navigation" placement="left" size="sm">
        <div class="stack">
          <gz-input
            size="sm"
            clearable
            placeholder="Filter pages..."
            .value=${sidebarFilter}
            @gz-input=${handleFilterInput}
          ></gz-input>
          ${renderSidebarNav(activePageId, filteredGroups, true)}
        </div>
      </gz-drawer>
    </div>
  `;

  render(template, appRoot);
}

function renderApp(): void {
  renderShellOnly();
  syncTocFromDom();
  syncSubpageTabs();
}

window.addEventListener("hashchange", () => {
  const nextRoute = parseRoute(window.location.hash);
  const prevHref = getRouteHref(currentRoute);
  const nextHref = getRouteHref(nextRoute);
  currentRoute = nextRoute;
  closeMobileNav();
  clearScrollLock();
  renderApp();
  if (prevHref !== nextHref) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
});

window.addEventListener(
  "scroll",
  () => {
    if (scrollLockTarget === null) {
      return;
    }
    if (scrollSettleTimer !== null) {
      window.clearTimeout(scrollSettleTimer);
    }
    scrollSettleTimer = window.setTimeout(clearScrollLock, 140);
  },
  { passive: true },
);

window.addEventListener("scrollend", () => {
  if (scrollLockTarget !== null) {
    clearScrollLock();
  }
});

const releaseOnManualScroll = (): void => {
  if (scrollLockTarget !== null) {
    clearScrollLock();
  }
};
window.addEventListener("wheel", releaseOnManualScroll, { passive: true });
window.addEventListener("touchstart", releaseOnManualScroll, { passive: true });

if (typeof window.matchMedia === "function") {
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  mobileQuery.addEventListener("change", (event) => {
    isMobileViewport = event.matches;
    renderShellOnly();
  });
}

subscribePrimaryColor(() => {
  renderApp();
});

subscribeSurfaceTint(() => {
  renderApp();
});

renderApp();

document.fonts?.ready.then(() => {
  if (subpageIndicatorReady) {
    syncSubpageTabs(true);
  }
});
