"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { ENDS } from "../Breakdown";
import "./season-reveal.css";
import { WeatherLayer } from "./WeatherLayer";
import { seasonFamily } from "./weather";

type Profile = components["schemas"]["ProfileOut"];

const PLAY_MS = 4800;
const REDUCED_MS = 3000;

const vars = (o: Record<string, string | number>) => o as CSSProperties;

export function SeasonReveal({
  profile,
  onDone,
}: {
  profile: Profile;
  onDone: () => void;
}) {
  const t = useT();
  const language = useLanguage();
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(
      () => done.current(),
      reduced ? REDUCED_MS : PLAY_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("reveal.label")}
      data-testid="season-reveal"
      className="season-reveal"
    >
      <div className="season-reveal-stage">
        <div className="sr-content">
          <Typography variant="label" className="text-secondary!">
            {t("reveal.traits")}
          </Typography>
          <ul className="grid gap-gutter-sm">
            {profile.breakdown.sliders.map(({ axis, position }, i) => {
              const [left, right] = ENDS[axis];
              const value = (position + 1) / 2;
              return (
                <li
                  key={axis}
                  className="sr-gauge"
                  style={vars({ "--i": i, "--position": value * 100 + "%" })}
                >
                  <div className="flex items-center justify-between">
                    <Typography variant="body">{t(`axis.${axis}`)}</Typography>
                    <span className="sr-reading">
                      {value.toFixed(2)}{" "}
                      {position === 0
                        ? null
                        : t(`end.${position > 0 ? right : left}`)}{" "}
                      <span aria-hidden="true" className="text-success">
                        ✓
                      </span>
                    </span>
                  </div>
                  <div className="sr-track" aria-hidden="true">
                    <i />
                  </div>
                  <div className="flex justify-between text-label-sm tabular-nums text-on-surface-variant">
                    <span>{t(`end.${left}`)}</span>
                    <span>{t(`end.${right}`)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <div>
            <div className="sr-badge">
              <div className="flex items-center justify-center gap-gutter-sm text-label-lg uppercase">
                <span
                  aria-hidden="true"
                  className="grid size-5 place-items-center rounded-full border"
                >
                  ✓
                </span>
                {t("reveal.identified")}
              </div>
              <Typography as="h2" variant="display" data-testid="reveal-name">
                {profile.name_en}
              </Typography>
              {language === "vi" && (
                <Typography variant="body">{profile.name_vi}</Typography>
              )}
            </div>
            <div className="sr-palette" aria-hidden="true">
              {profile.palette.map(({ hex }, i) => (
                <span
                  key={hex}
                  style={{
                    backgroundColor: hex,
                    animationDelay: 2550 + i * 40 + "ms",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <WeatherLayer weather={seasonFamily(profile.season)} />
        <Button
          variant="secondary"
          className="season-reveal-skip"
          autoFocus
          onClick={onDone}
        >
          {t("reveal.skip")}
        </Button>
      </div>
    </div>
  );
}
