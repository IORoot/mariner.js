# Saved diagrams, the welcome modal and a tidier toolbar

## Problem Statement

The playground keeps only one diagram: the one in the address. There is no list of earlier work, no way to move between several infrastructure diagrams, and opening a template replaces what is on screen. Undo and History are lost on reload. The top of the sidebar is crowded with buttons that are rarely used, and the renderer dropdown is far wider than it needs to be.

## Solution

Every diagram becomes a Saved diagram, kept in the browser and saved as it is edited. A welcome modal opens with Mariner and offers a new diagram, an import, pasted code, the recent diagrams as pictured tiles and the templates. A Diagrams section in Settings does all of the same and lists every Saved diagram. The sidebar's top is cut to the header and one toolbar row.

## User Stories

1. As a diagram author, I want my diagram saved as I edit it, so that I don't lose work by forgetting to save.
2. As a diagram author, I want to keep as many diagrams as I like, so that each piece of infrastructure has its own.
3. As a diagram author, I want a welcome modal with the logo when I open Mariner, so that I can choose what to work on.
4. As a diagram author, I want my twenty most recently edited diagrams shown as pictured, named tiles, so that I can recognise one at a glance.
5. As a diagram author, I want a click on a tile to open that diagram, so that switching takes one step.
6. As a diagram author, I want to start a blank diagram from the modal, so that I can begin from nothing.
7. As a diagram author, I want to start from a template in the modal, so that I don't begin from an empty page.
8. As a diagram author, I want to import a `.mariner` file, so that I can bring in work from elsewhere.
9. As a diagram author, I want to import a Markdown file, so that each of its `mariner` blocks becomes a diagram.
10. As a diagram author, I want to paste code into the modal, so that I can use a snippet without making a file.
11. As a diagram author, I want code with errors to import anyway, so that I can fix it in the editor.
12. As a diagram author, I want a new diagram, a template or an import never to overwrite the one I had open, so that my work is safe.
13. As a diagram author, I want a template picked in the Library tab to make a new diagram too, so that templates behave the same everywhere.
14. As a diagram author, I want a template or share link I only looked at to leave nothing behind, so that my list isn't full of clutter.
15. As a diagram author, I want a new diagram named after its template or file, or "Untitled", so that I don't have to name it first.
16. As a diagram author, I want to rename a diagram, so that I can find it again.
17. As a diagram author, I want to duplicate a diagram, so that I can try a change without losing the original.
18. As a diagram author, I want to "Save a copy" of the open diagram, so that I can keep a version before changing it.
19. As a diagram author, I want to delete a diagram after confirming, so that I can tidy the list without accidents.
20. As a diagram author, I want each diagram to reopen with the renderer I chose for it, so that it looks like its tile.
21. As a diagram author, I want to close the modal with its X, Escape or a click outside, so that I can carry on with what is behind it.
22. As a first-time visitor, I want the demo diagram behind the modal, so that closing it shows me what Mariner does.
23. As a returning visitor, I want my last diagram behind the modal, so that closing it resumes my work.
24. As a diagram author, I want a reload to return to the diagram I had open without the modal, so that reloading doesn't interrupt me.
25. As someone sent a share link, I want it to open its diagram without the modal, so that I see what was shared.
26. As a diagram author, I want to reopen the modal from a Diagrams button in the header, so that I can switch at any time.
27. As a diagram author, I want the logo to keep linking to the docs, so that nothing I rely on moves.
28. As a diagram author, I want a Diagrams section at the top of Settings, so that I can manage saves without the modal.
29. As a diagram author, I want that section to list every Saved diagram, so that I can reach ones older than the latest twenty.
30. As a diagram author, I want to download the open diagram as a `.mariner` file, so that I can keep or share a copy outside the browser.
31. As a diagram author, I want "Download all", so that I have a backup if site data is cleared.
32. As a diagram author, I want that backup to import again, so that I can restore my diagrams.
33. As a diagram author, I want undo and History to start afresh when I switch diagrams, so that undo can't write one diagram's text into another.
34. As a diagram author, I want to be told when the browser can't save, so that I don't trust a save that didn't happen.
35. As a diagram author, I want one toolbar row with a narrower renderer dropdown, Iso/Top with Flip or Rotate, and undo/redo icons, so that the sidebar has more room.
36. As a keyboard and screen reader user, I want the icon buttons, tiles and modal to have names and keep focus sensibly, so that I can use them without a pointer.
37. As a diagram author, I want Export PNG, Save view, Reset view and Clear in Settings, so that rarely used actions are out of the way.

## Implementation Decisions

### Saved diagram

