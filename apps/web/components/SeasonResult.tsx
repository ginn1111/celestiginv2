"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName } from "@/lib/season-name";
import { clearCapture, peekCapture } from "@/lib/selfie/capture";
import { Breakdown } from "./Breakdown";
import { DrapeStrip } from "./DrapeStrip";
import { ProfileManager } from "./ProfileManager";
import { SeasonReveal } from "./season-reveal/SeasonReveal";
import { SelfieExtras } from "./SelfieExtras";
import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

type Profile = components["schemas"]["ProfileOut"];
type Swatch = components["schemas"]["Swatch"];

function Swatches({ colors }: { colors: Swatch[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-gutter-sm gap-y-gutter-lg min-[480px]:grid-cols-4 md:grid-cols-6">
      {colors.map((c) => (
        <li key={c.hex} className="flex min-w-0 flex-col gap-gutter-sm">
          <span
            role="img"
            aria-label={c.name}
            title={`${c.name} ${c.hex}`}
            className="block aspect-3/4 w-full rounded-base border border-outline-variant"
            style={{ backgroundColor: c.hex }}
          />
          <span className="flex min-w-0 flex-col gap-gutter-xs">
            <Typography as="span" variant="body" size="md" className="truncate">
              {c.name}
            </Typography>
            <Typography as="span" variant="label" numeric>
              {c.hex}
            </Typography>
          </span>
        </li>
      ))}
    </ul>
  );
}

// The result page: the Active Profile's Season, Palette and Avoid List.
export function SeasonResult() {
  const t = useT();
  const language = useLanguage();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  // Set by a "Looks right" tap only, so the Season reveal never plays on page load.
  const [reveal, setReveal] = useState<Profile | null>(null);
  // The selfie photo lives in memory only, and only while this page is shown.
  const [capture] = useState(peekCapture);

  useEffect(() => clearCapture, []);

  useEffect(() => {
    let cancelled = false;
    api
      .GET("/api/profiles/active")
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.profile) setProfile(data.profile);
        else router.replace("/");
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  // The Active Profile after a management action; none left means back to the start screen.
  function onActive(next: Profile | null) {
    if (next) setProfile(next);
    else router.replace("/");
  }

  if (failed)
    return (
      <Typography variant="body" role="alert" className="text-error">
        {t("common.error")}
      </Typography>
    );
  if (!profile)
    return <Typography variant="body">{t("common.loading")}</Typography>;

  async function looksRight() {
    const { data } = await api.POST("/api/profiles/active/looks-right");
    if (!data) throw new Error("looks-right failed");
    setProfile(data.profile);
    setReveal(data.profile);
  }

  return (
    <article className="flex flex-col gap-gutter-xl">
      {reveal && (
        <SeasonReveal profile={reveal} onDone={() => setReveal(null)} />
      )}
      <header className="-mx-page-margin -mt-gutter-lg flex flex-col gap-gutter-lg bg-inverse-surface px-page-margin pt-gutter-xl text-inverse-on-surface md:mx-0 md:mt-0 md:overflow-hidden md:rounded-base md:px-gutter-xl md:pt-section">
        <Typography as="h1" variant="display" data-testid="season-name">
          {seasonName(profile, language)}
        </Typography>
        <DrapeStrip
          colors={profile.palette.slice(0, 6).map((c) => c.hex)}
          className="-mx-page-margin h-16 md:-mx-gutter-xl md:h-20"
        />
      </header>
      <Breakdown
        key={`${profile.id}-${profile.breakdown.looks_right}`}
        breakdown={profile.breakdown}
        onLooksRight={looksRight}
        extras={
          profile.breakdown.selfie && (
            <SelfieExtras
              selfie={profile.breakdown.selfie}
              capture={capture}
              onProfile={setProfile}
            />
          )
        }
      />
      <section className="flex flex-col gap-gutter-md">
        <Typography as="h2" variant="display" size="md">
          {t("result.palette")}
        </Typography>
        <Swatches colors={profile.palette} />
      </section>
      <section className="flex flex-col gap-gutter-md">
        <Typography as="h2" variant="display" size="md">
          {t("result.avoid")}
        </Typography>
        <Swatches colors={profile.avoid} />
      </section>
      <div className="flex flex-col gap-gutter-sm">
        <Button variant="secondary" icon={<Icon name="store" />} disabled>
          {t("result.shop")} ({t("result.shopSoon")})
        </Button>
        <Button variant="secondary" href="/selfie">
          {t("result.retakeSelfie")}
        </Button>
        <Button variant="secondary" href="/quiz">
          {t("result.retake")}
        </Button>
        <Button variant="secondary" href="/settings">
          {t("settings.link")}
        </Button>
      </div>
      <ProfileManager
        key={`${profile.id}:${profile.season}:${profile.nickname}`}
        active={profile}
        onActive={onActive}
      />
    </article>
  );
}
