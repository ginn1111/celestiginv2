"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

type Candidate = components["schemas"]["SeasonName"];

type Step =
  | { name: "checking" }
  | { name: "consent" }
  | { name: "tips" }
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

  async function analyze(file: File) {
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
      <label>
        <span>{t("selfie.takePhoto")}</span>
        <input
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
      <label>
        <span>{t("selfie.upload")}</span>
        <input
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
    <section>
      <h1>{t("selfie.title")}</h1>
      {step.name === "checking" && <p>{t("common.loading")}</p>}
      {step.name === "consent" && (
        <>
          <p data-testid="selfie-consent">{t("selfie.consent")}</p>
          <button type="button" onClick={() => void agree()}>
            {t("selfie.consentAgree")}
          </button>
        </>
      )}
      {step.name === "tips" && (
        <>
          <h2>{t("selfie.tipsTitle")}</h2>
          <ul>
            <li>{t("selfie.tipDaylight")}</li>
            <li>{t("selfie.tipNoFilter")}</li>
            <li>{t("selfie.tipBareFace")}</li>
          </ul>
          {photoInputs}
        </>
      )}
      {step.name === "analyzing" && (
        <p role="status">{t("selfie.analyzing")}</p>
      )}
      {step.name === "rejected" && (
        <>
          <p role="alert" data-testid="selfie-reject">
            {t(`selfie.reject.${step.reason}` as MessageKey)}
          </p>
          <h2>{t("selfie.retake")}</h2>
          {photoInputs}
        </>
      )}
      {step.name === "choice" && (
        <>
          <h2>{t("choice.title")}</h2>
          <p>{t("choice.hint")}</p>
          {step.candidates.map((c) => (
            <button
              key={c.season}
              type="button"
              data-testid={`pick-${c.season}`}
              onClick={() => void pick(step.sample, c.season)}
            >
              {seasonName(c, language)}
            </button>
          ))}
        </>
      )}
      {step.name === "failed" && <p role="alert">{t("common.error")}</p>}
    </section>
  );
}
