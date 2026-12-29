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
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-background/95">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-gutter-md px-page-margin md:px-gutter-xl">
        {home ? (
          <span />
        ) : (
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-display text-headline-md text-on-surface no-underline"
          >
            lumigin
          </Link>
        )}
        <LanguageSwitch />
      </div>
    </header>
  );
}
