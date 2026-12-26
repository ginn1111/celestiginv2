"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName } from "@/lib/season-name";
import { clearCapture, peekCapture } from "@/lib/selfie/capture";
import { Breakdown } from "./Breakdown";
import { ProfileManager } from "./ProfileManager";
import { SelfieExtras } from "./SelfieExtras";

type Profile = components["schemas"]["ProfileOut"];
type Swatch = components["schemas"]["Swatch"];

function Swatches({ colors }: { colors: Swatch[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <li key={c.hex}>
          <span
            role="img"
            aria-label={c.name}
            title={`${c.name} ${c.hex}`}
            className="block h-10 w-10 rounded-full border"
            style={{ backgroundColor: c.hex }}
          />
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

  if (failed) return <p role="alert">{t("common.error")}</p>;
  if (!profile) return <p>{t("common.loading")}</p>;

  async function looksRight() {
    const { data } = await api.POST("/api/profiles/active/looks-right");
    if (!data) throw new Error("looks-right failed");
    setProfile(data.profile);
  }

  return (
    <article>
      <h1 data-testid="season-name">{seasonName(profile, language)}</h1>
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
      <h2>{t("result.palette")}</h2>
      <Swatches colors={profile.palette} />
      <h2>{t("result.avoid")}</h2>
      <Swatches colors={profile.avoid} />
      <button type="button" disabled>
        {t("result.shop")} ({t("result.shopSoon")})
      </button>
      <Link href="/selfie">{t("result.retakeSelfie")}</Link>
      <Link href="/quiz">{t("result.retake")}</Link>
      <Link href="/settings">{t("settings.link")}</Link>
      <ProfileManager
        key={`${profile.id}:${profile.season}:${profile.nickname}`}
        active={profile}
        onActive={onActive}
      />
    </article>
  );
}
