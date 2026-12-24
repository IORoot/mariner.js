import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import mariner from "../mariner/package.json" with { type: "json" };
import { introSteps } from "./src/intro/steps-plugin.ts";
import { live } from "./src/live/plugin.ts";
import { mcp } from "./src/mcp/plugin.ts";

export default defineConfig({
  plugins: [tailwindcss(), introSteps(), mcp(), live()],
  // Fills in %MARINER_VERSION% in index.html.
  define: { "import.meta.env.MARINER_VERSION": JSON.stringify(mariner.version) },
});
