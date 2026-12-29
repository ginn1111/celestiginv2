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
  const last = seasons.length - 1;
  const step = (by: number) =>
    select((index + by + seasons.length) % seasons.length);
  return (
    <section
      aria-label={t("detect.browse")}
      className="flex flex-col gap-gutter-md rounded-base border border-outline-variant bg-surface-container-lowest p-gutter-md"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
    >
      <div className="flex justify-between">
        <Typography variant="label">{t("detect.browse")}</Typography>
        <Typography variant="label" numeric>
          {String(index + 1).padStart(2, "0")} / {seasons.length}
        </Typography>
      </div>
      <svg viewBox="0 0 400 246" aria-hidden="true" className="w-full">
        {seasons.map((s, i) => (
          <g
            key={s.season}
            transform={`rotate(${(i - last / 2) * 14} 200 207)`}
            className="cursor-pointer"
            onClick={() => select(i)}
          >
            <g
              className="origin-[200px_207px] transition-transform duration-200 ease-out"
              style={{ transform: i === index ? "scale(1.13)" : "none" }}
            >
              <path
                d="M180 43 Q200 40 220 43 L200 207 Z"
                fill={s.key_hex}
                stroke="var(--color-surface-container-lowest)"
                strokeWidth={1.5}
              />
              {i === index && (
                <circle
                  cx="200"
                  cy="60"
                  r="5"
                  fill="var(--color-surface-container-lowest)"
                  stroke="var(--color-on-surface)"
                />
              )}
            </g>
          </g>
        ))}
        <circle
          cx="200"
          cy="207"
          r="13"
          fill="var(--color-surface-container-lowest)"
          stroke="var(--color-outline)"
        />
        <circle cx="200" cy="207" r="4" fill="var(--color-on-surface)" />
      </svg>
      <div className="flex items-center justify-between gap-gutter-sm text-center">
        <Button
          variant="icon"
          aria-label={t("detect.prev")}
          onClick={() => step(-1)}
        >
          <span className="rotate-180">
            <Icon name="arrow" />
          </span>
        </Button>
        <div aria-live="polite" aria-atomic="true" className="min-w-0">
          <Typography variant="display" size="md">
            {seasonName(current, language)}
          </Typography>
          <Typography variant="label" numeric>
            {current.key_hex}
          </Typography>
        </div>
        <Button
          variant="icon"
          aria-label={t("detect.next")}
          onClick={() => step(1)}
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
    <main className="mx-auto flex w-full max-w-md flex-col gap-gutter-lg">
      <Typography as="h1" variant="display">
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
