# 10: Hover & select

**What to build:** Nodes and links respond to the pointer. Hovering a node shows a pixel-style tooltip (type, ID, label, links). Clicking selects it, and the selection highlights its links and the nodes they connect to. The renderer reports these events as IDs through the contract.

Spec: `docs/superpowers/specs/2026-12-18-infrastructuremap-design.md`

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Picking works correctly at any spin angle and zoom
- [ ] The tooltip shows type, ID, label and links
- [ ] Selection highlights the node's links and connected nodes; clicking empty space clears it
- [ ] Events cross the renderer contract as node or link IDs only
