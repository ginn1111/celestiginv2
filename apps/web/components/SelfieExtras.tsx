"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import type { MessageKey } from "@/lib/i18n/messages";
import { seasonName } from "@/lib/season-name";
import type { Capture } from "@/lib/selfie/capture";

type Profile = components["schemas"]["ProfileOut"];
type Extras = components["schemas"]["SelfieExtras"];
type Rgb = components["schemas"]["Rgb"];
type Candidate = components["schemas"]["SeasonName"];

const hex = ({ r, g, b }: Rgb) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

const METALS = { gold: "#d4af37", silver: "#c0c0c0" } as const;

/**
 * The selfie's part of the Season Breakdown: the photo with its dots (only right after capture,
 * from browser memory), the three Color Sample swatches, what was skipped as unnatural, and the
 * gold-or-silver comparison on the user's own skin swatch.
 */
export function SelfieExtras({
  selfie,
  capture,
  onProfile,
}: {
  selfie: Extras;
  capture: Capture | null;
  onProfile: (profile: Profile) => void;
}) {
  const t = useT();
  const language = useLanguage();
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState<{
    candidates: Candidate[];
    include: ("hair" | "eyes")[];
  } | null>(null);
  const skin = hex(selfie.used.skin);
  const swatches = (["skin", "hair", "eyes"] as const).flatMap((feature) => {
    const color = selfie.used[feature];
    return color ? [{ feature, color: hex(color) }] : [];
  });

  async function includeFeature(feature: "hair" | "eyes") {
    const include = [...selfie.included, feature];
    try {
      const { data } = await api.POST("/api/profiles/selfie", {
        body: { ...selfie.sample, include },
      });
      if (data?.status === "saved") onProfile(data.profile);
      else if (data?.status === "needs_choice")
        setChoice({ candidates: data.candidates, include });
      else setFailed(true);
    } catch {
      setFailed(true);
    }
  }

  async function pick(season: Candidate["season"]) {
    if (!choice) return;
    try {
      const { data } = await api.POST("/api/profiles/selfie/pick", {
        body: { sample: selfie.sample, season, include: choice.include },
      });
      if (data?.status === "saved") {
        setChoice(null);
        onProfile(data.profile);
      } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }

  async function answer(metal: "gold" | "silver") {
    try {
      const { data } = await api.POST("/api/profiles/active/gold-silver", {
        body: { answer: metal },
      });
      if (data?.status === "saved") {
        setFailed(false);
        onProfile(data.profile);
      } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-testid="selfie-extras">
      {capture && (
        <figure data-testid="selfie-photo" className="relative inline-block">
          {/* A blob URL of the on-device photo: next/image cannot optimize it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={capture.url}
            alt={t("extras.photoAlt")}
            className="max-h-80 w-auto"
          />
          {capture.dots.map((dot) => (
            <span
              key={dot.feature}
              data-testid={`dot-${dot.feature}`}
              title={t(`extras.dot.${dot.feature}` as MessageKey)}
              className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-black"
              style={{ left: `${dot.x * 100}%`, top: `${dot.y * 100}%` }}
            />
          ))}
          <figcaption>{t("extras.photoNote")}</figcaption>
        </figure>
      )}
      <h3>{t("extras.swatches")}</h3>
      <ul className="flex flex-wrap gap-4">
        {swatches.map(({ feature, color }) => (
          <li key={feature} className="flex items-center gap-2">
            <span
              data-testid={`swatch-${feature}`}
              role="img"
              aria-label={t(`extras.dot.${feature}` as MessageKey)}
              title={color}
              className="block h-10 w-10 rounded-full border"
              style={{ backgroundColor: color }}
            />
            {t(`extras.dot.${feature}` as MessageKey)}
          </li>
        ))}
      </ul>
      {selfie.skipped.map(({ feature, reason }) => (
        <p key={feature} data-testid={`skipped-${feature}`}>
          {reason === "missing"
            ? t(`extras.missing.${feature}` as MessageKey)
            : t(`extras.skipped.${feature}` as MessageKey)}{" "}
          {reason !== "missing" && (
            <button
              type="button"
              data-testid={`include-${feature}`}
              onClick={() => void includeFeature(feature)}
            >
              {t("extras.useIt")}
            </button>
          )}
        </p>
      ))}
      {choice && (
        <div>
          <p>{t("choice.hint")}</p>
          {choice.candidates.map((c) => (
            <button
              key={c.season}
              type="button"
              data-testid={`pick-${c.season}`}
              onClick={() => void pick(c.season)}
            >
              {seasonName(c, language)}
            </button>
          ))}
        </div>
      )}
      <h3>{t("extras.metal.title")}</h3>
      <div
        className="flex gap-4"
        role="group"
        aria-label={t("extras.metal.title")}
      >
        {(["gold", "silver"] as const).map((metal) => (
          <button
            key={metal}
            type="button"
            data-testid={`metal-${metal}`}
            aria-pressed={selfie.gold_silver === metal}
            onClick={() => void answer(metal)}
            className="flex flex-col items-center gap-1 rounded border p-2 aria-pressed:ring-2"
          >
            <span
              className="flex h-20 w-20 items-center justify-center"
              style={{ backgroundColor: METALS[metal] }}
            >
              <span
                className="block h-12 w-12 rounded-full"
                style={{ backgroundColor: skin }}
              />
            </span>
            {t(`extras.metal.${metal}`)}
          </button>
        ))}
      </div>
      {selfie.gold_silver && (
        <p data-testid="metal-note">
          {t(`extras.metal.note.${selfie.gold_silver}`)}
        </p>
      )}
      {failed && <p role="alert">{t("common.error")}</p>}
    </div>
  );
}
