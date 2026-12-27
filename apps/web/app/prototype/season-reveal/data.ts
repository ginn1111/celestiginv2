// PROTOTYPE — throwaway sample data for the season reveal animation.
// Colors are placeholders, not the cross-checked palette table.

export const SEASONS = [
  { en: "Light Spring", key: "#F4B183" },
  { en: "True Spring", key: "#F28C28" },
  { en: "Bright Spring", key: "#FF6F61" },
  { en: "Light Summer", key: "#B7C9E2" },
  { en: "True Summer", key: "#7A9CC6" },
  { en: "Soft Summer", key: "#9A8FA8" },
  { en: "Soft Autumn", key: "#A9846A" },
  { en: "True Autumn", key: "#B5651D" },
  { en: "Deep Autumn", key: "#7B3F1E" },
  { en: "Deep Winter", key: "#3B1F4A" },
  { en: "True Winter", key: "#1F4E9C" },
  { en: "Bright Winter", key: "#D6246E" },
] as const;

// Weather per season family, drawn by WeatherLayer. kind selects the particle shape in the shaders.
export const WEATHERS = [
  {
    key: "spring",
    vi: "Xuân",
    kind: 0,
    count: 70,
    colors: ["#F7C6C7", "#F4A7B4", "#FAD4C0", "#F28FA6", "#FFD9C2", "#E98FA0"],
  },
  {
    key: "summer",
    vi: "Hạ",
    kind: 1,
    count: 220,
    colors: ["#6F8DB5", "#8AA4C4", "#5A7BA6", "#7E96B8", "#9DB2CF", "#4F6E99"],
  },
  {
    key: "autumn",
    vi: "Thu",
    kind: 2,
    count: 45,
    colors: ["#B5651D", "#C8A27A", "#A9746E", "#8E6E53", "#D4A15A", "#9C5A2E"],
  },
  {
    key: "winter",
    vi: "Đông",
    kind: 3,
    count: 260,
    colors: ["#B9C6D6", "#C9D3DF", "#A7B6C9", "#D5DDE7", "#9FB1C7", "#BFCADA"],
  },
] as const;

export type Weather = (typeof WEATHERS)[number]["key"];

export const RESULT = {
  en: "Soft Autumn",
  vi: "Thu Dịu",
  index: 6,
  weather: "autumn",
  sample: [
    { label: "Da", hex: "#D8B49A" },
    { label: "Tóc", hex: "#4A3428" },
    { label: "Mắt", hex: "#5B4636" },
  ],
  axes: [
    { label: "Tông da", left: "lạnh", right: "ấm", value: 0.74 },
    { label: "Độ sáng", left: "sáng", right: "đậm", value: 0.42 },
    { label: "Độ rực", left: "dịu", right: "rực", value: 0.24 },
  ],
  palette: [
    "#8E6E53",
    "#A9746E",
    "#C8A27A",
    "#7B8C6F",
    "#5F6B5E",
    "#B48A78",
    "#D4B996",
    "#6E5A4F",
    "#9C8F6A",
    "#C9A9A6",
    "#4F5D5A",
    "#A68A64",
  ],
} as const;
