import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcStylesDir = resolve(rootDir, "src/styles");
const distDir = resolve(rootDir, "dist");
const distFontsDir = resolve(distDir, "fonts");

const FONT_PACKAGES = [
  { pkg: "@fontsource-variable/geist", entry: "index.css" },
  { pkg: "@fontsource-variable/geist-mono", entry: "index.css" },
];

function buildStyles() {
  mkdirSync(distFontsDir, { recursive: true });

  copyFileSync(resolve(srcStylesDir, "tokens.css"), resolve(distDir, "tokens.css"));
  copyFileSync(resolve(srcStylesDir, "base.css"), resolve(distDir, "base.css"));

  const fontCssChunks = [];
  const copiedFiles = new Set();

  for (const { pkg, entry } of FONT_PACKAGES) {
    const pkgDir = resolve(rootDir, "node_modules", pkg);
    const cssPath = resolve(pkgDir, entry);
    const rawCss = readFileSync(cssPath, "utf8");

    const rewrittenCss = rawCss.replace(
      /url\(\.\/files\/([^)]+\.woff2?)\)/g,
      (_match, filename) => {
        if (!copiedFiles.has(filename)) {
          copyFileSync(resolve(pkgDir, "files", filename), resolve(distFontsDir, filename));
          copiedFiles.add(filename);
        }
        return `url(./fonts/${filename})`;
      },
    );

    fontCssChunks.push(rewrittenCss.trim());
  }

  const combinedFontsCss = `${fontCssChunks.join("\n\n")}\n`;
  if (/https?:\/\//i.test(combinedFontsCss)) {
    throw new Error("dist/fonts.css must not contain external URLs.");
  }
  if (/@fontsource(?:-variable)?\//.test(combinedFontsCss)) {
    throw new Error("dist/fonts.css must not contain bare npm specifiers.");
  }

  writeFileSync(resolve(distDir, "fonts.css"), combinedFontsCss, "utf8");
}

buildStyles();
