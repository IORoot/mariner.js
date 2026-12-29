# Docker: the playground, MCP and live data in one command

`docker compose up` runs the Vite dev server in a container, with nothing to fill in.

| Address | Serves |
| --- | --- |
| `localhost:8800` | Playground |
| `localhost:8801` | MCP |
| `localhost:8802` | Live data, once switched on in Settings |

## Trusted address

The playground's controls (the MCP tab bridge and Settings section, and the live data switch) only answer this machine. Through a published port the browser arrives from the Docker network's gateway, so it would be refused.

`MARINER_TRUSTED_ADDRESS` names one exact IP address to treat as this machine. Unset, nothing changes. The page's own checks (Origin and Host) still apply. It is a startup setting only: no Settings toggle, no ranges or wildcards. `compose.yaml` fixes the network's subnet and sets it to the gateway, so other containers are still refused.

The risk: anything arriving from that address is trusted, so the ports are published to `127.0.0.1` only.

## Other settings the container needs

- `MARINER_HOST=0.0.0.0`: the playground's update server now listens on `MARINER_HOST` (default `127.0.0.1`), the name the reference server already uses.
- `MARINER_MCP_HOST=0.0.0.0`, and `MARINER_MCP_PORT=8801` so Settings can't move it off the published port.
- `MARINER_PORT=8802`: when set, it is the playground's update server port, whatever Settings says.

Ports differ from `pnpm dev`'s, so both can run at once. OrbStack does not report a clash with a busy port: it leaves the other program answering.

## Kept between rebuilds

`.mariner` files in `./diagrams` (tracked with a `.gitkeep`, so it belongs to you and not to Docker). The MCP token and live settings in a volume.

## Left out

nginx or a built playground (MCP and live data need the dev server), a published image, the poller, reload on code changes, a CI build of the image.

## Checking it

A test of the trusted address in `live.test.ts`. By hand on OrbStack: the page draws, the live switch turns on and takes a value, MCP connects and reads the tab, another container is refused. Not checked: Docker Desktop, Linux.
