# Background drawing setting and Library connections

## Problem Statement

Clicking empty ground always starts a connection. Some people click the background without meaning to draw, and the first click leaves a start dot that is hard to explain. Connections were also taken out of the Library, so the only way to add one is the background.

## Solution

Background drawing becomes a setting, off by default. Connections come back to the Library, in their own panel under Shapes, and are dragged onto the ground from there. Dragging from an object still creates a connection, whatever the setting says.

This supersedes two decisions in `2026-12-21-standalone-connections-design.md`: that a click on the background draws a connection by default, and that the Library has no Connections panel.

## User Stories

1. As a diagram author, I want clicking the background to do nothing by default, so that an accidental click does not start a line.
2. As a diagram author, I want to turn background drawing on in the settings, so that I can draw lines by clicking empty ground when I want to.
3. As a diagram author, I want my choice kept between visits, so that I do not set it again each time.
4. As a diagram author, I want a Connections panel under Shapes in the Library, with the six line styles, so that I can drag a connection onto the diagram.
5. As a diagram author, I want a dropped Library connection to be 8 units long and centred under the drop, so that it is easy to see and to grab.
6. As a diagram author, I want to drag from an object to make a connection whatever the setting says, as now.

## Implementation Decisions

- **Setting.** A toggle in the Connections section of the settings panel: "Draw on the background". Off by default. Kept in localStorage under `mariner.drawOnBackground`, and read as on only when the saved value is `on`.
- **Press-drag-release.** The existing toggle moves under the new one. It is hidden while background drawing is off. When on, two clicks is the default, and press-drag-release is the alternative, as now.
- **Off means nothing.** With the setting off, a press on empty ground does nothing: no start dot, no line. Any waiting start is cancelled when the setting is turned off.
- **Library panel.** A "Connections" group sits directly under Shapes, separate from the entity list. It holds six tiles, in this order: solid arrow `-->`, dashed `-.->`, thick `==>`, double-headed `<-->`, plain line `---`, and red arrow (`-->` with `color: red`). Each tile is a picture of its line, drawn in SVG as now.
- **Drop.** Dropping a connection tile on the ground writes an 8-unit line centred under the drop, with its name `connectionN`. A drop off the ground does nothing.
- **Toolbar draw tool.** Stays removed.

## Testing Decisions

- A text-edit test: an 8-unit Library connection, centred under the drop, written with its name; the red arrow writes its colour.
- The existing click-step and press tests stay as they are.
- The setting, the two gestures, Escape, and dragging from an object are checked by hand in the playground. `pnpm drive smoke` checks that the renderers still draw.

## Out of Scope

- Changing how connections are drawn or attached.
- Library pictures of entities.
