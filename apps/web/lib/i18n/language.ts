"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  messages,
  type Language,
  type MessageKey,
} from "./messages";

const STORAGE_KEY = "language";
const listeners = new Set<() => void>();

function read(): Language {
  const stored = localStorage.getItem(STORAGE_KEY);
  return LANGUAGES.find((l) => l === stored) ?? DEFAULT_LANGUAGE;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function setLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language);
  listeners.forEach((l) => l());
}

// Pages are prerendered in the default language; the stored choice applies
// after hydration, so there is no SSR work and no cookie read.
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_LANGUAGE);
}

export function useT(): (key: MessageKey) => string {
  const language = useLanguage();
  return (key) => messages[language][key];
}
