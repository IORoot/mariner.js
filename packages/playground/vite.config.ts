import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { live } from "./src/live/plugin.ts";
import { mcp } from "./src/mcp/plugin.ts";

export default defineConfig({ plugins: [tailwindcss(), mcp(), live()] });