- A Saved diagram is an id, a name, a Source, the renderer picked in the dropdown (none means "from text"), a picture, and the times it was made and last edited.
- The name and renderer live beside the Source, not in it. The Source stays the only record of what the diagram contains. Add "Saved diagram" to the glossary.
- Kept in IndexedDB, apart from the Library's picture cache, which is thrown away on each build and trimmed by age. Saved diagrams are never removed except by the user.
- A save module owns this behind a small public interface: list (newest edit first), get, create, save changes, rename, duplicate, delete, import and export. It takes its storage as a parameter so that it runs under the tests without a browser.
- A change of Source or renderer is saved after a short pause, and at once before switching diagrams or leaving the page. A Source with errors is saved too.
- A save that fails is reported, in the sidebar (collapsed or not) and in the welcome modal. The work stays as unsaved: listed, reopened as it was left, in Download all, and left in `localStorage` for the next load where that works. That goes for every imported or pasted diagram, and the paste box keeps its text if the work could be written to neither.
- "Last edited" moves only when the Source or renderer changes, not on opening.
- The picture is taken with the existing offscreen studio. A Source that can't be drawn keeps its last picture, or shows a plain tile.
- Camera and collapsed Platforms are not saved; "Save view" writes them into the Source as it does now.

### Which diagram is open

- A diagram that hasn't been changed is not yet saved: the demo, a template, a blank New diagram, an opened share link. Its first change saves it. Imported and pasted diagrams are saved at once, since importing is asking to keep them.
- On load: a share link whose text matches a Saved diagram opens that one; any other share link opens unsaved. Neither shows the modal.
- A reload of the same tab opens the diagram it had open, without the modal. One not yet saved stays so, even where a Saved diagram has the same text.
- Otherwise the last edited diagram is opened, or the demo if there is none, with the modal over it.
- The `nodes` and `updates` developer parameters never show the modal.
- The address goes on being a share link to the text on screen.
- Deleting the open diagram opens the most recently edited of the rest, or the demo.
- Switching diagrams lays the new one out afresh, frames it, clears selection and collapsed state, and starts undo and History again.
- Two tabs on one diagram are not synchronised: the last change wins.

### Welcome modal

- Order: logo; New, Import and Paste code; up to twenty recent diagrams; the templates. With nothing saved the recent part is left out.
- Tiles are pictured and named, and open on a click.
- Closed by its X, Escape or a click outside, which changes nothing.

### Settings

- A Diagrams section, first in Settings, built like the other sections: the open diagram's name, New, Import, Paste code, Download, Download all, Save a copy, Export PNG, Save view, Reset view and Clear, then every Saved diagram as a grid of tiles with rename, duplicate and delete.

### Import and download

- Import takes `.mariner` and Markdown files. From Markdown, each `mariner` block (and each older `inframap` block) is one diagram. A Markdown file with none is refused with a message.
- Download gives the open Source as `<name>.mariner`. Download all gives one Markdown file with a heading and a `mariner` block per diagram; importing it restores names and Sources, not renderer choices or dates.

### Header and toolbar

- The header holds the sidebar toggle, logo, the dev server's AI button and a Diagrams button. Export PNG leaves it.
- The toolbar is one row: renderer dropdown (narrowed), Iso/Top with Flip or Rotate, and undo/redo as icon buttons with tooltips and accessible names. It wraps when the sidebar is too narrow.
- The renderer's Reset button is removed: "from text" in the dropdown does the same. Save view, Reset view and Clear move to the Diagrams section.

## Testing Decisions

- Tests go through the save module's public interface with an in-memory storage: what goes in is what is listed and opened; order by last edit; names; duplicate and delete; a Markdown file's blocks each becoming a diagram; Download all importing back.
- The rule for which diagram opens on load is a pure function of the address, the tab's last diagram and the list, tested with the same file.
- Few tests, no browser or screenshot tests. Prior art: the playground's history and share tests.
- The modal, toolbar and Settings section are checked by hand with `pnpm drive` (and `pnpm drive smoke`, which must not be blocked by the modal).
- This does not prove behaviour in Safari or Firefox, or when storage is full.

## Out of Scope

- Accounts, servers or syncing between devices.
- Folders, tags or search among Saved diagrams.
- Keeping undo or History across a switch or reload.
- Keeping two open tabs in step.

## Further Notes

- The MCP server's "open a diagram file" goes on replacing the open diagram's Source, so it is saved over that Saved diagram. It can be undone until the diagram is switched.
- "Reset view" (the camera) and the old "Reset" (the renderer) were different actions; only the second is removed.
