# Live data on Objects and Links

Status: ready-for-agent

Terms are those of `GLOSSARY.md`, with the additions below. The user's word "connection" is written as **Link**, and "metric" names a value attached to a Node or Link.

## Problem Statement

A diagram of infrastructure shows what is there and how it connects, but not whether it is working. Someone looking at a server cannot tell from the diagram whether it is up, how busy its CPU is, or whether its disk is filling. Someone looking at a network Link cannot tell how much of its bandwidth is in use.

People who run this infrastructure want those numbers on the diagram itself, next to the thing they describe, and kept current without editing the diagram by hand.

Mariner must stay a diagram library. It should not become a monitoring system, so it must not know how to reach machines, scrape exporters, or keep a history of readings.

## Solution

Mariner receives live values through an update API and shows the latest value for each metric on the Object or Link it belongs to. It never fetches anything itself.

A separate poller service reads metrics from each machine, turns them into values, and sends them to Mariner's update API on a schedule. The poller owns the mapping from diagram IDs to machines, the poll rates, and the translation from raw exporter metrics into named values.

From the diagram writer's side:

- Objects and Links that have live data receive values under their ID. Objects and Links without data look as they do today.
- Each Object or Link lists every metric that has ever been sent to it. Each metric can be shown or hidden. Metrics start hidden.
- Each up-to-date value shows as a number with its unit. Traffic on a Link also changes the line's thickness and colour.
- An Object shows whether it is up, down or stale with a dot. When it is down, the whole Object turns red.
- A metric can be removed from an Object. This deletes its current value and stops it being shown. The poller can also remove one through the API.

Mariner keeps only the current value of each metric, with the time it last arrived. Nothing is stored as history, and nothing about live data is written into the Source.

## User Stories

### Sending values into Mariner

1. As a poller, I want to send values for many Objects and Links in one request, so that one poll cycle costs one request.
2. As a poller, I want to send a value under an Object's ID, so that it appears on that Object.
3. As a poller, I want to send a value under a Link's ID, so that it appears on that Link.
4. As a poller, I want each value to be a number, text or a boolean, so that I can send uptime, a version string or an up flag without workarounds.
5. As a poller, I want to attach an optional unit to a value, such as `%`, `GB` or `s`, so that the value reads correctly on screen.
6. As a poller, I want to send a metric name I have never sent before, so that new metrics need no change to Mariner.
7. As a poller, I want a request with one unknown ID to still apply its known IDs, so that one stale target does not block the rest.
8. As a poller, I want the reply to name each unknown ID, so that I can see a config mistake.
9. As a poller, I want a request without the shared token to be refused, so that other pages and machines cannot write values.
10. As a poller, I want a request with a wrong token to be refused in the same way as a missing one, so that the error reveals nothing about the token.
11. As a poller, I want to delete one metric from one Object or Link through the API, so that I can clear a metric that no longer exists on a machine.
12. As a poller, I want a deleted metric to come back when I send it again, so that the poller stays in charge of what it reports.
13. As a host app developer, I want to call the same update from JavaScript on a rendered diagram, so that values can reach a diagram on any page without a server.
14. As a host app developer, I want the same batched shape through JavaScript as over HTTP, so that I learn one format.
15. As a host app developer, I want to mount the update endpoint in my own server, so that I can use Mariner in my own deployment.
16. As a person running the reference server, I want the playground and a simple deployment to work with no extra setup beyond a token, so that I can try live data quickly.

### Stored values

17. As a diagram viewer, I want to see the latest value for each metric, so that I know the current state.
18. As a diagram viewer, I want an update to replace the previous value, so that the screen always matches the latest reading.
19. As a diagram viewer, I want no historical values kept, so that Mariner does not grow into a database.
20. As a diagram viewer, I want each value to show when it last arrived, so that I can tell whether it is current.
21. As a maintainer, I want the stored values kept in memory only, so that restarting Mariner clears them and the poller refills them.

### Metrics on Objects and Links

