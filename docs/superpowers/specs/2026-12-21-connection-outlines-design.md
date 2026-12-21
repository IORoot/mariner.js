# Per-connection outlines

Add a per-connection `outline: none` attribute to suppress the connection's edge in the `iso-pixel` depth-outline pass. Connections keep their outline by default. The selected-connection panel exposes an `Outline` checkbox, checked when the setting is absent; clearing the override restores the default. The setting is renderer-agnostic Map data and is ignored by renderers that do not draw this post-process outline.

The renderer draws the complete scene normally, then, only when a connection opts out, rerenders depth with those connection meshes omitted while preserving the complete colour image. Outline detection uses that filtered depth; the connection's actual colour and traffic remain visible.

Verify Source→Map/edit round trips, the renderer-neutral Map flag, and that opted-out cable meshes are tagged for exclusion. Run typecheck, all tests, formatting, build and renderer smoke.
