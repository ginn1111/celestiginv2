"use client";

import { useEffect } from "react";

// Render's free tier sleeps after 15 idle minutes and takes about a minute to
// wake. Ping on load so the API is warm by the time the user needs it.
export function HealthPing() {
  useEffect(() => {
    fetch("/api/health").catch(() => {});
  }, []);
  return null;
}
