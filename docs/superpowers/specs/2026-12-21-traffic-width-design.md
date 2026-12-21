# Traffic width in units

Connections keep their existing traffic patterns and default visual widths, but add a per-connection `traffic-width` attribute measured in map units. The selected-connection panel exposes the same value; blank removes the override. Accept positive widths up to the existing link-unit maximum of 5 units. An explicit width controls the full traffic ribbon, including the pixel pattern, independently of the connection line's thickness.

The default connection line thickness is 0.1 units and the default arrowhead size is 0.5 units. Explicit `thickness`/`arrowSize` values and legacy words keep their current meanings. Unset `traffic-width` preserves the current pattern width and its existing scaling with line thickness.

Verify through public Source→Map/edit tests for `traffic-width`, and the shared traffic geometry's measured width, including its default and explicit override.
