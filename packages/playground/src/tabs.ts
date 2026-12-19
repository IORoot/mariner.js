/** The sidebar's tabs: each button shows the panel it controls and hides the others. */
export const createTabs = (list: HTMLElement) => {
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const other of tabs) {
        other.setAttribute("aria-selected", `${other === tab}`);
        document.getElementById(other.getAttribute("aria-controls")!)!.hidden = other !== tab;
      }
    });
  }
};
