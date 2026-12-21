# Standalone connections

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
- **Creation.** Two ways: a Library item called Connection, dragged onto the ground; and a toolbar tool that draws a connection in one press-drag-release on empty ground.
- **Attachment.** An end dropped on a node side attaches to that side. Dragging an attached end off its node returns it to a ground point. An end never attaches to another connection.
- **Deletion.** Deleting a node keeps every connection attached to it. Each affected end becomes a ground point where the node stood.
- **Editing.** Connections reuse the controls connections already have: ends can be dragged, corners added and moved, and the properties panel is the same.
- **Copy and paste.** Cmd-C and Cmd-V work on a connection as on a node. The copy keeps its style and label, sits 2 units away from the original, and gets its own `connectionN` name.
- **Live data.** Each connection takes live data by its name, as connections do now. Nothing changes.

## Testing Decisions

- The text language and its edit: a line with both ends on the ground parses; drawing one writes its name; deleting a node leaves its connections in place with ground ends. Tested as text in, edit, text out.
- The renderers are checked by the headless smoke run, not by screenshot tests.
- Editor gestures are checked by hand in the playground.

## Out of Scope

- Branching, unit positions and merges.
- Connections that attach to other connections.
- Changing live data or the look of connections.
