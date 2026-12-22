# Live data in the local playground

Run the poller against this Mac and see its readings on the Nomad template: CPU, RAM and drives on `home-client`, and actual network speeds on `home-client-cable`.

## Settings tab

A "Live data" section, present only when the playground is served by `pnpm dev`:

- An on/off switch for the update server, which runs inside the dev server.
- The port (default 8787) and the token (default `dev-token`), which can be changed only while the switch is off.
- When values were last received.

While the switch is on, the page connects by itself, with no `?updates=` in the address, and whatever diagram is open receives the values. The switch is remembered: the server starts again with the next `pnpm dev` and stops with it. The poller is started separately.

A built or hosted playground cannot start a server, so it has no such section. `?updates=` and `pnpm update-server` work as before.

## Settings file

The switch, port and token are kept in `~/.config/mariner/live.json` (`$XDG_CONFIG_HOME` if set), readable by its owner only. It is outside the repo, as the MCP token is, because the dev server serves the repo's files.

## Safety

The control address (`/__live`) answers only requests from this machine that name the playground as `localhost`, `127.0.0.1` or `[::1]`, and changes something only when the request's `Origin` is the playground's own. The update server listens on `127.0.0.1` and lets only the playground's local addresses read its stream.

## Remembered ticks

The playground keeps which metrics are ticked in the browser's storage, by id and metric name, and ticks them again when their first values arrive. Removing a metric forgets its tick. Nothing is written into the Source. So that the page hears of a tick, a view's `live` event also fires when a metric is shown or hidden.

## Speeds

For a Link target the poller also sends `↑` and `↓`: the data sent and received in Mbit/s, to one decimal place. A label reads `↑ 2.4 Mbit/s`. They need no interface speed. `bw-up` and `bw-down` are still sent and still drive the line's thickness and colour; left unticked, they add no text. The counters are the whole interface's, so copies to a NAS count too.

## Config for this Mac

`mariner-poller/examples/poller-nomad.yaml`: every 5 seconds, `cpu`, `ram`, `disk.system` (`/`) and `disk.data` (`/Volumes/Data`) under `home-client`, and `en0` at 1000 Mbit/s under `home-client-cable`, from `node_exporter` on `127.0.0.1:9100`. Network shares are left out.

## Verification

- A poller test turns sample exporter counters into the expected speeds.
- The playground's control address is tested for refusing other origins and for starting and stopping the server.
- A manual run of everything, with a screenshot of the Nomad template showing values.

Neither shows that it stays reliable over hours, or through sleep and wake.
