import { existsSync, readdirSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(rootDir, "src");

function collectComponentEntries(dir: string, entries: Record<string, string>): void {
  if (!existsSync(dir)) {
    return;
  }

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      collectComponentEntries(fullPath, entries);
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".ts") &&
      !entry.name.endsWith(".d.ts") &&
      !entry.name.endsWith(".test.ts")
    ) {
      const rel = relative(srcDir, fullPath).replace(/\.ts$/, "");
      entries[rel] = fullPath;
    }
  }
}

function getEntries(): Record<string, string> {
  const entries: Record<string, string> = {};
  const indexPath = resolve(srcDir, "index.ts");
  if (existsSync(indexPath)) {
    entries.index = indexPath;
  }
  collectComponentEntries(resolve(srcDir, "components"), entries);
  return entries;
}

const externalPattern = /^(lit|@lit|@floating-ui\/dom|@fontsource-variable)(\/|$)/;

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: getEntries(),
      formats: ["es"],
    },
    rolldownOptions: {
      external: (id) => externalPattern.test(id),
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
      },
    },
  },
});
