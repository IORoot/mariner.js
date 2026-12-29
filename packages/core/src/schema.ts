import { ARROWHEADS, HEAD_SHAPES, LINE_STYLES, TRAFFIC } from "./renderer.ts";
import { Schema } from "effect";
import type { MarinerMap } from "./map.ts";

const TopLabelStyle = {
  topLabelSize: Schema.optionalKey(Schema.Number),
  topLabelAlign: Schema.optionalKey(Schema.Literals(["left", "center", "right"])),
  topLabelColor: Schema.optionalKey(Schema.String),
  platformDepth: Schema.optionalKey(Schema.Number),
  platformRadius: Schema.optionalKey(Schema.Number),
};

const Position = Schema.Struct({ x: Schema.Int, y: Schema.Int, z: Schema.Number });

const Size = Schema.Struct({ width: Schema.Int, depth: Schema.Int, height: Schema.Number });

const TrafficStyle = Schema.Struct({
  color: Schema.optionalKey(Schema.String),
  opacity: Schema.optionalKey(Schema.Number),
});

const OutlineStyle = Schema.Struct({
  color: Schema.optionalKey(Schema.String),
  opacity: Schema.optionalKey(Schema.Number),
});

const Look = Schema.Struct({
  size: Schema.optionalKey(Schema.Number),
  color: Schema.optionalKey(Schema.String),
  background: Schema.optionalKey(Schema.String),
  font: Schema.optionalKey(Schema.String),
  padding: Schema.optionalKey(Schema.Array(Schema.Number)),
  position: Schema.optionalKey(Schema.Literals(["top", "bottom", "left", "right", "center"])),
  style: Schema.optionalKey(Schema.Literals(["on-shape", "standard", "callout"])),
  lineLength: Schema.optionalKey(Schema.Number),
  offset: Schema.optionalKey(Schema.Tuple([Schema.Number, Schema.Number])),
  template: Schema.optionalKey(Schema.String),
  href: Schema.optionalKey(Schema.String),
  opens: Schema.optionalKey(Schema.String),
});

const Scalar = Schema.Union([Schema.Number, Schema.String, Schema.Boolean]);

const LiveValue = Schema.Struct({
  value: Scalar,
  unit: Schema.optionalKey(Schema.String),
  colour: Schema.optionalKey(Schema.String),
  stale: Schema.optionalKey(Schema.Boolean),
  unticked: Schema.optionalKey(Schema.Boolean),
});

export const LiveBatchSchema = Schema.Record(
  Schema.String,
  Schema.Record(Schema.String, Schema.Union([LiveValue, Scalar])),
);

const MapNode = Schema.Struct({
  id: Schema.String,
  type: Schema.String,
  label: Schema.optionalKey(Schema.String),
  look: Schema.optionalKey(Look),
  parent: Schema.optionalKey(Schema.String),
  colors: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  position: Position,
  size: Size,
  opacity: Schema.optionalKey(Schema.Number),
  rotate: Schema.optionalKey(Schema.Literals([90, 180, 270])),
  icons: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({ source: Schema.String, on: Schema.String, crisp: Schema.optionalKey(Schema.Boolean) }),
    ),
  ),
  collapsed: Schema.optionalKey(Schema.Boolean),
  topLabel: Schema.optionalKey(Schema.Boolean),
  ...TopLabelStyle,
  alsoIn: Schema.optionalKey(Schema.Array(Schema.String)),
  live: Schema.optionalKey(Schema.Record(Schema.String, LiveValue)),
  stale: Schema.optionalKey(Schema.Boolean),
  childCount: Schema.optionalKey(Schema.Int),
});

const MapLink = Schema.Struct({
  id: Schema.String,
  from: Schema.optionalKey(Schema.String),
  fromPoint: Schema.optionalKey(Schema.Struct({ x: Schema.Int, y: Schema.Int })),
  to: Schema.optionalKey(Schema.String),
  toPoint: Schema.optionalKey(Schema.Struct({ x: Schema.Int, y: Schema.Int })),
  fromSide: Schema.optionalKey(Schema.Literals(["left", "top", "right", "bottom"])),
  toSide: Schema.optionalKey(Schema.Literals(["left", "top", "right", "bottom"])),
  fromAt: Schema.optionalKey(Schema.Int),
  toAt: Schema.optionalKey(Schema.Int),
  via: Schema.optionalKey(Schema.Array(Schema.Struct({ x: Schema.Int, y: Schema.Int }))),
  style: Schema.Literals(["solid", "dashed", "thick"]),
  arrows: Schema.Literals(["none", "forward", "both"]),
  arrowheads: Schema.optionalKey(Schema.Literals(ARROWHEADS)),
  arrowSize: Schema.optionalKey(Schema.Number),
  startHeadSize: Schema.optionalKey(Schema.Number),
  endHeadSize: Schema.optionalKey(Schema.Number),
  startHead: Schema.optionalKey(Schema.Literals(HEAD_SHAPES)),
  endHead: Schema.optionalKey(Schema.Literals(HEAD_SHAPES)),
  startHeadColor: Schema.optionalKey(Schema.String),
  endHeadColor: Schema.optionalKey(Schema.String),
  line: Schema.optionalKey(Schema.Literals(LINE_STYLES)),
  outline: Schema.optionalKey(Schema.Literal("none")),
  thickness: Schema.optionalKey(Schema.Number),
  label: Schema.optionalKey(Schema.String),
  look: Schema.optionalKey(Look),
  color: Schema.optionalKey(Schema.String),
  live: Schema.optionalKey(Schema.Record(Schema.String, LiveValue)),
  bandwidth: Schema.optionalKey(
    Schema.Struct({
      up: Schema.optionalKey(Schema.Number),
      down: Schema.optionalKey(Schema.Number),
      colour: Schema.optionalKey(Schema.String),
      stale: Schema.optionalKey(Schema.Boolean),
    }),
  ),
  traffic: Schema.optionalKey(Schema.Literals(TRAFFIC)),
  trafficWidth: Schema.optionalKey(Schema.Number),
  trafficStyle: Schema.optionalKey(TrafficStyle),
  outlineStyle: Schema.optionalKey(OutlineStyle),
  path: Schema.Array(Position),
});

export const MapSchema: Schema.Codec<MarinerMap> = Schema.Struct({
  version: Schema.Literal(1),
  header: Schema.optionalKey(
    Schema.Struct({
      renderer: Schema.optionalKey(Schema.String),
      look: Schema.optionalKey(Look),
      staleAfter: Schema.optionalKey(Schema.Number),
      topLabel: Schema.optionalKey(Schema.Boolean),
      ...TopLabelStyle,
      camera: Schema.optionalKey(
        Schema.Struct({
          panX: Schema.Finite,
          panY: Schema.Finite,
          zoom: Schema.Finite,
          yaw: Schema.Finite,
          pitch: Schema.optionalKey(Schema.Finite),
          roll: Schema.optionalKey(Schema.Finite),
        }),
      ),
    }),
  ),
  nodes: Schema.Array(MapNode),
  links: Schema.Array(MapLink),
});
