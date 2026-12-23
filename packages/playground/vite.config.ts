import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { introSteps } from "./src/intro/steps-plugin.ts";
import { live } from "./src/live/plugin.ts";
import { mcp } from "./src/mcp/plugin.ts";

export default defineConfig({ plugins: [tailwindcss(), introSteps(), mcp(), live()] });
