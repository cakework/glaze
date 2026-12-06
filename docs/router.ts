import { COMPONENTS, getComponentDoc } from "./data/components.js";
import { EXAMPLES, type ExampleSlug, getExampleDoc } from "./data/examples.js";

export type IntroPageId = "overview" | "getting-started";
export type FoundationPageId = "color" | "typography" | "spacing" | "motion";
export type ComponentTab = "overview" | "usage" | "accessibility";
export type TopSection = "introduction" | "foundations" | "components" | "examples";

export type DocsRoute =
  | { readonly kind: "intro"; readonly page: IntroPageId }
  | { readonly kind: "foundation"; readonly page: FoundationPageId }
  | { readonly kind: "components-index" }
  | { readonly kind: "component"; readonly slug: string; readonly tab: ComponentTab }
  | { readonly kind: "examples-index" }
  | { readonly kind: "example"; readonly slug: ExampleSlug }
  | { readonly kind: "example-preview"; readonly slug: ExampleSlug };

export interface NavPageItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly group: string;
  readonly keywords?: string;
}

export interface NavGroup {
  readonly id: TopSection;
  readonly title: string;
  readonly items: readonly NavPageItem[];
}

const INTRO_ITEMS: readonly NavPageItem[] = [
  {
    id: "/",
    label: "Overview",
    href: "#/",
    group: "Introduction",
    keywords: "home glaze cakework principles introduction",
  },
  {
    id: "/introduction/getting-started",
    label: "Getting Started",
    href: "#/introduction/getting-started",
    group: "Introduction",
    keywords: "install nix flake pnpm bundle script setup",
  },
];

const FOUNDATION_ITEMS: readonly NavPageItem[] = [
  {
    id: "/foundations/color",
    label: "Color and Themes",
    href: "#/foundations/color",
    group: "Foundations",
    keywords: "palette achromatic ink light dark contrast wcag semantic tokens",
  },
  {
    id: "/foundations/typography",
    label: "Typography",
    href: "#/foundations/typography",
    group: "Foundations",
    keywords: "inter jetbrains mono font scale prose rem",
  },
  {
    id: "/foundations/spacing",
    label: "Spacing and Layout",
    href: "#/foundations/spacing",
    group: "Foundations",
    keywords: "space gap padding radius grid zero margin",
  },
  {
    id: "/foundations/motion",
    label: "Motion and Elevation",
    href: "#/foundations/motion",
    group: "Foundations",
    keywords: "duration easing spring shadow reduced motion",
  },
];

const COMPONENT_INDEX_ITEM: NavPageItem = {
  id: "/components",
  label: "All Components",
  href: "#/components",
  group: "Components",
  keywords: "directory catalog index list",
};

const COMPONENT_ITEMS: readonly NavPageItem[] = COMPONENTS.map((component) => ({
  id: `/components/${component.slug}`,
  label: component.name,
  href: `#/components/${component.slug}`,
  group: "Components",
  keywords: `${component.tag} ${component.category} ${component.slug}`.toLowerCase(),
}));

const EXAMPLES_INDEX_ITEM: NavPageItem = {
  id: "/examples",
  label: "All Examples",
  href: "#/examples",
  group: "Examples",
  keywords: "examples sample pages layouts patterns templates",
};

const EXAMPLE_ITEMS: readonly NavPageItem[] = EXAMPLES.map((example) => ({
  id: `/examples/${example.slug}`,
  label: example.name,
  href: `#/examples/${example.slug}`,
  group: "Examples",
  keywords: `${example.category} ${example.slug} ${example.componentsUsed.join(" ")}`.toLowerCase(),
}));

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "introduction",
    title: "Introduction",
    items: INTRO_ITEMS,
  },
  {
    id: "foundations",
    title: "Foundations",
    items: FOUNDATION_ITEMS,
  },
  {
    id: "examples",
    title: "Examples",
    items: [EXAMPLES_INDEX_ITEM, ...EXAMPLE_ITEMS],
  },
  {
    id: "components",
    title: "Components",
    items: [COMPONENT_INDEX_ITEM, ...COMPONENT_ITEMS],
  },
];

export const ORDERED_PAGES: readonly NavPageItem[] = [
  ...INTRO_ITEMS,
  ...FOUNDATION_ITEMS,
  EXAMPLES_INDEX_ITEM,
  ...EXAMPLE_ITEMS,
  COMPONENT_INDEX_ITEM,
  ...COMPONENT_ITEMS,
];

function normalizeHashPath(hash: string): string {
  const withoutHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const trimmed = withoutHash.trim();
  if (!trimmed || trimmed === "/") {
    return "/";
  }
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeadingSlash.replace(/\/+$/, "") || "/";
}

