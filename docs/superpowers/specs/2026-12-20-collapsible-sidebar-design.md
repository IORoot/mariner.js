# Collapsible sidebar in the playground

The playground's sidebar (the Code, Library, Infra, History and Settings panels) takes a third of the window and leaves less room for the diagram. A user who is looking at the picture wants the sidebar out of the way, but still wants one control in reach to bring it back.

## Behaviour

- A toggle button sits at the top left of the window, at the start of the sidebar's header, before the mariner.js logo. It has an icon and an accessible name ("Collapse sidebar" / "Expand sidebar"), and it reports its state with `aria-expanded`.
- Clicking it collapses the sidebar away entirely. Nothing is left at the side of the window: the diagram takes the whole width, and the toggle alone floats over its top left corner.
- Clicking the toggle expands the sidebar again, back to the width the user last dragged it to.
- The splitter is hidden while collapsed, because there is nothing to resize.
- The collapsed state is remembered between reloads, in `localStorage`, under `mariner.sidebar.collapsed`.
- Nothing else changes: the tabs, the Code editor, the status line and the diagram keep their state while the sidebar is collapsed.

## How it is drawn

- The collapse is a `data-collapsed` attribute on `main` (the grid). CSS does the rest: while it is set, the sidebar's column is 0 wide, the diagram fills the other, and the splitter is hidden.
- While collapsed, the toggle is `position: fixed` at the top left of the window, on a small solid background so it reads over the diagram. The sidebar's header shows only the toggle, and the rest of the sidebar (the header's controls, the toolbar, the tabs, the panels and the status line) is hidden. They are not removed, so nothing is lost.
- The width the user chose is kept in `--sidebar`, so expanding restores it.
- The diagram already resizes itself when its container changes size, so no renderer change is needed.
- The toggle is the only new control. It does not change the Source, the view or the saved look.
