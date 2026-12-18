# 08: 300 nodes with animation

**What to build:** The generated 300-node diagram stays smooth with animation on.

Spec: `docs/superpowers/specs/2026-12-18-iso-lowpoly-renderer-design.md`

**Blocked by:** 03, 06

**Status:** ready-for-human

- [x] Meter figures recorded, with the hardware and browser used
- [x] Shared geometry or instancing where needed to reach the target

## Comments

### 2026-12-18: measurements

Apple M4 (10-core GPU, 16 GB), macOS 26, Playwright Chromium (build 1243), ANGLE Metal, `?nodes=300`, iso-lowpoly, animation on. Viewport 2250x800 CSS px, giving a 3000x1600 canvas at DPR 2.

| | Before DPR 2 | After DPR 2 | Before DPR 1 | After DPR 1 |
|---|---|---|---|---|
| GPU otherwise idle | 60 fps | 60 fps, still 3000x1600 | 60 | 60 |
| GPU shared with 6 uncapped copies of the page | 30-32 fps | 60 fps, drops to 1500x800 | 60 | 60 |

- iso-pixel, DPR 2: 60 fps before and after, idle and shared (its code path is unchanged).
- The reported 25-33 fps did **not** reproduce on an otherwise idle GPU: 60 fps headless and headed, in Chromium and Brave, default view, zoomed out to all 300 nodes, dragging, and up to a 3840x3200 canvas. It reproduced only with the GPU shared.
- Meter, idle, default view: 576 draw calls, 1.45M triangles, GPU 5-10 ms, CPU 2-4 ms. All 300 nodes in view: 1,930 draw calls, 2.7M triangles, still 60.
- Cause: pixel count. Under the shared-GPU load (3 copies), DPR 2 gave 55 fps as was, 60 at ratio 1.5, 60 without MSAA, 60 without shadows. Under 6 copies: 32 as was, 44 at 1.5, 60 at 1, 54 without MSAA, 39 without shadows, 35 with Lambert materials. Draw calls and triangles are not the limit, so no more instancing or merging was done.

Fix (`renderer-three-base/src/resolution.ts`): while animation frames average under 50 fps, step the pixel ratio 2 -> 1.5 -> 1, and try higher again after 10 s on time (doubling after each failure). If the lowest step gains nothing (e.g. rAF throttled to 30 fps), full resolution comes back. PNG export is always full resolution.

Trade-off: only while the GPU can't keep up, the scene is softer (labels stay sharp) and the selection outline looks up to twice as thick. Nothing changes when frames are on time.

