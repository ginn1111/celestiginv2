// Six in-house drawings, one per end of each slider. Drawn here from basic shapes, not copied.
// Decorative: the explanation next to each one is real text.

export type Term = "cool" | "warm" | "light" | "deep" | "soft" | "bright";

const SKIN = "#e8c4a8";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 96 64"
      width={96}
      height={64}
      aria-hidden="true"
      focusable="false"
      className="rounded-sm border"
    >
      {children}
    </svg>
  );
}

// Cool undertone: a wrist whose veins look blue, next to a silver ring.
function Cool() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#f4f1f6" />
      <rect x="8" y="22" width="56" height="22" rx="11" fill={SKIN} />
      <path
        d="M14 33 q10 -6 20 0 t20 0"
        stroke="#4a5fb8"
        strokeWidth="2"
        fill="none"
      />
      <circle
        cx="78"
        cy="32"
        r="9"
        fill="none"
        stroke="#b8bcc4"
        strokeWidth="4"
      />
    </Frame>
  );
}

// Warm undertone: veins that look green, next to a gold ring.
function Warm() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#fbf3e4" />
      <rect x="8" y="22" width="56" height="22" rx="11" fill={SKIN} />
      <path
        d="M14 33 q10 -6 20 0 t20 0"
        stroke="#4f8a4a"
        strokeWidth="2"
        fill="none"
      />
      <circle
        cx="78"
        cy="32"
        r="9"
        fill="none"
        stroke="#d4a437"
        strokeWidth="4"
      />
    </Frame>
  );
}

// Light value: pale hair and eyes, a bright page.
function Light() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#fffdf6" />
      <circle cx="48" cy="34" r="16" fill={SKIN} />
      <path
        d="M30 32 q0 -20 18 -20 q18 0 18 20 q-8 -10 -18 -10 q-10 0 -18 10z"
        fill="#e9d29a"
      />
      <circle cx="42" cy="35" r="2.5" fill="#9fc3d8" />
      <circle cx="54" cy="35" r="2.5" fill="#9fc3d8" />
    </Frame>
  );
}

// Deep value: dark hair and eyes.
function Deep() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#d9d4cf" />
      <circle cx="48" cy="34" r="16" fill={SKIN} />
      <path
        d="M30 32 q0 -20 18 -20 q18 0 18 20 q-8 -10 -18 -10 q-10 0 -18 10z"
        fill="#1d1612"
      />
      <circle cx="42" cy="35" r="2.5" fill="#2a1a12" />
      <circle cx="54" cy="35" r="2.5" fill="#2a1a12" />
    </Frame>
  );
}

// Soft chroma: dusty, muted swatches that blend into one another.
function Soft() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#f1ece6" />
      {["#b9a08a", "#a89a86", "#9c9f8c", "#a8a39a"].map((fill, i) => (
        <rect
          key={fill}
          x={8 + i * 20}
          y="14"
          width="18"
          height="36"
          rx="3"
          fill={fill}
        />
      ))}
    </Frame>
  );
}

// Bright chroma: clear, saturated swatches that stand apart.
function Bright() {
  return (
    <Frame>
      <rect width="96" height="64" fill="#ffffff" />
      {["#e0245e", "#ff8a00", "#00a86b", "#1e6fff"].map((fill, i) => (
        <rect
          key={fill}
          x={8 + i * 20}
          y="14"
          width="18"
          height="36"
          rx="3"
          fill={fill}
        />
      ))}
    </Frame>
  );
}

const DRAWINGS: Record<Term, () => React.JSX.Element> = {
  cool: Cool,
  warm: Warm,
  light: Light,
  deep: Deep,
  soft: Soft,
  bright: Bright,
};

export function TermDrawing({ term }: { term: Term }) {
  const Drawing = DRAWINGS[term];
  return <Drawing />;
}
