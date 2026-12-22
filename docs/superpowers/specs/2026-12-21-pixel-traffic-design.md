# Pixel traffic

Traffic is what moves along a connection to show which way it flows. Today there are seven kinds: pulses, comet, gradient, dashes, packets, chevrons and dots. This adds an eighth, `pixels`: a block of small squares moving along the connection together.

## Behaviour

- `traffic: pixels` in the text, the same as the other kinds. It is listed in the traffic choices in the properties panel.
- The traffic is a band of squares, not one stream. The band is 4 lanes across the connection, each lane a row of squares along it, so the author sees many squares in parallel.
- Each square is 2 by 2 CSS px at zoom 1 (a quarter of a unit), and squares touch: no gap between squares or between lanes.
- Each lane of the band has its own speed and opacity, so the squares don't move as one block. Speeds vary between lanes, and opacities vary between lanes and between squares, within the colour of the connection.
- The squares travel along the connection in the direction of the flow, like the other kinds.
- Squares are drawn on the same ribbon as other traffic, in the same draw call, so a band costs one draw call.

## Decisions

- The band is always 4 lanes, so 1 unit across with 0.25-unit squares. It does not change with the connection's width.
- Speeds and opacities are fixed per lane from its index, so a diagram looks the same on every load. They are not random.
- A thin connection still gets 4 lanes: the band keeps its width, so a thin connection shows the same band as a thick one.

## Out of scope

- Colouring squares differently from the connection.
- Changing square size from the text.
