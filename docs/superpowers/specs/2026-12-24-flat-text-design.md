# Flat text on the diagram

Status: agreed in conversation on 2026-12-24. Built in #129, #131 and #132.

Second of four changes agreed together: [version](2026-12-24-playground-version-design.md), this, [spacing](2026-12-24-spacing-design.md) and [auto-arrange](2026-12-24-auto-arrange-design.md). Points marked † were not discussed: they are defaults chosen while writing this, and are open to change.

## Problem Statement

An author can't write on the diagram itself. A Label belongs to a Node or Link, always faces the screen, and stays the same size however far the view is zoomed. There is no way to put a heading over an area or leave a note beside something as part of the scene.

## Solution

A new Entity type, `text`. It is an Object that is only words, lying on the ground and seen at the same angle as everything else. It has an id, a position, a size and a style like any other Object, and its words are its Label, written in Markdown or HTML in the Properties panel.

```mariner
text note1 "**Remember**\nback up nightly" [size: 20x8, text-color: navy]
```

## User Stories

### Adding and writing

1. As an author, I want to add text from the Library, so that I can write on the diagram without learning the syntax.
2. As an author, I want new text to appear with sample words, so that I can see it and find where to change it.
3. As an author, I want to write its words in Markdown, so that I can use bold, headings and lists quickly.
4. As an author, I want to write its words in HTML, so that I can control the formatting more closely.
5. As an author, I want to edit the words in the Properties panel, so that it works as it does for Labels.
6. As an author, I want to write text by hand in the Source, so that I can work without the mouse.
7. As an author, I want it to have an id I can rename, so that I can refer to it.
8. As an author using the AI connection, I want the AI to know about `text`, so that it can annotate a diagram for me.

### Looks

9. As an author, I want the words to lie on the ground at the diagram's angle, so that they look part of the scene.
10. As a viewer, I want text to zoom and turn with the diagram, so that it stays in its place among other things.
11. As a viewer, I want a tall Object in front of text to hide it, so that depth looks right.
12. As an author, I want to set the text's size, colour, font and padding, so that a heading looks different from a note.
13. As an author, I want an optional background, so that I can make a box that stands out.
14. As an author, I want no background to begin with, so that plain words are just words.
15. As an author, I want the words readable on any Renderer's ground, so that I needn't choose a colour each time.
16. As an author, I want text in every Renderer, so that changing the look doesn't lose my notes.

### Size

17. As an author, I want to drag any side of the box, so that I can make it wide or tall as the words need.
18. As an author, I want words to wrap inside the box, so that I needn't break lines by hand.
19. As an author, I want a mark where words don't fit, so that I know some are missing.
20. As a viewer on another machine, I want the box to be the size its author gave it, so that the layout doesn't depend on my fonts.

### Behaving like an Object

21. As an author, I want to move, turn, duplicate, copy, paste and delete text, so that I needn't learn another way of working.
22. As an author, I want to select several texts and Objects together, so that I can move a group.
23. As an author, I want text to stand on a Platform and move with it, so that a heading stays with its area.
24. As an author, I want to connect a Link to text, so that a note can point at something.
25. As a viewer, I want Links to go round text, so that the words stay readable.
26. As an author, I want edits to text to be undone like any other, so that mistakes are cheap.
27. As an author, I want text in the Infra list, so that I can find it.
28. As an author, I want to make the whole text a link, so that a note can lead to a page or another diagram.

### Sharing and safety

29. As an author, I want text in every picture I export, so that my notes aren't lost.
30. As an author, I want text drawn sharply at 2× and 4×, so that I can read it on a slide.
31. As a recipient of a shared diagram, I want its text unable to run or load anything, so that opening a link is safe.
32. As a user of the published library, I want `text` to work in embedded diagrams, so that docs can use it.

## Implementation Decisions

### The type

- One generic Entity type, `text`, in the starter Pack. There is no separate comment type.
- It is an Object, not a Platform. It holds nothing.
- Its default size is 16 × 6 Units. The Map wants a height of at least 1, so it has that for picking and routing, but it is drawn flat, just above what it stands on.†
- The Library lists it in Standard, near the top. It doesn't wait at the end of the section.
- Text added from the Library or the playground's menus is written with the Label `Text`. Text written by hand without a Label shows its id, as every Node does.
- Its colours are written as `text-color` and `text-bg`, the same as a Label's.†

