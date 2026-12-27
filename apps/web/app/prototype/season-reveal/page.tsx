// PROTOTYPE — four reveal animations played after the user taps "Looks right" on their Season,
// switchable via ?variant=A|B|C|D, with WebGL weather via ?weather=auto|spring|summer|autumn|winter|off.
// Throwaway route, not linked anywhere; 404s in production.
import { notFound } from "next/navigation";
import { SeasonReveal } from "./SeasonReveal";
import { WEATHERS } from "./data";
import "./reveal.css";

const KEYS = ["A", "B", "C", "D"];

export default async function Page({
  searchParams,
}: PageProps<"/prototype/season-reveal">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { variant, weather } = await searchParams;
  const v =
    typeof variant === "string" && KEYS.includes(variant) ? variant : "A";
  const w =
    weather === "off"
      ? "off"
      : (WEATHERS.find((x) => x.key === weather)?.key ?? "auto");
  return <SeasonReveal key={v} variant={v} weather={w} />;
}
