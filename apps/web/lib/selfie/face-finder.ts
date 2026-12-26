import type { Face, Pixels } from "./analyze";

// Face finder: MediaPipe BlazeFace (short range) on the WASM CPU runtime, self-hosted under
// /face-finder (scripts/copy-face-finder.mjs puts the WASM there). The library is imported
// dynamically so nothing downloads until the user opens the Selfie Check.
const ASSET_DIR = "/face-finder";
const MODEL_URL = `${ASSET_DIR}/blaze_face_short_range.tflite`;

export type FaceFinder = {
  /** Detect faces on an image. Coordinates are in pixels of `canvas`. */
  find(canvas: HTMLCanvasElement): Face[];
  close(): void;
};

export class FaceFinderUnavailable extends Error {}

export async function loadFaceFinder(): Promise<FaceFinder> {
  if (typeof WebAssembly !== "object") throw new FaceFinderUnavailable();
  try {
    const { FaceDetector, FilesetResolver } =
      await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(ASSET_DIR);
    const detector = await FaceDetector.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.5,
    });
    return {
      find(canvas) {
        const { width, height } = canvas;
        return detector.detect(canvas).detections.flatMap((d) => {
          const box = d.boundingBox;
          const [rightEye, leftEye] = d.keypoints;
          if (!box || !rightEye || !leftEye) return [];
          return [
            {
              box: {
                x: box.originX,
                y: box.originY,
                width: box.width,
                height: box.height,
              },
              rightEye: { x: rightEye.x * width, y: rightEye.y * height },
              leftEye: { x: leftEye.x * width, y: leftEye.y * height },
            },
          ];
        });
      },
      close: () => detector.close(),
    };
  } catch {
    throw new FaceFinderUnavailable();
  }
}

const MAX_SIDE = 720;

/** Decode a photo file onto a canvas no larger than MAX_SIDE. The canvas stays local. */
export async function drawPhoto(file: Blob): Promise<{
  canvas: HTMLCanvasElement;
  pixels: Pixels;
}> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // honors EXIF orientation
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("no 2d context");
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return { canvas, pixels: { data, width, height } };
  } finally {
    URL.revokeObjectURL(url);
  }
}
