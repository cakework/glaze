import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/avatar/gz-avatar.js";
import type { GzAvatar } from "../src/components/avatar/gz-avatar.js";
import "../src/components/code-block/gz-code-block.js";
import type { GzCodeBlock } from "../src/components/code-block/gz-code-block.js";
import "../src/components/divider/gz-divider.js";
import type { GzDivider } from "../src/components/divider/gz-divider.js";
import "../src/components/empty-state/gz-empty-state.js";
import type { GzEmptyState } from "../src/components/empty-state/gz-empty-state.js";
import "../src/components/pagination/gz-pagination.js";
import type {
  GzPagination,
  PaginationChangeDetail,
} from "../src/components/pagination/gz-pagination.js";
import "../src/components/progress/gz-progress.js";
import type { GzProgress } from "../src/components/progress/gz-progress.js";
import "../src/components/skeleton/gz-skeleton.js";
import type { GzSkeleton } from "../src/components/skeleton/gz-skeleton.js";

function combinedStyles(tagName: string): string {
  const Ctor = customElements.get(tagName) as unknown as {
    styles?: Array<{ cssText: string }>;
  };
  return (Ctor?.styles ?? []).map((sheet) => sheet.cssText).join("\n");
}

describe("gz-avatar", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("reflects size and shape defaults and computes initials from initials, multi-word name, single-word name, and fallback", async () => {
    const el = document.createElement("gz-avatar") as GzAvatar;
    document.body.append(el);
    await el.updateComplete;

    expect(el.size).toBe("md");
    expect(el.shape).toBe("circle");
    expect(el.getAttribute("size")).toBe("md");
    expect(el.getAttribute("shape")).toBe("circle");

    const getInitials = () =>
      el.shadowRoot?.querySelector('[part="initials"]')?.textContent?.trim();
    const getAvatar = () => el.shadowRoot?.querySelector('[part="avatar"]');

    expect(getInitials()).toBe("?");
    expect(getAvatar()?.getAttribute("role")).toBe("img");
    expect(getAvatar()?.getAttribute("aria-label")).toBe("?");

    el.name = "Ada Lovelace";
    await el.updateComplete;
    expect(getInitials()).toBe("AL");
    expect(getAvatar()?.getAttribute("aria-label")).toBe("Ada Lovelace");

    el.name = "Grace Brewster Murray Hopper";
    await el.updateComplete;
    expect(getInitials()).toBe("GH");

    el.name = "Cher";
    await el.updateComplete;
    expect(getInitials()).toBe("CH");

    el.initials = "xyz";
    el.alt = "Custom avatar label";
    await el.updateComplete;
    expect(getInitials()).toBe("XY");
    expect(getAvatar()?.getAttribute("aria-label")).toBe("Custom avatar label");

    for (const size of ["sm", "md", "lg"] as const) {
      el.size = size;
      await el.updateComplete;
      expect(el.getAttribute("size")).toBe(size);
    }

    for (const shape of ["circle", "rounded"] as const) {
      el.shape = shape;
      await el.updateComplete;
      expect(el.getAttribute("shape")).toBe(shape);
    }
  });

  it("renders an image when src is provided, falls back to initials on error, and retries when src changes", async () => {
    const el = document.createElement("gz-avatar") as GzAvatar;
    el.src = "https://example.com/avatar.png";
    el.name = "Linus Torvalds";
    document.body.append(el);
    await el.updateComplete;

    const img = el.shadowRoot?.querySelector<HTMLImageElement>('[part="image"]');
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("https://example.com/avatar.png");
    expect(img?.getAttribute("alt")).toBe("Linus Torvalds");
    expect(el.shadowRoot?.querySelector('[part="initials"]')).toBeNull();

    img?.dispatchEvent(new Event("error"));
    await el.updateComplete;

    expect(el.shadowRoot?.querySelector('[part="image"]')).toBeNull();
    expect(el.shadowRoot?.querySelector('[part="initials"]')?.textContent?.trim()).toBe("LT");
    expect(el.shadowRoot?.querySelector('[part="avatar"]')?.getAttribute("role")).toBe("img");
    expect(el.shadowRoot?.querySelector('[part="avatar"]')?.getAttribute("aria-label")).toBe(
      "Linus Torvalds",
    );

    el.src = "https://example.com/avatar-v2.png";
    await el.updateComplete;
    const retryImg = el.shadowRoot?.querySelector<HTMLImageElement>('[part="image"]');
    expect(retryImg).not.toBeNull();
    expect(retryImg?.getAttribute("src")).toBe("https://example.com/avatar-v2.png");
  });
});

