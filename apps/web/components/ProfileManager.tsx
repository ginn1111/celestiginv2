"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { useLanguage, useT } from "@/lib/i18n/language";
import { seasonName, type SeasonEntry } from "@/lib/season-name";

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
    <section aria-label={t("profiles.title")}>
      <h2>{t("profiles.title")}</h2>
      {failed && <p role="alert">{t("common.error")}</p>}
      <ul data-testid="profile-switcher">
        {profiles.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              data-testid={`switch-${p.season}`}
              aria-current={p.is_active ? "true" : undefined}
              disabled={p.is_active}
              onClick={() => switchTo(p.id)}
            >
              {p.nickname ? `${p.nickname} · ` : ""}
              {seasonName(p, language)}
            </button>
          </li>
        ))}
      </ul>

      {active.found_by === "override" &&
        active.suggested_season !== active.season && (
          <p data-testid="override-note">
            {t("profiles.overridden")}{" "}
            {t(
              active.suggested_by === "selfie"
                ? "profiles.selfieSuggested"
                : "profiles.quizSuggested",
            )}{" "}
            {suggestedName}
          </p>
        )}

      <div>
        <label>
          {t("profiles.changeSeason")}{" "}
          <select
            data-testid="override-select"
            value={overrideTo}
            onChange={(e) => setOverrideTo(e.target.value as SeasonId)}
          >
            {seasons.map((s) => (
              <option key={s.season} value={s.season}>
                {seasonName(s, language)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          data-testid="override-apply"
          disabled={overrideTo === active.season}
          onClick={override}
        >
          {t("profiles.apply")}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveNickname();
        }}
      >
        <label>
          {t("profiles.nickname")}{" "}
          <input
            data-testid="nickname-input"
            value={nickname}
            maxLength={60}
            onChange={(e) => setNickname(e.target.value)}
          />
        </label>
        <button type="submit" data-testid="nickname-save">
          {t("profiles.save")}
        </button>
      </form>

      {confirmDelete ? (
        <p>
          {t("profiles.deleteAsk")}{" "}
          <button type="button" data-testid="delete-confirm" onClick={remove}>
            {t("profiles.deleteConfirm")}
          </button>{" "}
          <button type="button" onClick={() => setConfirmDelete(false)}>
            {t("profiles.cancel")}
          </button>
        </p>
      ) : (
        <button
          type="button"
          data-testid="delete-profile"
          onClick={() => setConfirmDelete(true)}
        >
          {t("profiles.delete")}
        </button>
      )}
    </section>
  );
}
