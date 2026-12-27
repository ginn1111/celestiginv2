"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import type { MessageKey } from "@/lib/i18n/messages";
import { seasonName } from "@/lib/season-name";
import type { Capture } from "@/lib/selfie/capture";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Chip } from "./ui/Chip";
import { Typography } from "./ui/Typography";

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
    <div data-testid="selfie-extras" className="flex flex-col gap-gutter-md">
      {capture && (
        <figure
          data-testid="selfie-photo"
          className="relative flex flex-col gap-gutter-xs"
        >
          {/* A blob URL of the on-device photo: next/image cannot optimize it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={capture.url}
            alt={t("extras.photoAlt")}
            className="max-h-80 w-auto self-start rounded-base border"
          />
          {capture.dots.map((dot) => (
            <span
              key={dot.feature}
              data-testid={`dot-${dot.feature}`}
              title={t(`extras.dot.${dot.feature}` as MessageKey)}
              className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-container-lowest bg-primary"
              style={{ left: `${dot.x * 100}%`, top: `${dot.y * 100}%` }}
            />
          ))}
          <Typography
            as="figcaption"
            variant="body"
            size="md"
            className="text-on-surface-variant"
          >
            {t("extras.photoNote")}
          </Typography>
        </figure>
      )}
      <Typography as="h3" variant="display" size="sm">
        {t("extras.swatches")}
      </Typography>
      <ul className="flex flex-wrap gap-gutter-sm">
        {swatches.map(({ feature, color }) => (
          <li key={feature}>
            <Chip
              variant="with-icon"
              icon={
                <span
                  data-testid={`swatch-${feature}`}
                  role="img"
                  aria-label={t(`extras.dot.${feature}` as MessageKey)}
                  title={color}
                  className="block h-6 w-6 rounded-full border"
                  style={{ backgroundColor: color }}
                />
              }
            >
              {t(`extras.dot.${feature}` as MessageKey)}
              <span className="font-mono tabular-nums text-on-surface-variant">
                {color}
              </span>
            </Chip>
          </li>
        ))}
      </ul>
      {selfie.skipped.map(({ feature, reason }) => (
        <Typography
          key={feature}
          variant="body"
          size="md"
          className="flex flex-col items-start gap-gutter-sm text-on-surface-variant"
          data-testid={`skipped-${feature}`}
        >
          <span>
            {reason === "missing"
              ? t(`extras.missing.${feature}` as MessageKey)
              : t(`extras.skipped.${feature}` as MessageKey)}
          </span>
          {reason !== "missing" && (
            <Button
              variant="secondary"
              data-testid={`include-${feature}`}
              onClick={() => void includeFeature(feature)}
            >
              {t("extras.useIt")}
            </Button>
          )}
        </Typography>
      ))}
      {choice && (
        <div className="flex flex-col gap-gutter-sm">
          <Typography variant="body" size="md">
            {t("choice.hint")}
          </Typography>
          {choice.candidates.map((c) => (
            <Card
              key={c.season}
              variant="action"
              data-testid={`pick-${c.season}`}
              onClick={() => void pick(c.season)}
            >
              <Typography as="span" variant="display" size="sm">
                {seasonName(c, language)}
              </Typography>
            </Card>
          ))}
        </div>
      )}
      <Typography as="h3" variant="display" size="sm">
        {t("extras.metal.title")}
      </Typography>
      <div
        className="grid grid-cols-2 gap-gutter-sm"
        role="group"
        aria-label={t("extras.metal.title")}
      >
        {(["gold", "silver"] as const).map((metal) => (
          <Card
            key={metal}
            variant="interactive-2"
            data-testid={`metal-${metal}`}
            selected={selfie.gold_silver === metal}
            onClick={() => void answer(metal)}
            className="flex flex-col items-center gap-gutter-sm"
          >
            <span
              className="flex aspect-square w-full items-center justify-center rounded-sm"
              style={{ backgroundColor: METALS[metal] }}
            >
              <span
                className="block h-1/2 w-1/2 rounded-full"
                style={{ backgroundColor: skin }}
              />
            </span>
            <Typography as="span" variant="label">
              {t(`extras.metal.${metal}`)}
            </Typography>
          </Card>
        ))}
      </div>
      {selfie.gold_silver && (
        <Typography
          variant="body"
          size="md"
          className="text-on-surface-variant"
          data-testid="metal-note"
        >
          {t(`extras.metal.note.${selfie.gold_silver}`)}
        </Typography>
      )}
      {failed && (
        <Typography
          variant="body"
          size="md"
          role="alert"
          className="text-error"
        >
          {t("common.error")}
        </Typography>
      )}
    </div>
  );
}
