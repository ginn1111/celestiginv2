"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/language";
import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

/** Whether this browser can show a live camera preview (a secure page with getUserMedia). */
export function canUseLiveCamera(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

/**
 * A live front-camera preview with a shutter. The frame is drawn mirrored, as the preview
 * shows it, and handed to `onShot`; it never leaves the device. The camera stops on unmount.
 * If the camera cannot open (permission denied, no camera), `onUnavailable` is called.
 */
export function CameraView({
  onShot,
  onCancel,
  onUnavailable,
}: {
  onShot: (photo: Blob) => void;
  onCancel: () => void;
  onUnavailable: () => void;
}) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  // The latest callback without restarting the camera when the parent re-renders.
  const unavailable = useRef(onUnavailable);
  useEffect(() => {
    unavailable.current = onUnavailable;
  }, [onUnavailable]);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      })
      .then(async (s) => {
        if (stopped) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = s;
        const el = video.current;
        if (!el) return;
        el.srcObject = s;
        await el.play();
        setReady(true);
      })
      .catch(() => {
        if (!stopped) unavailable.current();
      });
    return () => {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function shoot() {
    const el = video.current;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(el, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) onShot(blob);
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-base border border-outline-variant bg-surface-container-highest">
        <video
          ref={video}
          data-testid="selfie-preview"
          aria-label={t("selfie.cameraPreview")}
          className="size-full -scale-x-100 object-cover"
          muted
          playsInline
        />
        {/* Where to put the face: a guide only, not part of the photo. */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 h-3/5 w-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-surface-container-lowest/80"
        />
        {!ready && (
          <Typography
            variant="body"
            size="md"
            role="status"
            className="absolute inset-0 flex items-center justify-center text-on-surface-variant"
          >
            {t("selfie.cameraStarting")}
          </Typography>
        )}
      </div>
      <Button
        variant="with-icon"
        icon={<Icon name="camera" />}
        data-testid="selfie-shutter"
        disabled={!ready}
        onClick={shoot}
      >
        {t("selfie.shutter")}
      </Button>
      <Button variant="secondary" onClick={onCancel}>
        {t("profiles.cancel")}
      </Button>
    </div>
  );
}
