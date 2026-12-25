# Reset view goes back to where the view started (#149)

"Reset view" always went to `DEFAULT_CAMERA`, ignoring a Header's saved camera and one the page had set.

## Rule

It goes to the view's **home** camera:

1. The camera last passed to `view.setCamera()`, so a page that frames a diagram needs no other call.
2. Before any such call, the Header's saved camera. A later `setMap` with a new or changed one moves home to it.
3. Otherwise `DEFAULT_CAMERA`.

The reader's gestures and `view.focus()` move the camera but not home.

## How

`createView` holds home in `ViewState.home`, so it survives a renderer switch. It reaches the renderer through `update`, and through a second argument to `Renderer.setCamera(camera, home)`.

The playground hides this button and has its own, which is unchanged.
