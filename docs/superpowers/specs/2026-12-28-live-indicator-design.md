# A Live button while live data arrives

- Under `pnpm dev`, the sidebar header shows a **Live** button, with a broadcast icon that pulses like the AI one, while the update server is running and has accepted an update in the last 60 seconds.
- Clicking it opens Settings at Live data. It does not stop anything.
- A `?updates=` address is not covered: only the dev server says when it last received.
- The live data list sits at the bottom left of the diagram, its switches DaisyUI's extra small size, each row still a 44px target.
- In the list, each metric's thresholds are under a **Thresholds** disclosure, closed to start with and staying as it was left while the list is rebuilt. In the playground the switches are the same as those in Settings, and the number boxes are as tall as their text needs.
- When the metrics were checked and updated is said once, under the id at the top: the newest of them. A metric says its own time only when it is stale.
