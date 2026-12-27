"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import type { MessageKey } from "@/lib/i18n/messages";
import { seasonName } from "@/lib/season-name";
import { setCapture, clearCapture } from "@/lib/selfie/capture";
import {
  checkPhoto,
  sampleDots,
  takeColorSample,
  type ColorSample,
  type Rejection,
} from "@/lib/selfie/analyze";
import {
  drawPhoto,
  loadFaceFinder,
  type FaceFinder,
} from "@/lib/selfie/face-finder";
import { CameraView, canUseLiveCamera } from "./CameraView";
import { Button, buttonStyle } from "./ui/Button";
import { Card } from "./ui/Card";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

type Candidate = components["schemas"]["SeasonName"];

// A file input wrapped in a label that looks like a Button; the native input stays reachable.
const PHOTO_LABEL = (variant: "with-icon" | "secondary") =>
  buttonStyle(
    variant,
    "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
  );

// Camera support does not change while the page is open.
const noChange = () => () => undefined;

type Step =
  | { name: "checking" }
  | { name: "consent" }
  | { name: "tips" }
  | { name: "camera" }
  | { name: "analyzing" }
  | { name: "rejected"; reason: Rejection }
  | { name: "choice"; candidates: Candidate[]; sample: ColorSample }
  | { name: "failed" };

