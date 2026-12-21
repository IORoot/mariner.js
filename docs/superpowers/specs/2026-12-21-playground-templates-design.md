# Playground infrastructure templates

## Agreed behaviour

Add a Templates section at the bottom of Library, after Shapes, scrolling with the existing list. Seven square button tiles show an image of their actual diagram and its name. Clicking loads the complete editable Source, not a fragment. Use the shared offscreen picture studio where practical, with the selected Renderer. No new entity types, dependencies, generic icons, thumbnail preview UI, or simulated live Traffic.

Templates: Home network; Kubernetes cluster; Docker infrastructure; Small homelab; Small web business; Medium business; Large business.

Each Source has meaningful globally unique Node and Link IDs and complete, realistic connectivity. Nest Platforms by location, network boundary and responsibility; containment is not a Link. Place external access first, networking next, workloads below, with explicit sibling Placement where needed for readability. Use undirected physical network Links and directed application-request Links, labelling significant protocols and redundant paths. Smaller diagrams show devices individually; larger diagrams show representative departments, sites and workloads, not hundreds of devices.

Home: Internet, modem, router, wired and wireless clients. Homelab: network edge, management/workloads, NAS and backups. Kubernetes: ingress, Services, worker Platforms holding Pods, control plane, persistent storage; existing Entity types with role Labels. Docker: a host Platform holding reverse proxy, applications, database and persistent storage. Small web business: hosted public application and data, backups, small office. Medium: departmental office networks, internal services, public hosting. Large: headquarters and branches, redundant network paths, separate production infrastructure.

## Loading and recovery

Preserve the selected Renderer. Confirm before replacing edited Source (including edits made on the diagram); untouched initial/shared/template Source can be replaced without confirmation. Preserve pending typing in History and isolate replacement as an undoable step. Clear old layout memory, selection and collapsed state; frame the complete new diagram. Do not reuse prior positions because IDs happen to match. Publish loaded Source through the existing share URL mechanism. Cancel leaves Source and diagram unchanged.

## Implementation boundaries

Keep Sources as standalone .mariner examples in playground templates, with a small catalog imported via Vite raw imports. Extend Studio to photograph a complete Map using the same queued WebGL View. Reuse Library group and image lifecycle conventions. Do not change the initial all-entities example or unrelated Clear work.

## Verification

Exercise all seven Sources through the public parse API: finite positions, globally unique IDs, named endpoints, and connectivity for every leaf Object. Run typecheck, build, formatting checks and affected/full fast tests. Use the existing developer drive tool (not new browser tests) to verify seven pictured tiles, replacement, confirmation cancellation, undo, and all templates rendering without console errors. No commit or push without another request.
