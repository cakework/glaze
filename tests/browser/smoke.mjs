import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "../..");
const catalogDir = resolve(process.env.CATALOG_DIR ?? resolve(repoRoot, "dist-catalog"));

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function loadPlaywright() {
  for (const specifier of ["playwright", "playwright-core"]) {
    try {
      const mod = await import(specifier);
      if (mod?.chromium) {
        return mod;
      }
    } catch {
      // Try next candidate package
    }
  }
  throw new Error(
    "Playwright is not installed. Install `playwright` or `playwright-core` with a Chromium binary before running tests/browser/smoke.mjs.",
  );
}

function parseRgb(color) {
  const match = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (!match) {
    throw new Error(`Unable to parse RGB color: ${color}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([r, g, b]) {
  const toLinear = (channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(colorA, colorB) {
  const lumA = relativeLuminance(parseRgb(colorA));
  const lumB = relativeLuminance(parseRgb(colorB));
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

async function startStaticServer(rootDir) {
  await access(resolve(rootDir, "index.html")).catch(() => {
    throw new Error(
      `Catalog output not found at ${rootDir}/index.html. Run \`pnpm build:catalog\` first.`,
    );
  });

  const server = createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
      const rawPath = decodeURIComponent(reqUrl.pathname);
      const relativePath = rawPath === "/" ? "index.html" : rawPath.replace(/^\/+/, "");
      const safePath = normalize(relativePath);
      const filePath = resolve(rootDir, safePath);

      if (filePath !== rootDir && !filePath.startsWith(`${rootDir}${sep}`)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      const info = await stat(filePath);
      const resolvedFile = info.isDirectory() ? resolve(filePath, "index.html") : filePath;
      const body = await readFile(resolvedFile);
      const contentType = MIME_TYPES[extname(resolvedFile)] ?? "application/octet-stream";

      res.writeHead(200, { "Content-Type": contentType });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("Not Found");
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", () => resolveListen(undefined));
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to bind ephemeral localhost port.");
  }

  return {
    server,
    url: `http://127.0.0.1:${address.port}/`,
  };
}

async function run() {
  const { chromium } = await loadPlaywright();

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  let server;
  let browser;

  try {
    const started = await startStaticServer(catalogDir);
    server = started.server;
    const { url } = started;

    const executablePath =
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH;
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    page.on("response", (response) => {
      if (response.status() >= 400) {
        failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForSelector("header gz-theme-toggle");

    // 1. Theme switching: Light -> Dark -> Light and contrast check
    const themeToggle = page.locator("header gz-theme-toggle");
    await themeToggle.locator('button[data-mode="light"]').click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "light",
      "Expected light theme after clicking Light button",
    );
    const lightColors = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      return { bg: style.backgroundColor, fg: style.color };
    });
    assert.ok(
      contrastRatio(lightColors.fg, lightColors.bg) >= 4.5,
      `Light theme text contrast below WCAG AA: ${JSON.stringify(lightColors)}`,
    );

    await themeToggle.locator('button[data-mode="dark"]').click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "dark",
      "Expected dark theme after clicking Dark button",
    );
    const darkColors = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      return { bg: style.backgroundColor, fg: style.color };
    });
    assert.notEqual(darkColors.bg, lightColors.bg, "Dark theme background must differ from light");
    assert.ok(
      contrastRatio(darkColors.fg, darkColors.bg) >= 4.5,
      `Dark theme text contrast below WCAG AA: ${JSON.stringify(darkColors)}`,
    );

    await themeToggle.locator('button[data-mode="light"]').click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "light",
      "Expected light theme after switching back to Light",
    );

    // 2. Dialog open and close on #/components/dialog
    await page.goto(`${url}/#/components/dialog`, { waitUntil: "networkidle" });
    await page.waitForSelector("#demo-rotate-dialog");
    const openDialogButton = page.locator("gz-button", { hasText: "Open modal dialog" });
    await openDialogButton.click();
    const dialogHost = page.locator("#demo-rotate-dialog");
    const nativeDialog = dialogHost.locator("dialog");
    assert.equal(await dialogHost.evaluate((el) => el.hasAttribute("open")), true);
    assert.equal(await nativeDialog.isVisible(), true, "Dialog must be visible when open");

    await dialogHost.locator("gz-button", { hasText: "Cancel" }).click();
    assert.equal(await dialogHost.evaluate((el) => el.hasAttribute("open")), false);
    await nativeDialog.waitFor({ state: "hidden", timeout: 1000 });
    assert.equal(await nativeDialog.isVisible(), false, "Dialog must be hidden after Cancel");

    // 3. Popover open and close via trigger click without immediate reopen on #/components/popover
    await page.goto(`${url}/#/components/popover`, { waitUntil: "networkidle" });
    await page.waitForSelector("#demo-filter-popover");
    const popoverHost = page.locator("#demo-filter-popover");
    const popoverTrigger = popoverHost.locator('[slot="trigger"]');
    const popoverPanel = popoverHost.locator(".panel");

    await popoverTrigger.click();
    assert.equal(
      await popoverHost.evaluate((el) => el.hasAttribute("open")),
      true,
      "Popover must open after first trigger click",
    );
    assert.equal(await popoverPanel.isVisible(), true, "Popover panel must be visible when open");

    await popoverTrigger.click();
    await popoverPanel.waitFor({ state: "hidden", timeout: 1000 });
    await page.waitForTimeout(100);
    assert.equal(
      await popoverHost.evaluate((el) => el.hasAttribute("open")),
      false,
      "Popover must remain closed after second trigger click without immediately reopening",
    );
    assert.equal(
      await popoverPanel.isVisible(),
      false,
      "Popover panel must be hidden after second trigger click",
    );

    // 4. Toast via toast.show() on #/components/toast
    await page.goto(`${url}/#/components/toast`, { waitUntil: "networkidle" });
    await page.locator("gz-button", { hasText: "Success toast" }).click();
    const toaster = page.locator("gz-toaster");
    const successToast = toaster.locator("gz-toast", { hasText: "Deployment promoted" }).first();
    await successToast.waitFor({ state: "visible", timeout: 3000 });
    assert.equal(await successToast.isVisible(), true, "Success toast must be visible");

    await page.locator("gz-button", { hasText: "Clear all" }).click();
    await successToast.waitFor({ state: "hidden", timeout: 3000 });

    // 5. Form submission with <gz-input> on #/components/input
    await page.goto(`${url}/#/components/input`, { waitUntil: "networkidle" });
    await page.waitForSelector('form gz-input[name="endpoint"]');
    const endpointInput = page.locator('form gz-input[name="endpoint"] input');
    await endpointInput.fill("https://hooks.example.com/deploys");
    await page.locator('form gz-button[type="submit"]').click();

    const outputCode = page.locator(".output-panel pre code");
    await outputCode.waitFor({ state: "visible", timeout: 3000 });
    const submitted = JSON.parse((await outputCode.textContent()) ?? "{}");
    assert.equal(submitted.endpoint, "https://hooks.example.com/deploys");

    // 6. Zero console errors, page errors, and failed asset requests
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join("; ")}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(
      failedRequests,
      [],
      `Unexpected failed requests: ${failedRequests.join("; ")}`,
    );

    console.log("Browser smoke test passed.");
  } finally {
    await browser?.close();
    if (server) {
      await new Promise((resolveClose) => server.close(() => resolveClose(undefined)));
    }
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