// Consent, tips, photo, on-device analysis, then only the Color Sample goes to the API (ADR 0001).
// The photo and its pixels live in local variables of `analyze` and are never put in state.
export function SelfieCheck() {
  const t = useT();
  const language = useLanguage();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "checking" });
  const finder = useRef<Promise<FaceFinder> | null>(null);
  // Live preview where the browser allows it. Elsewhere (insecure page, some in-app browsers)
  // "Take a photo" is a file input with `capture`, which opens the phone's own camera app.
  const liveCamera = useSyncExternalStore(
    noChange,
    canUseLiveCamera,
    () => false,
  );
  const [cameraBlocked, setCameraBlocked] = useState(false);

  useEffect(() => {
    // Starts only now, after "Use a selfie" was tapped.
    const loading = loadFaceFinder();
    finder.current = loading;
    let cancelled = false;
    loading.catch(() => {
      if (!cancelled) router.replace("/quiz?reason=selfie_unavailable");
    });
    api
      .GET("/api/profiles/selfie/consent")
      .then(({ data }) => {
        if (!cancelled)
          setStep(data?.agreed ? { name: "tips" } : { name: "consent" });
      })
      .catch(() => {
        if (!cancelled) setStep({ name: "failed" });
      });
    return () => {
      cancelled = true;
      void loading.then((f) => f.close()).catch(() => undefined);
    };
  }, [router]);

  async function agree() {
    try {
      const { data } = await api.POST("/api/profiles/selfie/consent");
      setStep(data?.agreed ? { name: "tips" } : { name: "failed" });
    } catch {
      setStep({ name: "failed" });
    }
  }

  async function submit(sample: ColorSample) {
    try {
      const { data } = await api.POST("/api/profiles/selfie", {
        body: { ...sample, include: [] },
      });
      if (data?.status === "saved") router.push("/season");
      else if (data?.status === "needs_choice")
        setStep({ name: "choice", candidates: data.candidates, sample });
      else {
        clearCapture();
        setStep({ name: "failed" });
      }
    } catch {
      clearCapture();
      setStep({ name: "failed" });
    }
  }

  async function pick(sample: ColorSample, season: Candidate["season"]) {
    try {
      const { data } = await api.POST("/api/profiles/selfie/pick", {
        body: { sample, season, include: [] },
      });
      if (data?.status === "saved") router.push("/season");
      else {
        clearCapture();
        setStep({ name: "failed" });
      }
    } catch {
      clearCapture();
      setStep({ name: "failed" });
    }
  }

  async function analyze(file: Blob) {
    setStep({ name: "analyzing" });
    try {
      const faceFinder = await finder.current;
      if (!faceFinder) return;
      clearCapture();
      const { canvas, pixels } = await drawPhoto(file);
      const faces = faceFinder.find(canvas);
      const rejection = checkPhoto(pixels, faces);
      if (rejection) {
        setStep({ name: "rejected", reason: rejection });
        return;
      }
      const sample = takeColorSample(pixels, faces[0]);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85),
      );
      if (blob)
        setCapture({
          url: URL.createObjectURL(blob),
          dots: sampleDots(pixels, faces[0], sample),
        });
      await submit(sample);
    } catch {
      clearCapture();
      setStep({ name: "failed" });
    }
  }

  const photoInputs = (
    <>
      {cameraBlocked && (
        <Typography
          variant="body"
          size="md"
          role="alert"
          data-testid="selfie-camera-blocked"
          className="rounded-base bg-surface-container p-gutter-md"
        >
          {t("selfie.cameraBlocked")}
        </Typography>
      )}
      {liveCamera && !cameraBlocked ? (
        <Button
          variant="with-icon"
          icon={<Icon name="camera" />}
          data-testid="selfie-camera"
          onClick={() => setStep({ name: "camera" })}
        >
          {t("selfie.takePhoto")}
        </Button>
      ) : (
        <label className={PHOTO_LABEL("with-icon")}>
          <Icon name="camera" />
          <span>{t("selfie.takePhoto")}</span>
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            capture="user"
            data-testid="selfie-camera"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void analyze(file);
              e.target.value = "";
            }}
          />
        </label>
      )}
      <label className={PHOTO_LABEL("secondary")}>
        <Icon name="upload" />
        <span>{t("selfie.upload")}</span>
        <input
          className="sr-only"
          type="file"
          accept="image/*"
          data-testid="selfie-upload"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void analyze(file);
            e.target.value = "";
          }}
        />
      </label>
    </>
  );

  return (
    <section className="flex flex-col gap-gutter-md">
      <Typography as="h1" variant="display">
        {t("selfie.title")}
      </Typography>
      {step.name === "checking" && (
        <Typography variant="body">{t("common.loading")}</Typography>
      )}
      {step.name === "consent" && (
        <>
          <Card>
            <Typography variant="body" data-testid="selfie-consent">
              {t("selfie.consent")}
            </Typography>
          </Card>
          <Button
            variant="with-icon"
            icon={<Icon name="check" />}
            onClick={() => void agree()}
          >
            {t("selfie.consentAgree")}
          </Button>
        </>
      )}
      {step.name === "tips" && (
        <>
          <Typography as="h2" variant="display" size="md">
            {t("selfie.tipsTitle")}
          </Typography>
          <Card>
            <ul className="flex flex-col gap-gutter-sm text-body-md">
              {(
                [
                  "selfie.tipDaylight",
                  "selfie.tipNoFilter",
                  "selfie.tipBareFace",
                ] as const
              ).map((tip) => (
                <li key={tip} className="flex items-start gap-gutter-sm">
                  <span className="text-success">
                    <Icon name="check" />
                  </span>
                  {t(tip)}
                </li>
              ))}
            </ul>
          </Card>
          {photoInputs}
        </>
      )}
      {step.name === "camera" && (
        <CameraView
          onShot={(photo) => void analyze(photo)}
          onCancel={() => setStep({ name: "tips" })}
          onUnavailable={() => {
            setCameraBlocked(true);
            setStep({ name: "tips" });
          }}
        />
      )}
      {step.name === "analyzing" && (
        <Typography variant="body" role="status">
          {t("selfie.analyzing")}
        </Typography>
      )}
      {step.name === "rejected" && (
        <>
          <Typography
            variant="body"
            role="alert"
            className="rounded-base bg-error-container p-gutter-md text-on-error-container"
            data-testid="selfie-reject"
          >
            {t(`selfie.reject.${step.reason}` as MessageKey)}
          </Typography>
          <Typography as="h2" variant="display" size="md">
            {t("selfie.retake")}
          </Typography>
          {photoInputs}
        </>
      )}
      {step.name === "choice" && (
        <>
          <Typography as="h2" variant="display" size="md">
            {t("choice.title")}
          </Typography>
          <Typography variant="body" className="text-on-surface-variant">
            {t("choice.hint")}
          </Typography>
          {step.candidates.map((c) => (
            <Card
              key={c.season}
              variant="action"
              data-testid={`pick-${c.season}`}
              onClick={() => void pick(step.sample, c.season)}
            >
              <Typography as="span" variant="display" size="sm">
                {seasonName(c, language)}
              </Typography>
            </Card>
          ))}
        </>
      )}
      {step.name === "failed" && (
        <>
          <Typography variant="body" role="alert" className="text-error">
            {t("common.error")}
          </Typography>
          <Card variant="interactive" href="/quiz">
            <Typography variant="body" size="md">
              {t("start.quiz")}
            </Typography>
            <Icon name="arrow" />
          </Card>
        </>
      )}
    </section>
  );
}
