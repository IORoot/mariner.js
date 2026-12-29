# mariner.js

Isometric diagrams of infrastructure, software stacks and code, written as text and drawn in a choice of looks.

## Language

### From text to picture

**Source**:
The text of one diagram. It is the only record of the diagram: whatever is changed on screen is written back into it.
_Avoid_: code, DSL, markup

**Map**:
The **Source** read and laid out: every **Node** and **Link** with its position and size. It is the same whichever **Renderer** draws it.
_Avoid_: model, graph, scene

**Renderer**:
One way of drawing a **Map**, with its own colours, **Skins** and **Traffic**. Choosing a different look means choosing a different Renderer.
_Avoid_: style, theme, view type

**Unit**:
The measure of every position and size in a **Map**, always a whole number.
_Avoid_: voxel, pixel, grid square

**Saved diagram**:
A diagram the playground keeps in the browser: its **Source**, a name, the **Renderer** picked for it, a picture and when it was made and last edited. The name and Renderer are beside the Source, not in it.
_Avoid_: project, file, document

**Picture**:
An image file of a diagram, such as a PNG or a PDF: the whole of it or what is on screen, without the marks of editing.
_Avoid_: image, screenshot, snapshot

**Share link**:
An address that holds a diagram's **Source**, name and **Renderer**, so that no server sees them. Whoever opens it gets a copy of their own.
_Avoid_: URL, permalink, invite

### What is in a diagram

**Node**:
Anything a diagram names with an id: an **Object** or a **Platform**.
_Avoid_: element, item, shape

**Object**:
A **Node** that stands on its own, such as a server or a method. No other Node stands on it: put one in it and it is a **Platform**.
_Avoid_: entity, device, component

**Platform**:
A **Node** that others stand on, because its **Entity type** is one or because it holds other Nodes. A region, subnet, rack or network security group is a Platform.
_Avoid_: container, zone, group, box

**Home**:
The **Platform** an **Object** belongs to most, when it stands on several. Its other Platforms share it.
_Avoid_: parent, owner

**Emblem**:
The small model on a **Platform** that says what holds the rest, such as MySQL's dolphin on a MySQL with databases in it. Only an **Entity type** that is made to hold others has one, and code types have none.
_Avoid_: badge, logo, icon

**Collapsed**:
Said of a **Platform** shown closed, as a single block with a count of what it holds.
_Avoid_: folded, minimised

**Connection**:
The name shown in the Library panel, and in the settings, for a **Link** the author draws.

**Link**:
A joining of one **Node** to another, or to a **Loose end**, with a direction or none.
_Avoid_: line, edge, cable

**Head**:
The shape drawn on an end of a **Link**: an arrow, a diamond, a circle, an entity relationship marker, or none. Each end has its own shape, colour and size, and its point is on the end of the line.
_Avoid_: arrowhead (it is not always an arrow), terminator

**Loose end**:
The end of a **Link** that is left at a spot on the ground, joined to nothing.
_Avoid_: dangling link

**Route**:
The square-cornered path a **Link** takes. It is found automatically until someone shapes it by hand.
_Avoid_: path, cable run

**Traffic**:
What moves along a **Link** to show which way it flows.
_Avoid_: animation, pulses, moving parts

**Level**:
A self-contained part of a diagram with its own **Nodes** and **Links**, such as a floor or a building. One is shown at a time.
_Avoid_: floor, page, sheet

**Layer**:
One named set of **Links** over a **Level**'s **Nodes**, such as network or power. One is shown at a time.
_Avoid_: overlay, view

**Label**:
The words shown for a **Node** or **Link**. A Node without one shows its id.
_Avoid_: name, caption, title

**Top label**:
A **Platform**'s **Label** name written flat on its top face, along the edge from the bottom corner to the right corner. It is shown beside the floating **Label**, not instead of it, and is written `top-label` in the **Source** (once `deboss`, which is still read). A Platform's own **Attribute** wins over the diagram's **Setting**.
_Avoid_: deboss, platform label, embossed label, watermark

