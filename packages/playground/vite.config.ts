import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import mariner from "../mariner/package.json" with { type: "json" };
import { introSteps } from "./src/intro/steps-plugin.ts";
import { live } from "./src/live/plugin.ts";
import { mcp } from "./src/mcp/plugin.ts";

export default defineConfig({
  plugins: [
    tailwindcss(),
    introSteps(),
    mcp(),
    live(),
    {
      name: "mariner-version",
      // Fills in %MARINER_VERSION% in index.html from the mariner-js package.
      transformIndexHtml: (html) => html.replaceAll("%MARINER_VERSION%", mariner.version),
    },
  ],
});
