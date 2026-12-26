// Small sRGB/CIELAB helpers for the on-device photo checks. These are heuristics for rejecting
// bad photos; Season scoring and every palette comparison happen on the API (RULES.md).

export type Rgb = { r: number; g: number; b: number };

function linear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function f(t: number): number {
  return t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 / 116) * t + 16 / 116;
}

/** CIELAB under D65. */
export function toLab({ r, g, b }: Rgb): [number, number, number] {
  const lr = linear(r);
  const lg = linear(g);
  const lb = linear(b);
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

export function labDistance(a: Rgb, b: Rgb): number {
  const [l1, a1, b1] = toLab(a);
  const [l2, a2, b2] = toLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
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
