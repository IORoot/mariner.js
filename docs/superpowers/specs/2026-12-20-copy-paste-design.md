# Copy and paste objects

## Problem Statement

Repeating an object in a diagram means writing its statement again by hand, copying its label, look and colours, and placing it. In an editable view this is slow, and it is the most common way a diagram grows.

## Solution

In an editable view, Cmd-C (Ctrl-C elsewhere) copies the selected object, and Cmd-V (Ctrl-V) places a copy of it two units from the original. The copy is a full statement: it keeps the original's type, label, look, colours, icons and other platforms, and gets the next free id of its type.

## User Stories

1. As a diagram author, I want Cmd-C and Cmd-V to copy an object, so that I can repeat one without retyping it.
2. As a diagram author, I want the copy placed two units from the original, so that it sits next to it at a predictable distance.
3. As a diagram author, I want the copy to keep the original's label, look and colours, so that it looks the same.
4. As a diagram author, I want each paste to make a new object, so that I can paste several copies.

## Implementation Decisions

- **Clipboard.** The clipboard holds the id of the copied object. It lives in the editor's key handling, for the life of the view. It is not the system clipboard.
- **What is copied.** An object: a node that is not a platform and has no block. Platforms and nodes with contents are not copied, and Cmd-C does nothing for them.
- **Where the copy goes.** Two units to the right of the original's edge, at the same height, inside the same container. If another object is already there, the usual overlap resolution moves the copy clear, as it does for an added node.
- **Repeated pastes.** Every paste copies the same clipboard object, so the copies stack outward from the original as overlaps are resolved. Copying a copy is done by copying it first.
- **Text.** The copy is the original's statement text, with its id replaced. It is written on the line after the original. Placement attributes are rewritten by the same placement path as a move, so a copy never keeps `right-of` or `at` from the original.
- **Edit.** A new `duplicate` edit takes the id of the object to copy. It is a text edit, so the existing text-in, edit, text-out pattern covers it.
- **Ids.** The copy's id is `<type><n>`, with the lowest `n` that is free, as for an added node.

## Testing Decisions

- One text-edit test in the core edit tests: duplicating an object writes its copy on the next line, with the next free id and the same label, and places it two units from the original.
- Behaviour in the editor is checked by hand in the playground, not by a screenshot test.

## Out of Scope

- Copying platforms, or nodes with contents.
- Copying links, or copying to the system clipboard.
- Pasting into another diagram.
