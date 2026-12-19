# Drawing and shaping lines

## Lines

- Two ends each; an object can have any number. Deleting an object deletes its lines.
- One end is always an object or platform. The other may be loose, anywhere.
- Right angles along the grid, lying flat on the ground and platforms.

## Drawing

- Hovering or selecting an object or platform shows a dot on each side. Dragging
  from a dot to an object, a platform's side dot, or any spot makes a plain
  one-way arrow. This replaces the Link button, Alt-drag and the type menu.

## Shaping

A selected line can have a stretch dragged sideways, new corners pulled out of the
dot in the middle of a stretch, an end dragged elsewhere, and a corner removed by
double-clicking it. Its type, colour and label are in the properties panel, with
**Reset route** to make it automatic again.

A line routes itself until reshaped, then goes exactly where it was put.

## Moving things

Corners stay where they are and the end stretches follow. Moving something that
carries both ends takes the whole line. A loose end on a platform moves with it.

## In the code

```
web --> db [from: right, to: top, via: 12,4 12,20]
web --> 40,12
```

`from` and `to` are the sides it attaches to, `via` the corners, in the diagram's
own coordinates, and a pair of numbers is a loose end.

## Revision: moving corners and ends
- Corners drag anywhere; their neighbours follow so every turn stays square.
- A corner is removed by double-clicking it, or clicking it and then pressing Delete or the × beside it. With none left the route is automatic again.
- Dragging an end stretch slides that end along its node's side (and moves a loose end); beyond the side it joins with a short leg. Written `from: right 3`: units from the side's minimum corner.
- The dot that adds corners sits a quarter of the way along a stretch, leaving the middle to drag.
