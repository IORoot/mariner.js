/** What an AI is told so that what it writes is valid. The lists are what the library has registered when asked. */
import {
  ARROWHEADS,
  ARROW_SIZE_WORDS,
  LINE_STYLES,
  THICKNESS_WORDS,
  FONTS,
  getEntityType,
  iconNames,
  isWordsType,
  HEAD_SHAPES,
  librarySections,
  type LinkOperator,
  NODE_SIDES,
  LABEL_STYLES,
  POSITIONS,
  rendererNames,
  TRAFFIC,
} from "mariner-js";

/** By operator, so that the type checker asks for a new one. */
const OPERATORS: Record<Extract<LinkOperator, `${string}-->` | `${string}---` | "-.->" | "==>">, string> = {
  "-->": "",
  "<-->": "",
  "---": "no direction",
  "-.->": "dotted",
  "==>": "thick",
};
const operators = Object.entries(OPERATORS)
  .map(([operator, means]) => `\`${operator}\`${means && ` (${means})`}`)
  .join(", ");

const SYNTAX = `# Source syntax

One statement to a line. \`%%\` starts a comment.

\`\`\`mariner
%%{ renderer: iso-lowpoly, text-size: 14 }%%
cloud internet "Internet"
region eu "EU West" {
  server web "**Web**\\nprimary" [color: blue]
  database db "Postgres" [right-of: web, gap: 6]
}
internet --> web : HTTPS
web ==> db [id: wan1, traffic: comet]
db --- 24,8 : "spare uplink"
\`\`\`

## Header

Optional, first: \`%%{ setting: value, ... }%%\`. Settings: \`renderer\`, \`camera: panX,panY,zoom,yaw\`, \`stale-after: seconds\`, \`top-label: off\` (no platform has its name written on its top face), \`top-label-size: n\` (the height of those letters in units, 2 if not said), \`top-label-align: left|center|right\` (right if not said), \`top-label-color: colour\`; a platform line may say any of these three for itself, \`platform-depth: n\` (how thick platforms are, 0 to 4 units; 0 is flat, 1 if not said), \`platform-radius: n\` (how round their corners are, 0 to 4 units), and any \`text-*\` attribute below, for every label.

## Nodes

\`<entity type> <id> ["label"] [[attribute, ...]] [{\`
An id starts with a letter or \`_\`, and may hold digits and \`-\`. Without a label the id is shown. \`\\n\` in a label starts a new line.
Braces put the nodes inside them on that one, which makes it a platform; \`}\` goes on its own line.
Nodes are placed automatically. Only say where one goes when it matters.

- \`right-of: id\`, \`left-of: id\`, \`above: id\`, \`below: id\`: beside a node in the same braces; \`gap: n\` sets the space
- \`nudge: dx,dy\`: a shift from where it would go; \`at: x,y\`: an exact spot; \`z: n\`: a height. Whole units
- \`rotate: 0|90|180|270\`
- \`size: <width>x<depth>\`: a platform's footprint, or the box of a \`text\`
- \`also-in: id id\`: other platforms an object also stands on
- \`collapsed\`: a platform shown closed
- \`top-label: on\` or \`off\`: whether a platform's name is written on its top face, over what the header says; on by default
- \`platform-depth: n\`, \`platform-radius: n\`: this platform's own thickness and corner radius, over what the header says; platforms nested in it don't take them
- \`color: <name or #hex>\`: the first colour role; \`color.<role>: ...\`: another
- \`opacity: 0 to 1\`
- \`icon: <name, path or URL> on <icon slot, top, front, left or right>\`, more than once if wanted; \`crisp\` keeps it unpixelated

## Text on the ground

\`text <id> "<words>"\` writes on the diagram itself: a heading over an area, or a note beside something. Its words are its label, in Markdown or HTML, lying flat at the diagram's angle. They wrap in its box, \`size: 16x6\` units if not given, and what doesn't fit is left out after an ellipsis, so give it room: at \`text-size: 11\` a line of 16 units holds about 17 letters, and 6 units hold three lines. It moves, stands on platforms and takes links like any object, and has no colour roles or icons. The label attributes below apply, but for \`text-position\` and \`text-offset\`; there is no background without \`text-bg\`. As in \`text note1 "**Remember**\\nback up nightly" [size: 20x8, text-color: navy]\`.

## Links

\`<id> <operator> <id or x,y> [: label] [[attribute, ...]]\`
Operators: ${operators}. \`x,y\` leaves a loose end at that spot.
Mermaid's relationship operators work too, as in \`customer ||--o{ order : places\`: a left marker (\`|o\`, \`||\`, \`}o\`, \`}|\`: zero or one, exactly one, zero or more, one or more), \`--\` (solid) or \`..\` (dashed), and a right marker (\`o|\`, \`||\`, \`o{\`, \`|{\`).

- \`id: name\`: unique across the diagram
- \`color: <name or #hex>\`
- \`traffic: ${TRAFFIC.join("|")}\`, \`traffic-color\`, \`traffic-opacity\`, \`traffic-width: <units>\` (optional, greater than 0 and up to 5)
- \`arrowheads: ${ARROWHEADS.join("|")}\`, \`arrowSize: <units>\` (default 0.5), \`line: ${LINE_STYLES.join("|")}\`, \`thickness: <units>\` (default 0.1): from 0 to 5 units; the old words ${Object.keys(ARROW_SIZE_WORDS).join("|")} and ${Object.keys(THICKNESS_WORDS).join("|")} still work
- \`start-head-size\`, \`end-head-size: <units>\`: one end's head size, in place of \`arrowSize\` for that end
- \`start-head\`, \`end-head\`: the shape of each end, one of ${HEAD_SHAPES.join(", ")} (\`triangle\` is hollow); \`start-head-color\`, \`end-head-color: <name or #hex>\`, else the line's colour
- \`outline: none\`: leaves this connection without the border that renderers like iso-pixel draw round it; \`outline-color: <name or #hex>\` and \`outline-opacity: <0 to 1>\` set that border's colour and how solid it is
- \`from: <${NODE_SIDES.join("|")}> [units along]\`, \`to: ...\`: the sides the route leaves and arrives by
- \`via: x,y x,y\`: the route's corners

## Levels and layers

A diagram of several floors, buildings or concerns can be split into levels, each with its own nodes and links, and each level into layers, each one set of links over its nodes. One layer of one level is shown at a time, starting with the first.

\`\`\`mariner
level "Building 1" {
  switch sw
  server web
  layer "Network" {
    sw --> web
  }
  layer "Power" {
    web --> sw
  }
}
level "Building 2" {
  server backup
}
\`\`\`

\`level "name" {\` and \`layer "name" {\` end their line, and \`}\` goes on its own. A layer sits directly inside a level and lists only links: declare every node under its level, where braces still make platforms. Links outside any layer show on all of that level's layers. Layers are optional. Only the header and comments may come before the first level, and only comments between levels. Ids are unique across levels, and no link joins two levels. Level names are unique, as are layer names within one.

## Labels, of nodes and links

\`text-size: n\`, \`text-color\`, \`text-bg\`, \`text-font: ${FONTS.join("|")} or a font's name\`, \`text-padding: 4 or 4,8 or 8,3,6,1\`, \`text-position: ${POSITIONS.join("|")}\`, \`text-style: ${LABEL_STYLES.join("|")}\` (\`on-shape\`, the default, is written on a \`flat-\` shape, and is \`standard\` on anything else; \`callout\` is a rounded box with a dotted line up to its object), \`text-line-length: n\` (CSS px of a callout's line, 24 if not given), \`text-offset: x,y\`, \`live-template: "<HTML>"\` (lays out live values under a label, with \`{{cpu}}\`, \`{{cpu.label}}\`, \`{{cpu.value}}\`, \`{{cpu.unit}}\`, \`{{cpu.colour}}\`, \`{{#cpu}}…{{/cpu}}\` and \`{{#metrics}}…{{/metrics}}\`; bars by default; in the quotes a new line is \`\\n\`, a double quote \`\\q\` and a backslash \`\\\\\`), \`href: <address>\` and \`opens: "<name of another diagram>"\` (neither in the Header). To show infrastructure, software stack and code, draw them as separate diagrams, and let a label in one open the next`;

const entityLine = (name: string): string => {
  const type = getEntityType(name)!;
  const { platform, holds, colourRoles, iconSlots = [] } = type;
  const slots = iconSlots.map((slot) => slot.name).join(", ");
  return `- ${name}: ${platform ? "platform; " : holds ? "may hold others; " : isWordsType(type) ? "only words, lying flat; " : type.flat ? `${type.name} in a flowchart, ${type.size.width}x${type.size.depth}; ` : ""}colour roles ${colourRoles.join(", ") || "none"}${slots && `; icon slots ${slots}`}`;
};

const entitySections = (): string =>
  librarySections()
    .filter(({ types }) => types.length)
    .map(({ name, types }) => `### ${name}\n\n${types.map(entityLine).join("\n")}`)
    .join("\n\n");

export const reference = (): string =>
  [
    SYNTAX,
    `## Entity types\n\n${entitySections()}`,
    `## Icons\n\nRegistered names: ${iconNames().join(", ") || "none"}. A path or URL of an image works too.`,
    `## Renderers\n\nFor the Header's \`renderer\`; standard without one. ${rendererNames().join(", ")}`,
  ].join("\n\n");
