"use client";

import { useState, type ReactNode } from "react";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import type { MessageKey } from "@/lib/i18n/messages";
import { seasonName } from "@/lib/season-name";
import { TermDrawing, type Term } from "./TermDrawing";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

export type BreakdownData = components["schemas"]["Breakdown"];
type Slider = components["schemas"]["SliderBreakdown"];
type Axis = Slider["axis"];

export const ENDS: Record<Axis, [Term, Term]> = {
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
    <li
      data-testid={`slider-${slider.axis}`}
      className="flex flex-col gap-gutter-sm py-gutter-md first:pt-0 last:pb-0"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <Typography as="h3" variant="display" size="sm">
          {t(`axis.${slider.axis}`)}
        </Typography>
        <Button
          variant="icon"
          icon={<Icon name="help" />}
          aria-expanded={helpOpen}
          aria-label={`${t("breakdown.help")}: ${t(`axis.${slider.axis}`)}`}
          data-testid={`help-${slider.axis}`}
          onClick={() => setHelpOpen((open) => !open)}
        />
      </div>
      <div className="flex items-center gap-gutter-sm">
        <Typography as="span" variant="label">
          {t(`end.${left}`)}
        </Typography>
        <div
          role="img"
          aria-label={`${t(`axis.${slider.axis}`)}: ${slider.position.toFixed(2)}`}
          className="relative h-1 flex-1 rounded-full bg-surface-container-highest"
        >
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-container-lowest bg-primary"
            style={{ left: `${percent}%` }}
          />
        </div>
        <Typography as="span" variant="label">
          {t(`end.${right}`)}
        </Typography>
      </div>
      <Typography
        variant="body"
        size="md"
        data-testid={`reading-${slider.axis}`}
      >
        {slider.reading[language]}
      </Typography>
      {helpOpen && (
        <div
          data-testid={`help-panel-${slider.axis}`}
          className="flex flex-wrap gap-gutter-md"
        >
          {[left, right].map((term) => (
            <figure key={term} className="flex flex-col gap-gutter-xs">
              <TermDrawing term={term} />
              <Typography
                as="figcaption"
                variant="body"
                size="md"
                className="text-on-surface-variant"
              >
                <strong className="font-semibold text-on-surface">
                  {t(`end.${term}`)}
                </strong>
                : {t(`end.${term}.help`)}
              </Typography>
            </figure>
          ))}
        </div>
      )}
      {slider.effects.length > 0 && (
        <ul
          aria-label={t("breakdown.answers")}
          className="flex flex-col gap-gutter-xs text-body-md text-on-surface-variant"
        >
          {slider.effects.map((effect) => (
            <li key={effect.question}>
              {t(`quiz.${effect.question}.question` as MessageKey)}{" "}
              <em className="font-semibold text-on-surface not-italic">
                {t(`quiz.${effect.question}.${effect.answer}` as MessageKey)}
              </em>
            </li>
          ))}
        </ul>
      )}
      {slider.close_call && slider.neighbor && (
        <Typography
          variant="body"
          size="md"
          className="text-secondary"
          data-testid={`close-call-${slider.axis}`}
        >
          {t("breakdown.closeCall")} {seasonName(slider.neighbor, language)}
        </Typography>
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
  // One confirmation per tap: a second tap while saving would save and play the reveal twice.
  const [saving, setSaving] = useState(false);

  async function confirm() {
    setSaving(true);
    try {
      await onLooksRight();
      setFailed(false);
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="flex flex-col gap-gutter-md">
      <section
        aria-labelledby="breakdown-title"
        data-testid="breakdown"
        className="flex flex-col gap-gutter-md"
      >
        <Typography as="h2" variant="display" size="md" id="breakdown-title">
          {t("breakdown.title")}
        </Typography>
        {!open && (
          <Button variant="secondary" onClick={() => setOpen(true)}>
            {t("breakdown.show")}
          </Button>
        )}
        {open && (
          <>
            <ul className="flex flex-col divide-y divide-outline-variant">
              {breakdown.sliders.map((s) => (
                <SliderRow key={s.axis} slider={s} />
              ))}
            </ul>
            {extras}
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
            <Button
              variant="with-icon"
              icon={<Icon name="check" />}
              disabled={saving}
              aria-busy={saving}
              onClick={confirm}
            >
              {t("breakdown.looksRight")}
            </Button>
          </>
        )}
      </section>
    </Card>
  );
}
