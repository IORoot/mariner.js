# Flip objects in Top view

In the Top view an object is seen from above, so its roof is what shows and its icon, drawn on its front, is out of sight. A **Flip** button lets the user see what an object is from above.

## Behaviour

- The **Flip** button appears only while the Top view is on. In Iso it is hidden.
- Clicking Flip tips every object, except platforms, so its front faces up. Clicking it again tips them back. The button shows as pressed while they are flipped.
- Switching to Iso, or tilting or rolling the camera away from the top, puts every object back and hides the button. Flip is never on in Iso.
- Switching to Top does not flip anything: the user asks for it.
- Platforms are never flipped.
- Some objects are never flipped, because their picture doesn't read correctly tipped. Each entity type says so with `flips: false`; the default is to flip. These types don't flip: load balancer, tube, torus, cylinder, wedge, pyramid, power strip, access point, desk phone, IoT hub, laser cutter, games console. They stay as they are in the Top view when Flip is on.
- Flip is for viewing only. It is not saved in the Source and is not kept between sessions.

## How it is drawn

- Flip is view state, like the collapsed Platforms and the backdrop. The view carries it as `flipped` in `ViewState`, and the view layer clears it whenever the camera is not looking straight down.
- Each renderer's objects are drawn as now. When `flipped` is set, the renderer tips each non-platform object once it is built: a rotation of 90 degrees about the x axis, around its own origin. Its front face, which is the face with its icon, then points up. The object is lifted so that its lowest point is where it was, so it still sits on the ground or its platform.
- The renderers share this in `renderer-three-base`, so each renderer gets it with no change of its own.
- Turning the view or redrawing keeps the flip. Toggling it redraws the diagram.

## Decisions

- Tipped objects keep their selection, outline and label. A label stays where the object's position puts it.
- Moving is off while flipped: an object can't be dragged or nudged with the arrow keys, since the move would be made from a picture that isn't the one in the Source. Selecting and editing properties still work.

## Out of scope

- Flipping individual objects.
- Saving Flip with the view.