export function parseRoute(hash: string): DocsRoute {
  const path = normalizeHashPath(hash);

  if (path === "/" || path === "/introduction" || path === "/introduction/overview") {
    return { kind: "intro", page: "overview" };
  }
  if (path === "/introduction/getting-started") {
    return { kind: "intro", page: "getting-started" };
  }
  if (path === "/foundations" || path === "/foundations/color") {
    return { kind: "foundation", page: "color" };
  }
  if (path === "/foundations/typography") {
    return { kind: "foundation", page: "typography" };
  }
  if (path === "/foundations/spacing") {
    return { kind: "foundation", page: "spacing" };
  }
  if (path === "/foundations/motion") {
    return { kind: "foundation", page: "motion" };
  }
  if (path === "/components") {
    return { kind: "components-index" };
  }
  if (path === "/examples") {
    return { kind: "examples-index" };
  }

  const segments = path.slice(1).split("/");
  if (segments[0] === "components" && segments.length >= 2) {
    const slug = segments[1];
    if (!getComponentDoc(slug)) {
      return { kind: "components-index" };
    }
    const sub = segments[2];
    if (sub === "usage") {
      return { kind: "component", slug, tab: "usage" };
    }
    if (sub === "accessibility") {
      return { kind: "component", slug, tab: "accessibility" };
    }
    return { kind: "component", slug, tab: "overview" };
  }

  if (segments[0] === "examples" && segments.length >= 2) {
    const example = getExampleDoc(segments[1]);
    if (!example) {
      return { kind: "examples-index" };
    }
    if (segments[2] === "preview") {
      return { kind: "example-preview", slug: example.slug };
    }
    return { kind: "example", slug: example.slug };
  }

  return { kind: "intro", page: "overview" };
}

export function getRouteHref(route: DocsRoute): string {
  switch (route.kind) {
    case "intro":
      return route.page === "overview" ? "#/" : "#/introduction/getting-started";
    case "foundation":
      return `#/foundations/${route.page}`;
    case "components-index":
      return "#/components";
    case "component":
      return route.tab === "overview"
        ? `#/components/${route.slug}`
        : `#/components/${route.slug}/${route.tab}`;
    case "examples-index":
      return "#/examples";
    case "example":
      return `#/examples/${route.slug}`;
    case "example-preview":
      return `#/examples/${route.slug}/preview`;
  }
}

export function getRoutePageId(route: DocsRoute): string {
  switch (route.kind) {
    case "intro":
      return route.page === "overview" ? "/" : "/introduction/getting-started";
    case "foundation":
      return `/foundations/${route.page}`;
    case "components-index":
      return "/components";
    case "component":
      return `/components/${route.slug}`;
    case "examples-index":
      return "/examples";
    case "example":
    case "example-preview":
      return `/examples/${route.slug}`;
  }
}

export function getTopSection(route: DocsRoute): TopSection {
  switch (route.kind) {
    case "intro":
      return "introduction";
    case "foundation":
      return "foundations";
    case "components-index":
    case "component":
      return "components";
    case "examples-index":
    case "example":
    case "example-preview":
      return "examples";
  }
}

export function getPageTitle(route: DocsRoute): string {
  switch (route.kind) {
    case "intro":
      return route.page === "overview"
        ? "Glaze — Cakework Design System"
        : "Getting Started — Glaze";
    case "foundation": {
      const labels: Record<FoundationPageId, string> = {
        color: "Color and Themes",
        typography: "Typography",
        spacing: "Spacing and Layout",
        motion: "Motion and Elevation",
      };
      return `${labels[route.page]} — Glaze`;
    }
    case "components-index":
      return "Components — Glaze";
    case "component": {
      const doc = getComponentDoc(route.slug);
      const name = doc?.name ?? route.slug;
      const tabLabel =
        route.tab === "overview" ? "Overview" : route.tab === "usage" ? "Usage" : "Accessibility";
      return `${name} (${tabLabel}) — Glaze`;
    }
    case "examples-index":
      return "Examples — Glaze";
    case "example": {
      const example = getExampleDoc(route.slug);
      return `${example?.name ?? route.slug} — Examples — Glaze`;
    }
    case "example-preview": {
      const example = getExampleDoc(route.slug);
      return `${example?.name ?? route.slug} (Preview) — Glaze`;
    }
  }
}

export function getPrevNext(route: DocsRoute): {
  readonly prev?: NavPageItem;
  readonly next?: NavPageItem;
} {
  const pageId = getRoutePageId(route);
  const index = ORDERED_PAGES.findIndex((item) => item.id === pageId);
  if (index === -1) {
    return {};
  }
  return {
    prev: index > 0 ? ORDERED_PAGES[index - 1] : undefined,
    next: index < ORDERED_PAGES.length - 1 ? ORDERED_PAGES[index + 1] : undefined,
  };
}
