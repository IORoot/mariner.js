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
});

const MapLink = Schema.Struct({
  id: Schema.String,
  from: Schema.String,
  to: Schema.String,
  style: Schema.Literals(["solid", "dashed", "thick"]),
  arrows: Schema.Literals(["none", "forward", "both"]),
  label: Schema.optionalKey(Schema.String),
  color: Schema.optionalKey(Schema.String),
  path: Schema.Array(Position),
});

export const MapSchema: Schema.Codec<InfraMap> = Schema.Struct({
  version: Schema.Literal(1),
  header: Schema.optionalKey(
    Schema.Struct({ renderer: Schema.optionalKey(Schema.String), theme: Schema.optionalKey(Schema.String) }),
  ),
  nodes: Schema.Array(MapNode),
  links: Schema.Array(MapLink),
});
