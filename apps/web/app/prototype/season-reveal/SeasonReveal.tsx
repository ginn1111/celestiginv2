"use client";

// PROTOTYPE — shell: shared "Looks right" step, then the chosen variant's reveal, then the outro.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PrototypeSwitcher } from "@/components/prototype/PrototypeSwitcher";
import { RESULT, WEATHERS, type Weather } from "./data";
import { CardReveal, DrapeReveal, LabReveal, WheelReveal } from "./variants";
import { WeatherLayer } from "./WeatherLayer";

const META = [
  { key: "A", name: "Drape", ms: 2600 },
  { key: "B", name: "Calibration lab", ms: 3200 },
  { key: "C", name: "Season wheel", ms: 3000 },
  { key: "D", name: "Character select", ms: 3600 },
] as const;

type Phase = "result" | "playing" | "done";

function Reveal({ variant }: { variant: string }) {
  switch (variant) {
    case "B":
      return <LabReveal />;
    case "C":
      return <WheelReveal />;
    case "D":
      return <CardReveal />;
    default:
      return <DrapeReveal />;
  }
}

export function SeasonReveal({
  variant,
  weather,
}: {
  variant: string;
  weather: Weather | "auto" | "off";
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("result");
  const effective = weather === "auto" ? RESULT.weather : weather;
  const setWeather = (w: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("weather", w);
    router.replace(`?${params}`);
  };
  const [run, setRun] = useState(0);
  const meta = META.find((m) => m.key === variant) ?? META[0];

  useEffect(() => {
    if (phase !== "playing") return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const t = setTimeout(() => setPhase("done"), reduce ? 0 : meta.ms);
    return () => clearTimeout(t);
  }, [phase, run, meta.ms]);

  const play = () => {
    setRun((r) => r + 1);
    setPhase("playing");
  };

  return (
    <div className="rv-root">
      <div className="rv-phone">
        {phase === "result" ? (
          <ResultCard onAccept={play} />
        ) : (
          <>
            <Reveal key={run} variant={variant} />
            {effective !== "off" && (
              <WeatherLayer key={effective} weather={effective} />
            )}
            {phase === "done" && (
              <Outro onReplay={play} onBack={() => setPhase("result")} />
            )}
          </>
        )}
      </div>
      <pre className="rv-state">
        {`variant=${meta.key} (${meta.name})  phase=${phase}  run=${run}  weather=${weather}→${effective}
activeProfile=${phase === "result" ? "—" : `${RESULT.en} (${RESULT.vi})`}  ← saved on accept`}
      </pre>
      <div className="rv-weather-pick">
        {["auto", ...WEATHERS.map((w) => w.key), "off"].map((w) => (
          <button
            key={w}
            type="button"
            className={w === weather ? "rv-btn-primary" : "rv-btn-ghost"}
            onClick={() => setWeather(w)}
          >
            {WEATHERS.find((x) => x.key === w)?.vi ?? w}
          </button>
        ))}
      </div>
      <PrototypeSwitcher variants={META} current={meta.key} />
    </div>
  );
}

function ResultCard({ onAccept }: { onAccept: () => void }) {
  return (
    <div className="rv-result">
      <p className="rv-label">Gợi ý mùa · Season suggestion</p>
      <h1 className="rv-headline">
        {RESULT.en} <span className="rv-muted">({RESULT.vi})</span>
      </h1>
      <div className="rv-sample">
        {RESULT.sample.map((s) => (
          <span key={s.label} className="rv-sample-item">
            <i style={{ background: s.hex }} />
            <span className="rv-mono">{s.label}</span>
          </span>
        ))}
      </div>
      {RESULT.axes.map((a) => (
        <div key={a.label} className="rv-axis">
          <span className="rv-axis-label">{a.label}</span>
          <span className="rv-mono rv-muted">{a.left}</span>
          <span className="rv-axis-track">
            <i style={{ left: `${a.value * 100}%` }} />
          </span>
          <span className="rv-mono rv-muted">{a.right}</span>
        </div>
      ))}
      <div className="rv-actions">
        <button type="button" className="rv-btn-primary" onClick={onAccept}>
          Trông đúng rồi
        </button>
        <button type="button" className="rv-btn-ghost">
          Đổi mùa ▾
        </button>
      </div>
    </div>
  );
}

function Outro({
  onReplay,
  onBack,
}: {
  onReplay: () => void;
  onBack: () => void;
}) {
  return (
    <div className="rv-outro">
      <p className="rv-mono">
        <span className="rv-dot" /> Hồ sơ đang dùng · Active profile
      </p>
      <button type="button" className="rv-btn-primary" disabled>
        Mua theo màu của bạn
      </button>
      <div className="rv-outro-row">
        <button type="button" className="rv-btn-ghost" onClick={onReplay}>
          ↻ Xem lại
        </button>
        <button type="button" className="rv-btn-ghost" onClick={onBack}>
          ← Kết quả
        </button>
      </div>
    </div>
  );
}
