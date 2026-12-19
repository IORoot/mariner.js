# One home for each Attribute and Setting

Status: ready-for-agent

Terms are those of `GLOSSARY.md`.

## Problem Statement

Every recent feature has been a new Attribute, and adding one means restating it in about eleven places: how it is read, what the Source's statement holds, how it is carried into the Map, how the Map is validated, how an Edit writes it, and how it is taken away again. Nodes, Links and the Header each do this their own way.

Missing one place fails quietly, and the person writing the diagram pays for it:

- A Link is rewritten whole from a second list of its Attributes, so one left off that list is deleted from the Source by any drag or restyle.
- One left out of the Map's schema disappears from the Map without an error.

Editing a Link also reorders its Attributes and discards the writer's spacing, although editing a Node leaves both alone.

## Solution

Each Attribute and Setting is defined once, in one module, which says how it is read from the Source, carried into the Map and written back. Nodes, Links and the Header all use it.

A writer sees one change: editing a Link now alters only what was touched, as editing a Node already does. Everything else behaves as before.

## User Stories

1. As a diagram writer, I want a Link to keep its Attributes in the order I wrote them when I restyle it, so that my Source still reads the way I wrote it.
2. As a diagram writer, I want a Link's spacing left alone when I change its colour on screen, so that hand-aligned lines stay aligned.
3. As a diagram writer, I want a Link's other Attributes untouched when I drag or reshape its Route, so that I never lose a setting by moving something.
4. As a diagram writer, I want changing a Link's direction to alter only its arrow, so that the rest of the line stays as typed.
5. As a diagram writer, I want changing a Link's Label to alter only the Label, so that its Attributes stay as typed.
6. As a diagram writer, I want moving a Loose end to alter only where it is written, so that the rest of the line stays as typed.
7. As a diagram writer, I want a new Attribute on a Link added after the ones already there, so that it works like adding one to a Node.
8. As a diagram writer, I want the brackets removed when a Link's last Attribute goes, so that no empty `[ ]` is left behind.
9. As a diagram writer, I want comments on a line to survive every Edit, so that my notes are safe.
10. As a diagram writer, I want every diagram I have already written to read exactly as before, so that nothing breaks.
11. As a diagram writer, I want the same error message, line and column for the same mistake, so that what I have learnt still holds.
12. As a diagram writer, I want a changed Setting to leave the rest of the Header as typed, so that my other Settings are not reformatted.
13. As a diagram writer, I want a changed Node Attribute to leave the others as typed, so that nothing regresses.
14. As a playground user, I want the properties panel and Settings to look and work as before, so that nothing has to be relearnt.
15. As a playground user, I want resetting a style to take off exactly what it took off before, so that placement and Route are not lost.
16. As a playground user, I want Undo to step back over a Link Edit as one step, so that history behaves as before.
17. As a person embedding a diagram, I want the Map JSON unchanged, so that nothing that reads it needs changing.
18. As a Renderer author, I want the Map unchanged, so that no Renderer needs changing.
19. As a maintainer, I want to add an Attribute by writing one definition, so that I cannot forget a place.
20. As a maintainer, I want a new Setting defined the same way as a new Attribute, so that there is one thing to learn.
21. As a maintainer, I want a Look Attribute usable on Nodes, Links and the Header from one definition, so that the three cannot drift apart.
22. As a maintainer, I want each definition to say which of Nodes, Links and the Header accept it, so that the accepted set is visible in one place.
23. As a maintainer, I want repeating Attributes, such as `icon`, handled by the same definitions, so that there is no second path for them.
24. As a maintainer, I want families, such as `color.body`, handled by the same definitions, so that there is no second path for them.
25. As a maintainer, I want bare flags, such as `collapsed` and `crisp`, handled by the same definitions, so that there is no second path for them.
26. As a maintainer, I want Placement and Route Attributes read and written by the same definitions, so that nothing is left on the old path.
27. As a maintainer, I want one place that knows how to add, change and remove an item in a comma-separated list, so that a fix there fixes Nodes, Links and the Header.
28. As a maintainer, I want each value rule, such as what counts as a colour, written once and used for both reading and Edits, so that the two cannot disagree.
29. As a maintainer, I want a test that fails when a new definition has no example, so that no Attribute goes untested.
30. As a maintainer, I want the attribute-by-attribute tests replaced by one over all definitions, so that the test suite stays small.
31. As an agent working in the codebase, I want to find everything about an Attribute in one module, so that I do not have to trace it across many.

