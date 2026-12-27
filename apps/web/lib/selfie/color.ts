import Color from "colorjs.io";

// Color helpers for the on-device photo-quality checks (RULES.md: the only browser-side color
// math). They need the photo's pixels, so they cannot run on the API. Season scoring and every
// palette comparison happen there.

export type Rgb = { r: number; g: number; b: number };

function toColor({ r, g, b }: Rgb): Color {
  return new Color("srgb", [r / 255, g / 255, b / 255]);
}

/** CIELAB (colorjs.io, D50). */
export function toLab(rgb: Rgb): [number, number, number] {
  const [l, a, b] = toColor(rgb).to("lab").coords;
  return [l ?? 0, a ?? 0, b ?? 0];
}

/** CIE76 color difference, the plain Lab distance the photo checks' limits were set with. */
export function labDistance(a: Rgb, b: Rgb): number {
  return toColor(a).deltaE(toColor(b), "76");
}

/** Median per channel of the given pixels. */
export function medianColor(pixels: Rgb[]): Rgb {
  const mid = (values: number[]) => {
    values.sort((x, y) => x - y);
    return values[Math.floor(values.length / 2)];
  };
  return {
    r: mid(pixels.map((p) => p.r)),
    g: mid(pixels.map((p) => p.g)),
    b: mid(pixels.map((p) => p.b)),
  };
}
