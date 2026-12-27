"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Typography } from "@/components/ui/Typography";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName } from "@/lib/season-name";

type Season = components["schemas"]["SeasonListEntry"];

function Fan() {
  const t = useT();
  const language = useLanguage();
  const [seasons, setSeasons] = useState<Season[]>();
  const [attempt, retry] = useState(0);
  const [index, select] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void api
      .GET("/api/seasons", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSeasons(data?.seasons ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSeasons([]);
      });
    return () => controller.abort();
  }, [attempt]);
  const current = seasons?.at(index);
  if (!current || !seasons)
    return (
      <div
        role="status"
        className="grid aspect-square place-content-center gap-gutter-md text-center"
      >
        {seasons ? (
          <>
            {t("common.error")}
            <Button
              variant="secondary"
              onClick={() => {
                setSeasons(undefined);
                retry(attempt + 1);
              }}
            >
              {t("detect.retry")}
            </Button>
          </>
        ) : (
          t("common.loading")
        )}
      </div>
    );
  return (
    <section aria-label={t("detect.browse")} className="border-y py-gutter-md">
      <div className="flex justify-between text-secondary">
        <Typography variant="label" mono>
          {t("detect.browse")}
        </Typography>
        <Typography variant="label" mono>
          {String(index + 1).padStart(2, "0")} / {seasons.length}
        </Typography>
      </div>
      <svg viewBox="0 0 400 246" aria-hidden="true" className="w-full">
        {seasons.map((s, i) => (
          <g
            key={s.season}
            transform={`rotate(${(i - (seasons.length - 1) / 2) * 14} 200 207)`}
          >
            <g
              className="origin-[200px_207px] transition-transform duration-200 ease-out"
              style={{ transform: i === index ? "scale(1.13)" : "none" }}
            >
              <path
                d="M180 43 Q200 40 220 43 L200 207 Z"
                fill={s.key_hex}
                stroke="var(--color-surface)"
              />
              <path d="M184 78H216" stroke="var(--color-surface)" />
              {i === index && (
                <circle
                  cx="200"
                  cy="60"
                  r="6"
                  fill="var(--color-surface)"
                  stroke="var(--color-on-surface)"
                />
              )}
            </g>
          </g>
        ))}
        <circle
          cx="200"
          cy="207"
          r="14"
          fill="var(--color-surface)"
          stroke="var(--color-outline)"
        />
        <circle cx="200" cy="207" r="5" fill="currentColor" />
      </svg>
      <div className="flex items-center justify-between gap-gutter-sm text-center">
        <Button
          variant="icon"
          aria-label={t("detect.prev")}
          onClick={() => select((index + seasons.length - 1) % seasons.length)}
        >
          <span className="rotate-180">
            <Icon name="arrow" />
          </span>
        </Button>
        <div aria-live="polite" aria-atomic="true">
          <Typography variant="display" size="sm">
            {seasonName(current, language)}
          </Typography>
          <Typography variant="label" mono className="text-on-surface-variant">
            {current.key_hex}
          </Typography>
        </div>
        <Button
          variant="icon"
          aria-label={t("detect.next")}
          onClick={() => select((index + 1) % seasons.length)}
        >
          <Icon name="arrow" />
        </Button>
      </div>
    </section>
  );
}

export function Detection() {
  const t = useT();
  return (
    <main className="flex flex-col gap-gutter-lg">
      <Typography as="h1" variant="display" className="text-balance">
        {t("start.title")}
      </Typography>
      <Fan />
      <div className="flex flex-col gap-gutter-sm">
        <Button href="/selfie" icon={<Icon name="camera" />}>
          {t("start.selfie")}
        </Button>
        <Button href="/quiz" variant="secondary">
          {t("start.quiz")}
        </Button>
        <Typography
          variant="body"
          size="md"
          className="mt-gutter-sm text-center text-on-surface-variant"
        >
          {t("detect.privacy")}
        </Typography>
      </div>
    </main>
  );
}
