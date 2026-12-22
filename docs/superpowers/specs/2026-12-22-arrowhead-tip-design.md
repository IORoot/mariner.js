# Arrowhead tips at the line's end

## Problem Statement

Arrowheads are centred a fixed distance in from each end (up to 4.2 units in `standard`), so their points stop short of where the line ends.

## Solution

In every renderer, the point of an arrowhead is exactly on the end of the line's path, whether that end is on the ground or on a node, and at any length or arrow size.

## Implementation Decisions

- The head is built back from the end point along the last flat leg. A short last leg, or a step up to a platform, does not move the tip.
- The line, the layers a style draws along it, and the traffic stop at the head's base, so nothing covers the point or pokes past it.
- A head is never less than twice as long as its line is wide (wider still where the line is a pair of tubes or a belt), or the line's blunt end would hide the point. An arrow size below that has no further effect.
- A style's outline round the head (`standard`'s white casing) may show round the point, as it does round the rest of the line.
- The setback that kept a head from being hidden by a node on its far faces is dropped. A node may now hide part of such a head.

## Testing Decisions

- One test on the shared geometry: the tip is on the end, and the body stops at the head's base.
- `pnpm drive smoke`, and screenshots of the ends in the playground.
