// Self-host the MediaPipe WASM runtime next to the committed face model (public/face-finder), so
// the Selfie Check never loads code from a third-party CDN. The copies are git-ignored.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const source = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const target = join(root, "public", "face-finder");
mkdirSync(target, { recursive: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(join(source, file), join(target, file));
}
