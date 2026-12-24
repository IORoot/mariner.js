/** Drag or use arrow keys to size the desktop sidebar; resizing clamps its display without changing the saved preference. */
const KEY = "mariner.sidebar";
const LEAST = 320;
/** Px always left to the diagram, besides the splitter. */
const VIEW_LEAST = 320;
const KEY_STEP = 20;

export const createSplitter = (splitter: HTMLElement) => {
  const layout = splitter.parentElement!;
  const saved = Number(localStorage.getItem(KEY) ?? localStorage.getItem("infrastructuremap.sidebar"));
  let preferred = saved > 0 && Number.isFinite(saved) ? saved : undefined;
  const show = () => {
    const most = Math.max(LEAST, layout.clientWidth - VIEW_LEAST - splitter.offsetWidth);
    const next = Math.round(Math.max(LEAST, Math.min(preferred ?? layout.clientWidth / 3, most)));
    layout.style.setProperty("--sidebar", `${next}px`);
    splitter.setAttribute("aria-valuemin", `${LEAST}`);
    splitter.setAttribute("aria-valuemax", `${most}`);
    splitter.setAttribute("aria-valuenow", `${next}`);
  };
  const set = (width: number) => {
    preferred = width;
    show();
    preferred = Number(splitter.getAttribute("aria-valuenow"));
    localStorage.setItem(KEY, `${preferred}`);
  };
  const width = () => splitter.getBoundingClientRect().left - layout.getBoundingClientRect().left;
  new ResizeObserver(show).observe(layout);
  show();

  splitter.addEventListener("pointerdown", (down) => {
    down.preventDefault();
    splitter.setPointerCapture(down.pointerId);
  });
  splitter.addEventListener("pointermove", (event) => {
    if (splitter.hasPointerCapture(event.pointerId)) set(event.clientX - layout.getBoundingClientRect().left);
  });
  splitter.addEventListener("keydown", (event) => {
    const way = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (way) {
      event.preventDefault();
      set(width() + way * KEY_STEP);
    }
  });
};
