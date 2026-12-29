# Changelog

## 0.8.1 (2026-12-29)

Auto arrange lays out a diagram for you, Mermaid flowcharts can be imported with a flat shape for each of theirs, and live values and labels have new looks.

### New features

- Live values under a label are now drawn as bars by default.
- Live data templates: lay out a label's live values in your own HTML, with `live-template` or in the Settings and Properties panels. Label HTML can now also use tables, SVG shapes, `<style>` and layout CSS.
- `docker compose up` runs the playground on `localhost:8800`, with MCP and live data.
- Labels can be callouts: a rounded box with a dotted line up to its object, set with `text-style: callout` or in the Settings panel's Labels section, with a line as long as you like.
- The label of a selected or hovered object comes to the front.
- Auto arrange, at the top of the playground's Infra tab, lays out the whole diagram or only what is selected: horizontally, vertically, as a tree or in a grid, with as much space between things as you choose. It can also change only the spacing of the layout there is. It is also an MCP tool.
- Paste a Mermaid flowchart into the playground's Import to get it as a Mariner diagram, each node in its own shape.
- 52 flat shapes in the Library's Shapes, one for each of Mermaid's flowchart shapes: `flat-diamond`, `flat-document` and the rest. Their words are written on top, and each side can be dragged. The label's Style, in the Properties panel or for all labels in Settings, is now `on shape`, `standard` or `callout`.

### Changes

- Whether platforms have a top label is now with the other label settings: the Properties panel's Label style, and the Settings panel's All labels.
- `deboss` is now `top-label`, as are its settings (`top-label-size`, `top-label-align`, `top-label-color`). Diagrams written with the old names still work, and take the new one when the setting is changed. In the API, the Map's fields and the edits are renamed too: `debossSize` is `topLabelSize`.
- Edits and live values redraw much faster in every renderer: only what changed is drawn again.
- Platforms have rounded corners of 2 Units unless the diagram says otherwise; `platform-radius: 0` keeps them square.

### Bug fixes

- Diagrams with large platforms no longer freeze the browser in Iso Low Poly, which took seconds over each redraw to round the platforms' corners.
- A platform's name sits evenly from the edges of its top face, with its letters as far from the front edge as from the sides.

## 0.8.0 (2026-12-28)

Platforms can be any depth and have rounded corners, and playground links show a picture where they are shared.

### New features

- Platforms can be any depth down to flat, and can have rounded corners: for the whole diagram, or one Platform at a time.
- A link to the playground shows a picture and a description where it is shared.

### Bug fixes

- The levels and layers stack stays in the bottom right corner when the properties panel or metrics list opens.

## 0.7.1 (2026-12-28)

Tidies the playground's sidebar and live data list, adds Hide labels, and fixes nestable objects staying large once emptied.

### New features

- Under `pnpm dev`, a Live button shows in the playground's sidebar while live data is arriving.
- A Hide labels switch in Settings, Config takes every name off the diagram. The `labels: false` render option now hides platform names too.

### Bug fixes

- A nestable object goes back to its own size when the last thing on it is deleted or dragged off, instead of staying as big as its platform.

### Changes

- The live data list says when it was checked and updated once, at the top, not on every metric.
- The live data list keeps each metric's thresholds under a Thresholds heading you open.
- The playground's live data list is at the bottom left, with smaller switches.
- The playground's AI button has a sparkle icon, which gently pulses while the tab is connected.
- The Diagrams button is now Open intro panel, at the top of Settings.
- Pin view, Re-centre view and Clear sit at the right of the toolbar.
- The undo and redo buttons are at the bottom of the History tab.
- The Keyboard section of Settings lists the shortcuts it was missing, grouped under Keys and Mouse.
- Background, All labels and Colour themes are together in a new Design section of Settings, with the platform label settings from Config under Platforms.
- Settings is a sidebar tab again. Import, Export and Share have moved to the top of its Files section (was Diagrams), and the footer is gone.
- The playground starts with the performance panel off. Turn it on with its switch or `P`.
- A code object with others inside it no longer shows its small model in the corner, where it covered the lettering.

## 0.7.0 (2026-12-27)

Adds levels and layers in one diagram, dimming around a selection, and platform names written on their top faces.