describe("gz-divider", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a single horizontal separator when empty and flanking hairlines when labeled", async () => {
    const el = document.createElement("gz-divider") as GzDivider;
    document.body.append(el);
    await el.updateComplete;

    expect(el.orientation).toBe("horizontal");
    expect(el.getAttribute("orientation")).toBe("horizontal");

    const sep = el.shadowRoot?.querySelector('[role="separator"]');
    expect(sep).not.toBeNull();
    expect(sep?.getAttribute("aria-orientation")).toBe("horizontal");
    expect(el.shadowRoot?.querySelectorAll('[part="line"]')).toHaveLength(1);
    expect(el.shadowRoot?.querySelector<HTMLElement>('[part="label"]')?.hidden).toBe(true);

    el.textContent = "Or continue with";
    el.shadowRoot?.querySelector("slot")?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(el.shadowRoot?.querySelectorAll('[part="line"]')).toHaveLength(2);
    expect(el.shadowRoot?.querySelector<HTMLElement>('[part="label"]')?.hidden).toBe(false);

    el.textContent = "   ";
    el.shadowRoot?.querySelector("slot")?.dispatchEvent(new Event("slotchange"));
    await el.updateComplete;

    expect(el.shadowRoot?.querySelectorAll('[part="line"]')).toHaveLength(1);
    expect(el.shadowRoot?.querySelector<HTMLElement>('[part="label"]')?.hidden).toBe(true);
  });

  it("detects initial slotted label and supports vertical orientation", async () => {
    const labeled = document.createElement("gz-divider") as GzDivider;
    labeled.textContent = "Section";
    document.body.append(labeled);
    await labeled.updateComplete;

    expect(labeled.shadowRoot?.querySelectorAll('[part="line"]')).toHaveLength(2);
    expect(labeled.shadowRoot?.querySelector<HTMLElement>('[part="label"]')?.hidden).toBe(false);

    labeled.orientation = "vertical";
    await labeled.updateComplete;

    expect(labeled.getAttribute("orientation")).toBe("vertical");
    const sep = labeled.shadowRoot?.querySelector('[role="separator"]');
    expect(sep?.getAttribute("aria-orientation")).toBe("vertical");
    expect(sep?.getAttribute("part")).toBe("line");
  });
});

describe("gz-progress", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("clamps value and max safely, sets progressbar ARIA attributes, and renders optional header", async () => {
    const el = document.createElement("gz-progress") as GzProgress;
    el.value = 42;
    el.max = 100;
    el.label = "Upload";
    el.showValue = true;
    document.body.append(el);
    await el.updateComplete;

    expect(el.size).toBe("md");
    expect(el.variant).toBe("default");
    expect(el.getAttribute("size")).toBe("md");
    expect(el.getAttribute("variant")).toBe("default");

    const track = el.shadowRoot?.querySelector('[part="track"]');
    const fill = el.shadowRoot?.querySelector<HTMLElement>('[part="fill"]');
    expect(track?.getAttribute("role")).toBe("progressbar");
    expect(track?.getAttribute("aria-label")).toBe("Upload");
    expect(track?.getAttribute("aria-valuemin")).toBe("0");
    expect(track?.getAttribute("aria-valuemax")).toBe("100");
    expect(track?.getAttribute("aria-valuenow")).toBe("42");
    expect(fill?.style.width).toBe("42%");
    expect(el.shadowRoot?.querySelector('[part="label"]')?.textContent?.trim()).toBe("Upload");
    expect(el.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim()).toBe("42%");

    // Clamping above max
    el.value = 180;
    await el.updateComplete;
    expect(track?.getAttribute("aria-valuenow")).toBe("100");
    expect(fill?.style.width).toBe("100%");
    expect(el.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim()).toBe("100%");

    // Clamping below zero
    el.value = -25;
    await el.updateComplete;
    expect(track?.getAttribute("aria-valuenow")).toBe("0");
    expect(fill?.style.width).toBe("0%");

    // max <= 0 treated as 100
    el.max = 0;
    el.value = 60;
    await el.updateComplete;
    expect(track?.getAttribute("aria-valuemax")).toBe("100");
    expect(track?.getAttribute("aria-valuenow")).toBe("60");
    expect(fill?.style.width).toBe("60%");
  });

  it("omits aria-valuenow in indeterminate mode and reflects size and variant", async () => {
    const el = document.createElement("gz-progress") as GzProgress;
    el.setAttribute("show-value", "");
    el.value = 50;
    document.body.append(el);
    await el.updateComplete;

    expect(el.showValue).toBe(true);
    expect(el.shadowRoot?.querySelector('[part="header"]')).not.toBeNull();

    el.indeterminate = true;
    el.size = "sm";
    el.variant = "danger";
    await el.updateComplete;

    expect(el.hasAttribute("indeterminate")).toBe(true);
    expect(el.getAttribute("size")).toBe("sm");
    expect(el.getAttribute("variant")).toBe("danger");

    const track = el.shadowRoot?.querySelector('[part="track"]');
    expect(track?.hasAttribute("aria-valuenow")).toBe(false);
    expect(el.shadowRoot?.querySelector('[part="value"]')).toBeNull();
    expect(el.shadowRoot?.querySelector('[part="header"]')).toBeNull();
  });
});