22. As a diagram viewer, I want an Object to list every metric sent to it, so that I can see what is available.
23. As a diagram viewer, I want a Link to list every metric sent to it, so that I can see what is available on a connection.
24. As a diagram viewer, I want a new metric to appear in the list the first time its value arrives, so that I do not have to declare it.
25. As a diagram viewer, I want each metric to start hidden, so that an Object with many metrics is not cluttered.
26. As a diagram viewer, I want to show or hide each metric with a toggle, so that I choose what I see.
27. As a diagram viewer, I want a hidden metric to keep its value, so that showing it again needs no wait for the next poll.
28. As a diagram viewer, I want a metric that has stopped arriving to stay in the list, so that I can still see it and remove it.
29. As a diagram viewer, I want to remove a metric from an Object or Link, so that its value and any trace of it disappear.
30. As a diagram viewer, I want removal to be final until the poller sends the metric again, so that I know what removal means.
31. As a diagram viewer, I want a metric's name and unit shown in the list, so that I know what each value means.
32. As a diagram viewer, I want show and hide and remove to be view changes, so that toggling a metric does not change the diagram text.

### Display of numbers and thresholds

33. As a diagram viewer, I want a shown metric to appear as its value with its unit next to the Object or Link, so that I can read it at a glance.
34. As a diagram viewer, I want a percentage metric coloured by default thresholds, so that busy or full values stand out without any setup.
35. As a diagram viewer, I want to change the threshold colours for one metric, so that I can set my own limits.
36. As a diagram viewer, I want threshold changes to live in view state, so that they do not alter the diagram text.
37. As a diagram viewer, I want a text metric shown as text, so that a version string or a status word reads as written.
38. As a diagram viewer, I want a boolean metric shown as a clear on or off, so that it is easy to read.

### Up, down and stale

39. As a diagram viewer, I want an Object that is up to show a green dot, so that I can see it is working.
40. As a diagram viewer, I want an Object that is down to show a red dot and turn its body, accent and light colours red, so that it is hard to miss.
41. As a diagram viewer, I want an Object whose last value is older than the stale timeout to show a grey dot, so that I know its state is unknown rather than up or down.
42. As a diagram viewer, I want the stale timeout to be a single setting for the whole diagram, so that it is one thing to change.
43. As a diagram viewer, I want the stale timeout to default to twice the slowest poll interval, so that a normal slow poll does not look stale.
44. As a poller, I want to send an up flag that is true when a scrape succeeds and false when it fails, so that Mariner needs no ping or heartbeat logic.
45. As a diagram viewer, I want an Object with no up value at all to show no dot, so that an Object without live data looks as it does now.

### Connections (Links)

46. As a diagram viewer, I want a Link's line to get thicker as its traffic rises, so that busy connections stand out.
47. As a diagram viewer, I want a Link's line colour to follow the same thresholds as other percentages, so that I see load in the same way everywhere.
48. As a diagram viewer, I want a Link to show its up and down percentages as a label, so that I can read the exact numbers.
49. As a diagram viewer, I want to hide a Link's label with the same toggle as other metrics, so that I control the clutter.
50. As a diagram writer, I want to give a Link an `id` attribute, so that live values can be sent to it.
51. As a diagram writer, I want Link IDs to be unique across the whole diagram, as Node IDs are, so that an update is never ambiguous.
52. As a diagram writer, I want a Link without an `id` to work exactly as it does now, so that existing diagrams do not change.
53. As a diagram writer, I want a Link's `id` shown in the tooltip and in the highlight data, so that I can match it to the poller config.

### Poller

54. As an operator, I want the poller to scrape Prometheus-format exporters on each machine, so that I can use standard `node_exporter` and `windows_exporter`.
55. As an operator, I want to map each diagram ID to a host and exporter port in one config file, so that the diagram text stays free of machine details.
56. As an operator, I want a default poll rate for all targets, so that I set it once.
57. As an operator, I want to override the poll rate for one target or one metric, so that slow-changing values need not be polled as often.
58. As an operator, I want to map each exporter metric to a Mariner metric name, so that Mariner's names do not depend on exporter versions.
59. As an operator, I want to calculate a value such as CPU percentage from exporter counters in the config, so that Mariner receives ready-made percentages.
60. As an operator, I want the poller to send `up: false` when a target's scrape fails, so that a down machine shows red.
61. As an operator, I want the poller to send `up: true` when a target's scrape succeeds, so that a recovered machine shows green again.
62. As an operator, I want the poller to compute a Link's traffic as a percentage of its capacity, so that Mariner shows one clear number.
63. As an operator, I want the poller to report each disk as its own metric named after its mount point, so that a machine with several drives shows each one.
64. As an operator, I want the poller to pick up config changes without a restart, so that adding a machine is one edit.
65. As an operator, I want a config change to keep existing targets' state, so that a reload does not cause a false down.
66. As an operator, I want the poller to report a config error with the line that caused it, so that I can fix it quickly.
67. As an operator, I want the poller's shared token set in one place and sent in a header, so that it matches Mariner's token.

