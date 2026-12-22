# Nomad template

Add a "Nomad" entry to the Library's Templates section, a complete editable Source for a minimal travelling network: Internet, ISP modem, router, Wi-Fi, a laptop and a phone, and nothing else.

## Diagram

- Cloud "Internet" (`cloud`) sits outside any zone, at the top.
- Zone "Nomad" (`zone`) sits below Internet and holds everything else on the travelling side: "ISP modem" (`modem`), "Router" (`router`), "Wi-Fi" (`wifi-hotspot`), "Laptop" (`laptop`) and "Phone" (`phone`), stacked top to bottom with laptop and phone side by side.
- Zone "Home" (`zone`) sits to the right of Nomad and holds its own "Home modem" (`modem`), "Home router" (`router`), "Server" (`server`), "Client" (`client`) and "NAS" (`nas`). The router sits above the server, client and NAS.
- No other platforms or objects.
- Positions are the absolute `[at: …]` and `size:` values from the layout the user approved in the playground. The camera line from the shared view is left out, since it is viewer state, not diagram content.
- Every connection attaches to a device at both ends. The Wi-Fi to phone link keeps `to: top`.

## Connections

- Internet to Nomad modem: ISP uplink (undirected).
- Nomad modem to router: Ethernet WAN (undirected).
- Router to Wi-Fi: Ethernet (undirected).
- Wi-Fi to laptop and Wi-Fi to phone: Wi-Fi (undirected).
- Internet to Home modem: ISP uplink (undirected).
- Home modem to Home router: Ethernet WAN (undirected).
- Home router to server, client and NAS: Ethernet (undirected).

Every object has a stable ID and a named connection, following the other templates.

## Implementation

- New file `packages/playground/src/templates/nomad.mariner`, with a header comment in the style of the other templates.
- Add `{ id: "nomad", name: "Nomad", source: nomad }` to the catalog in `packages/playground/src/templates.ts`, directly after Home network.

## Verification

- The Source parses through the public parse API with finite positions, unique IDs, named endpoints, and every object connected.
- Typecheck, formatting check and the fast test suite pass.
- No new entity types, dependencies, or Library changes.
