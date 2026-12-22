# Restyle the metrics panel and the Settings tab

## Metrics panel

- Sits at the bottom right of the diagram. While it shows, the properties panel above it is shorter, so the two don't overlap.
- A card: a heading with the selected id, then a row per metric with its tick, name, latest value in the diagram's colour, when it arrived and a remove button. A percentage has its band limits under it.
- The library draws the markup with `data-mariner` hooks and only enough style to work; the playground dresses it in daisyUI.

## Settings

- Order: … Colour themes, Live data, MCP, Keyboard.
- Connections settings move into Diagram, under a "Connections" heading.
- Live data's subtitle says what the update server is.
- MCP: the address, with a toggle to start or stop to its right; a port field; the token on its own row with icon buttons to show or hide it, copy the Claude Code command and replace it. Each button has a tooltip and an accessible name.
- Colour themes: name, body, accent, light, opacity and delete on one row. A colour opens its swatches below the row, one at a time. The two Apply buttons stay on a second row.

## MCP port

The port can be changed from the page. It is saved beside the token and used by later dev servers; a running server restarts on it. `MARINER_MCP_PORT`, when set, wins and the field is read-only. A port that is taken leaves MCP failed with the reason, and another can be entered.
