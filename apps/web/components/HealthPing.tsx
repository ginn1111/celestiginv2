"use client";

import { useEffect } from "react";
import { api } from "@/lib/api/client";

// Render's free tier sleeps after 15 idle minutes and takes about a minute to
// wake. Ping on load so the API is warm by the time the user needs it.
export function HealthPing() {
  useEffect(() => {
    api.GET("/api/health").catch(() => {});
  }, []);
  return null;
}