### New features

- One diagram can hold several levels, such as floors or buildings, each with layers, such as network and power: write `level "name" {` and `layer "name" {` blocks and switch with the stack of plates bottom right. The playground edits, lists and exports what is on screen, and has an "Office building" template.
- A plain click on an object or connection dims everything outside what it lights, so you can see what it connects to. Selecting a platform dims everything not on it. Turn it off with the `dimming` option (or the playground toggle), choose direct neighbours or the whole chain with `dimReach`, and set the opacity of the rest with `dimOpacity` (default 0.2). Escape or a click on empty ground clears it.
- Every platform has its name written flat on its top face, along its bottom-right edge. It is on by default, in diagrams already written too: turn Platform labels off in Settings, Config (`deboss: off`), or for one platform in its properties. Set the letter size with Platform label size there (`deboss-size: 3`, in units; 2 unless said). Align it left, center or right and colour it (`deboss-align`, `deboss-color`), there for all or in one platform's properties.

### Changes

- Sorts a node's properties panel into collapsible sections: Label style, Body style, Icons and Settings.
- The Azure Network Security Group is a calmer periwinkle blue.

## 0.6.0 (2026-12-26)

Azure gains nine new objects, and the Network Security Group is now a platform.

### New features

- Azure has nine new objects: Recovery Services vault, MySQL flexible server, Public IP address, Network Interface, NSG rule, Route Table, Availability Set, App Service plan and Log Analytics query pack.

### Changes

- The Azure Network Security Group (`azure-nsg`) is now a platform, so NSG rules can sit inside it. A diagram that gives it `color.accent`, `color.light` or an icon `on deck` no longer parses.

## 0.5.4 (2026-12-25)

Quick drags, resizes and drops now stay where you let go.

### Changes

- A platform's `size` is no longer capped at 500 units a side, so platforms can grow very large.

### Bug fixes

- Keeps a quick drag, resize or drop from the Library where you let go, instead of undoing it.

## 0.5.3 (2026-12-25)

Labels use installed fonts, so the package no longer ships the Departure Mono font file.

### Changes

- Draws labels in installed fonts (Courier New, then Verdana) instead of the bundled Departure Mono, so the package no longer ships a font file.

## 0.5.2 (2026-12-25)

Reset view now goes back to where the view started.

### Bug fixes

- Makes "Reset view" go back to the Header's saved camera, or the one the page set with `view.setCamera()`, instead of the default one.

## 0.5.1 (2026-12-25)

Moves Settings to a cog button in the sidebar footer; the library itself is unchanged.

### Changes

- Moves Settings out of the tabs into a cog button at the bottom left of the sidebar, beside Import, Export and Share, which now sit on the right.

## 0.5.0 (2026-12-25)

Locks down MCP, icon loading and oversized diagrams.

### Bug fixes

- Limits a size to 500 units a side, and positions, via points, loose ends, gaps and heights to 2,000 units in either direction, so a shared diagram cannot freeze the tab.

### Changes

- Requires `MARINER_MCP_HOST` to connect to MCP from another machine.
- Loads playground Icons only from registered names, image data in the Source, its own files, jsDelivr and the Icon picker's CDN, and says so when it leaves one out.

## 0.4.3 (2026-12-24)

Adds recoloured built-in looks, the types for extending Mariner, and the labels' font.

### New features

- Adds `recolourRenderer(from, changes)`, which draws a built-in look in your own colours, under its own name or a new one.
- Exports the types for extending Mariner: `Renderer`, `RendererEvents` and `ViewState` for a renderer, and `Gadget`, `Brush` and `Paint` for drawing an Entity type.

### Bug fixes

- Publishes the labels' pixel font with the package. Without it, sites built with webpack or Rspack, such as Docusaurus, failed to build, and others drew labels in another font.

## 0.4.2 (2026-12-24)

Adds sharing and export, a layout for phones, and flat text on the diagram.

### New features

