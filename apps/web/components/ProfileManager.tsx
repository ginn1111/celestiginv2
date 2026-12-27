"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName, type SeasonEntry } from "@/lib/season-name";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Chip } from "./ui/Chip";
import { Icon } from "./ui/Icon";
import { Typography } from "./ui/Typography";

type Profile = components["schemas"]["ProfileOut"];
type SeasonId = components["schemas"]["Season"];

// Switcher, Override, nickname and delete for the user's Season Profiles.
// `onActive` receives the Active Profile after each action (null: none left).
export function ProfileManager({
  active,
  onActive,
}: {
  active: Profile;
  onActive: (profile: Profile | null) => void;
}) {
  const t = useT();
  const language = useLanguage();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [seasons, setSeasons] = useState<SeasonEntry[]>([]);
  const [failed, setFailed] = useState(false);
  const [nickname, setNickname] = useState(active.nickname ?? "");
  const [overrideTo, setOverrideTo] = useState<SeasonId>(active.season);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The parent remounts this component whenever the Active Profile changes, which resets the
  // forms and reloads the list.
  useEffect(() => {
    let cancelled = false;
    api
      .GET("/api/profiles")
      .then(({ data }) => {
        if (!cancelled && data) setProfiles(data.profiles);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    api
      .GET("/api/seasons")
      .then(({ data }) => {
        if (!cancelled && data) setSeasons(data.seasons);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function run(action: () => Promise<Profile | null | undefined>) {
    setFailed(false);
    try {
      const result = await action();
      if (result === undefined) setFailed(true);
      else onActive(result);
    } catch {
      setFailed(true);
    }
  }

  const switchTo = (id: string) =>
    run(async () => {
      const { data } = await api.POST("/api/profiles/{profile_id}/activate", {
        params: { path: { profile_id: id } },
      });
      return data?.profile;
    });

  const override = () =>
    run(async () => {
      const { data } = await api.POST("/api/profiles/{profile_id}/override", {
        params: { path: { profile_id: active.id } },
        body: { season: overrideTo },
      });
      return data?.profile;
    });

  const saveNickname = () =>
    run(async () => {
      const { data } = await api.PATCH("/api/profiles/{profile_id}", {
        params: { path: { profile_id: active.id } },
        body: { nickname },
      });
      return data?.profile;
    });

  const remove = () =>
    run(async () => {
      const { data } = await api.DELETE("/api/profiles/{profile_id}", {
        params: { path: { profile_id: active.id } },
      });
      return data ? data.profile : undefined;
    });

  const suggested = seasons.find((s) => s.season === active.suggested_season);
  const suggestedName = suggested ? seasonName(suggested, language) : "";

  return (
    <Card className="flex flex-col gap-gutter-lg">
      <section
        aria-label={t("profiles.title")}
        className="flex flex-col gap-gutter-lg"
      >
        <Typography as="h2" variant="display" size="md">
          {t("profiles.title")}
        </Typography>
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
        <ul
          data-testid="profile-switcher"
          className="flex flex-wrap gap-gutter-sm"
        >
          {profiles.map((p) => (
            <li key={p.id}>
              <Chip
                variant="action"
                data-testid={`switch-${p.season}`}
                aria-current={p.is_active ? "true" : undefined}
                disabled={p.is_active}
                onClick={() => switchTo(p.id)}
              >
                {p.nickname ? `${p.nickname} · ` : ""}
                {seasonName(p, language)}
              </Chip>
            </li>
          ))}
        </ul>

        {active.found_by === "override" &&
          active.suggested_season !== active.season && (
            <Typography
              variant="body"
              size="md"
              className="text-secondary"
              data-testid="override-note"
            >
              {t("profiles.overridden")}{" "}
              {t(
                active.suggested_by === "selfie"
                  ? "profiles.selfieSuggested"
                  : "profiles.quizSuggested",
              )}{" "}
              {suggestedName}
            </Typography>
          )}

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="override-select"
            className="text-label-lg text-on-surface-variant uppercase"
          >
            {t("profiles.changeSeason")}
          </label>
          <div className="flex gap-gutter-sm">
            <select
              id="override-select"
              data-testid="override-select"
              className="min-w-0 flex-1"
              value={overrideTo}
              onChange={(e) => setOverrideTo(e.target.value as SeasonId)}
            >
              {seasons.map((s) => (
                <option key={s.season} value={s.season}>
                  {seasonName(s, language)}
                </option>
              ))}
            </select>
            <Button
              variant="secondary"
              data-testid="override-apply"
              disabled={overrideTo === active.season}
              onClick={override}
            >
              {t("profiles.apply")}
            </Button>
          </div>
        </div>

        <form
          className="flex flex-col gap-gutter-xs"
          onSubmit={(e) => {
            e.preventDefault();
            saveNickname();
          }}
        >
          <label
            htmlFor="nickname-input"
            className="text-label-lg text-on-surface-variant uppercase"
          >
            {t("profiles.nickname")}
          </label>
          <div className="flex gap-gutter-sm">
            <input
              id="nickname-input"
              data-testid="nickname-input"
              className="min-w-0 flex-1"
              value={nickname}
              maxLength={60}
              onChange={(e) => setNickname(e.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              data-testid="nickname-save"
            >
              {t("profiles.save")}
            </Button>
          </div>
        </form>

        {confirmDelete ? (
          <div className="flex flex-col gap-gutter-sm">
            <Typography variant="body" size="md">
              {t("profiles.deleteAsk")}
            </Typography>
            <div className="flex gap-gutter-sm">
              <Button data-testid="delete-confirm" onClick={remove}>
                {t("profiles.deleteConfirm")}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setConfirmDelete(false)}
              >
                {t("profiles.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="secondary"
            icon={<Icon name="trash" />}
            data-testid="delete-profile"
            onClick={() => setConfirmDelete(true)}
          >
            {t("profiles.delete")}
          </Button>
        )}
      </section>
    </Card>
  );
}
