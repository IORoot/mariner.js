/** The button at the top left of the sidebar: collapses the sidebar to a rail with only this button on it, and expands it again. */
const KEY = "mariner.sidebar.collapsed";

export const createCollapse = (toggle: HTMLButtonElement) => {
  const layout = toggle.closest("main")!;
  const set = (collapsed: boolean) => {
    layout.toggleAttribute("data-collapsed", collapsed);
    const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
    toggle.setAttribute("aria-expanded", `${!collapsed}`);
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    localStorage.setItem(KEY, `${collapsed}`);
  };
  set(localStorage.getItem(KEY) === "true");
  toggle.addEventListener("click", () => set(!layout.hasAttribute("data-collapsed")));
};
