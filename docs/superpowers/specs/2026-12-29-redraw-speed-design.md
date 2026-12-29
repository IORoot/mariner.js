# Faster redraws

A redraw used to build the whole scene again: every edit, every batch of live values, every changed setting. Rounded
Platforms made that slow enough to freeze the browser. The look doesn't change; what hasn't changed is used again.

## What is reused

1. **Bent corners.** Only the parts of a Platform in its corners are cut and bent, and the result is remembered by
   everything that went into it.
2. **The colours under a name.** Found by casting rays through the scene. Remembered by what lies under that Platform
   or text, measured from its own corner, so moving something elsewhere asks nothing again.
3. **The scene, when only live values change.** Live values are drawn by the Labels and by the Links (their
   bandwidth). So the scene stays, and only Links whose values changed are drawn again, by the drawing's own `link`.
   An Object that goes down or comes back changes colour, which is a full redraw. So is a redraw in the
   middle of a drag or a slide, as things are then out of place.
4. **Styles' models, Platforms, emblems and scenery.** Remembered by what they are drawn from. A style's `platform`
   is given only the node's type and corner radius; its `scenery` may look no further than 3 Units from the Platform.
5. **GPU programs and buffers.** The old scene is freed after the new one is drawn, and what both use is not freed.

## Rules

- Memories hold what the last two drawings used (`recall.ts`), so they stay the size of the diagram.
- `registryRevision` in core counts registered types, icons and whether icon URLs load. A change to any forgets
  everything, as they change a drawing without changing the Map.

## Not covered

The first drawing, and going back to a Level left two drawings ago, take as long as before.

## Tests

- Live values alone don't build the scene again; a changed Link is drawn again; an edit, a colour or a registered type builds it.
- A Platform's bent corners are reused until its shape changes.
- By hand: in every renderer, a view edited step by step looks the same as one drawn afresh.
