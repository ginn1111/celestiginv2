"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { QUIZ_QUESTIONS, type QuizAnswers } from "@/lib/quiz";
import { seasonName } from "@/lib/season-name";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Chip } from "./ui/Chip";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

type Candidate = components["schemas"]["SeasonName"];

export function Quiz() {
  const t = useT();
  const language = useLanguage();
  const router = useRouter();
  const selfieUnavailable =
    useSearchParams().get("reason") === "selfie_unavailable";
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run(
    request: () => Promise<{
      data?:
        components["schemas"]["Saved"] | components["schemas"]["NeedsChoice"];
    }>,
  ) {
    setBusy(true);
    setFailed(false);
    try {
      const { data } = await request();
      if (data?.status === "saved") router.push("/season");
      else if (data?.status === "needs_choice") setCandidates(data.candidates);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const answered = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] !== undefined,
  ).length;
  const complete = answered === QUIZ_QUESTIONS.length;

  if (candidates) {
    return (
      <section className="flex flex-col gap-gutter-md">
        <Typography as="h1" variant="display">
          {t("choice.title")}
        </Typography>
        <Typography variant="body" className="text-on-surface-variant">
          {t("choice.hint")}
        </Typography>
        {candidates.map((c) => (
          <Card
            key={c.season}
            variant="action"
            disabled={busy}
            data-testid={`pick-${c.season}`}
            onClick={() =>
              run(() =>
                api.POST("/api/profiles/quiz/pick", {
                  body: { answers: answers as QuizAnswers, season: c.season },
                }),
              )
            }
          >
            <Typography as="span" variant="display" size="sm">
              {seasonName(c, language)}
            </Typography>
          </Card>
        ))}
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
      </section>
    );
  }

  return (
    <form
      className="flex flex-col gap-gutter-xl"
      onSubmit={(event) => {
        event.preventDefault();
        if (!complete) return;
        void run(() =>
          api.POST("/api/profiles/quiz", { body: answers as QuizAnswers }),
        );
      }}
    >
      <Typography as="h1" variant="display">
        {t("quiz.title")}
      </Typography>
      {selfieUnavailable && (
        <Card>
          <Typography variant="body" size="md" role="note">
            {t("selfie.unavailable")}
          </Typography>
        </Card>
      )}
      {QUIZ_QUESTIONS.map((q) => (
        <fieldset key={q.id} className="flex flex-col gap-gutter-md">
          <Typography
            as="legend"
            variant="display"
            size="sm"
            className="mb-gutter-md"
          >
            {t(q.question)}
          </Typography>
          <div className="flex flex-wrap gap-gutter-sm">
            {q.options.map((option) => (
              <Chip
                key={option.value}
                variant="input"
                name={q.id}
                value={option.value}
                data-testid={`quiz-${q.id}-${option.value}`}
                checked={answers[q.id] === option.value}
                onChange={() =>
                  setAnswers((prev) => ({ ...prev, [q.id]: option.value }))
                }
              >
                {t(option.label)}
              </Chip>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-col gap-gutter-sm">
        {/* Says why the button is still disabled. */}
        <Typography
          variant="body"
          size="md"
          aria-live="polite"
          className="text-on-surface-variant"
        >
          <span className="font-mono tabular-nums text-on-surface">
            {answered}/{QUIZ_QUESTIONS.length}
          </span>{" "}
          {t("quiz.answered")}
        </Typography>
        <Button
          type="submit"
          variant="with-icon"
          icon={<Icon name="check" />}
          disabled={!complete || busy}
          aria-busy={busy}
        >
          {t("quiz.submit")}
        </Button>
      </div>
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
    </form>
  );
}
