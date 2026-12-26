// The photo of the Selfie Check, kept in this page's memory only so the Season Breakdown can show it
// with its three sample dots right after capture (ADR 0001). Never stored, sent or logged: a reload
// or leaving the result page drops it.

export type Dot = { feature: "skin" | "hair" | "eyes"; x: number; y: number }; // 0-1 of the photo

export type Capture = {
  /** Blob URL of the on-device photo (at most 720 px on its long side). */
  url: string;
  dots: Dot[];
};

let current: Capture | null = null;

export function setCapture(capture: Capture): void {
  clearCapture();
  current = capture;
}

export function peekCapture(): Capture | null {
  return current;
}

export function clearCapture(): void {
  if (current) URL.revokeObjectURL(current.url);
  current = null;
}
