"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitch } from "./LanguageSwitch";

/**
 * The top row of every page: the wordmark back to the start screen, and the language switch.
 * The start screen's own heading is the wordmark, so there it shows the switch only.
 */
export function SiteHeader() {
  const home = usePathname() === "/";
  return (
    <header className="flex min-h-11 items-center justify-between gap-gutter-md">
      {home ? (
        <span />
      ) : (
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-display text-title-md text-on-surface no-underline"
        >
          Celestigin
        </Link>
      )}
      <LanguageSwitch />
    </header>
  );
}
