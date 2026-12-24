# Version number in the playground

Status: agreed in conversation on 2026-12-24. Built in #128.

First of four changes agreed together: this, then [flat text](2026-12-24-flat-text-design.md), [spacing](2026-12-24-spacing-design.md) and [auto-arrange](2026-12-24-auto-arrange-design.md). Each is its own pull request. Points marked † were not discussed: they are defaults chosen while writing this, and are open to change.

## Problem Statement

The docs site shows which version of Mariner it runs, beside the logo. The playground doesn't, so someone using it can't tell whether a feature or fix is in the version in front of them, or say which version a bug is in.

## Solution

A small pill with the version, such as `v0.4.1`, beside the logo and name at the top of the playground's sidebar. It looks like the one on the docs site. Clicking it opens the changelog.

## User Stories

1. As a playground user, I want to see the version beside the logo, so that I know what is running.
2. As someone reporting a bug, I want to read the version off the screen, so that I can say where I saw it.
3. As a playground user, I want to click the version and read the changelog, so that I can see what is new.
4. As an author in the middle of a diagram, I want the changelog in a new tab, so that I don't leave my work.
5. As a user of both sites, I want the pill to look the same on each, so that I recognise it.
6. As the maintainer, I want the version to come from the package, so that a release can't leave it out of date.
7. As a screen reader user, I want the link to say that it is the version and where it leads, so that I'm not read a bare number.
8. As a keyboard user, I want to reach the pill and open it, so that I don't need a mouse.
9. As someone on a phone or with a narrow sidebar, I want the pill to leave the header's buttons usable, so that it isn't in the way.

## Implementation Decisions

- The version is that of the `mariner-js` package in the workspace, read when the playground is built or its development server starts. It is not typed in anywhere else.
- The pill is a link of its own beside the logo's link, which goes on leading to the docs.
- It leads to the mariner.js page of the changelog on the public docs site, `https://ioroot.github.io/mariner-docs/changelog/`, in a new tab.†
- It takes the docs pill's shape: rounded, thin border, small monospaced text. Its colours are the playground's own.
- The pill keeps its full width in a narrow header, and the product's name shortens first.†
- Between releases it shows the last released version, as nothing marks a build as unreleased.†

## Testing Decisions

No automated test: there is no logic to get wrong, and the project keeps no browser tests.

By running it: the pill matches the package's version in the development server and in a built playground, opens the changelog, and fits at the narrowest sidebar width and at phone width.

## Out of Scope

- A commit, build date or "unreleased" mark.
- A notice when a newer version is out.
- Any change to the docs site's own pill, which leads to npm.

## Further Notes

`CHANGELOG.md` gets a line under `New features` in the same pull request.
