/** A hex colour's opacity, which the Source writes as further digits on the end of it. */

/** A hex value as its solid colour and how solid it is, from 0 to 1. Names and plain hex values are solid. */
export const splitAlpha = (colour: string): readonly [colour: string, opacity: number] => {
  const hex = /^#([\da-f]{4}|[\da-f]{8})$/i.exec(colour)?.[1];
  if (!hex) return [colour, 1];
  const long = hex.length === 4 ? [...hex].map((digit) => digit + digit).join("") : hex;
  return [`#${long.slice(0, 6)}`, parseInt(long.slice(6), 16) / 255];
};

/** A hex colour at an opacity; a solid one, or a name, is left as it is. */
export const joinAlpha = (colour: string, opacity: number): string => {
  const long = /^#[\da-f]{3}$/i.test(colour)
    ? `#${[...colour.slice(1)].map((digit) => digit + digit).join("")}`
    : colour;
  if (opacity >= 1 || !/^#[\da-f]{6}$/i.test(long)) return colour;
  return (
    long +
    Math.round(opacity * 255)
      .toString(16)
      .padStart(2, "0")
  );
};