- Gives phones, upright or on their side, full-width Diagram and Edit panes with a persistent switch, keeps diagram controls and Export/Share reachable, and preserves the resizable desktop workspace and its preferences.
- Keeps this changelog: every change is listed here when it is merged, and under its version when it is released.
- Puts Import and Export at the bottom of the playground's sidebar, on every tab. Export opens a window with a preview of the picture, and names the file after the diagram.
- Exports the whole diagram, trimmed, or what is on screen, as a PNG at 1×, 2× or 4×. `view.exportPng()` takes the same choices as `{ area, scale }`.
- Exports a JPEG or a WebP as well as a PNG, at low, medium or high quality. `view.exportPng()` takes them as `{ format, quality }`.
- Exports an SVG of vector shapes, with labels as text, in every renderer. `view.exportPng()` makes one with `{ format: "svg" }`.
- `view.exportPng()` takes a `signal` that stops it, and rejects if a custom renderer gives another format than the one asked for.
- Exports a PDF from the playground: one page in the shape of the picture, titled with the diagram's name.
- Puts the diagram's name and picked renderer in the playground's address, so a copied link opens with both, and refuses a link that expands past 2 MB.
- Adds Share at the bottom of the playground's sidebar, which copies a public link to the diagram on screen, with its name and renderer.
- Adds `text`: words in Markdown or HTML that lie on the ground as part of the diagram, for a heading over an area or a note beside something. It is in the Library's Standard section.
- Shows the version of Mariner beside the logo in the playground, as a link to the changelog.
- Fits the welcome, Export and Share windows to smaller screens, with readable diagram tiles and reachable touch controls.

### Bug fixes

- Shows the Mariner version in the playground's header pill, instead of the placeholder text.
- Keeps editing panels usable on short screens, fits colour-theme swatches to the sidebar, and bounds icon pickers without CSS anchor support.
- Shows whole lines in the playground's performance panel, with the graph beside them, and all five sidebar tabs at the sidebar's narrowest.
- Keeps the welcome window's title clear on phones, with the code typed over the diagram below it, and opens it at the top.
- Bounds diagram properties, live metrics and icon pickers to narrow and short panes, with scrolling and reachable touch controls when overlays coexist.
- Lets touch gestures on Library tiles scroll naturally, while preserving tap-to-add and mouse dragging onto the diagram.
- Shows strikethrough and rules in the labels of exported pictures, keeps their words in place where the page scales the diagram, and measures labels again when one of the page's fonts loads.


## 0.4.1 (2026-12-24)

Large diagrams lay out much faster.

### New features

- `render()` takes a Map from `parse()` as well as text, and draws it without laying it out again.
- Groups the playground's Library into Languages and Providers panels.
- Adds a type or a connection to the centre of the diagram when its Library tile is clicked.
- Marks the Library's types that can hold others as "Nestable".
- Draws the Library's connection tiles in the current renderer.

### Bug fixes

- An edit made while `run()` is laying a diagram out goes to the thing it was made on, or is left out and reported.
- Moving a Platform over the last Node no longer fails with `Duplicate id`.
- Edits, re-layouts and pictures are no longer lost to a layout under way in the playground.

### Changes

- Removes the `gameboy`, `sketch`, `cobalt` and `specimen` renderers, and the exported `gameboy` theme.
- Finds a near-best Route for a Link when the best would take too long.
- Lays nothing out for an edit that moves nothing.
- Lays diagrams out in the background in the playground, so typing never waits.
- Redraws the style renderers faster after an edit.
- Switches a large diagram to `iso-pixel` about ten times faster, without freezing the page.

## 0.4.0 (2026-12-23)

Diagrams can show the software on a machine and the code inside it.

### New features

- Adds 105 types of software, from operating systems to databases and frameworks.
- Adds types for the parts of 20 programming languages, such as classes, methods and events.
- Shows a small emblem of its own model on a type that holds others.
- Opens another diagram from a label, with `opens: "<diagram>"`.
- Adds ten infrastructure templates to the playground, and the LAMP stack and Shop code templates.

### Changes

- Makes voxel skins when they are first drawn, so the larger catalogue doesn't slow the page load.

## 0.3.3 (2026-12-23)

The playground saves your diagrams.

### New features

- Saves every changed diagram in the browser, to switch between in Settings.
- Renames, duplicates and deletes saved diagrams.
- Opens with a welcome window of recent diagrams and templates.
- Imports `.mariner` and Markdown files, and downloads one diagram or all of them.
- Says how long ago live data was checked and updated.