describe("gz-skeleton", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("sets aria-hidden='true' and renders multi-line text stacks with a 72% final line", async () => {
    const el = document.createElement("gz-skeleton") as GzSkeleton;
    el.lines = 3;
    document.body.append(el);
    await el.updateComplete;

    expect(el.variant).toBe("text");
    expect(el.getAttribute("variant")).toBe("text");
    expect(el.getAttribute("aria-hidden")).toBe("true");

    const group = el.shadowRoot?.querySelector('[part="group"]');
    expect(group?.getAttribute("aria-hidden")).toBe("true");

    const bones = el.shadowRoot?.querySelectorAll('[part="bone"]');
    expect(bones).toHaveLength(3);
    expect(bones?.[0]?.classList.contains("last")).toBe(false);
    expect(bones?.[1]?.classList.contains("last")).toBe(false);
    expect(bones?.[2]?.classList.contains("last")).toBe(true);
  });

  it("renders single bone for circle and block variants and applies custom dimensions", async () => {
    const el = document.createElement("gz-skeleton") as GzSkeleton;
    el.variant = "circle";
    el.width = "48px";
    el.lines = 4;
    document.body.append(el);
    await el.updateComplete;

    expect(el.getAttribute("variant")).toBe("circle");
    const bones = el.shadowRoot?.querySelectorAll<HTMLElement>('[part="bone"]');
    expect(bones).toHaveLength(1);
    expect(bones?.[0]?.style.width).toBe("48px");
    expect(bones?.[0]?.style.height).toBe("48px");

    el.variant = "block";
    el.width = "240px";
    el.height = "120px";
    await el.updateComplete;

    const blockBone = el.shadowRoot?.querySelector<HTMLElement>('[part="bone"]');
    expect(blockBone?.style.width).toBe("240px");
    expect(blockBone?.style.height).toBe("120px");

    const skeletonCss = combinedStyles("gz-skeleton");
    expect(skeletonCss).toContain("translateX(-100%)");
    expect(skeletonCss).not.toContain("background-position");
  });
});

