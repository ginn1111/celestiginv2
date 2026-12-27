import { labDistance, medianColor, toLab, type Rgb } from "./color";

// Pure photo checks and Color Sample taking. Everything here runs on the phone: the pixels in
// `Pixels` are never stored, sent or logged (ADR 0001).

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Point = { x: number; y: number }; // pixels
export type Face = {
  box: { x: number; y: number; width: number; height: number }; // pixels
  rightEye: Point;
  leftEye: Point;
};

export type Rejection =
  | "no_face"
  | "several_faces"
  | "too_far"
  | "too_dark"
  | "color_cast"
  | "filter";

export type ColorSample = { skin: Rgb; hair?: Rgb; eyes?: Rgb };

export const LIMITS = {
  /** Face box narrower than this share of the image width is too far away. */
  minFaceWidthShare: 0.2,
  /** Median CIELAB lightness of the cheeks below this is too dark. */
  minSkinLightness: 30,
  /** CIELAB chroma of the average color outside the face above this is a color cast. */
  maxCastChroma: 22,
  /** Mean luminance difference from a 3x3 blur on the cheeks below this is airbrushed skin. */
  minSkinTexture: 1.2,
  /** A hair patch closer than this (CIELAB) to the skin or the backdrop is not hair. */
  minHairDistance: 8,
} as const;

function pixelAt({ data, width }: Pixels, x: number, y: number): Rgb {
  const i = (y * width + x) * 4;
  return { r: data[i], g: data[i + 1], b: data[i + 2] };
}

function inside(p: Pixels, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < p.width && y < p.height;
}

function rectPixels(
  p: Pixels,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
): { pixels: Rgb[]; complete: boolean } {
  const pixels: Rgb[] = [];
  let complete = true;
  for (let y = Math.round(cy - halfH); y <= Math.round(cy + halfH); y++) {
    for (let x = Math.round(cx - halfW); x <= Math.round(cx + halfW); x++) {
      if (inside(p, x, y)) pixels.push(pixelAt(p, x, y));
      else complete = false;
    }
  }
  return { pixels, complete };
}

function discPixels(p: Pixels, cx: number, cy: number, radius: number): Rgb[] {
  const pixels: Rgb[] = [];
  const r = Math.ceil(radius);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      if (inside(p, Math.round(cx + dx), Math.round(cy + dy)))
        pixels.push(pixelAt(p, Math.round(cx + dx), Math.round(cy + dy)));
    }
  }
  return pixels;
}

/** The two cheek patches, just below the eyes. */
function cheekPatches(face: Face): { cx: number; cy: number; half: number }[] {
  const eyeDistance = Math.hypot(
    face.leftEye.x - face.rightEye.x,
    face.leftEye.y - face.rightEye.y,
  );
  return [face.rightEye, face.leftEye].map((eye) => ({
    cx: eye.x,
    cy: eye.y + 0.55 * eyeDistance,
    half: 0.14 * eyeDistance,
  }));
}

function cheekPixels(p: Pixels, face: Face): Rgb[] {
  return cheekPatches(face).flatMap(
    ({ cx, cy, half }) => rectPixels(p, cx, cy, half, half).pixels,
  );
}

function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Mean absolute difference between a cheek pixel's luminance and its 3x3 neighborhood mean. */
function skinTexture(p: Pixels, face: Face): number {
  let total = 0;
  let count = 0;
  for (const { cx, cy, half } of cheekPatches(face)) {
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
        if (!inside(p, x - 1, y - 1) || !inside(p, x + 1, y + 1)) continue;
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            sum += luminance(pixelAt(p, x + dx, y + dy));
        total += Math.abs(luminance(pixelAt(p, x, y)) - sum / 9);
        count++;
      }
    }
  }
  return count === 0 ? 0 : total / count;
}

