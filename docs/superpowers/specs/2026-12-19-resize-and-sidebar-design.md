# Object resizing, subtler grid, playground redesign

## Resizing objects
- A selected object has − and + buttons beside Turn: four units narrower or wider, about its middle, depth and height in proportion (2 to 64 units across).
- Written as `size: WxD` (unturned), now allowed on any node; left out when it equals the type's size.
- `Edit` `{ type: "scale", id, by }`; renderer event `scale`. Renderers draw at the type's size and stretch.

## iso-pixel grid
Grid lines are the platform colour moved 22% towards the next darker palette colour: the one place iso-pixel draws outside the palette.

## Playground
Tailwind and DaisyUI, in the playground only. The library's own controls stay inline-styled and carry `data-inframap` (`meter`, `reset`, `actions`, `palette`, `properties`) for a host page to restyle.
