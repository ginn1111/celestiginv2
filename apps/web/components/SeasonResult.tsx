"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName } from "@/lib/season-name";
import { clearCapture, peekCapture } from "@/lib/selfie/capture";
import { Breakdown } from "./Breakdown";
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
    <ul className="grid grid-cols-4 gap-gutter-sm">
      {colors.map((c) => (
        <li key={c.hex} className="flex flex-col gap-gutter-xs">
          <span
            role="img"
            aria-label={c.name}
            title={`${c.name} ${c.hex}`}
            className="block aspect-square w-full rounded-sm border"
            style={{ backgroundColor: c.hex }}
          />
          <Typography as="span" variant="label" mono>
            {c.hex}
          </Typography>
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
  const [reveal, setReveal] = useState<{
    profile: Profile;
    seasons: components["schemas"]["SeasonListEntry"][];
  } | null>(null);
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
    // The reel needs all 12 Seasons; if they cannot be loaded the confirmation still stands.
    const seasons = api
      .GET("/api/seasons")
      .then(({ data }) => data?.seasons)
      .catch(() => undefined);
    const { data } = await api.POST("/api/profiles/active/looks-right");
    if (!data) throw new Error("looks-right failed");
    setProfile(data.profile);
    const all = await seasons;
    if (all?.some((s) => s.season === data.profile.season))
      setReveal({ profile: data.profile, seasons: all });
  }

  return (
    <article className="flex flex-col gap-gutter-xl">
      {reveal && (
        <SeasonReveal
          profile={reveal.profile}
          seasons={reveal.seasons}
          onDone={() => setReveal(null)}
        />
      )}
      <Typography as="h1" variant="display" data-testid="season-name">
        {seasonName(profile, language)}
      </Typography>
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
