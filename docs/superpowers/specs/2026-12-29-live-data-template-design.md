# Live data templates

Status: agreed in conversation on 2026-12-29.

## Problem Statement

A Label lists its shown Metrics one after another on a line. With several it is crammed, and an author can't lay them out any other way.

## Solution

A **Live data template** (see `GLOSSARY.md`): HTML with placeholders that replaces the line of values under a Label's name. The name, status dot and collapsed count stay as they are. With no template written, the **Bars** one lays the values out, in either label style: a row for each Metric with a bar for a percentage, and no bar for anything else.

It is a Look, `live-template`, written in the Header for every Label and on a Node or Link to override it. Settings and the Properties panel each have a "Live data template" text area, in a "Live data label" panel.

## Placeholders

| Written | Gives |
| --- | --- |
| `{{cpu}}` | value and unit |
| `{{cpu.label}}`, `{{cpu.value}}`, `{{cpu.unit}}`, `{{cpu.colour}}` | one part of it |
| `{{#cpu}}…{{/cpu}}` | what is inside, only when `cpu` has a value |
| `{{#metrics}}…{{/metrics}}` | what is inside once per ticked Metric, with `{{label}}`, `{{value}}`, `{{unit}}`, `{{colour}}` |

- A value or unit written as text takes its amber, red or stale grey colour. Inside a tag or a `<style>` it is bare, so `style="width:{{cpu.value}}%"` works.
- A Metric's name may hold dots, slashes and spaces, as a drive's does (`{{disk./Volumes/Data.value}}`). Several drives are several Metrics, and `{{#metrics}}` gives each a row.
- `{{#percent}}…{{/percent}}`, inside `{{#metrics}}`, shows its contents only for a percentage.
- A Metric with no value gives nothing. Values are escaped, so what a Poller sends is never markup.
- Naming a Metric shows it, ticked or not. `{{#metrics}}` lists only ticked ones (on a Link, `up` and `down` by their names; an Object's `up` is its dot).

## Pre-configured templates

The template and its presets have a "Live data label" panel of their own, below All labels in Settings and below Label style in the Properties panel. Under each text area, three small pill buttons: **Table**, **Bars**, **Chips** and **Inline** (the values side by side). Clicking one writes its HTML as that template, where it can then be edited. They repeat over `{{#metrics}}`, so they suit any Object or Link and show its ticked Metrics.

## In the Source

The value is a quoted string. A backslash is written `\\`, a new line `\n` and a double quote `\q`, so the statement stays one line and no HTML can end it early. The panels show and take plain HTML.

## Properties panel's Metric list

- A Metric the template names shows its tick box ticked and locked, marked "in template".
- When a template applies, a warning under the list names what it leaves out: "Not shown by the live data template: disk, temp".

## What label HTML may hold

This widens the rule for **all** label HTML and flat text, not only templates.

- Allowed: the text tags from before, plus tables (with `colspan`, `rowspan`), basic SVG shapes and text, `<style>`, `class`, `id`, and layout CSS (padding, margin, size, border, rounded corners, flex, grid and the like).
- Blocked: scripts, event handlers, images, video, iframes and anything else that loads, forms, `url(...)`, positioning, `z-index`, CSS `transform`, negative margins, at-rules.
- A `<style>` applies only inside its own Label: its rules are read by the browser and written again, nested under that Label.
- SVG gradients, `use` and clip paths are out, as they work by `url(...)` or references.

## Testing

Through public functions: template and values to HTML; the template surviving a write to the Source and a read back (the attribute table's tests); what the sanitiser keeps and drops, including a `<style>` that tries to reach the page. A render is checked by eye.

## Out of Scope

Picture export paints text and fills only: a template's borders and SVG are missing from a PNG or PDF.