### Build order and quality

68. As a maintainer, I want the first slice to be one Object with CPU and up/down through the real API and poller, so that design problems show early.
69. As a maintainer, I want later slices to add RAM, disk, Link traffic and the metrics list UI one at a time, so that each step is small and checkable.
70. As a maintainer, I want the live-data code to add no weight to diagrams that do not use it, so that existing users notice no slowdown.
71. As a maintainer, I want the update path to be covered by a few tests through its public API, so that the suite stays small.

## Implementation Decisions

### Modules

- **Live values store** (new, in `core`): holds the current value, unit, type and last-arrival time for each metric on each Node and Link. It exposes apply-batch, delete-metric and read operations. It knows nothing about exporters, machines or polling. It is the only new seam inside Mariner.
- **Diagram integration**: the Map JSON gains a live section per Node and Link, carrying the latest values, the stale flag, and the up state. Renderers read that section. The Map schema is validated with Effect Schema like the rest of the Map.
- **Update API** (new, in `mariner`): the JavaScript method on a rendered diagram handle, and a thin HTTP layer that maps requests onto the same method. A reference server is provided in the repo. The HTTP layer checks a shared token from a header before calling the method.
- **Metric list and display state** (view state, in `mariner`): for each Object and Link, the list of metric names, each with show/hide, threshold overrides and removal. It is kept with the rest of view state and is not written into the Source.
- **Renderer changes**: each renderer shows the dot, the red recolour when down, the stale grey, metric labels for shown metrics, and Link thickness and colour. Renderers read the Map's live section and do no fetching.
- **Link `id` attribute** (in `core`, through the attribute-definitions module): an optional attribute on Links, unique across the diagram, accepted only on Links.
- **Poller** (now its own project, `mariner-poller`, outside this repo): reads a YAML config, scrapes exporters on a schedule, applies name mapping and calculations, and posts batches to the update API. It reloads its config when the file changes.
- **Poller language:** TypeScript on Node, so the poller shares the update types with Mariner. Rust was considered and set aside for v1.

### Update API contract

The request is a batch keyed by ID, with a metric name and a value for each entry. A value may carry a unit. Types are number, text or boolean. Example shape:

```json
{
  "web01": { "cpu": { "value": 42, "unit": "%" }, "up": true },
  "wan1":  { "bw-up": { "value": 30, "unit": "%" } }
}
```

A plain value without a unit is allowed, for example `"up": true`. The reply lists each ID that was rejected, with the reason. Known IDs in the same request are applied.

Delete removes one metric from one ID. It is idempotent: deleting a metric that does not exist succeeds.

Both HTTP and the JavaScript method accept the same batch and return the same reply.

### Transport to the page

The reference server passes each update and metric delete it accepts to open pages with Server-Sent Events, and the page applies them through the diagram's `update` and `removeMetric` (`connectUpdates`).

- One way, server to page. The page never fetches values on a timer.
- Nothing is replayed: a page shows values from the next update after it connects. The standalone server holds no diagram, so it accepts every ID and the pages ignore those they don't have.
- The stream is read-only, so the write token stays out of the browser. The server listens on localhost by default and only lets configured page origins read.
- A dropped connection reconnects by itself.

### Stored state

- One current value per ID and metric, with its unit, type and last-arrival time.
- A metric is listed on its ID on first arrival and stays listed until deleted.
- Values are held in memory. Nothing is persisted and no history is kept.

### Display rules

