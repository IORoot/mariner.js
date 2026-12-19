# View and shape controls

Changes the v1 design: the view's tilt is no longer fixed.

## View
- `Camera` gains optional `pitch` (10–90°, default ≈35.26°) and `roll` (degrees). Header: `camera: panX,panY,zoom,yaw[,pitch,roll]`.
- Right or middle drag (or Shift + drag) orbits: sideways is yaw, up/down is pitch. Ctrl + drag up or down rolls.
- Left drag (or Shift + middle drag) pans. Wheel zooms.
- Orbit, roll and zoom act about the selected element; with nothing selected, about what is under the pointer.

## Sidebar
The playground's text pane is resized by dragging its right edge; the width is remembered.

## Container size
- `[grow: left,top,right,bottom]` on a container: extra space on each side beyond the usual 4 units round its contents. It goes down to -3, leaving 1 unit.
- Growing a side leaves the contents where they are. `at` on a grown container is its corner before growing.
- A selected container in an editable view has an arrow handle on each of its four sides. Dragging writes `grow`.

## Rotation
- `[rotate: 90|180|270]` on any node, clockwise from above. A container turns its contents with it.
- The Map's `rotate` is the total, ancestors included; `size` in the Map is the footprint after turning.
- A selected node in an editable view has one turn button, clockwise.

## Selection in the code
Selecting an element highlights the lines that write it (a platform's whole block, a link's line) and scrolls to the first.

## Library
The sidebar has tabs: Code, Library and History. Library lists every entity type; dragging one onto the diagram adds a node there, inside whatever platform it is dropped on.

## History
The playground has Undo and Redo buttons, and the History tab lists the text's versions, newest first; picking one goes back to it. It lasts until the page is reloaded.