### The words

- They are the Node's Label. There is no new attribute and nothing new in the Map's schema.
- The same Markdown and HTML is allowed as in a Label today, cleaned by the same code. Images, scripts, and anything that loads or lays itself out over the page stay out.
- Text is left-aligned and starts at the top. HTML's `text-align` still works.†
- `text-size`, `text-color`, `text-bg`, `text-font` and `text-padding` apply. The Header's settings for every Label apply to it as well.†
- `text-size` is in the px it would be at zoom 1, where a Unit is 8 px. It then grows and shrinks with the view.
- `text-position` and `text-offset` place a floating Label, so they do nothing here. They aren't an error, as the Header can set them for every Label, but the Properties panel doesn't offer them for text.†
- With no `text-color`, the colour is chosen to stand out from the background, or from the Renderer's ground or Platform if there is none.†
- `href` and `opens` make the whole text clickable. A link inside the words is underlined but can't be clicked on its own.†
- In a read-only view, a click on such text follows its link. In an editable view a click selects it, and a click when it is already the only thing selected follows, so that it can be edited without leaving. A drag never follows, Cmd/Ctrl-click only changes the selection, and the link can be reached and followed by keyboard in both.

### Drawing

- The shared Three.js base draws it, once, for every Renderer. Text no longer goes through the overlay that draws Labels, so it isn't shown twice.
- The words are laid out by the browser and painted onto a surface in the scene, reusing what paints Labels into pictures today.
- They are painted finely enough to stay sharp at the zoom being shown, up to a limit on memory, and again for an export at its size.
- `iso-pixel` draws the words smooth, not in its large pixels, as they couldn't be read. Its depth still hides them behind Objects.†
- Words are painted again when the text, size, style or Renderer changes, or a font finishes loading, and not on every frame. A change to something else, such as a live value, keeps what is painted.
- What doesn't fit is cut at the box's edge, with an ellipsis in the last visible line.
- Turning the Node turns the words. Seen from the other side of the diagram they are upside down, which is accepted.
- The Top view's Flip leaves text readable.
- PNG, JPEG, WebP and PDF pictures get it from the scene. SVG export, if it is merged by then, draws it as real text at the same slant; if not, that is part of the SVG ticket.†

### Editing

- Objects are resized today by one size that keeps their proportions. Text instead has a handle on each side, as a Platform does, and each side moves alone. It can be from 2 to 64 Units each way, as Objects can.
- Resizing changes the box, not the size of the letters.
- Moving, dropping clear of other Objects, standing on Platforms, copying and Links are the same as for any Object.

### Documentation

- `text` joins the glossary, the package's README, the AI's syntax reference and the example of all entities.

## Testing Decisions

A good test puts Source or an Edit in through a public function and looks at the Map or Source that comes out. The project's rules apply: few, fast tests, extending those there are, and no browser tests.

- **Parsing** (extend the parse test): `text` with a size, look and Label of several lines comes out in the Map as written, and can be the end of a Link.
- **Editing** (extend the edit test): adding text writes the sample Label; moving one side changes only that measure; changing the words keeps quotes and line breaks intact.
- **The lists of types** in the starter Pack and `iso-lowpoly` tests gain it, as the project's rules ask.

**By running it:** `pnpm drive smoke` and `pnpm drive sheet` for text in every Renderer; then turned, zoomed right in and out, behind an Object, on a Platform, with too many words, with a background, and in a picture at 1× and 4×.

**Not proven by any of this:** that text looks the same with another machine's fonts.

## Out of Scope

- Comment threads, authors, replies and resolving.
- Images inside text, tables, and page layout with HTML.
- Typing directly on the diagram.
- A box that grows to fit its words.
- Text that always faces the reader; a Label does that.
- Text on the side of an Object, or standing upright.

## Further Notes

- The largest risk is sharpness: words on a slanted surface in every Renderer, at every zoom. It should be tried in one modelled Renderer and in `iso-pixel` before the rest is built.
- `CHANGELOG.md` gets a line under `New features` in the same pull request.
