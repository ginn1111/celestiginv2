// Small stroke icons for the primitives. Decorative: the label next to each one is real text.

const PATHS = {
  camera:
    "M4 8h3l1.5-2h7L17 8h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  upload: "M12 16V5m0 0-4 4m4-4 4 4M5 19h14",
  arrow: "M5 12h14m0 0-5-5m5 5-5 5",
  help: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  check: "m5 12.5 4.5 4.5L19 7.5",
  trash: "M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13",
  store: "M4 9l1-4h14l1 4M4 9v10h16V9M4 9h16M9 19v-6h6v6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