- **Up:** green dot.
- **Down:** red dot, and the Object's body, accent and light colours turn red.
- **Stale:** grey dot. An Object is stale when its last up value is older than the stale timeout. A stale Object with no up value shows no dot.
- **No up value:** no dot. An Object without live data looks as it does now.
- **Stale timeout:** one global Setting in the Header or Mariner config, defaulting to twice the slowest poll interval. It is not per metric.
- **Thresholds:** percentage metrics get default colour bands. Each metric can override them in view state.
- **Link line:** thickness and colour follow the higher of `bw-up` and `bw-down`. The label shows both percentages and uses the same show/hide toggle.

### Metric names

- Metric names are free text, as sent. The poller uses names such as `cpu`, `ram`, `disk./` (or `disk.D:` on Windows), `up`, `bw-up` and `bw-down`.
- Renderers do not depend on any particular name, except that `up` drives the dot and `bw-up`/`bw-down` drive the Link line.

### Poller config

- YAML. Top level: a default poll rate, the shared token reference, and a list of targets.
- Each target: a diagram ID, a host and exporter port, an optional poll rate, and a list of metric mappings. A mapping names the exporter metric, the Mariner metric name, and any calculation.
- A Link target's `bw-up` and `bw-down` are computed as percentages of the interface speed the exporter reports.
- A failed scrape of a target sends `up: false` for that target's ID. A successful scrape sends `up: true`.

### Security

- Requests carry a shared token in a header. The token is set in the Mariner server config and in the poller config.
- The token is not in the diagram text and is not sent to the browser for display.

## Testing Decisions

A good test checks what a diagram viewer, a poller operator or a host app developer can observe: the Map JSON, the reply to a request, and what the poller sends. It does not check which internal store is used or how a renderer draws a pixel. No screenshot or browser tests, per the project rules.

**Tests through the Mariner public API** (in `mariner`, prior art `packages/mariner/test/run.test.ts`):
- A diagram with a live Object and a live Link, given a batch update, produces a Map JSON snapshot with the latest values, the up state and the Link's traffic values.
- A batch containing one unknown ID applies the known IDs and reports the unknown one.
- A delete removes a metric from the Map, and a later update restores it.
- A value older than the stale timeout appears as stale in the Map.

**Tests through the Link `id` attribute** (text in, text out, prior art `packages/entities-basic/test/pack.test.ts`):
- A Link with `id` round-trips through an Edit. A Link without `id` is unchanged.

**Tests through the poller** (in `mariner-poller`, using fixture exporter text and a fake update endpoint):
- A fixture exporter's CPU counters become the expected CPU percentage.
- A failed scrape sends `up: false` and a successful one sends `up: true`.
- A config reload adds a target without resetting the others.

**Test rules:**
- Few, fast tests. Before adding one, extend or rewrite an existing one. Prune any that no longer earn their keep.
- Example diagrams are checked as Map JSON snapshots.
- The full suite runs under `pnpm test`, as it does now.

## Out of Scope

- Historical values, graphs over time, and any database.
- Mariner fetching, scraping or pinging anything.
- Auto-discovery of machines or Links. Targets are listed by hand in the poller config.
- Writing live values or metric lists into the Source.
- Per-metric stale timeouts (one global timeout in v1).
- Alerts, notifications and acknowledgements.
- Installing or running exporters on machines. Operators do that with standard tools.
- Authentication beyond one shared token.
- A standalone agent binary for machines. The poller runs as one service.
- Rust poller.

## Further Notes

- **Glossary clash.** `GLOSSARY.md` already defines **Traffic** as the animated flow along a Link. The metrics `bw-up` and `bw-down` are bandwidth percentages, so the glossary needs no change for them, but the spec should not use "traffic" for live values.
- **Glossary additions** to make once this lands: **Metric** (a named live value on a Node or Link), **Stale** (a value older than the stale timeout), and **Poller** (the service that fetches machine metrics and sends them to Mariner).
- **Build order:** first slice is one Object with CPU and up/down through the real API and poller. Then RAM, disk, Link traffic, and the metric list UI, one at a time.
- Values stay in memory, so a restart of Mariner clears them. The poller refills them on its next cycle.
