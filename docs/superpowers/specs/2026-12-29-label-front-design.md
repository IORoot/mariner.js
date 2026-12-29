# Label to the front on select and hover — design

## Problem Statement

When labels overlap, the label of an object at the back can sit under a large label (one with Live data, say) belonging to an object in front. I can't read it, even after selecting that object.

## Solution

The label of whatever I select or hover comes to the front, over every other label, so I can read it. When I move off or deselect, it goes back to normal.

## User Stories

1. As a diagram viewer, I want a selected Node's label in front of all other labels, so that I can read it.
2. As a viewer, I want it to stay in front while the Node is selected, so that I can read it without holding the pointer still.
3. As a viewer, I want hovering a Node to bring its label to the front, so that I can read it without selecting.
4. As a viewer, I want hovering a label to bring that label to the front, so that I can read a partly covered one.
5. As a viewer, I want the label to go back to normal when I move off, so that the diagram looks as before.
6. As a viewer, I want clicking empty ground or pressing Escape to drop the selected label back, so that nothing stays raised by accident.
7. As a viewer, I want hover to win over selection while it lasts, so that I can peek at other labels and return to my selection.
8. As a viewer, I want no label ever hidden for lack of room, so that none goes missing. Where there is no free spot, labels overlap.
9. As a viewer, I want a raised label at full opacity even if the selection has faded it, so that it is readable.
10. As a viewer, I want the same for a Link's label, so that lines and objects behave alike.
11. As a touch user, I want tapping to select and raise, so that I get the same without a pointer.
12. As an editor, I want clicking, dragging and hovering objects to work as before where a label lies over them, so that reading labels never gets in the way.
13. As a user of any Renderer, I want the same behaviour, so that switching looks changes nothing.

## Implementation Decisions

- The change is in the shared Three.js base that every Renderer uses. No per-renderer code, no new option.
- One raised label at a time. Precedence: hovered label, then hovered Node or Link, then selected Node or Link.
- The rule is a small pure function beside the existing crowding rule. The label overlay is told which label is raised and applies it.
- The raised label is layered above the other labels and stays below the tooltip and the size, turn and line handles.
- Placement still looks for a free spot, where a label has more than one. With none, it overlaps in place of being hidden. Picture export includes every label.
- Raising a label does not move the others.
- Label hover is detected by comparing the pointer with the boxes where labels were last drawn. Labels stay transparent to the pointer, so clicks, drags and object hover are unaffected. Where boxes overlap, the label on top wins.
- Raising is immediate.
- Flat text drawn on the ground (platform labels and `text` Nodes) is not part of the label overlay and does not change.
- Raising does not affect picture export.

## Testing Decisions

- Test behaviour, not the DOM or styling.
- One test of the precedence rule, extending the existing label tests, which already test the pure placement rules this way.
- `pnpm drive` steps to select, hover a Node, hover a label and click empty ground, checked by eye, then `pnpm drive smoke`. No screenshot tests are added.
- Not proven: pointer accuracy at every zoom and camera angle, or layering against handles in scenes the run does not draw.

## Out of Scope

- A hover delay.
- Hovering a label highlighting or selecting its Node.
- Raising several labels at once.
- Re-arranging other labels to make room.

## Further Notes

- Changelog, under `New features`: "The label of a selected or hovered object comes to the front."
- Link labels and full opacity (stories 9 and 10) were added when this spec was written. They were not part of the interview.
- Never hiding labels (story 8) was asked for after trying the change.
