# Software stacks and code

Status: agreed in conversation on 2026-12-23.

## Problem Statement

Mariner draws infrastructure. It can't show what runs on a machine (a LAMP stack, its virtual hosts and databases) or what an application is made of (classes, methods, events), except with plain shapes that don't say what they are.

## Solution

Three layers, each its own diagram: infrastructure, the software stack, and the code. A label in one diagram can open another.

1. A **Software** Pack: 100 common pieces of software and 5 generic parts.
2. A **Pack for each of 20 languages**, with that language's own Entity types.
3. An **emblem**: a thing that holds others shows its own model, small, in the corner of its Platform.
4. `opens: "<diagram name>"` on a Node or Link.

## Decisions

### Emblems

- An Entity type may be marked `holds`. Alone, it is an Object with a full-size model. With Nodes inside it, it is a Platform, as any Object already is, and its model stands on it as an emblem.
- The emblem is in the top right corner as seen from above, and turns with the Platform. It is also on the block of a Collapsed one.
- Code types have no emblem, open or Collapsed: it covered the lettering on the Platform (2026-12-28). Software keeps it.
- When an edit takes the last thing out of one (deleted or dragged off), its written `size` goes too, so it is its type's size again (2026-12-28). That size was the Platform's. A size it was scaled to before anything was put in isn't kept: the Platform's replaced it.
- It takes no room: the Platform isn't grown for it and other Nodes may stand where it is.
- Clicking it selects the Platform. In the Top view, Flip tips it up with the Objects.
- Only the new Packs are marked, so existing diagrams draw exactly as they did.
- Adding a Node onto a type that `holds` puts it inside, growing it if there is no room. Dragging one that is already in the diagram onto an empty one still moves it beside. Before this, only Platforms took what was dropped on them.

### Models

- A model is a flat symbol, a few layers thick, upright on a stand. It is written once as outlines: the shared drawing and the iso-pixel voxels are both made from them.
- Software is a simplified form of its familiar symbol, not an exact logo.
- Code: the shape says what it is, and the colours say which language. "Method" is the same shape in every language that has methods. What classes stand on (a namespace, package, module or file) is a paler tint, so that they show against it.

### Software (100)

Chosen from Docker Hub's pull counts for official images, the Stack Overflow 2025 survey, W3Techs and DB-Engines, with gaps filled by judgement. There is no single ranking of 100.

- **Operating systems (8)**: linux, ubuntu, debian, alpine, red-hat, fedora, freebsd, windows-server
- **Web servers and proxies (10)**: apache, nginx, litespeed, iis, caddy, traefik, haproxy, envoy, varnish, tomcat
- **Languages and runtimes (13)**: php, nodejs, bun, deno, javascript, typescript, python, java, dotnet, golang, rust, ruby, perl
- **Databases (12)**: mysql, mariadb, postgresql, sqlite, sql-server, oracle-database, mongodb, cassandra, clickhouse, neo4j, couchdb, influxdb
- **Cache, search and messaging (10)**: redis, valkey, memcached, elasticsearch, opensearch, kafka, rabbitmq, nats, mosquitto, etcd
- **Frameworks (16)**: laravel, symfony, django, flask, fastapi, express, nestjs, spring-boot, rails, react, nextjs, vue, nuxt, angular, svelte, jquery
- **Applications (8)**: wordpress, drupal, joomla, magento, ghost, nextcloud, moodle, keycloak
- **Operations (23)**: docker-engine, podman, kubernetes, helm, terraform, ansible, jenkins, gitlab, github-actions, argo-cd, nomad, airflow, prometheus, grafana, loki, opentelemetry, sentry, vault, consul, minio, proxmox, vmware, portainer
- **Generic parts (5)**: virtual-host, table, application, scheduled-job, config-file. `database` is in the starter Pack already.

### Languages (20)

RedMonk's January 2026 top 20, with SQL in place of CSS, which has no functions or classes to draw.

JavaScript, Python, Java, PHP, C#, TypeScript, C++, Ruby, C, Swift, Go, R, Shell, Kotlin, Scala, PowerShell, Dart, Objective-C, Rust, SQL.

Types are prefixed: `php-class`, `go-goroutine`, `c-struct`. The table of what each language has is `packages/entities-catalogue/src/code/languages.ts`.

### Opening another diagram

- `opens: "Shop code"` is part of a Label's Look, as `href` is, and like it can't be set in the Header. It wins over `href` on the same Label.
- The library fires an `open` event with the name and does nothing else. A host decides what that means.
- The playground opens the Saved diagram of that name, the last edited if there are several, else a new diagram from the template of that name. If there is neither, it says so.
- Names are matched ignoring case. A diagram that is renamed is not followed.

### Relationships in code

No new syntax. Extends and implements: `--> ` with `end-head: triangle` (dashed for implements). Calls: a solid arrow. Emits and listens: a dashed arrow. The label names it.

### Library

A Software section, then one for each language, after Templates and closed at first.

### Templates

"LAMP stack" and "Shop code", a PHP application. The first opens the second.

## Testing

- Every type: the existing Pack test (name, colours, skin, place in the example).
- The emblem: which corner, for each turn, and only on types marked `holds`.
- `opens`: read, written, removed, refused in the Header, and which diagram it finds.
- The two templates parse with the rest.
- `pnpm drive smoke` for drawing errors, and contact sheets looked at by eye. No test proves a model is recognisable.

## Out of scope

- Reading source code to make a diagram.
- A new Renderer for code. It gets its own spec, once there are real code diagrams to judge.
