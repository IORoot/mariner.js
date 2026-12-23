/**
 * A label's Markdown or HTML, made safe to show: a diagram's text can come from
 * anyone, by a share link. And the same, painted onto a canvas for PNG export.
 */
import { isSafeAddress } from "@mariner/core";
import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({ html: true, breaks: true });

/** `<none>` or `<db>` is something the label says, not markup: only elements HTML knows are left for the sanitiser. */
const keepUnknown = (html: string, page: Document) =>
  html.replace(/<(?=\/?([a-z][\w-]*)[\s/>])/gi, (open, name: string) =>
    page.createElement(name) instanceof page.defaultView!.HTMLUnknownElement || name.includes("-") ? "&lt;" : open,
  );
for (const rule of ["html_inline", "html_block"] as const) {
  markdown.renderer.rules[rule] = (tokens, index, _options, env) =>
    keepUnknown(tokens[index]!.content, env!["document"] as Document);
}

/** Formatting only: nothing that loads, runs, takes input or lays itself over the page. */
export const TAGS = [
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "del",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "hr",
  "i",
  "li",
  "ol",
  "p",
  "pre",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "u",
  "ul",
];
/** What a `style` may say. */
const STYLES = ["color", "background-color", "font-weight", "font-style", "font-size", "text-align", "text-decoration"];

/** `linked` says the whole label is a link already, so the text's own are dropped. */
export const richText = (document: Document, source: string, linked: boolean): DocumentFragment => {
  const purify = DOMPurify(document.defaultView!);
  const text = source.trim();
  // Block marks only mean something in a label of several lines: `- db` or `2. Backup` alone is just that.
  const html = text.includes("\n") ? markdown.render(text, { document }) : markdown.renderInline(text, { document });
  const made = purify.sanitize(html, {
    ALLOWED_TAGS: linked ? TAGS.filter((tag) => tag !== "a") : TAGS,
    ALLOWED_ATTR: ["href", "style", "start"],
    // Or a shared diagram could borrow the styling and behaviour of the page's own hooks.
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
  })!;
  for (const element of made.querySelectorAll<HTMLElement>("[style]")) {
    const kept = STYLES.map((name) => [name, element.style.getPropertyValue(name)] as const).filter(
      ([, value]) => value && !value.includes("url("),
    );
    element.removeAttribute("style");
    for (const [name, value] of kept) element.style.setProperty(name, value);
  }
  for (const anchor of made.querySelectorAll("a")) {
    if (!isSafeAddress(anchor.getAttribute("href") ?? "")) anchor.removeAttribute("href");
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }
  // Bullets as text, which the PNG export can paint.
  for (const item of made.querySelectorAll("li")) {
    const list = item.parentElement!;
    const mark =
      list.tagName === "OL" ? `${Number(list.getAttribute("start") ?? 1) + [...list.children].indexOf(item)}. ` : "• ";
    (item.querySelector("p") ?? item).prepend(mark);
  }
  return made;
};

export const RICH_CSS = `
[data-mariner="label"] { contain: layout; }
[data-mariner="label"] :is(p, ul, ol, h1, h2, h3, h4, pre, blockquote) { margin: 0; padding: 0; }
[data-mariner="label"] ul, [data-mariner="label"] ol { list-style: none; }
[data-mariner="label"] h1 { font-size: 1.6em; line-height: 1.3; }
[data-mariner="label"] h2 { font-size: 1.35em; line-height: 1.3; }
[data-mariner="label"] :is(h3, h4) { font-size: 1.15em; line-height: 1.3; }
[data-mariner="label"] hr { margin: 2px 0; border: 0; border-top: 1px solid; }
[data-mariner="label"] :is(a[href], [data-mariner="label-link"]) { color: inherit; pointer-events: auto; cursor: pointer; }
[data-mariner="label-link"] { display: block; text-decoration: underline; text-underline-offset: 2px; }
[data-mariner="label"] :is(a[href], [data-mariner="label-link"]):hover { text-decoration-thickness: 2px; filter: brightness(1.25); outline: 2px solid currentColor; }
`;

interface Spot {
  readonly left: number;
  readonly top: number;
}

/** Paints a label as the browser has laid it out: its boxes, then each word where it stands. */
export const paintText = (context: CanvasRenderingContext2D, label: HTMLElement, at: Spot): void => {
  const page = label.ownerDocument;
  const view = page.defaultView!;
  const origin = label.getBoundingClientRect();
  const place = (rect: DOMRect) => [at.left + rect.left - origin.left, at.top + rect.top - origin.top] as const;
  for (const element of [label, ...label.querySelectorAll<HTMLElement>("*")]) {
    const { backgroundColor } = view.getComputedStyle(element);
    if (backgroundColor === "transparent" || backgroundColor === "rgba(0, 0, 0, 0)") continue;
    context.fillStyle = backgroundColor;
    for (const rect of element.getClientRects()) context.fillRect(...place(rect), rect.width, rect.height);
  }
  const texts = page.createTreeWalker(label, view.NodeFilter.SHOW_TEXT);
  const range = page.createRange();
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const style = view.getComputedStyle(node.parentElement!);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.fillStyle = style.color;
    context.textBaseline = "alphabetic";
    // Where CSS puts the baseline: the font centred in the line box.
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText("M");
    for (const word of node.textContent!.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const rect = range.getBoundingClientRect();
      const [x, y] = place(rect);
      const baseline = y + (rect.height - ascent - descent) / 2 + ascent;
      context.fillText(word[0], x, baseline);
      // A decoration isn't inherited, so ask what the word is inside.
      if (node.parentElement!.closest('a[href], [data-mariner="label-link"], u'))
        context.fillRect(x, baseline + 2, rect.width, 1);
    }
  }
};
