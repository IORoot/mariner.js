# Nestable marker and click-to-add in the Library

Status: agreed in conversation on 2026-12-23. Spec only, then built.

## Problem Statement

Some Library types can hold other things (a PHP class holds its methods), but the Library gives no sign of it. Adding an item means dragging it, even when the author only wants it on the diagram.

## Solution

- A type that can hold other things (`holds`) shows the word "Nestable" in small text in the top right corner of its tile. The tile's tooltip says the same in words.
- Clicking a tile (or pressing Enter/Space on it) adds that type to the diagram at the centre of the visible diagram, as a drop there would. If the centre is on a node that holds things, it goes inside, as a drop does now. This applies to entity types and to the six connection looks, which add a line on the ground at the centre.
- Dragging works exactly as before. A drag that ends over the diagram is not also a click.
- Template tiles keep their current behaviour: they open on click.

## User Stories

1. As an author, I want to see which Library types hold other things, so that I know what I can nest.
2. As an author, I want a click to put a type on the diagram, so that I don't have to drag it.
3. As a keyboard user, I want Enter or Space to add a type, so that I can use the Library without a pointer.
4. As an author, I want dragging to keep working as it does, so that I can still place things exactly.
