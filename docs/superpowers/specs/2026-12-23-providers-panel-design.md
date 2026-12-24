# Providers panel in the Library

Status: agreed in conversation on 2026-12-23. Spec only, then built.

## Problem Statement

The Library lists Azure, AWS and Google Cloud as three separate panels, between Connections and Software. They are the three cloud providers, but nothing says so, and they take up three headings in the main column.

## Solution

- One panel called **Providers**, placed where Azure is now (after Connections). It holds the Azure, AWS and Google Cloud panels, in that order, each still a panel that opens and closes on its own.
- Providers starts closed, like Languages does.
- Search, pictures, lessons and remembered open/closed choices work exactly as they do for Languages.
- Nothing else moves: the flat section order in `packages/mariner/src/sections.ts` is unchanged.

## Design Notes

- Groups are no longer one hard-coded name. `packages/mariner/src/sections.ts` lists each group and its member sections, and `librarySections()` sets `group` on each member. Languages is derived from the language Pack as before; Providers lists the three cloud Packs.
- The playground already nests any group it is given, so the Library code needs no new behaviour.
