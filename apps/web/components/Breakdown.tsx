"use client";

import { useState, type ReactNode } from "react";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import type { MessageKey } from "@/lib/i18n/messages";
import { seasonName } from "@/lib/season-name";
import { TermDrawing, type Term } from "./TermDrawing";

export type BreakdownData = components["schemas"]["Breakdown"];
type Slider = components["schemas"]["SliderBreakdown"];
type Axis = Slider["axis"];

const ENDS: Record<Axis, [Term, Term]> = {
  undertone: ["cool", "warm"],
  value: ["light", "deep"],
  chroma: ["soft", "bright"],
};

function SliderRow({ slider }: { slider: Slider }) {
  const t = useT();
  const language = useLanguage();
  const [helpOpen, setHelpOpen] = useState(false);
  const [left, right] = ENDS[slider.axis];
  const percent = ((slider.position + 1) / 2) * 100;
  return (
    <li data-testid={`slider-${slider.axis}`}>
      <div className="flex items-center gap-2">
        <h3>{t(`axis.${slider.axis}`)}</h3>
        <button
          type="button"
          aria-expanded={helpOpen}
          aria-label={`${t("breakdown.help")}: ${t(`axis.${slider.axis}`)}`}
          data-testid={`help-${slider.axis}`}
          onClick={() => setHelpOpen((open) => !open)}
        >
          ?
        </button>
      </div>
      <div className="flex items-center gap-2">
        <span>{t(`end.${left}`)}</span>
        <div
          role="img"
          aria-label={`${t(`axis.${slider.axis}`)}: ${slider.position.toFixed(2)}`}
          className="relative h-2 flex-1 rounded bg-gray-200"
        >
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black"
            style={{ left: `${percent}%` }}
          />
        </div>
        <span>{t(`end.${right}`)}</span>
      </div>
      <p data-testid={`reading-${slider.axis}`}>{slider.reading[language]}</p>
      {helpOpen && (
        <div
          data-testid={`help-panel-${slider.axis}`}
          className="flex flex-wrap gap-4"
        >
          {[left, right].map((term) => (
            <figure key={term}>
              <TermDrawing term={term} />
              <figcaption>
                <strong>{t(`end.${term}`)}</strong>: {t(`end.${term}.help`)}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {slider.effects.length > 0 && (
        <ul aria-label={t("breakdown.answers")}>
          {slider.effects.map((effect) => (
            <li key={effect.question}>
              {t(`quiz.${effect.question}.question` as MessageKey)}{" "}
              <em>
                {t(`quiz.${effect.question}.${effect.answer}` as MessageKey)}
              </em>
            </li>
          ))}
        </ul>
      )}
      {slider.close_call && slider.neighbor && (
        <p data-testid={`close-call-${slider.axis}`}>
          {t("breakdown.closeCall")} {seasonName(slider.neighbor, language)}
        </p>
      )}
    </li>
  );
}

/**
 * How a Suggestion was reached: three sliders with readings, "?" drawings, the answers that moved
 * each one (Quiz), a close-call line, and "Looks right". `extras` renders inside the open
 * Breakdown after the sliders, for inputs that only some Suggestions have (the selfie's Color
 * Sample and consent copy).
 */
export function Breakdown({
  breakdown,
  onLooksRight,
  extras,
}: {
  breakdown: BreakdownData;
  onLooksRight: () => Promise<void>;
  extras?: ReactNode;
}) {
  const t = useT();
  // Confirmed Breakdowns start closed; the user can reopen them.
  const [open, setOpen] = useState(!breakdown.looks_right);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    try {
      await onLooksRight();
      setFailed(false);
      setOpen(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <section aria-labelledby="breakdown-title" data-testid="breakdown">
      <h2 id="breakdown-title">{t("breakdown.title")}</h2>
      {!open && (
        <button type="button" onClick={() => setOpen(true)}>
          {t("breakdown.show")}
        </button>
      )}
      {open && (
        <>
          <ul>
            {breakdown.sliders.map((s) => (
              <SliderRow key={s.axis} slider={s} />
            ))}
          </ul>
          {extras}
          {failed && <p role="alert">{t("common.error")}</p>}
          <button type="button" onClick={confirm}>
            {t("breakdown.looksRight")}
          </button>
        </>
      )}
    </section>
  );
}
