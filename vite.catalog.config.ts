import { defineConfig } from "vite";

export default defineConfig({
  root: "docs",
  base: "./",
  build: {
    outDir: "../dist-catalog",
    emptyOutDir: true,
  },
});
