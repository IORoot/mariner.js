/** The sidebar's tabs, and the cog that opens settings: each button shows the panel it controls and hides the others. */
export const createTabs = (list: HTMLElement, cog?: HTMLButtonElement) => {
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const select = (chosen: HTMLButtonElement) => {
    for (const other of tabs) {
      other.setAttribute("aria-selected", `${other === chosen}`);
      document.getElementById(other.getAttribute("aria-controls")!)!.hidden = other !== chosen;
    }
    if (cog) {
      cog.setAttribute("aria-pressed", `${chosen === cog}`);
      document.getElementById(cog.getAttribute("aria-controls")!)!.hidden = chosen !== cog;
    }
  };
  for (const button of cog ? [...tabs, cog] : tabs) button.addEventListener("click", () => select(button));
};
