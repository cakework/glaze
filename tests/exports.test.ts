import { describe, expect, it } from "vitest";

interface NodeFs {
  readFileSync(path: string, encoding: "utf8"): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

const fsSpecifier = "node:fs";
const pathSpecifier = "node:path";
const { readFileSync } = (await import(/* @vite-ignore */ fsSpecifier)) as NodeFs;
const { resolve } = (await import(/* @vite-ignore */ pathSpecifier)) as NodePath;

const testDir = (import.meta as { dirname?: string }).dirname ?? "tests";

const ALL_CUSTOM_ELEMENT_TAGS = [
  "gz-theme-toggle",
  "gz-button",
  "gz-copy-button",
  "gz-segmented",
  "gz-segmented-item",
  "gz-input",
  "gz-textarea",
  "gz-select",
  "gz-checkbox",
  "gz-switch",
  "gz-radio-group",
  "gz-radio",
  "gz-card",
  "gz-code-block",
  "gz-badge",
  "gz-banner",
  "gz-tabs",
  "gz-tab",
  "gz-tab-panel",
  "gz-table",
  "gz-accordion",
  "gz-accordion-item",
  "gz-avatar",
  "gz-breadcrumb",
  "gz-breadcrumb-item",
  "gz-divider",
  "gz-progress",
  "gz-skeleton",
  "gz-empty-state",
  "gz-pagination",
  "gz-dialog",
  "gz-drawer",
  "gz-menu",
  "gz-menu-item",
  "gz-menu-divider",
  "gz-popover",
  "gz-tooltip",
  "gz-toast",
  "gz-toaster",
] as const;

describe("package entrypoints (src/index.ts & src/bundle.ts)", () => {
  it("imports src/index.ts and src/bundle.ts in the same runtime without duplicate registration errors", async () => {
    const indexModule = await import("../src/index.js");
    const bundleModule = await import("../src/bundle.js");

    expect(indexModule.GzButton).toBe(bundleModule.GzButton);
    expect(indexModule.toast).toBe(bundleModule.toast);
    expect(indexModule.setTheme).toBe(bundleModule.setTheme);
    expect(indexModule.getTheme).toBe(bundleModule.getTheme);
    expect(indexModule.getResolvedTheme).toBe(bundleModule.getResolvedTheme);
    expect(indexModule.initTheme).toBe(bundleModule.initTheme);
    expect(indexModule.subscribeTheme).toBe(bundleModule.subscribeTheme);
    expect(indexModule.THEME_STORAGE_KEY).toBe("gz-theme");
    expect(indexModule.PRIMARY_COLOR_STORAGE_KEY).toBe("gz-primary-color");
    expect(indexModule.resolvePrimaryPalette).toBe(bundleModule.resolvePrimaryPalette);
    expect(indexModule.getPrimaryColor).toBe(bundleModule.getPrimaryColor);
    expect(indexModule.setPrimaryColor).toBe(bundleModule.setPrimaryColor);
    expect(indexModule.resetPrimaryColor).toBe(bundleModule.resetPrimaryColor);
    expect(indexModule.subscribePrimaryColor).toBe(bundleModule.subscribePrimaryColor);
    expect(indexModule.SURFACE_TINT_STORAGE_KEY).toBe("gz-surface-tint");
    expect(indexModule.resolveSurfaceTint).toBe(bundleModule.resolveSurfaceTint);
    expect(indexModule.getSurfaceTint).toBe(bundleModule.getSurfaceTint);
    expect(indexModule.setSurfaceTint).toBe(bundleModule.setSurfaceTint);
    expect(indexModule.resetSurfaceTint).toBe(bundleModule.resetSurfaceTint);
    expect(indexModule.subscribeSurfaceTint).toBe(bundleModule.subscribeSurfaceTint);
  });

  it("registers all 39 custom element tags in customElements", async () => {
    await import("../src/index.js");

    for (const tag of ALL_CUSTOM_ELEMENT_TAGS) {
      expect(customElements.get(tag), `custom element ${tag}`).toBeDefined();
    }
  });

  it("attaches window.Glaze global helper API from src/bundle.ts", async () => {
    await import("../src/bundle.js");

    expect(window.Glaze).toBeDefined();
    expect(typeof window.Glaze?.setTheme).toBe("function");
    expect(typeof window.Glaze?.getTheme).toBe("function");
    expect(typeof window.Glaze?.getResolvedTheme).toBe("function");
    expect(typeof window.Glaze?.initTheme).toBe("function");
    expect(typeof window.Glaze?.subscribeTheme).toBe("function");
    expect(typeof window.Glaze?.resolvePrimaryPalette).toBe("function");
    expect(typeof window.Glaze?.getPrimaryColor).toBe("function");
    expect(typeof window.Glaze?.setPrimaryColor).toBe("function");
    expect(typeof window.Glaze?.resetPrimaryColor).toBe("function");
    expect(typeof window.Glaze?.subscribePrimaryColor).toBe("function");
    expect(typeof window.Glaze?.resolveSurfaceTint).toBe("function");
    expect(typeof window.Glaze?.getSurfaceTint).toBe("function");
    expect(typeof window.Glaze?.setSurfaceTint).toBe("function");
    expect(typeof window.Glaze?.resetSurfaceTint).toBe("function");
    expect(typeof window.Glaze?.subscribeSurfaceTint).toBe("function");
    expect(typeof window.Glaze?.toast.show).toBe("function");
    expect(typeof window.Glaze?.toast.dismiss).toBe("function");
    expect(typeof window.Glaze?.toast.clear).toBe("function");
  });

  it("src/bundle.ts imports tokens.css and fonts.css and excludes base.css", () => {
    const bundleSource = readFileSync(resolve(testDir, "../src/bundle.ts"), "utf8");

    expect(bundleSource).toMatch(/import\s+["']\.\/styles\/tokens\.css["']/);
    expect(bundleSource).toMatch(/import\s+["']\.\/styles\/fonts\.css["']/);
    expect(bundleSource).not.toMatch(/base\.css/);
  });
});