/** Mean color of everything outside the face box, or of the whole image if the face fills it. */
function backdropMean(p: Pixels, face: Face): Rgb {
  const step = Math.max(1, Math.floor(Math.sqrt((p.width * p.height) / 4000)));
  let sum = [0, 0, 0];
  let count = 0;
  let allSum = [0, 0, 0];
  let allCount = 0;
  for (let y = 0; y < p.height; y += step) {
    for (let x = 0; x < p.width; x += step) {
      const c = pixelAt(p, x, y);
      allSum = [allSum[0] + c.r, allSum[1] + c.g, allSum[2] + c.b];
      allCount++;
      const inFace =
        x >= face.box.x &&
        x <= face.box.x + face.box.width &&
        y >= face.box.y &&
        y <= face.box.y + face.box.height;
      if (inFace) continue;
      sum = [sum[0] + c.r, sum[1] + c.g, sum[2] + c.b];
      count++;
    }
  }
  const [s, n] = count >= allCount * 0.25 ? [sum, count] : [allSum, allCount];
  return { r: s[0] / n, g: s[1] / n, b: s[2] / n };
}

/** Why the photo can't be used, or null when it can. `faces` come from the face finder. */
export function checkPhoto(p: Pixels, faces: Face[]): Rejection | null {
  if (faces.length === 0) return "no_face";
  if (faces.length > 1) return "several_faces";
  const face = faces[0];
  if (face.box.width < LIMITS.minFaceWidthShare * p.width) return "too_far";
  const cheeks = cheekPixels(p, face);
  if (cheeks.length === 0) return "no_face";
  if (toLab(medianColor(cheeks))[0] < LIMITS.minSkinLightness)
    return "too_dark";
  const [, a, b] = toLab(backdropMean(p, face));
  if (Math.hypot(a, b) > LIMITS.maxCastChroma) return "color_cast";
  if (skinTexture(p, face) < LIMITS.minSkinTexture) return "filter";
  return null;
}

/** Where each sampled color was taken, as shares of the photo, for the three dots. */
export function sampleDots(
  p: Pixels,
  face: Face,
  sample: ColorSample,
): { feature: "skin" | "hair" | "eyes"; x: number; y: number }[] {
  const cheek = cheekPatches(face)[0];
  const dots: { feature: "skin" | "hair" | "eyes"; x: number; y: number }[] = [
    { feature: "skin", x: cheek.cx / p.width, y: cheek.cy / p.height },
  ];
  if (sample.hair)
    dots.push({
      feature: "hair",
      x: (face.rightEye.x + face.leftEye.x) / 2 / p.width,
      y: (face.box.y - 0.06 * face.box.height) / p.height,
    });
  if (sample.eyes)
    dots.push({
      feature: "eyes",
      x: face.rightEye.x / p.width,
      y: face.rightEye.y / p.height,
    });
  return dots;
}

/** Skin from the cheeks, eyes from the iris, hair from above the forehead when it is there. */
export function takeColorSample(p: Pixels, face: Face): ColorSample {
  const skin = medianColor(cheekPixels(p, face));
  const sample: ColorSample = { skin };

  const eyeDistance = Math.hypot(
    face.leftEye.x - face.rightEye.x,
    face.leftEye.y - face.rightEye.y,
  );
  // The iris, without the bright reflection or the white of the eye around it.
  const iris = [face.rightEye, face.leftEye]
    .flatMap((eye) => discPixels(p, eye.x, eye.y, 0.07 * eyeDistance))
    .filter((c) => luminance(c) < 170);
  if (iris.length >= 8) sample.eyes = medianColor(iris);

  // Hair: a strip above the forehead, kept only when it differs from skin and backdrop.
  const midX = (face.rightEye.x + face.leftEye.x) / 2;
  const hairY = face.box.y - 0.06 * face.box.height;
  const hair = rectPixels(
    p,
    midX,
    hairY,
    0.18 * face.box.width,
    0.03 * face.box.height,
  );
  if (hair.complete && hair.pixels.length > 0 && hairY > 0) {
    const color = medianColor(hair.pixels);
    const edgeBackdrop = medianColor([
      ...rectPixels(p, 2, hairY, 2, 0.03 * face.box.height).pixels,
      ...rectPixels(p, p.width - 3, hairY, 2, 0.03 * face.box.height).pixels,
    ]);
    if (
      labDistance(color, skin) >= LIMITS.minHairDistance &&
      labDistance(color, edgeBackdrop) >= LIMITS.minHairDistance
    )
      sample.hair = color;
  }
  return sample;
}
