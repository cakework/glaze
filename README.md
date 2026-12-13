# Glaze

`@cakeworkco/glaze` is Cakework's Lit web component library and CSS token package.

Glaze is maintained for Cakework applications. APIs and tokens can change before version 1.0.

## What this package provides

- Light and Dark `--gz-` CSS custom properties (monochrome neutral palette by default, semantic status colors, optional `--gz-primary` overrides).
- Self-hosted Geist Variable and Geist Mono Variable fonts with zero external requests.
- 30 Lit component families registering 39 `gz-*` custom elements:
  - Actions and theme: `gz-button`, `gz-copy-button`, `gz-segmented` (`gz-segmented-item`), `gz-theme-toggle`.
  - Forms: `gz-input`, `gz-textarea`, `gz-select`, `gz-checkbox`, `gz-switch`, `gz-radio-group` (`gz-radio`).
  - Navigation: `gz-breadcrumb` (`gz-breadcrumb-item`), `gz-pagination`.
  - Surfaces and data: `gz-card`, `gz-code-block`, `gz-badge`, `gz-banner`, `gz-tabs` (`gz-tab`, `gz-tab-panel`), `gz-table`, `gz-accordion` (`gz-accordion-item`), `gz-avatar`, `gz-divider`.
  - Overlays and feedback: `gz-dialog`, `gz-drawer`, `gz-menu` (`gz-menu-item`, `gz-menu-divider`), `gz-popover`, `gz-tooltip`, `gz-toast` (`gz-toaster`, `toast`), `gz-progress`, `gz-skeleton`, `gz-empty-state`.

## Install from npm

```sh
pnpm add @cakeworkco/glaze
```

## Nix flake input

```nix
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    glaze.url = "github:cakework/glaze";
  };
}
```

Exports four packages for `aarch64-darwin`, `x86_64-darwin`, `x86_64-linux`, and `aarch64-linux`:

- `packages.<system>.default`: unpacked npm package (`package.json`, `README.md`, `LICENSE`, `dist/`, `bundle/`, `custom-elements.json`).
- `packages.<system>.assets`: static bundle directory (`glaze.js`, `glaze.css`, `base.css`, `fonts/`) for server-rendered apps.
- `packages.<system>.tarball`: offline `.tgz` archive at `$out/cakeworkco-glaze-<version>.tgz`.
- `packages.<system>.catalog`: static catalog site (`index.html`, `assets/`).

## Bundled JavaScript and TypeScript apps

Import `tokens.css` and `fonts.css` once at startup. `base.css` is optional (`box-sizing`, page defaults, headings, links, `code`, `<kbd>`, `.gz-prose`).

```ts
import "@cakeworkco/glaze/tokens.css";
import "@cakeworkco/glaze/fonts.css";
import "@cakeworkco/glaze/base.css";
import { initTheme, toast } from "@cakeworkco/glaze";

initTheme();
```

Import individual modules for smaller bundles. Each file registers its own custom element:

```ts
import "@cakeworkco/glaze/tokens.css";
import "@cakeworkco/glaze/fonts.css";
import "@cakeworkco/glaze/components/button/gz-button";
import "@cakeworkco/glaze/components/dialog/gz-dialog";
```

Put this inline script in `<head>` before stylesheets to apply saved `gz-theme` to `data-theme` and `<meta name="color-scheme">` before first paint:

```html
<script>
  (() => {
    try {
      const mode = localStorage.getItem("gz-theme");
      if (mode === "light" || mode === "dark") {
        document.documentElement.dataset.theme = mode;
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) {
          meta.setAttribute("content", mode);
        }
      }
    } catch {}
  })();
</script>
```

## Server-rendered tools without a bundler

Copy `bundle/glaze.js`, `bundle/glaze.css`, and `bundle/fonts/` together into your static asset directory. Keep `fonts/` beside `glaze.css` so font URLs resolve offline.

```html
<link rel="stylesheet" href="/static/glaze/glaze.css" />
<script type="module" src="/static/glaze/glaze.js"></script>
```

`glaze.css` includes `tokens.css` and `fonts.css`, and omits `base.css` so existing page styles stay untouched. `glaze.js` registers all 39 custom elements and attaches `window.Glaze`:

```html
<script type="module">
  window.Glaze.initTheme();
  window.Glaze.toast.show({
    title: "Saved",
    description: "The configuration updated.",
    variant: "success",
  });
</script>
```

`window.Glaze` exports 16 members:

- Theme: `initTheme`, `setTheme`, `getTheme`, `getResolvedTheme`, `subscribeTheme`
- Primary color: `resolvePrimaryPalette`, `getPrimaryColor`, `setPrimaryColor`, `resetPrimaryColor`, `subscribePrimaryColor`
- Surface tint: `resolveSurfaceTint`, `getSurfaceTint`, `setSurfaceTint`, `resetSurfaceTint`, `subscribeSurfaceTint`
- Notifications: `toast`

## Theming

Primary accents use monochrome solid fills in Light and Dark themes by default. Override `--gz-primary` in CSS, or call `setPrimaryColor("#2563eb")` in JavaScript to derive Light and Dark shades automatically. Pass `{ light, dark }` to set both shades directly. Both calls persist in `localStorage` and restore on `initTheme()`. Call `resetPrimaryColor()` to return to monochrome.

Set `--gz-surface-tint` in CSS or call `setSurfaceTint({ color: "#3b82f6", strength: "subtle" })` in JavaScript to tint neutral surfaces, and call `resetSurfaceTint()` to clear it. Local accent surfaces read `--gz-accent-bg`, `--gz-accent-border`, and `--gz-accent-text`.

Set `data-corners="sharp"` or `data-corners="soft"` on `<html>` or any container to adjust border radii without JavaScript. Override `--gz-font-display` and `--gz-heading-weight` in CSS to customize display headings without changing UI controls or body prose.

## Develop, build, and test locally

Requires Nix with flake support.

```sh
nix develop
pnpm install
pnpm dev
```

Offline Nix builds and checks from the repository root:

```sh
nix build .#default
nix build .#assets
nix build .#tarball
nix build .#catalog
nix flake check
```

`nix flake check` runs three offline derivations:

- `format`: `biome check .` against source, test, catalog, and configuration files.
- `typecheck`: `pnpm typecheck` with TypeScript.
- `test`: unit test suite with `pnpm test`.

### Real-browser smoke test

Requires Playwright and a Chromium binary. Build the catalog, then run `tests/browser/smoke.mjs`:

```sh
pnpm build:catalog
node tests/browser/smoke.mjs
```

The script serves `dist-catalog/` on localhost in headless Chromium and runs six assertions:

- `<gz-theme-toggle>` switches Light to Dark and back while `document.body` keeps WCAG AA contrast (`>= 4.5:1`) in both themes.
- `<gz-dialog>` opens and closes on `#/components/dialog`.
- `<gz-popover>` opens on the first trigger click and closes on the second trigger click without reopening on `#/components/popover`.
- `toast.show()` displays a visible toast and clears it on `#/components/toast`.
- Submitting the form on `#/components/input` includes the `<gz-input>` value in the payload.
- Zero console errors, zero page errors, and zero failed HTTP requests (status `>= 400`).

## License

MIT. See `LICENSE`.
