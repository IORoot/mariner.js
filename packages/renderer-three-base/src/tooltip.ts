/** The pixel-style box beside the pointer that describes the hovered node. */
import { linkLook, type MarinerMap, type MapLink } from "@mariner/core";
import { PIXEL_FAMILY } from "./labels.ts";
import { TAGS } from "./rich-text.ts";

/** Gap between the pointer and the box, in CSS px. */
const OFFSET = 12;

const MARKUP = new RegExp(`</?(?:${TAGS.join("|")})(?=[\\s/>])[^>]*>|\\*\\*|\``, "gi");

/** A label's words, without its HTML tags and the commoner Markdown marks. */
const plain = (label: string) => label.replace(MARKUP, "");

const linkLine = (id: string, link: MapLink) => {
  const { from, to, label } = link;
  const out = from === id;
  const { start, end } = linkLook(link);
  // Each arrowhead points toward its end; a line reads from this node's side.
  const arrow = start && end ? "<->" : end ? (out ? "->" : "<-") : start ? (out ? "<-" : "->") : "--";
  return `${arrow} ${out ? (to ?? "(loose end)") : from}${label === undefined ? "" : ` : ${plain(label).replace(/\n/g, " ")}`}`;
};

/** Type and id, then the label if there is one, then a line per link. Empty for an unknown id. */
export const tooltipLines = (map: MarinerMap, id: string): string[] => {
  const node = map.nodes.find((one) => one.id === id);
  if (!node) return [];
  return [
    `${node.type} ${id}`,
    ...(node.label === undefined ? [] : [plain(node.label)]),
    ...map.links.filter((link) => link.from === id || link.to === id).map((link) => linkLine(id, link)),
  ];
};

export const createTooltip = (document: Document) => {
  const element = document.createElement("div");
  element.setAttribute("role", "tooltip");
  // PICO-8 colours, square corners and a hard shadow keep it pixelly.
  element.style.cssText =
    "position:absolute;z-index:1;display:none;pointer-events:none;white-space:pre;padding:6px 8px;" +
    `font:11px/16px ${PIXEL_FAMILY};color:#fff1e8;background:#000;` +
    "border:2px solid #fff1e8;box-shadow:4px 4px 0 #0008";

  return {
    element,
    /** Shows the lines beside (x, y), px within the host; hides when there are none. */
    show(lines: readonly string[], x: number, y: number) {
      element.style.display = lines.length ? "block" : "none";
      // As text, never markup: labels come from the Source.
      element.textContent = lines.join("\n");
      const host = element.offsetParent;
      if (!host) return;
      // Flips to the other side of the pointer rather than leave the host.
      const place = (at: number, size: number, limit: number) =>
        Math.max(0, at + OFFSET + size > limit ? at - OFFSET - size : at + OFFSET);
      element.style.left = `${place(x, element.offsetWidth, host.clientWidth)}px`;
      element.style.top = `${place(y, element.offsetHeight, host.clientHeight)}px`;
    },
  };
};
