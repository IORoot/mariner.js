import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { mcp } from "./src/mcp/plugin.ts";

export default defineConfig({ plugins: [tailwindcss(), mcp()] });
