# How long ago live data was checked and updated

Status: agreed in conversation on 2026-12-22.

## Problem Statement

The metrics panel for the selected Object or Link says when each value last arrived, as a clock time. To know whether a reading is fresh, the viewer has to compare it with the current time. The Infra tab shows the values with no times at all. Neither says whether a value has actually changed, or only been sent again.

## Solution

Each metric says how long ago it was **checked** (a reading last arrived, changed or not) and how long ago it was **updated** (its value or unit last changed), as in `checked 12 s ago · updated 3 min ago`. The metrics panel shows this under each metric, and the Infra tab gets Checked and Updated columns for each table.

## User Stories

1. As a diagram viewer, I want each metric in the panel to say how long ago it was checked, so that I can see at a glance whether readings are still coming in.
2. As a diagram viewer, I want each metric to say how long ago its value changed, so that I can tell a steady reading from one that is stuck.
3. As a diagram viewer, I want the ages to keep counting while I look, so that they are never out of date.
4. As a diagram viewer, I want a stale metric to keep saying so beside its ages, as it does now.
5. As someone using the Infra tab, I want a Checked column and an Updated column in both tables, so that I can see which rows have fresh data without selecting each one.
6. As someone using the Infra tab, I want to sort by those columns, so that the rows whose data is oldest come first.
7. As someone using the Infra tab, I want to switch those columns off in the columns menu, as with any other column.
8. As a host page using `mariner-js`, I want both times on each metric that `metrics(id)` returns, so that I can show them my own way.

## Implementation Decisions

- **Checked** is the time a metric's value last arrived, which the live store already keeps.
- **Updated** is a new time kept beside it: set when the metric first arrives, and again whenever a later reading has a different value or unit. A reading that repeats the value leaves it alone.
- `metrics(id)` returns both times on each metric. Nothing about them is written into the Source or sent by the poller.
- Ages are written in the largest unit that fits: `just now` under 5 seconds, then seconds, minutes, hours and days (`12 s ago`, `3 min ago`, `2 h ago`, `1 d ago`).
- The metrics panel replaces the clock time under each metric with the two ages, and keeps the `stale` mark. While the panel is on show, the ages are rewritten every second.
- In the Infra tab, a row's Checked is the latest check of any of its metrics, and its Updated the latest change of any of them. A row with no metrics leaves both blank. The columns come after the table's own fields and before the metric columns, and are on unless switched off. Sorting uses the times, so the order does not jump as the words change. While the tab is on show, the ages are rewritten every second.

## Testing Decisions

- The existing test of `metrics(id)` is extended: a repeated reading moves the checked time and not the updated time, and a changed value moves both.
- The existing test of the Infra columns is extended to expect the two new columns, and that a row with no metrics has nothing to sort them by.
- The wording of ages is checked in the browser, not in the test suite.

## Out of Scope

- History of past values.
- Ages on the diagram itself.
- Changing what the poller sends.

Since 2026-12-28 the list says both once, at the top: see `2026-12-28-live-indicator-design.md`.
