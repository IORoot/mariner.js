# Sidebar footer, sharing and export

Status: agreed in conversation on 2026-12-24. SVG export was approved the same day, after a prototype (#114).

"The playground" is the web app. "Look" is what the screen calls the **Renderer** picked for a diagram. Points marked † were not discussed: they are defaults chosen while writing this, and are open to change.

## Problem Statement

Import and export are buttons inside a section of the Settings tab, where they are hard to find. A diagram can be shared by copying the page address, but nothing says so, and the person who opens it doesn't get the diagram's name or the look picked for it. Someone running the playground on their own machine gets an address that works for nobody else.

A picture can only be saved as a PNG, only of what is on screen, only at the screen's own resolution, and always as `diagram.png`. There is no JPEG, WebP, PDF or SVG.

## Solution

A footer at the bottom of the sidebar, on every tab, with three icons: Import, Export and Share.

- **Import** picks files, as it does today.
- **Export** opens a modal with a live preview, the options that apply, and one Download button. It saves a picture (PNG, JPEG, WebP, PDF or SVG) or code (this diagram, or all of them).
- **Share** copies a link straight away. Whoever opens it gets their own editable copy, with the same name and look.

## User Stories

### Footer

1. As a playground user, I want Import, Export and Share at the bottom of the sidebar, so that I can find them without opening Settings.
2. As a playground user, I want the footer on every tab, so that I don't have to change tab to use it.
3. As a playground user, I want it to stay put while a panel scrolls, so that it is always in reach.
4. As a new user, I want a tooltip on each icon, so that I know what it does.
5. As a screen reader user, I want each icon to have a name, so that I can tell them apart.
6. As a keyboard user, I want to reach and press each icon, so that I don't need a mouse.
7. As a playground user, I want the footer to go when I collapse the sidebar, so that the diagram has the room.
8. As a playground user, I want each action in one place only, so that I don't wonder whether two buttons differ.
9. As a playground user, I want my saved diagrams to stay in Settings, so that I can still open and manage them there.

### Import

10. As a playground user, I want to import `.mariner` and Markdown files from the footer, so that I can bring diagrams in.
11. As a playground user, I want to be told which files could not be read and why, so that I can fix them.

### Share

12. As an author, I want one click to copy a link to my diagram, so that I can paste it to someone.
13. As an author, I want to see that the link was copied, so that I know it worked.
14. As an author whose browser blocks copying, I want the link shown selected in a box, so that I can copy it myself.
15. As an author, I want the link to hold what is on screen now, so that my last edit isn't missing.
16. As an author, I want the link to carry the diagram's name, so that it doesn't arrive as "Untitled".
17. As an author, I want the link to carry the look I picked, so that others see the diagram as I do.
18. As an author running the playground locally, I want the link to use the public address, so that it works for others.
19. As an author, I want no server to receive my diagram, so that it stays between me and those I send it to.
20. As an author of a very large diagram, I want to be told when it is too large for a link, so that I don't send one that won't open.
21. As a recipient, I want the link to open the diagram without an account, so that I can see it at once.
22. As a recipient, I want a copy I can edit, so that I can build on it without changing the author's.
23. As a recipient, I want my own saved diagrams left alone, so that opening a link loses nothing.
24. As a recipient of a link made before this change, I want it to open as it always did, so that old links aren't broken.
25. As a recipient of a damaged link, I want a clear message, so that I know to ask for it again.
26. As a recipient of a malicious link, I want it refused before it fills my browser's memory, so that opening a link is safe.
27. As a recipient of a link naming a look my playground doesn't have, I want the diagram to open anyway, so that I still see it.

### Export: pictures

28. As an author, I want to preview the picture before I download it, so that I don't have to open the file to check it.
29. As an author, I want PNG, so that I have an exact picture.
30. As an author, I want JPEG, so that I have a small file that anything accepts.
31. As an author, I want WebP, so that I have a smaller file for a web page.
32. As an author, I want PDF, so that I can print the diagram or attach it to a document.
33. As an author whose browser can't make a WebP, I want it disabled with a reason, so that I don't get another format under that name.
34. As an author, I want SVG, so that I can enlarge the diagram or edit it in a design tool.
35. As an author, I want to export the whole diagram whatever is on screen, so that nothing is cut off.
36. As an author, I want the whole diagram seen from the angle I am viewing it at, so that the picture matches what I set up.
37. As an author, I want the whole diagram trimmed to its own shape, so that there isn't empty space round it.
38. As an author, I want to export exactly what is on screen, so that I can crop to a part.
39. As an author, I want my view left where it was, so that exporting doesn't lose my place.
40. As an author, I want 1×, 2× or 4×, so that the picture suits a chat message or a slide.
41. As an author, I want labels and lines to grow with the size, so that a large picture looks the same as a small one.
42. As an author, I want to see the size in pixels before downloading, so that I can pick the right one.
43. As an author, I want sizes my browser can't draw disabled, so that I don't get a blank or failed file.
44. As an author, I want Low, Medium or High quality for a JPEG, WebP or PDF, so that I can trade looks for file size.
45. As an author, I want only the options that apply to my format shown, so that I don't set something that does nothing.
46. As an author, I want SVG for every look, so that my choice of look doesn't decide how I can use the diagram.
47. As an author, I want handles and other editing marks left out, so that the picture is clean.
48. As an author, I want the file named after the diagram, so that I can find it later.

### Export: code

49. As an author, I want this diagram as a `.mariner` file, so that I can keep it with my project.
50. As an author, I want every diagram in one Markdown file, so that I have a backup I can import again.
51. As an author, I want to see how many diagrams "All diagrams" holds, so that I know what I am getting.
52. As an author with no saved diagrams, I want "All diagrams" disabled with a reason, so that I don't download nothing.

### Export: the modal

53. As an author, I want my last settings remembered, so that exporting again is quick.
54. As an author, I want to see that an export is under way, so that I don't press twice.
55. As an author, I want an error shown in the modal, so that I can change a setting and try again.
56. As an author, I want the modal to close when the download starts, so that I can get back to work.
57. As a keyboard user, I want to use the whole modal and leave with Escape, so that I don't need a mouse.
58. As someone on a narrow screen, I want the preview above the options, so that both are readable.

## Implementation Decisions

### Footer

- Below the panels and the messages, inside the sidebar, so that it collapses with it.
- The four buttons in Settings > Diagrams are removed. The tiles stay, and the section's description no longer mentions export.
- Icons are the ones those buttons have, with a new one for Share, in the sidebar's existing daisyUI button style.
- The "can't save your diagrams" messages say where to find export and sharing now.

### Share links

- A link is a snapshot in the address after the `#`, as now. There is no server, so a link can't be changed or revoked once sent.
- The Source stays where it is in the fragment, compressed as now. The name and look are added as further, optional parts. A link without them opens as it does today.
- The name and look are not written into the Source: the glossary says they are beside it.
- The page's own address carries the same parts, so that copying it still works. It is rewritten when the name or look changes, not only the Source.
- Share always uses the public playground's address, `https://ioroot.github.io/mariner-docs/playground/`. The page's own address keeps its own origin.
- Share builds the link from the text in the editor at that moment, without waiting for the address to catch up.
- An unknown look is ignored, and the diagram is drawn with the one its Source asks for.
- The name is untrusted text: it is only ever shown as text, and has a length limit†.
- A recipient who already has a saved diagram with the same Source, and the same name and look where the link has them, gets that one instead of a second copy. If any differs, it opens as a new diagram.†
- Expansion stops, and the link is refused as damaged, once the text passes 2 MB†. The limit is applied while expanding, not after. This fixes finding S2 of the 2026-12-23 audit.
- Share refuses to make a link for a Source over that limit, and says so.
- Success is a short "Link copied" message that is also announced to screen readers. If copying fails, a small box shows the link, selected.

### Export modal

- A daisyUI `modal`, with tabs for **Picture** and **Code**. It opens on Picture.
- Picture: preview on the left, options on the right as segmented choices (`join` with radio inputs).

| Option | Choices | Default | Shown for |
| --- | --- | --- | --- |
| Format | PNG, JPEG, WebP, PDF, SVG | PNG† | always |
| Area | Whole diagram, As on screen | Whole diagram | always |
| Size | 1×, 2×, 4× | 2× | PNG, JPEG, WebP, PDF |
| Quality | Low, Medium, High | High | JPEG, WebP, PDF |

- Code: two selectable cards, **This diagram** (`.mariner`) and **All diagrams** (Markdown, with the number of them). The files are what the buttons make today.
- Along the bottom: the file name, the size in pixels (for an SVG, that it scales to any size), Cancel and Download.
- Settings are remembered in the browser. The tab isn't.
- The preview is redrawn when Format, Area or Quality changes, as it shows all three. Only the latest one asked for is shown.
- Download shows a spinner and can't be pressed twice. It closes the modal on success. An error is an `alert` in the modal, which stays open.
- With nothing to draw, such as code with an error and no earlier picture, the Picture tab says why and Download is disabled.
- A file is named after the diagram, without characters that file systems refuse. "All diagrams" keeps its present name.

### Pictures

- The view's image export takes a format, an area, a scale and a quality. Calling it with nothing gives what it gives today, a PNG of the screen at the device's resolution: the AI connection, the saved pictures and users of the published library rely on that.
- 1× is one image pixel for each CSS pixel. 2× of what is on screen is what a Retina display shows today.
- Whole diagram, at 1×, is the diagram fitted to the view from the present yaw and pitch, then trimmed to what is drawn with a small margin†. It never zooms in further than focusing on a Node does, so that a tiny diagram isn't enlarged until its labels look minute beside it. It measures labels, Links and Heads as well as Nodes, as they can stick out.
- Platforms that are Collapsed stay so.
- The picture is drawn at the chosen size, not enlarged afterwards. In the pixel looks each drawn pixel covers a whole number of image pixels.
- The view's camera, size and selection are the same after an export as before, whether or not it succeeds, with nothing seen to move.
- The largest size allowed comes from what the browser's WebGL says it can draw. So does the largest canvas area, which some browsers cap and which is found by trying. Sizes past either are disabled, and a picture that still comes out blank is an error, not a file.
- A JPEG has no transparency. The backdrop is painted, as in a PNG.
- WebP is made by the browser, like PNG and JPEG. A browser that can't make one hands back a PNG instead of failing, so what comes back is checked: WebP is disabled there, with a reason. Safari has been one of these.
- WebP allows at most 16,383 pixels a side, so its largest size may be smaller than the others'.
- Traffic and other animation is a still, as now.

### PDF

- One page holding the picture, the shape of the picture and with no margin added, rather than A4 or Letter.†
- The picture inside is a JPEG at the chosen size and quality, so it doesn't stay sharp however far it is enlarged, and its labels can't be selected or searched.† If SVG is approved, a PDF of vector shapes can be looked at then.
- Size changes how sharp the page is, not how large it is: at any size, one CSS pixel is 1/96 inch.
- The file is written directly, as a PDF can hold a JPEG as it is. No new dependency.
- The diagram's name is the document's title, escaped.

### SVG

- SVG means real vector shapes, not a picture inside an SVG file. Labels are text.
- It is offered for every Renderer. The prototype (#114) showed all of them can be drawn, some with losses, which are accepted: shadows and textures, the pencil hatching of `colour-pencil`, and smooth gradients, which become flat bands.
- `tech` is drawn without the glow along its Links, which came out as solid slabs.
- `iso-pixel` is its drawn pixels as rectangles, so it enlarges as crisp squares.
- Traffic is drawn as still markers, as in a PNG. The prototype left it out.
- The exporter is our own, with no new dependency. Three.js's gave wrong colours, and let large Platforms cover what stands on them. Ours finds which face is seen at each point, drops hidden faces, merges neighbours in one plane and colour, reads colours from the real drawing, and paints in the order that was found.
- Small details must hold up when enlarged 5 times. In the prototype some were ragged, where faces cross or nearly touch: server fronts, the rims of cylinders, windows on round towers. This is to be fixed before release.
- A grid behind the diagram is drawn as lines. A backdrop texture isn't drawn: its colour is.†
- Icons on Nodes are included.†
- The page stays usable while a large diagram is exported, and the modal shows it is under way. In the prototype 300 Nodes took 3 to 8 seconds and froze the page.
- Area applies; Size and Quality don't.
- An SVG holds no scripts and loads nothing from elsewhere. Everything from the Source is escaped.
- It is its own ticket and pull request, after the rest. Until then the modal doesn't offer SVG.

### Order of work

1. Footer, sharing with the expansion limit, the export modal, PNG, JPEG, WebP and PDF.
2. The SVG prototype: done, and approved.
3. SVG export, in its own pull request.

## Testing Decisions

A good test here puts something in through a public function and looks at what comes out. It doesn't look at how the modal is built or which functions were called. The project's rules apply: few, fast tests, extending those there are, and no browser tests.

- **Share links** (extend the share test): the code, name and look come back exactly; a link in the old form still opens; a damaged link is refused; one that expands past the limit is refused.
- **Which diagram opens** (extend the saved diagrams test): a link's name and look are used, and a matching saved diagram is reused.
- **Picture sizes** (one new test of a pure function): the size in pixels for both areas at each scale, and which scales are too large.
- **PDF** (one new test): a JPEG and a title in, and out comes a PDF with one page of the right size, that JPEG unchanged, and a title with brackets or accents intact.
- **SVG** (one new test): shapes and Labels in, and out comes an SVG with a hidden shape left out, the nearer of two shapes painted last, and Label text escaped.

Prior art: the playground's `share` and `saved-diagrams` tests, and the `resolution` test in the Three.js base, which checks arithmetic without a browser.

**By running it**, with `pnpm drive`: press each footer icon, go through the modal, download each format and open the files; and `pnpm drive smoke`, as the renderers' shared code changes.

**Not proven by any of this:** how an SVG opens in Figma or Illustrator, and copying in every browser. Andy tries an SVG in his own design tool.

## Out of Scope

- Links that update, expire or can be revoked, and anything else that needs a server or accounts.
- View-only links.
- A menu for sharing to particular apps.
- Transparent backgrounds.
- Pictures of every diagram at once.
- A size typed in by hand, and quality as a number.
- PDFs of several pages, on a set paper size, or with vector shapes.
- Video and animated pictures.
- Copying a picture to the clipboard.

## Further Notes

- The public playground may be older than a local one. A link made locally that uses something not yet published won't draw properly there until it is.
- Background settings (colour, grid and texture) belong to the browser, not to the diagram, so a link doesn't carry them. The recipient sees the diagram on their own background. This was found while writing the spec.
- The largest template makes a link of about 2,000 characters. Very large diagrams make long links, which some chat apps cut short.
- `CHANGELOG.md` gets lines under `New features` in the same pull request.
