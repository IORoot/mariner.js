/** Drag, or use the arrow keys on, the bar beside the text to size the sidebar. */
const KEY = "mariner.sidebar";
const LEAST = 220;
/** Px always left to the diagram. */
const VIEW_LEAST = 200;
const KEY_STEP = 20;

export const createSplitter = (splitter: HTMLElement) => {
  const layout = splitter.parentElement!;
  const set = (width: number) => {
    const next = Math.round(Math.max(LEAST, Math.min(width, window.innerWidth - VIEW_LEAST)));
    layout.style.setProperty("--sidebar", `${next}px`);
    localStorage.setItem(KEY, `${next}`);
  };
  const width = () => splitter.getBoundingClientRect().left - layout.getBoundingClientRect().left;

  const saved = Number((localStorage.getItem(KEY) ?? localStorage.getItem("infrastructuremap.sidebar")));
  if (saved > 0) set(saved);

  splitter.addEventListener("pointerdown", (down) => {
    down.preventDefault();
    splitter.setPointerCapture(down.pointerId);
  });
  splitter.addEventListener("pointermove", (event) => {
    if (splitter.hasPointerCapture(event.pointerId)) set(event.clientX - layout.getBoundingClientRect().left);
  });
  splitter.addEventListener("keydown", (event) => {
    const way = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (way) set(width() + way * KEY_STEP);
  });
};
