# Connection pictures drawn by the renderer

Status: agreed in conversation on 2026-12-23. Spec only, then built.

## Problem Statement

Every Library tile except a connection is a picture drawn by the current renderer. The six connection tiles are flat SVG samples, so they don't look like the lines they create: a Standard renderer's thick arrow or red arrow can look different from its tile.

## Solution

- Each connection tile is a picture of its line, drawn by the current renderer in its current look, like the entity tiles. Colour, style, arrowheads and the renderer's own line drawing all come through.
- The picture is of the line alone, centred and filling the tile, the same size and aspect as the other tiles.
- Pictures are taken, saved and put on tiles in the same way as the others, so a look used before comes back at once.
- The Infra table keeps its SVG samples; they aren't Library tiles.

## User Stories

1. As an author, I want a connection tile to look like the line it draws in the current renderer, so that I know what I'm choosing.
2. As an author, I want the connection pictures to appear and be remembered like the other tiles, so that the Library behaves the same throughout.
