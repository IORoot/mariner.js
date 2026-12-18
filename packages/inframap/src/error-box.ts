/** What an embedded diagram shows instead of itself when it can't be drawn. */

const MARK = "data-inframap-error";

// Colours from the PICO-8 palette. Square corners and a hard shadow keep it pixelly.
const BOX_STYLE = {
  boxSizing: "border-box",
  maxWidth: "100%",
  padding: "12px 16px",
  background: "#1d2b53",
  color: "#fff1e8",
  border: "4px solid #ff004d",
  boxShadow: "4px 4px 0 #000000",
  font: "14px/1.5 ui-monospace, monospace",
  textAlign: "left",
  overflowWrap: "anywhere",
};

export const removeErrorBox = (element: HTMLElement): void => {
  element.querySelector(`:scope > [${MARK}]`)?.remove();
};

/** Replaces the contents of `element`. */
export const showErrorBox = (element: HTMLElement, message: string): void => {
  const create = (text: string, style: object) => {
    const node = element.ownerDocument.createElement("div");
    // As text, never markup: the message quotes the Source.
    node.textContent = text;
    Object.assign(node.style, style);
    return node;
  };

  const box = create("", BOX_STYLE);
  box.setAttribute(MARK, "");
  box.setAttribute("role", "alert");
  box.append(create("Diagram error", { color: "#ff77a8", fontWeight: "bold" }), create(message, {}));
  element.replaceChildren(box);
};
