import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      name: "Pinpoint",
      formats: ["es", "cjs", "iife"],
      fileName: (format) => {
        if (format === "es") return "pinpoint.js";
        if (format === "cjs") return "pinpoint.cjs";
        return "pinpoint.iife.js";
      },
    },
    rollupOptions: {
      output: {
        // Ensure the IIFE build is self-contained
        inlineDynamicImports: true,
      },
    },
    target: "es2022",
    minify: "esbuild",
    sourcemap: true,
  },
});