**Flat shape**:
One of Mermaid's flowchart shapes as an outline lying on the ground and extruded a little way up, named `flat-` and what Mermaid calls it. It is made for its size rather than stretched to it, and is as high at any size. Its **Label** is written on it, unless its `text-style` says otherwise. The plain solids, such as `diamond` and `sphere`, are not flat shapes.
_Avoid_: 2D shape, flowchart shape, block

**Platform depth**:
How thick a **Platform** is, from its top face down, in **Units**; at none it is flat. Unlike other sizes it need not be a whole number. A Platform's own **Attribute** wins over the diagram's **Setting**.
_Avoid_: platform height, platform thickness

**Text**:
An **Object** that is only words, its **Label**, lying flat on the ground or a **Platform** and seen at the diagram's angle. Its size is the box the words wrap in.
_Avoid_: comment, annotation, sticky note

**Icon**:
A small picture placed on a face of a **Node**.
_Avoid_: logo, decal

### Kinds of thing

**Entity type**:
What a kind of **Node** is, such as `server`, whichever **Renderer** draws it: its size, **Icon slots** and **Colour roles**, and for a real product its name and own colours.
_Avoid_: entity, node type, class

**Skin**:
How one **Renderer** draws one **Entity type**. The modelled Renderers can share one, called its shared drawing.
_Avoid_: model, sprite

**Pack**:
A set of **Entity types** and **Skins** that is added together.
_Avoid_: plugin, library, extension

**Colour role**:
A named part of an **Entity type** that takes a colour, such as its body or accent.
_Avoid_: colour slot, material

**Icon slot**:
A named place on an **Entity type** where an **Icon** can go.

**Theme**:
The colours that belong to one **Renderer**. It is not something a user picks.
_Avoid_: colour theme, skin

**Colour theme**:
A set of colours a person saves in the playground and applies to **Objects**.
_Avoid_: theme, preset

### What is written about a thing

**Attribute**:
One `key: value`, or bare flag, written in `[ ]` on a **Node** or **Link**.
_Avoid_: property, option

**Setting**:
One `key: value` written in the **Header**, applying to the whole diagram.
_Avoid_: header attribute, property

**Header**:
The `%%{ }%%` line at the top of a **Source**, holding its **Settings**.
_Avoid_: directive, front matter

**Look**:
The **Attributes** or **Settings** that say how a **Label** is shown and where clicking it leads. A Label's own Look wins over the diagram's.
_Avoid_: label style, style

**Placement**:
Where the **Source** puts a **Node**: at a spot, or beside another Node.
_Avoid_: position, coordinates

### Live data

**Metric**:
A named live value on a **Node** or **Link**, such as `cpu`. Only its latest value is kept, and it is never written into the **Source**.
_Avoid_: reading, stat, measurement

**Live data template**:
HTML that says how the **Metrics** in a **Label** are laid out, with a placeholder in double braces wherever a Metric's name, value or unit goes. A Node's or Link's own wins over the diagram's.
_Avoid_: value template, metric layout

**Stale**:
Said of a **Metric** whose value is older than the stale timeout: what it says can no longer be trusted.
_Avoid_: expired, old, offline

**Poller**:
The service that fetches machine metrics and sends them to Mariner as **Metrics**. Mariner itself fetches nothing.
_Avoid_: agent, collector, scraper

### Looking and changing

**View state**:
How a diagram is being looked at: the **Camera**, the **Level** and **Layer** on screen, what is **Collapsed** and what is selected. It is not part of the **Source** until the view is pinned.

**Camera**:
The pan, zoom and angle a diagram is seen from.
_Avoid_: viewport, view

**Edit**:
A change asked for on screen and written into the **Source**, leaving the rest of the text as it was.
_Avoid_: change, command, action

**Auto arrange**:
An **Edit** that gives **Nodes** new places by a chosen method, either all those on the **Level** or only the selected ones. What each Node stands on, and what it is linked to, stay the same. Unlike a **Re-layout** it replaces places set by hand, and is written into the **Source**.
_Avoid_: tidy, auto-layout, re-layout

**Re-layout**:
Placing every **Node** afresh, forgetting where each one was last.
_Avoid_: refresh, tidy
