"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { useT } from "@/lib/i18n/language";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { DrapeStrip } from "./DrapeStrip";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

// An example drape (a Soft Autumn palette), not the visitor's own: they have no season yet.
const SAMPLE_DRAPE = [
  "#eae0d2",
  "#b86b52",
  "#6e7f70",
  "#b58d59",
  "#7b4b3a",
  "#3b4237",
] as const;

// A returning visitor lands on their Active Profile; everyone else sees the start screen.
export function HomeContent() {
  const t = useT();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .GET("/api/profiles/active")
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.profile) router.replace("/season");
        else setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="grid gap-gutter-lg md:grid-cols-2 md:gap-x-section md:gap-y-gutter-xl lg:gap-x-section">
      <div className="flex flex-col gap-gutter-md md:self-end">
        <Typography as="h1" variant="display">
          lumigin
        </Typography>
        <Typography
          variant="body"
          className="max-w-[34ch] text-on-surface-variant"
        >
          {t("home.tagline")}
        </Typography>
      </div>

      <figure className="relative aspect-5/4 overflow-hidden rounded-base border border-outline-variant bg-surface-container md:col-start-2 md:row-span-2 md:row-start-1 md:aspect-4/5">
        <Image
          src="/art/atelier-portrait.webp"
          alt=""
          width={720}
          height={964}
          priority
          unoptimized
          className="size-full object-cover object-top"
        />
        <DrapeStrip
          colors={SAMPLE_DRAPE}
          className="absolute inset-x-0 bottom-0 h-12 border-t border-surface-container-lowest md:h-20"
        />
      </figure>

      <div className="flex flex-col gap-gutter-md md:self-start">
        {/* Laid out while the Active Profile loads, so the page does not jump when it appears. */}
        <section
          aria-hidden={!ready}
          className={`flex flex-col gap-gutter-md ${ready ? "" : "invisible"}`}
        >
          <Typography as="h2" variant="display" size="md">
            {t("start.title")}
          </Typography>
          <div className="flex flex-col gap-gutter-sm">
            <Button
              variant="with-icon"
              icon={<Icon name="camera" />}
              onClick={() => router.push("/selfie")}
            >
              {t("start.selfie")}
            </Button>
            <Card variant="interactive" href="/quiz">
              <Typography variant="body" size="md">
                {t("start.quiz")}
              </Typography>
              <span className="transition-transform ease-state group-hover:translate-x-1">
                <Icon name="arrow" />
              </span>
            </Card>
          </div>
          <Typography
            variant="body"
            size="md"
            className="text-on-surface-variant"
          >
            {t("detect.privacy")}
          </Typography>
        </section>
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center self-start text-body-md text-on-surface-variant underline hover:text-secondary"
        >
          {t("settings.link")}
        </Link>
      </div>
    </div>
  );
}