describe("gz-empty-state", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("hides empty icon, description, and actions slots and reveals them dynamically without Lit warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const el = document.createElement("gz-empty-state") as GzEmptyState;
    el.heading = "No deployments yet";
    document.body.append(el);
    await el.updateComplete;

    const icon = el.shadowRoot?.querySelector<HTMLElement>('[part="icon"]');
    const heading = el.shadowRoot?.querySelector<HTMLElement>('[part="heading"]');
    const description = el.shadowRoot?.querySelector<HTMLElement>('[part="description"]');
    const actions = el.shadowRoot?.querySelector<HTMLElement>('[part="actions"]');

    expect(heading?.textContent?.trim()).toBe("No deployments yet");
    expect(icon?.hidden).toBe(true);
    expect(description?.hidden).toBe(true);
    expect(actions?.hidden).toBe(true);

    el.description = "Connect a repository to trigger your first build.";
    await el.updateComplete;
    expect(description?.hidden).toBe(false);

    const iconContent = document.createElement("span");
    iconContent.slot = "icon";
    iconContent.textContent = "!";
    el.append(iconContent);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="icon"]')
      ?.dispatchEvent(new Event("slotchange"));

    const actionBtn = document.createElement("button");
    actionBtn.slot = "actions";
    actionBtn.textContent = "Connect repo";
    el.append(actionBtn);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="actions"]')
      ?.dispatchEvent(new Event("slotchange"));

    await el.updateComplete;
    expect(icon?.hidden).toBe(false);
    expect(actions?.hidden).toBe(false);

    el.compact = true;
    await el.updateComplete;
    expect(el.hasAttribute("compact")).toBe(true);

    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("shows description wrapper when default slot content is provided without description prop", async () => {
    const el = document.createElement("gz-empty-state") as GzEmptyState;
    el.heading = "Nothing here";
    const paragraph = document.createElement("p");
    paragraph.textContent = "Rich slotted description.";
    el.append(paragraph);
    document.body.append(el);
    await el.updateComplete;

    const description = el.shadowRoot?.querySelector<HTMLElement>('[part="description"]');
    expect(description?.hidden).toBe(false);
  });
});

describe("gz-pagination", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  function readVisibleTokens(el: GzPagination): Array<number | "ellipsis"> {
    const nav = el.shadowRoot?.querySelector('[part="nav"]');
    if (!nav) {
      return [];
    }
    const tokens: Array<number | "ellipsis"> = [];
    for (const child of Array.from(nav.children)) {
      const part = child.getAttribute("part");
      if (part === "page") {
        tokens.push(Number(child.textContent?.trim()));
      } else if (part === "ellipsis") {
        tokens.push("ellipsis");
      }
    }
    return tokens;
  }

  it("computes smart page ranges with ellipsis based on page, totalPages, and siblingCount", async () => {
    const el = document.createElement("gz-pagination") as GzPagination;
    el.totalPages = 10;
    el.page = 1;
    document.body.append(el);
    await el.updateComplete;

    expect(readVisibleTokens(el)).toEqual([1, 2, "ellipsis", 10]);

    el.page = 4;
    await el.updateComplete;
    expect(readVisibleTokens(el)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);

    el.page = 5;
    await el.updateComplete;
    expect(readVisibleTokens(el)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);

    el.page = 10;
    await el.updateComplete;
    expect(readVisibleTokens(el)).toEqual([1, "ellipsis", 9, 10]);

    el.siblingCount = 2;
    el.page = 6;
    el.totalPages = 12;
    await el.updateComplete;
    expect(readVisibleTokens(el)).toEqual([1, "ellipsis", 4, 5, 6, 7, 8, "ellipsis", 12]);
  });

  it("handles prev/next clamping, active aria-current, gz-change emission, and compact mode", async () => {
    const el = document.createElement("gz-pagination") as GzPagination;
    el.setAttribute("total-pages", "5");
    el.page = 1;
    el.label = "Results pages";
    document.body.append(el);
    await el.updateComplete;

    const nav = el.shadowRoot?.querySelector('[part="nav"]');
    expect(nav?.getAttribute("aria-label")).toBe("Results pages");

    const prev = () => el.shadowRoot?.querySelector<HTMLButtonElement>('[part="prev"]');
    const next = () => el.shadowRoot?.querySelector<HTMLButtonElement>('[part="next"]');

    expect(prev()?.disabled).toBe(true);
    expect(next()?.disabled).toBe(false);

    const changes: PaginationChangeDetail[] = [];
    document.body.addEventListener("gz-change", (event) => {
      const custom = event as CustomEvent<PaginationChangeDetail>;
      expect(custom.bubbles).toBe(true);
      expect(custom.composed).toBe(true);
      changes.push(custom.detail);
    });

    // Clicking next moves to page 2
    next()?.click();
    await el.updateComplete;
    expect(el.page).toBe(2);
    expect(prev()?.disabled).toBe(false);
    expect(changes).toEqual([{ page: 2 }]);

    const activeBtn = el.shadowRoot?.querySelector('[aria-current="page"]');
    expect(activeBtn?.textContent?.trim()).toBe("2");

    // Clicking already-active page does not emit again
    (activeBtn as HTMLButtonElement | null)?.click();
    await el.updateComplete;
    expect(changes).toHaveLength(1);

    // Clicking page 5 disables next
    const pageButtons = Array.from(
      el.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part="page"]') ?? [],
    );
    const page5 = pageButtons.find((btn) => btn.textContent?.trim() === "5");
    page5?.click();
    await el.updateComplete;

    expect(el.page).toBe(5);
    expect(next()?.disabled).toBe(true);
    expect(changes.at(-1)).toEqual({ page: 5 });

    // Compact mode shows "Page X of Y" summary instead of page buttons
    el.compact = true;
    await el.updateComplete;
    expect(el.hasAttribute("compact")).toBe(true);
    expect(el.shadowRoot?.querySelectorAll('[part="page"]')).toHaveLength(0);
    expect(el.shadowRoot?.querySelector('[part="summary"]')?.textContent?.trim()).toBe(
      "Page 5 of 5",
    );

    prev()?.click();
    await el.updateComplete;
    expect(el.page).toBe(4);
    expect(el.shadowRoot?.querySelector('[part="summary"]')?.textContent?.trim()).toBe(
      "Page 4 of 5",
    );
    expect(changes.at(-1)).toEqual({ page: 4 });
  });

  it("gates tactile active press scale behind prefers-reduced-motion: no-preference", () => {
    const cssText = combinedStyles("gz-pagination");
    expect(cssText).toContain("prefers-reduced-motion: no-preference");
    expect(cssText).toContain("transform: scale(0.97)");
  });
});

