/** Separate phone panes from saved desktop collapse; keep controls alive and provide pane bounds for top-layer dialogs. */
const KEY = "mariner.sidebar.collapsed";

export const createCollapse = (toggle: HTMLButtonElement) => {
  const layout = toggle.closest("main")!;
  const source = document.getElementById("source")!;
  const view = document.getElementById("view")!;
  const switcher = document.getElementById("workspace-switch")!;
  const controls = document.getElementById("workspace-controls")!;
  const toolbar = document.getElementById("toolbar")!;
  const footer = source.querySelector("footer")!;
  const toolbarHome = document.createComment("toolbar");
  const footerHome = document.createComment("footer");
  toolbar.before(toolbarHome);
  footer.before(footerHome);
  // Top-layer dialogs need viewport coordinates when CSS anchors are unavailable.
  new ResizeObserver(() => {
    const { left, top, width, height } = view.getBoundingClientRect();
    for (const [name, value] of Object.entries({ left, top, width, height }))
      view.style.setProperty(`--diagram-${name}`, `${value}px`);
  }).observe(view);
  // The same query as the phone layout's in style.css: a phone on its side is wide enough for both panes, but too short.
  const narrow = matchMedia("(width < 48rem), (width < 64rem) and (height < 32rem)");
  let collapsed = localStorage.getItem(KEY) === "true";
  let pane = "diagram";
  const buttons = [...switcher.querySelectorAll<HTMLButtonElement>("button")];
  const show = () => {
    const active = document.activeElement;
    layout.toggleAttribute("data-collapsed", !narrow.matches && collapsed);
    layout.dataset.pane = pane;
    source.inert = narrow.matches && pane !== "edit";
    view.inert = narrow.matches && pane !== "diagram";
    for (const child of source.children) {
      if (child !== source.querySelector("header")) (child as HTMLElement).inert = !narrow.matches && collapsed;
    }
    const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
    toggle.setAttribute("aria-expanded", `${!collapsed}`);
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    for (const button of buttons) button.setAttribute("aria-pressed", `${button.dataset.pane === pane}`);
    if (narrow.matches && pane === "diagram") controls.append(toolbar, footer);
    else {
      toolbarHome.after(toolbar);
      footerHome.after(footer);
    }
    controls.inert = narrow.matches && pane !== "diagram";
    if (active instanceof HTMLElement && (active.closest("[inert]") || !active.getClientRects().length)) {
      if (narrow.matches) buttons.find((button) => button.dataset.pane === pane)!.focus({ preventScroll: true });
      else toggle.focus({ preventScroll: true });
    }
  };
  toggle.addEventListener("click", () => {
    collapsed = !collapsed;
    localStorage.setItem(KEY, `${collapsed}`);
    show();
  });
  for (const button of buttons)
    button.addEventListener("click", () => {
      pane = button.dataset.pane!;
      show();
    });
  narrow.addEventListener("change", show);
  show();
};
