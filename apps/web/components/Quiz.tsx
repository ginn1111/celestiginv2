"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { QUIZ_QUESTIONS, type QuizAnswers } from "@/lib/quiz";
import { seasonName } from "@/lib/season-name";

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

  const complete = QUIZ_QUESTIONS.every((q) => answers[q.id] !== undefined);

  if (candidates) {
    return (
      <section>
        <h1>{t("choice.title")}</h1>
        <p>{t("choice.hint")}</p>
        {candidates.map((c) => (
          <button
            key={c.season}
            type="button"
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
            {seasonName(c, language)}
          </button>
        ))}
        {failed && <p role="alert">{t("common.error")}</p>}
      </section>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!complete) return;
        void run(() =>
          api.POST("/api/profiles/quiz", { body: answers as QuizAnswers }),
        );
      }}
    >
      <h1>{t("quiz.title")}</h1>
      {selfieUnavailable && <p role="note">{t("selfie.unavailable")}</p>}
      {QUIZ_QUESTIONS.map((q) => (
        <fieldset key={q.id}>
          <legend>{t(q.question)}</legend>
          {q.options.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name={q.id}
                value={option.value}
                data-testid={`quiz-${q.id}-${option.value}`}
                checked={answers[q.id] === option.value}
                onChange={() =>
                  setAnswers((prev) => ({ ...prev, [q.id]: option.value }))
                }
              />
              {t(option.label)}
            </label>
          ))}
        </fieldset>
      ))}
      <button type="submit" disabled={!complete || busy}>
        {t("quiz.submit")}
      </button>
      {failed && <p role="alert">{t("common.error")}</p>}
    </form>
  );
}
