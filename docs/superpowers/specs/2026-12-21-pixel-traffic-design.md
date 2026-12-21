# Pixel traffic

Traffic is what moves along a connection to show which way it flows. Today there are seven kinds: pulses, comet, gradient, dashes, packets, chevrons and dots. This adds an eighth, `pixels`: a block of small squares moving along the connection together.

## Behaviour

- `traffic: pixels` in the text, the same as the other kinds. It is listed in the traffic choices in the properties panel.
- The traffic is a band of squares, not one stream. The band is at least 8 squares wide across the connection, so the author sees many squares in parallel.
- Each lane of the band (one row of squares across the connection) has its own speed and opacity, so the squares don't move as one block. Speeds vary between lanes, and opacities vary between lanes and between squares, within the colour of the connection.
- The squares travel along the connection in the direction of the flow, like the other kinds.
- Squares are drawn on the same ribbon as other traffic, in the same draw call, so a band costs one draw call.

## Decisions

- The square count across is the band's width divided by the square size, rounded up, and never less than 8.
- Speeds and opacities are fixed per lane from its index, so a diagram looks the same on every load. They are not random.
- A thin connection still gets at least 8 squares across. The squares shrink with the connection's width rather than dropping below 8.

## Out of scope

- Colouring squares differently from the connection.
- Changing square size from the text.
