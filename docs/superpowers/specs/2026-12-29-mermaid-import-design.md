# Import a Mermaid diagram — design

## Problem Statement

I have diagrams written in Mermaid. To see one in Mariner I have to write it again by hand.

## Solution

Import, in the playground's Files settings, opens a dialog with a box to paste Mermaid into. It becomes a new Saved diagram, written as Mariner Source and opened. Files are chosen from the same dialog.

## User Stories

1. As a playground user, I want to paste a Mermaid flowchart and get a Mariner diagram, so that I don't write it twice.
2. As a user, I want the open diagram left alone, so that an import never costs me work.
3. As a user, I want nodes to become the things their labels name (Redis, Load Balancer, S3), so that the result looks like infrastructure and not boxes.
4. As a user, I want subgraphs to become Platforms, so that the structure is kept.
5. As a user, I want line styles, heads and labels kept, so that Links mean the same.
6. As a user, I want to paste a whole Markdown page or a ` ```mermaid ` block, so that I needn't trim it.
7. As a user, I want to be told what couldn't be read and on which line, with my text kept, so that I can fix it.

## Implementation Decisions

- `packages/playground/src/mermaid.ts` turns the text of one flowchart into a `NewDiagram`. It is a pure function. No dependency on `mermaid`: it is large, and its parsed form is not a public API.
- Only `flowchart` and `graph`. Any other kind is refused by name.
- Each `mermaid` block of pasted Markdown is a diagram, found by the scanner that finds `mariner` blocks in files. The name is the front matter's `title`, else the heading above the block, else "Untitled".
- Entity types: a decision (`{ }`) is a `diamond`. Otherwise the longest registered name (or product name, or common short form such as Postgres, K8s, LB) in the label's first line wins, if at most two other words are there, so that sentences aren't matched. Otherwise the outline decides: cylinder to `database`, circle to `sphere`, all else `rectangle`.
- Subgraphs take a type the same way, but only one that holds others; else `zone`.
- Ids are kept where Mariner allows them, else changed and kept unique, with the original as the label.
- A node belongs to the first subgraph to close that mentions it, as in Mermaid.
- Left out: colours and classes, clicks, direction (Mariner lays out left to right), and invisible links.
- The result goes through the same `keep` as an imported file.

## Testing Decisions

- One test file: Mermaid in, Source out, which must also parse. Plus what is refused.
- The dialog is checked by hand with `pnpm drive`.

## Out of Scope

- Sequence, class, state, ER, architecture and other kinds of Mermaid diagram.
- `.mmd` files, and `mermaid` blocks in imported Markdown files.
- Exporting to Mermaid.