## Implementation Decisions

**One module owns Attributes and Settings.** It lives in `core`. Each definition covers:

- the name as written, and which of Node, Link and Header accept it
- its value rule and the error message for a value that breaks it
- where it goes in the Map
- how it is written back, or removed

**It owns statement rewriting too.** Adding, changing and removing an item in a `[ ]` list or in the Header is one piece of behaviour. The two existing sets of add and remove helpers for Nodes, the whole-line Link writer and the Header's own editing are replaced by it.

**Link Edits become surgical.** The second copy of a Link's Attributes is deleted. An Edit changes only the arrow, end, Label or Attribute it concerns. A new Attribute goes after the existing ones.

**Every kind of Attribute goes through it**: single values, repeating ones, families, flags, and those that work together. The definitions cover reading and writing only. Deciding what to write when something moves, is resized or is rerouted stays where it is.

**The Map and its schema do not change.** How a definition fills the Map is free; what comes out is not. A definition and the schema must not be able to drift silently: the round-trip test below is what guards this.

**Accepted text and errors do not change.** Existing quirks are kept, for example that an Object's colours refuse opacity while a Link's colour and the Label colours accept it.

**Attributes come from inside mariner only.** Packs and plugins cannot register their own.

**The panel, Settings and Edit interface do not change.** Callers of the Edit interface ask for the same Edits.

**Two steps, in order:**

1. Restructure with behaviour unchanged, Link writing included. Any difference in output is a bug.
2. Make Link Edits surgical. Test expectations that relied on the old order change here, and only here.

## Testing Decisions

A good test goes through the public interface, text in and Map or text out, and says nothing about how definitions are stored.

**Seam: the two existing public entry points**, parsing a Source into a Map and applying an Edit to a Source. No new seam.

- **One round-trip test over every definition.** Each definition has an example value. For each place that accepts it: the Source parses, the value appears in the Map, an unrelated Edit leaves it in the text, and removing it restores the original Source, except for the exemptions below. A definition without an example fails the test; one with neither a `remove` Edit nor a `noRemoval` reason fails it too. This may read the module's list of definitions to know what to cover; it asserts only on text and Maps.
- **Removal exemptions.** No Edit takes these away, so each states a `noRemoval` reason and the test checks only that it parses and survives an unrelated Edit:
  - Node geometry, rewritten by move, resize and rotate and never removed: `at`, `nudge`, `right-of`, `left-of`, `above`, `below`, `gap`, `z`, `rotate`, `size`, `also-in`.
  - Link `from` and `to`: `reshape` rewrites a side from where the line runs and never leaves it unwritten.
  - Header `renderer` (no Edit exists for it) and `camera` (save-view only writes one).
  - `crisp` is removable, but removing it restores a remainder (`icon: cloud on top`), not the original Source, so its example states what is `left`.
- **Surgical Link Edits:** extend the existing Link text-edit tests with unusual order and spacing that must survive.
- **Unchanged behaviour:** the existing Map snapshot tests and text-edit tests pass untouched after step 1.
- **Pruning:** delete the attribute-by-attribute cases in the text-edit tests that the round-trip test covers. Keep those testing geometry, such as moving, resizing and routing.

Prior art: the Map snapshot tests in `core`'s parse tests, and the text-in, Edit, text-out tests in its edit tests.

## Out of Scope

- Attributes registered by Packs or plugins.
- Any change to the Map JSON.
- Building panel or Settings controls from definitions, and the duplication between them.
- Changing what text is accepted, including the colour quirks.
- The other candidates in the architecture review: editing the on-screen Source, the drawing contract, the node walk, Look resolution, redraw bookkeeping and the Platform check.

## Further Notes

- Known limits of this step. Each definition's `places` is documentation: nothing reads it to accept or refuse an Attribute. The Look is defined once as a list of keys with their places and examples, but is still a separate definition for Nodes, Links and the Header, sharing that list. A Link's attribute is still restated in `LinkValues` and in the Edit that writes it.

- The rule that edits keep the writer's formatting is already in the main design spec (§4.5 and §10); step 2 brings Links up to it.
- Value rules that accept commas (`via`, `text-padding`, `text-offset`, `camera`) rely on a comma only starting a new item when a name follows it. That rule must survive the restructure.
