/**
 * A label's Markdown or HTML, made safe to show: a diagram's text can come from
 * anyone, by a share link. And the same, painted onto a canvas: for a picture, or for text that lies in the scene.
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
    keepUnknown(tokens[index]!.content, env!.document as Document);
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

/**
 * `linked` says the whole label is a link already, so the text's own are dropped. `block` reads headings, lists and
 * the like, which only mean something in a label of several lines: `- db` or `2. Backup` alone is just that.
 */
export const richText = (
  document: Document,
  source: string,
  linked: boolean,
  block = source.trim().includes("\n"),
): DocumentFragment => {
  const purify = DOMPurify(document.defaultView!);
  const text = source.trim();
  const html = block ? markdown.render(text, { document }) : markdown.renderInline(text, { document });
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

/**
 * Cuts a laid out label that is too tall for its box after the last line that fits, or the first if none does,
 * and ends that in an ellipsis. Returns whether it had to.
 */
export const shorten = (label: HTMLElement): boolean => {
  const page = label.ownerDocument;
  const range = page.createRange();
  const bottomOf = (text: Text, at: number) => {
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    return Math.max(...[...range.getClientRects()].map(({ bottom }) => bottom));
  };
  const walker = page.createTreeWalker(label, page.defaultView!.NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) if (/\S/.test(walker.currentNode.nodeValue!)) texts.push(walker.currentNode as Text);
  if (!texts.length) return false;
  const edge = Math.max(label.getBoundingClientRect().bottom, bottomOf(texts[0]!, texts[0]!.data.search(/\S/)));
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i]!;
    range.selectNodeContents(text);
    if (range.getBoundingClientRect().bottom <= edge) continue;
    // Spaces where a line ends take no room, or have no place at all.
    const over = [...text.data.matchAll(/\S/g)].find(({ index }) => bottomOf(text, index) > edge);
    if (!over) continue;
    range.setStart(text, over.index);
    range.setEndAfter(label.lastChild!);
    range.deleteContents();
    // Back from there, until the ellipsis has room on the line too.
    for (const last of texts.slice(0, i + 1).reverse()) {
      const letters = [...last.data.trimEnd()];
      for (; letters.length; letters.pop()) {
        last.data = `${letters.join("").trimEnd()}…`;
        if (bottomOf(last, last.length - 1) <= edge) return true;
      }
      last.data = "";
    }
    return true;
  }
  return false;
};

/** Paints a label as the browser has laid it out: its boxes, then each word where it stands. */
export const paintText = (context: CanvasRenderingContext2D, label: HTMLElement, at: Spot): void => {
  const page = label.ownerDocument;
  const view = page.defaultView!;
  const origin = label.getBoundingClientRect();
  const { width, height } = view.getComputedStyle(label);
  // The page may show the diagram scaled, which the browser's rectangles have in them and its styles don't.
  // shortcut: only scaling is undone, so words are out of place in a page that turns or slants the diagram.
  const [across, down] = [Number.parseFloat(width) / origin.width || 1, Number.parseFloat(height) / origin.height || 1];
  /** A rectangle of the browser's as it is in the label itself, from `at`. */
  const place = (rect: DOMRect) =>
    [
      at.left + (rect.left - origin.left) * across,
      at.top + (rect.top - origin.top) * down,
      rect.width * across,
      rect.height * down,
    ] as const;
  for (const element of [label, ...label.querySelectorAll<HTMLElement>("*")]) {
    const { backgroundColor, borderTopColor, borderTopWidth } = view.getComputedStyle(element);
    context.fillStyle = backgroundColor;
    // An SVG would have a shape for each, and not every design tool reads this as clear.
    const clear = backgroundColor === "rgba(0, 0, 0, 0)";
    for (const rect of clear ? [] : element.getClientRects()) context.fillRect(...place(rect));
    // The line across that an `hr` is.
    const rule = Number.parseFloat(borderTopWidth);
    if (!rule) continue;
    const [left, top, length] = place(element.getBoundingClientRect());
    context.fillStyle = borderTopColor;
    context.fillRect(left, top, length, rule);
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
    const baselineOf = (rect: DOMRect) => {
      const [, top, , height] = place(rect);
      return top + (height - ascent - descent) / 2 + ascent;
    };
    const write = (text: string, from: number) => {
      range.setStart(node, from);
      range.setEnd(node, from + text.length);
      // A word that starts on one line and ends on another goes letter by letter.
      if (text.length > 1 && range.getClientRects().length > 1) {
        for (const letter of text.matchAll(/./gsu)) if (letter[0] !== text) write(letter[0], from + letter.index);
        return;
      }
      const rect = range.getBoundingClientRect();
      context.fillText(text, place(rect)[0], baselineOf(rect));
    };
    for (const word of node.textContent!.matchAll(/\S+/g)) write(word[0], word.index);

    // A decoration isn't inherited, so ask everything the text is inside.
    let lines = "";
    for (let at = node.parentElement; at && label.contains(at); at = at.parentElement)
      lines += view.getComputedStyle(at).textDecorationLine;
    const heights = [
      ...(lines.includes("underline") ? [2] : []),
      ...(lines.includes("line-through") ? [-0.3 * ascent] : []),
    ];
    if (!heights.length || !node.textContent!.trim()) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects())
      for (const height of heights) {
        const [left, , length] = place(rect);
        context.fillRect(left, baselineOf(rect) + height, length, 1);
      }
  }
};