### Changes

- Fits the playground's toolbar on one row, with a tooltip on every button.

## 0.3.2 (2026-12-23)

Real devices and cloud products, in every renderer.

### New features

- Adds Azure, AWS and Google Cloud platforms and products, for compute, data, network, security, integration, monitoring and AI.
- Adds real Apple devices, PCs, laptops, servers, phones, consoles and smart home devices.
- Searches the Library by name, closed sections included.
- Adds collapsible sections to the Library.
- Adds the Nomad template, a travelling network beside a home network.
- Starts, stops and manages the token of the MCP server from Settings.
- Shows live data in the local playground, with the update server in Settings.
- Lists nodes and connections as sortable tables in the Infra tab, with a column for each metric.

### Changes

- Keeps the Library's pictures in the browser, so that it opens faster on later visits.
- Draws pixel traffic as touching squares in a narrower band.

## 0.3.1 (2026-12-22)

Each end of a connection can have its own head.

### New features

- Gives each end of a connection its own head shape, colour and size.
- Reads Mermaid's entity relationship operators, such as `||--o{`.
- Lists the fonts installed on the machine in the label font menus.
- Moves a straight connection between two ground points as a whole, by its middle.
- Brings back the Library's Connections panel, with six line styles.

### Bug fixes

- Connections between two ground points no longer loop out and back.
- Arrowheads sit right on diagonal lines, with their point exactly on the end of the line.

### Changes

- Draws a connection from a click on the background only when a setting is on.

## 0.3.0 (2026-12-22)

Connections stand on their own.

### New features

- Draws connections between any two points on the ground, with no node needed.
- Copies and pastes objects and connections.
- Turns the isometric view by a quarter turn.
- Adds pixel traffic, a band of squares along a connection, and `traffic-width`.
- Sets a connection's arrowheads, their size and its thickness.
- Sets the colour and opacity of a connection's outline, or removes it.
- Adds a Clear view button and templates to the playground.
- Keeps types marked `flips: false`, such as the games console, upright when the Top view is flipped.

### Bug fixes

- Arrowheads point along the end of their line.
- Copying or reshaping a connection no longer writes its sides twice.

### Changes

- Removes the branches and merges of 0.2.0, and the `pinConnectionIds` export.
- Keeps a connection when its node is deleted, with a loose end where the node stood.
- Makes `standard` the default renderer.
- Zooms in to 64 times, from 16.

## 0.2.1 (2026-12-20)

The npm package can be imported.

### Bug fixes

- The published package exports its built files.

## 0.2.0 (2026-12-20)

Connections can branch and merge.

### New features

- Branches a connection from a point along another, and merges connections into one.
- Gives connections ids that stay fixed as the diagram is edited.
- Adds ground textures, such as grass, sea and snow, and cross and triangle grids.
- Collapses the playground's sidebar.

## 0.1.0 (2026-12-20)

The first version: isometric infrastructure diagrams from text.

### New features

- Reads `mariner` text into a Map, and marks mistakes where they are.
- Draws diagrams in swappable renderers, from pixel art and low-poly to storybook and sci-fi.
- Lays nodes out and routes the connections between them, or places them where the text says.
- Nests nodes inside containers, which collapse and expand.
- Adds a starter set of infrastructure types, 23 devices and primitive shapes.
- Edits the diagram in the view, by dragging, linking, resizing, renaming and deleting, and writes each edit back to the text.
- Selects several nodes at once, with Cmd-click, Cmd-A or a box.
- Spins, pans and zooms the camera, with Iso and Top views and a flip for objects in the Top view.
- Styles labels, colours, opacity and icons, with a searchable Simple Icons picker.
- Animates objects, and traffic along connections.
- Shows live values on objects and connections, sent by JavaScript or over HTTP.
- Works on web pages with `run()`, and in Markdown with the markdown-it and remark plugins.
- Exports the current view as a PNG.
- Adds a playground, with a Library, a properties panel, undo and share links.
- Lists, selects and labels everything in the diagram in the playground's Infra tab.
- Lets an AI read, edit and picture diagrams over MCP.
