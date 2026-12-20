import { defineConfig } from "tsdown";

// The workspace packages are private, so they are bundled into dist. Everything else
// stays a dependency, listed in package.json.
export default defineConfig({
  entry: {
    index: "src/index.ts",
    "markdown-it": "src/markdown-it.ts",
    remark: "src/remark.ts",
    "update-server": "src/update-server.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  outDir: "dist",
  deps: { alwaysBundle: [/^@mariner\//] },
});
