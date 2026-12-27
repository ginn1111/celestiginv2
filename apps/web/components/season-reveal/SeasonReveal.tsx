"use client";

// The Season reveal: a character-select reel of the 12 Seasons lands on the Active Profile's
// Season, then its card flips face-up over weather for that Season's family. Plays over the
// result page after "Looks right", and hands control back when it ends or is skipped.
import { useEffect, useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName, type SeasonEntry } from "@/lib/season-name";
import "./season-reveal.css";
import { WeatherLayer } from "./WeatherLayer";
import { seasonFamily, WEATHERS } from "./weather";

type Profile = components["schemas"]["ProfileOut"];

// Reel geometry, matching --card-w and --card-gap in the CSS.
const STEP = 108;
const HALF_CARD = 48;
// The animation ends at about 3.8 s; the card then stays face-up before the page returns.
const PLAY_MS = 4800;
const REDUCED_MS = 3000;

const vars = (o: Record<string, string | number>) => o as CSSProperties;

/** The reel carries no Palette data for other Seasons, so a card takes its family's weather tint. */
function reelColor(season: SeasonEntry, index: number): string {
  const colors = WEATHERS[seasonFamily(season.season)].colors;
  return colors[index % 3];
}

export function SeasonReveal({
  profile,
  seasons,
  onDone,
}: {
  profile: Profile;
  seasons: SeasonEntry[];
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

  const index = seasons.findIndex((s) => s.season === profile.season);
  const number = String(index + 1).padStart(2, "0");
  const reel = [...seasons, ...seasons, ...seasons];
  const landing = seasons.length + index;
  const cardColor = profile.palette[0].hex;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("reveal.label")}
      data-testid="season-reveal"
      className="season-reveal"
    >
      <div className="season-reveal-stage">
        <div className="season-reveal-select">
          <Typography
            variant="label"
            className="season-reveal-label block"
            aria-hidden
          >
            {t("reveal.select")}
          </Typography>
          <div className="season-reveal-window" aria-hidden>
            <div
              className="season-reveal-reel"
              style={vars({ "--end": `${-(landing * STEP + HALF_CARD)}px` })}
            >
              {reel.map((s, i) => (
                <div
                  key={`${s.season}-${i}`}
                  className="season-reveal-mini"
                  style={{
                    background:
                      i === landing
                        ? cardColor
                        : reelColor(s, i % seasons.length),
                  }}
                >
                  {seasonName(s, language)}
                </div>
              ))}
            </div>
            <span className="season-reveal-cursor" />
          </div>
          <div className="season-reveal-flipwrap">
            <div className="season-reveal-flip">
              <div
                className="season-reveal-face season-reveal-back"
                style={{ background: cardColor }}
              />
              <div className="season-reveal-face season-reveal-front">
                <Typography
                  as="div"
                  variant="label"
                  mono
                  className="season-reveal-top"
                >
                  <span>
                    {t("reveal.season")} · {number}
                  </span>
                  <span data-testid="reveal-active">{t("reveal.active")}</span>
                </Typography>
                <div className="season-reveal-art">
                  {profile.palette.slice(0, 6).map((c) => (
                    <span key={c.hex} style={{ background: c.hex }} />
                  ))}
                </div>
                <strong
                  className="season-reveal-name"
                  data-testid="reveal-name"
                >
                  {seasonName(profile, language)}
                </strong>
                {profile.breakdown.sliders.map((s, i) => {
                  const value = (s.position + 1) / 2;
                  return (
                    <div key={s.axis} className="season-reveal-stat">
                      <Typography as="span" variant="label" mono>
                        {t(`axis.${s.axis}`)}
                      </Typography>
                      <span className="season-reveal-bar">
                        <i style={vars({ "--v": value, "--i": i })} />
                      </span>
                      <Typography as="span" variant="label" mono>
                        {Math.round(value * 100)}
                      </Typography>
                    </div>
                  );
                })}
                <span className="season-reveal-shine" />
              </div>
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
