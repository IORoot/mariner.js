# A Live button while live data arrives

- Under `pnpm dev`, the sidebar header shows a **Live** button, with a broadcast icon that pulses like the AI one, while the update server is running and has accepted an update in the last 60 seconds.
- Clicking it opens Settings at Live data. It does not stop anything.
- A `?updates=` address is not covered: only the dev server says when it last received.
