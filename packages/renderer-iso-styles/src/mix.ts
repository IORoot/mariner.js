import { Color } from "three";

export const mix = (colour: string, towards: string, by: number): string =>
  `#${new Color(colour).lerp(new Color(towards), by).getHexString()}`;
