# Languages panel in the Library

Status: agreed in conversation on 2026-12-23. Spec only, then built.

## Problem Statement

The Library lists 20 language sections (JavaScript to SQL) at the bottom, each a closed panel of its own. Once Software is open they are twenty more headings in one long column, with nothing to say that they belong together.

## Solution

- One panel called **Languages**, placed where the language sections are now (straight after Software). It holds the 20 language sections, each still a panel that opens and closes on its own.
- The Languages panel starts closed, like the language sections do now, so the Library's first view is unchanged except for one heading.
- Opening Languages shows its language panels, each closed or open as it was last left. Opening a language panel as before shows its tiles.
- Search still finds tiles in closed panels, including those inside Languages: a search opens the path to whatever it finds.
- Lessons that point at a tile in a language panel open its path first, as they do now for any closed section.
- Nothing else moves: the section order, the Templates and Connections placement, the pictures and the saved open/closed state keys (`mariner.library.<name>`) stay as they are; Languages keeps its own key.

## User Stories

1. As an author, I want the language panels grouped under one Languages heading, so that the Library's list is shorter.
2. As an author, I want to open Languages and then open only the languages I use, so that I see only what I need.
3. As an author, I want search to find a language's types even when Languages and that language are closed, so that nothing is hidden from it.
4. As an author, I want my open and closed choices inside Languages remembered between reloads, so that I set them once.
5. As a learner, I want lessons to work whatever I have collapsed, so that a lesson never gets stuck.

## Design Notes

- The grouping is knowledge the Library needs in one place: `packages/mariner/src/sections.ts` says which sections belong to Languages, next to where it says which types are in which section. `librarySections()` gains a `group` field on those sections; the flat order is unchanged.
- The playground's Library builds the Languages panel from those sections and nests them inside it. A panel's search reports whether anything in it was found, so the parent opens when a child has a match.
- Picture-taking checks that a tile is shown by walking up its ancestors, not only its own panel, so that a closed Languages hides the pictures of the languages inside it.