describe("gz-code-block", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("places copy button in its own header row and supports line numbers with custom start-line", async () => {
    const el = document.createElement("gz-code-block") as GzCodeBlock;
    el.code = "nix flake check";
    el.prompt = "$";
    document.body.append(el);
    await el.updateComplete;

    const header = el.shadowRoot?.querySelector('[part="header"]');
    expect(header).not.toBeNull();
    expect(header?.querySelector('[part="copy"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="body"] [part="copy"]')).toBeNull();
    expect(el.shadowRoot?.querySelector('[part="prompt"]')?.textContent).toBe("$");
    expect(el.shadowRoot?.querySelector('[part="code"]')?.textContent).toBe("nix flake check");

    el.code = 'import { initTheme } from "@cakeworkco/glaze";\ninitTheme();';
    el.lineNumbers = true;
    el.startLine = 42;
    await el.updateComplete;

    expect(el.shadowRoot?.querySelector('[part="body"]')?.getAttribute("data-multiline")).toBe(
      "true",
    );
    expect(el.shadowRoot?.querySelector('[part="prompt"]')).toBeNull();
    const nums = el.shadowRoot?.querySelectorAll('[part="line-numbers"] span');
    expect(nums).toHaveLength(2);
    expect(nums?.[0]?.textContent).toBe("42");
    expect(nums?.[1]?.textContent).toBe("43");
  });

  it("renders title label and language in header, dedents slotted text, and hides header when empty and non-copyable", async () => {
    const el = document.createElement("gz-code-block") as GzCodeBlock;
    el.label = "flake.nix";
    el.language = "nix";
    el.textContent = '\n  {\n    inputs.nixpkgs.url = "github:NixOS/nixpkgs";\n  }\n';
    document.body.append(el);
    await el.updateComplete;

    const header = el.shadowRoot?.querySelector('[part="header"]');
    expect(header).not.toBeNull();
    expect(header?.querySelector('[part="label"]')?.textContent).toBe("flake.nix");
    expect(header?.querySelector('[part="language"]')?.textContent).toBe("nix");
    expect(header?.querySelector('[part="copy"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="code"]')?.textContent).toBe(
      '{\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs";\n}',
    );

    el.label = "";
    el.language = "";
    el.copyable = false;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('[part="header"]')).toBeNull();
  });
});

describe("surfaces-extra global CSS invariants", () => {
  const tags = [
    "gz-avatar",
    "gz-code-block",
    "gz-divider",
    "gz-progress",
    "gz-skeleton",
    "gz-empty-state",
    "gz-pagination",
  ] as const;

  it("contains zero margin CSS declarations across all 7 new components", () => {
    for (const tag of tags) {
      const cssText = combinedStyles(tag);
      expect(cssText, `${tag} must not declare margin`).not.toMatch(/\bmargin(?:-[a-z-]+)?\s*:/i);
      expect(cssText, `${tag} must include reduced-motion support`).toContain(
        "prefers-reduced-motion",
      );
    }
  });
});
