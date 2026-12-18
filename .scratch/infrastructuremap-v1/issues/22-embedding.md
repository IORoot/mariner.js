# 22: Embedding

**What to build:** Diagrams render on any web page via `run()`, which finds the ```inframap code blocks, as Mermaid's `run()` does. `render()` and `parse()` are also public. `markdown-it` and `remark` plugins cover VitePress, Docusaurus and Astro. Embedded diagrams are read-only by default (pan, zoom, spin, hover and collapse still work), with editing opt-in via `editable: true`. Embed settings win over the diagram header.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 05, 11

**Status:** ready-for-agent

- [ ] `run()` renders every ```inframap block on a page
- [ ] The markdown-it and remark plugins work in a sample VitePress or Astro page
- [ ] Read-only by default; `editable: true` enables editing
- [ ] Embed settings override header values
