import { unified } from "@astrojs/markdown-remark";
import { remarkInframap } from "inframap/remark";
import { defineConfig } from "astro/config";

export default defineConfig({
  devToolbar: { enabled: false },
  // Astro 7 runs remark plugins only with its unified processor; on Astro 6 and
  // earlier it is `markdown: { remarkPlugins: [remarkInframap] }`.
  markdown: { processor: unified({ remarkPlugins: [remarkInframap] }) },
});
