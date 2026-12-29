"use client";
import Image from "next/image";

import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PaletteBrowser } from "./PaletteBrowser";
import { type CSSProperties, useRef, useState } from "react";
import { DrapeStrip } from "@/components/DrapeStrip";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Typography } from "@/components/ui/Typography";
import { useT } from "@/lib/i18n/language";
import { QUIZ_QUESTIONS, type QuizAnswers } from "@/lib/quiz";
import preview from "./preview.json";

const results = new Map<string, string[]>(Object.entries(preview.results));
const palettes = new Map<string, typeof preview.palettes.soft_autumn>(
  Object.entries(preview.palettes),
);

// Illustrative pairs for comparing the answers, independent of scoring.
const examples = new Map(
  Object.entries({
    blue_purple: ["#61779e", "#8875a3"],
    green: ["#698775", "#90a18b"],
    mixed: ["#738b9b", "#87a28d"],
    silver: ["#b9b9ba", "#e8e7e6"],
    gold: ["#bb9046", "#ecd08e"],
    both: ["#b9b9ba", "#dbb770"],
    burns: ["#efb8a2", "#d98776"],
    burns_then_tans: ["#da9684", "#b97d56"],
    tans: ["#c78d62", "#936344"],
    light: ["#dbba86", "#ae855e"],
    medium: ["#aa7654", "#77523e"],
    dark: ["#4b3026", "#251d1c"],
    low: ["#c49375", "#b48265"],
    high: ["#eac09e", "#31201c"],
  }),
);

const references = {
  vein: [
    ["vein-blue", "quiz.vein.blue_purple"],
    ["vein-green", "quiz.vein.green"],
  ],
  sun: [
    ["sun-red", "preview.red"],
    ["sun-tan", "preview.tan"],
  ],
  depth: [
    ["depth-light", "preview.light"],
    ["depth-dark", "preview.dark"],
  ],
  contrast: [
    ["contrast-low", "preview.low"],
    ["contrast-high", "preview.high"],
  ],
} as const;

export function Preview() {
  const t = useT();
  const [index, setIndex] = useState(6);
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [pick, setPick] = useState<string>();
  const main = useRef<HTMLElement>(null);
  const question = QUIZ_QUESTIONS.at(step);
  const count = QUIZ_QUESTIONS.length;
  const matches =
    results.get(QUIZ_QUESTIONS.map((q) => answers[q.id]).join("/")) ?? [];
  const season = palettes.get(pick ?? (matches.length === 1 ? matches[0] : ""));
  function navigate(to: number) {
    setStep(to);
    setPick(undefined);
    requestAnimationFrame(() => {
      main.current?.querySelector("h1")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  const back = (
    <Button
      variant="secondary"
      onClick={() => (pick ? navigate(count) : navigate(step - 1))}
    >
      {t("preview.back")}
    </Button>
  );
  return (
    <>
      <header>
        <button
          className="brand"
          onClick={() => {
            setAnswers({});
            navigate(-1);
          }}
        >
          lumigin
        </button>
        <LanguageSwitch />
      </header>
      <main ref={main}>
        {step < 0 ? (
          <div className="explore">
            <div className="intro">
              <h1 tabIndex={-1}>{t("preview.title")}</h1>
            </div>
            <PaletteBrowser index={index} change={setIndex} />
            <div className="begin">
              <div>{t("preview.intro")}</div>
              <Button onClick={() => navigate(0)}>{t("preview.start")}</Button>
              <p>{t("preview.privacy")}</p>
            </div>
          </div>
        ) : question ? (
          <section className="questions mx-auto flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <Typography variant="label" numeric>
                {step + 1} / {count}
              </Typography>
              <div aria-hidden className="flex flex-1 gap-1">
                {QUIZ_QUESTIONS.map((q, i) => (
                  <span
                    key={q.id}
                    className={`h-1 flex-1 transition-colors ${i <= step ? "bg-primary" : "bg-outline-variant"}`}
                  />
                ))}
              </div>
            </div>
            <Typography
              as="h1"
              variant="display"
              size="md"
              tabIndex={-1}
              className="text-balance outline-none"
            >
              {t(question.question)}
            </Typography>
            {question.id === "jewelry" ? (
              <div className="mirror" aria-hidden>
                {["silver", "gold"].map((metal) => (
                  <div key={metal}>
                    <Image
                      src="/art/atelier-portrait.webp"
                      width={720}
                      height={964}
                      alt=""
                      unoptimized
                    />
                    <span className={metal} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mirror references" key={question.id}>
                {references[question.id].map(([file, label]) => (
                  <figure key={file}>
                    <Image
                      src={`/art/quiz/${file}.webp`}
                      width={378}
                      height={504}
                      alt=""
                      unoptimized
                    />
                    <figcaption>{t(label)}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-gutter-sm">
              {question.options.map((o) => {
                const selected = answers[question.id] === o.value;
                return (
                  <Card
                    key={o.label}
                    variant="interactive-2"
                    selected={selected}
                    className="answer flex items-center gap-gutter-md"
                    onClick={() =>
                      setAnswers({ ...answers, [question.id]: o.value })
                    }
                  >
                    {question.id === "jewelry" ? (
                      <span className="metal" aria-hidden>
                        {o.value !== "gold" && <span className="silver" />}
                        {o.value !== "silver" && <span className="gold" />}
                      </span>
                    ) : (
                      <DrapeStrip
                        colors={examples.get(o.value) ?? []}
                        className="h-12 w-14 shrink-0"
                      />
                    )}
                    <span className="flex-1 text-body-lg">{t(o.label)}</span>
                    <span className="dot" aria-hidden />
                  </Card>
                );
              })}
            </div>
            <div className="flex gap-gutter-sm">
              {back}
              <Button
                className="flex-1"
                disabled={!answers[question.id]}
                onClick={() => navigate(step + 1)}
              >
                {step === count - 1 ? t("quiz.submit") : t("preview.next")}
              </Button>
            </div>
          </section>
        ) : (
          <section
            className={
              season
                ? "finish"
                : "choices mx-auto flex max-w-2xl flex-col gap-gutter-lg"
            }
          >
            {season ? (
              <>
                <h1 tabIndex={-1}>{season.name}</h1>
                <h2>{t("result.palette")}</h2>
                <ul className="samples" data-count={season.colors.length}>
                  {season.colors.map((c, i) => (
                    <li key={c.hex} style={{ "--order": i } as CSSProperties}>
                      <div style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <Typography
                  as="h1"
                  tabIndex={-1}
                  variant="display"
                  className="outline-none"
                >
                  {t("choice.title")}
                </Typography>
                <Typography variant="body">{t("choice.hint")}</Typography>
                {matches.map((id) => {
                  const candidate = palettes.get(id)!;
                  return (
                    <Card
                      key={id}
                      variant="action"
                      onClick={() => {
                        navigate(count);
                        setPick(id);
                      }}
                    >
                      <Typography
                        as="span"
                        variant="display"
                        size="md"
                        className="candidate flex items-center justify-between gap-gutter-sm text-primary"
                      >
                        {candidate.name}
                        <Icon name="arrow" />
                      </Typography>
                      <DrapeStrip
                        colors={candidate.colors.map((c) => c.hex)}
                        className="mt-gutter-md h-16 border border-outline-variant"
                      />
                    </Card>
                  );
                })}
              </>
            )}
            <div className="finish-actions flex gap-gutter-sm">
              {back}
              <Button
                variant={season ? "primary" : "secondary"}
                className="flex-1"
                onClick={() => {
                  setAnswers({});
                  navigate(-1);
                }}
              >
                {t("preview.restart")}
              </Button>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
