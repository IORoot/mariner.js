# Standalone connections

> Superseded in part by `2026-12-22-background-draw-setting-design.md`: a click on the background draws only when a setting is on (off by default), and the Library has a Connections panel again.

## Problem Statement

The fan-out branching work made connections hard to use. Branch points, unit positions and a two-click Branch mode were fiddly, and they didn't always work. A connection should be a simple thing: a line you can draw anywhere, joined to objects or not.

## Solution

Fan-out branching is reverted. A connection is a standalone item. It can be drawn anywhere on the ground, with either end attached to a node side or left on a ground point. Its ends can be dragged, and corners can be added and moved, as on any connection. Nothing attaches to another connection.

Connections are drawn the same ways objects are added: from the Library, or with a toolbar tool that draws one in a single drag.

## User Stories

1. As a diagram author, I want to draw a connection anywhere on the ground, so that lines are not tied to objects.
2. As a diagram author, I want a connection to join two ground points, so that I can draw a line that connects to nothing.
3. As a diagram author, I want to drag a connection's end onto a node side to attach it, and drag it off again to detach it.
4. As a diagram author, I want to add and move corners on a connection, as on any other connection.
5. As a diagram author, I want to draw a connection in one drag with a toolbar tool, or drop one from the Library.
6. As a diagram author, I want a connection to stay when I delete a node it was attached to, so that deleting a node never removes a line.
7. As a diagram author, I want to copy and paste a connection, as I can a node.
8. As a monitoring user, I want live data to attach to each connection by its name, as it does today.

## Implementation Decisions

- **Reverted.** The fan-out work is undone with one revert of its merge commit. The old `from>to` default IDs come back. The fan-out spec stays in the repo, marked as superseded.
- **Text.** A connection with both ends on the ground is written in the existing loose-end form: `x,y --> x,y`. No new syntax.
- **Names.** A new connection is named `connectionN`, with N the next free number. The editor writes `[id: connectionN]` into the text whenever it draws a connection, so the name stays fixed when other lines change.
- **Default look.** A new connection is an arrow, `-->`. Its style and label are changed in the properties panel.
- **Creation.** Two ways, and no Connection button or mode:
  - **Library panel.** Connections have their own panel in the Library, separate from the entity list, with an image per item. The panel holds six variations of the line: solid arrow `-->`, dashed `-.->`, thick `==>`, double-headed `<-->`, plain line `---`, and a red arrow (solid arrow with `color: red`).
  - **Click the background.** Clicking empty global background draws a connection. By default it is click-to-start, then click-to-end. A setting in the settings panel switches it to press-drag-release (press on the start, drag, release on the end). After the first click, the start point is shown as a marker so the author sees a line is being drawn, and it stays until the second click or Escape. A background press with Shift or Cmd (meta) held never starts a connection: it passes through to multi-select and camera rotation.
  - **Library length.** A connection dragged from the Library is at least 8 units long by default, centred under the drop.
- **Toolbar draw tool.** Removed. It is replaced by the background click above.
- **Attachment.** An end dropped on a node side attaches to that side. Dragging an attached end off its node returns it to a ground point. An end never attaches to another connection.
- **Deletion.** Deleting a node keeps every connection attached to it. Each affected end becomes a ground point on the side of the node where the line met it.
- **Editing.** Connections reuse the controls connections already have: ends can be dragged, corners added and moved, and the properties panel is the same. This holds for every connection, including ones made from the Library and ones with both ends on the ground: each end shows a handle when the connection is selected, and dragging it moves that end.
- **Copy and paste.** Cmd-C and Cmd-V work on a connection as on a node. The copy keeps its style and label, and gets its own `connectionN` name. It is offset 2 units from the original, even when its ends are attached to nodes, so it never sits exactly on top of the original.
- **Live data.** Each connection takes live data by its name, as connections do now. Nothing changes.
- **Library panel removed.** The Connections panel in the Library is removed. Connections are drawn by clicking the background (or the press-drag-release setting); the Library no longer offers them. This supersedes the six-variation panel decision above.
- **Connection properties.** The properties panel gets separate controls for each property below. Today one dropdown mixes direction with style (one way, two way, no direction, dashed, thick); those stay as the operator spelling, but the panel shows the properties separately:
  - **Arrowheads.** Which ends have an arrowhead: none, start, end, or both. Both ends always show their arrowhead at the actual end point of the line, wherever the route turns or the ends attach.
  - **Arrowhead size.** A number of units, the same scale as node sizes and positions, so it grows and shrinks with the diagram when zoomed. Default: today's medium head. Written as `arrowSize: 1.5`. The old words small, medium and large still parse and map to fixed unit sizes, so existing diagrams keep their look.
  - **Line style.** Solid or dashed. Default solid.
  - **Thickness.** A number of units, the same scale as node sizes and positions. Default: today's normal line. Written as `thickness: 0.4`. The old words thin, normal and thick still parse and map to fixed unit widths. `==>` writes thick; the other operators write normal.
  - Each property is written into the text as an attribute in the existing `[name: value]` list: `arrowheads: none|start|end|both`, `arrowSize: small|medium|large`, `line: solid|dashed`, `thickness: thin|normal|thick`. A diagram keeps its look without the panel.
  - Values not chosen stay as the operator sets them. Changing one property never changes another.

## Testing Decisions

- The text language and its edit: a line with both ends on the ground parses; drawing one writes its name; deleting a node leaves its connections in place with ground ends. Tested as text in, edit, text out.
- The renderers are checked by the headless smoke run, not by screenshot tests.
- Copy offset for attached connections: a test on the text edit (copy of a connection between two nodes lands 2 units away from the original).
- Editor gestures are checked by hand in the playground.

## Out of Scope

- Branching, unit positions and merges.
- Connections that attach to other connections.
- Changing live data or the look of connections.
