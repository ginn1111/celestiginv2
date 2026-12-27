import type { components } from "@/lib/api/schema";

type SeasonId = components["schemas"]["Season"];

/**
 * Weather per Season family, drawn by WeatherLayer. `kind` selects the particle shape in the
 * shaders. Colors are data for the GL uniforms, not UI colors.
 */
export const WEATHERS = {
  spring: {
    kind: 0,
    count: 70,
    colors: ["#F7C6C7", "#F4A7B4", "#FAD4C0", "#F28FA6", "#FFD9C2", "#E98FA0"],
  },
  summer: {
    kind: 1,
    count: 220,
    colors: ["#6F8DB5", "#8AA4C4", "#5A7BA6", "#7E96B8", "#9DB2CF", "#4F6E99"],
  },
  autumn: {
    kind: 2,
    count: 45,
    colors: ["#B5651D", "#C8A27A", "#A9746E", "#8E6E53", "#D4A15A", "#9C5A2E"],
  },
  winter: {
    kind: 3,
    count: 260,
    colors: ["#B9C6D6", "#C9D3DF", "#A7B6C9", "#D5DDE7", "#9FB1C7", "#BFCADA"],
  },
} as const;

export type Weather = keyof typeof WEATHERS;

/** A Season's family is the last word of its id: `soft_autumn` is autumn. */
export function seasonFamily(season: SeasonId): Weather {
  return season.slice(season.lastIndexOf("_") + 1) as Weather;
}
