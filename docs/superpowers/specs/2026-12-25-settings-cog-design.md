# Settings cog in the sidebar footer

## Problem Statement

The playground's sidebar has five tabs: Code, Library, Infra, History and Settings. Settings is the odd one out. Its label is just a word in a row of tab labels, and it sits next to the four tabs that show the diagram's content, so it reads as one more view of the diagram. The footer already holds the icon-only actions for the diagram file (Import, Export, Share) at the left. Users look there for file-level actions, and Settings is not in that place.

## Solution

Settings becomes an icon button, a cog, at the bottom left of the sidebar footer. It has no visible text, like the other footer icons, and it has the accessible name "Settings". Clicking it opens the same settings panel the tab opened. The tab bar keeps four tabs: Code, Library, Infra and History. While the settings panel is open, the cog shows its pressed state and no tab is highlighted. Clicking any tab closes settings and returns to that tab.

Import, Export and Share move to the right of the footer. The "Copied" message from Share sits to the left of those three buttons, so it stays near the action that produced it.

## User Stories

1. As a playground user, I want a cog icon at the bottom left of the sidebar, so that I can find settings where the other file-level actions are.
2. As a playground user, I want the cog to have no visible text, so that it matches the other footer icons.
3. As a playground user, I want the cog to have the accessible name "Settings", so that a screen reader announces what it does.
4. As a playground user, I want the cog's tooltip to say "Settings", so that I can tell what it does by hovering over it.
5. As a playground user, I want clicking the cog to open the settings panel, so that I can change the diagram's settings.
6. As a playground user, I want the settings panel to open with its sections in the same state I left them, so that I don't have to reopen what I had open.
7. As a playground user, I want the cog to show a pressed state while settings are open, so that I know settings are the current view.
8. As a playground user, I want no tab highlighted while settings are open, so that the tab bar does not suggest the diagram's content is showing.
9. As a playground user, I want clicking Code, Library, Infra or History to close settings and show that tab, so that moving between views works as it does now.
10. As a playground user, I want Import, Export and Share on the right of the footer, so that the footer's left side holds only the settings cog.
11. As a playground user, I want the "Copied" message from Share to appear to the left of the Import, Export and Share buttons, so that the message stays near the actions that cause it.
12. As a playground user on a phone, I want the cog to appear in the same place in the footer as on a desktop, so that I find it in the same way on any device.
13. As a playground user with the sidebar collapsed, I want the footer to stay hidden as it is now, so that the collapsed view is unchanged.
14. As a keyboard user, I want the cog to be reachable by Tab and operable with Enter or Space, so that I can open settings without a mouse.
15. As a user of the existing diagrams, I want the Import, Export and Share buttons to work as they do now, so that nothing about diagram files changes.

## Implementation Decisions

- The cog is a new button in the sidebar footer, to the left of the other footer controls. Its icon is a gear drawn in the same style as the other footer icons: 16px, outline strokes, the same stroke width and caps.
- The cog's accessible name and tooltip are both "Settings". It has no visible text.
- The Settings tab button is removed from the tab bar. The settings panel itself stays as it is: its sections, their open and closed state, and the settings they contain do not change.
- The tab-switching code already hides the panels not selected. The cog opens the settings panel through the same switching path, and marks itself pressed through `aria-pressed`. Opening settings deselects every tab.
- Clicking a tab deselects the cog, closes settings and selects that tab, as today.
- The footer's layout moves the Import, Export and Share buttons to the right. The "Copied" output is placed to the left of those buttons, not after them. The footer's left side holds only the cog.
- On narrow screens the footer moves into the workspace controls. The cog moves with it. No separate handling is needed.
- When the sidebar is collapsed the footer is hidden, and so is the cog. Settings stay unreachable while the sidebar is collapsed, as they are now, since the Settings tab was also hidden.
- The Import, Export and Share buttons keep their behaviour. Only their position changes.

## Testing Decisions

- A good test checks what a user sees or does: which panel is visible, which tab or cog is selected, and whether the Import, Export and Share buttons still work. It does not check the markup's exact structure or class names.
- Browser checks use the existing drive tool, `pnpm drive smoke` for console errors across the renderers, and a step file for `pnpm drive`, which clicks the cog, checks the settings panel shows, clicks Code and checks it returns to Code. Per the project rules, these are not new screenshot or browser test suites. They are a manual check run on demand.
- A screenshot of the sidebar footer is taken once and checked by eye, since the layout cannot be checked from the markup alone.
- No new unit test is added. The change is markup and layout in the playground's HTML, with no new logic.
- Prior art: `scripts/drive.mjs` and its step format, documented at the top of that file. The step file is written in the same format as the existing ones.

## Out of Scope

- Changing what the settings panel contains, or how its sections open and close.
- Adding a separate settings page, dialog or route.
- Changing how Import, Export and Share work, beyond their position.
- Adding a keyboard shortcut for settings.
- Changing the collapsed sidebar, or making settings reachable while the sidebar is collapsed.
- Changing the phone layout beyond what the footer's move already does.

## Further Notes

- The changelog line goes under a new `Unreleased` heading at the top of `CHANGELOG.md`, in a `Changes` subsection. CHANGELOG.md has no Unreleased section yet, so the heading is added with the change.
- This spec was written before the code change, as the project requires.
