import { TRAFFIC } from "./renderer.ts";
import { Schema } from "effect";
import type { InfraMap } from "./map.ts";

const Position = Schema.Struct({ x: Schema.Int, y: Schema.Int, z: Schema.Int });

const Size = Schema.Struct({ width: Schema.Int, depth: Schema.Int, height: Schema.Int });

const MapNode = Schema.Struct({
  id: Schema.String,
  type: Schema.String,
  label: Schema.optionalKey(Schema.String),
  parent: Schema.optionalKey(Schema.String),
  colors: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  position: Position,
  size: Size,
  rotate: Schema.optionalKey(Schema.Literals([90, 180, 270])),
  icons: Schema.optionalKey(
    Schema.Array(Schema.Struct({ source: Schema.String, on: Schema.String, crisp: Schema.optionalKey(Schema.Boolean) })),
  ),
  collapsed: Schema.optionalKey(Schema.Boolean),
  alsoIn: Schema.optionalKey(Schema.Array(Schema.String)),
  childCount: Schema.optionalKey(Schema.Int),
});

const MapLink = Schema.Struct({
  id: Schema.String,
  from: Schema.String,
  to: Schema.optionalKey(Schema.String),
  toPoint: Schema.optionalKey(Schema.Struct({ x: Schema.Int, y: Schema.Int })),
  fromSide: Schema.optionalKey(Schema.Literals(["left", "top", "right", "bottom"])),
  toSide: Schema.optionalKey(Schema.Literals(["left", "top", "right", "bottom"])),
  fromAt: Schema.optionalKey(Schema.Int),
  toAt: Schema.optionalKey(Schema.Int),
  via: Schema.optionalKey(Schema.Array(Schema.Struct({ x: Schema.Int, y: Schema.Int }))),
  style: Schema.Literals(["solid", "dashed", "thick"]),
  arrows: Schema.Literals(["none", "forward", "both"]),
  label: Schema.optionalKey(Schema.String),
  color: Schema.optionalKey(Schema.String),
  traffic: Schema.optionalKey(Schema.Literals(TRAFFIC)),
  path: Schema.Array(Position),
});

export const MapSchema: Schema.Codec<InfraMap> = Schema.Struct({
  version: Schema.Literal(1),
  header: Schema.optionalKey(
    Schema.Struct({
      renderer: Schema.optionalKey(Schema.String),
      theme: Schema.optionalKey(Schema.String),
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
