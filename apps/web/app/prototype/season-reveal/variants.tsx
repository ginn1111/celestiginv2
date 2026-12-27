// PROTOTYPE — four structurally different reveals. Timing lives in reveal.css; --i / --d drive staggers.
import type { CSSProperties } from "react";
import { useT } from "@/lib/i18n/language";
import { RESULT, SEASONS } from "./data";

const vars = (o: Record<string, string | number>) => o as CSSProperties;
const NUM = String(RESULT.index + 1).padStart(2, "0");

/** A — fabric strips drop like drapes, then an editorial panel rises with the name. */
export function DrapeReveal() {
  return (
    <div className="rv-a">
      <div className="rv-a-strips">
        {RESULT.palette.map((hex, i) => (
          <span
            key={hex}
            className="rv-a-strip"
            style={vars({ background: hex, "--i": i })}
          />
        ))}
      </div>
      <div className="rv-a-panel">
        <p className="rv-label">Seasonal palette · {NUM}/12</p>
        <div className="rv-mask">
          <h2 className="rv-a-title">{RESULT.en}</h2>
        </div>
        <p className="rv-a-vi">{RESULT.vi}</p>
        <ul className="rv-a-hex">
          {RESULT.palette.slice(0, 6).map((hex, i) => (
            <li key={hex} style={vars({ "--i": i })}>
              <i style={{ background: hex }} />
              {hex}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** B — technical lab: grid draws, three needles calibrate and lock, a stamp prints the season. */
export function LabReveal() {
  const t = useT();
  return (
    <div className="rv-b">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="rv-b-grid"
          style={vars({ "--i": i, top: `${12 + i * 15}%` })}
        />
      ))}
      <p className="rv-label rv-b-head">{t("reveal.traits")}</p>
      {RESULT.axes.map((a, i) => (
        <div key={a.label} className="rv-b-row" style={vars({ "--i": i })}>
          <div className="rv-b-rowhead">
            <span className="rv-axis-label">{a.label}</span>
            <span className="rv-mono rv-b-read">
              {a.value.toFixed(2)} {a.value >= 0.5 ? a.right : a.left} <b>✓</b>
            </span>
          </div>
          <div className="rv-b-track">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
              <span
                key={t}
                className="rv-b-tick"
                style={{ left: `${t * 10}%` }}
              />
            ))}
            <div
              className="rv-b-needlewrap"
              style={vars({ "--v": `${a.value * 100}%` })}
            >
              <span className="rv-b-needle" />
            </div>
          </div>
          <div className="rv-b-ends rv-mono rv-muted">
            <span>{a.left}</span>
            <span>{a.right}</span>
          </div>
        </div>
      ))}
      <div className="rv-b-stamp" role="status">
        <p className="rv-label">
          <span aria-hidden="true">✓</span> {t("reveal.identified")}
        </p>
        <h2>{RESULT.en}</h2>
        <span>{RESULT.vi}</span>
      </div>
      <div className="rv-b-strip">
        {RESULT.palette.map((hex, i) => (
          <span key={hex} style={vars({ "--i": i, background: hex })} />
        ))}
      </div>
    </div>
  );
}

const R_OUT = 130;
const R_IN = 80;
const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) =>
  `${(r * Math.sin(rad(deg))).toFixed(2)} ${(-r * Math.cos(rad(deg))).toFixed(2)}`;
const segment = (i: number) => {
  const a0 = i * 30 + 1;
  const a1 = i * 30 + 29;
  return `M ${pt(R_OUT, a0)} A ${R_OUT} ${R_OUT} 0 0 1 ${pt(R_OUT, a1)} L ${pt(R_IN, a1)} A ${R_IN} ${R_IN} 0 0 0 ${pt(R_IN, a0)} Z`;
};

/** C — the 12-season wheel spins, lands the user's season at the top, the palette bursts outward. */
export function WheelReveal() {
  const centre = RESULT.index * 30 + 15;
  return (
    <div className="rv-c">
      <p className="rv-label rv-c-head">12 seasons</p>
      <div className="rv-c-stage">
        <svg viewBox="-150 -150 300 300" className="rv-c-svg" aria-hidden>
          <g className="rv-c-wheel" style={vars({ "--end": `${-centre}deg` })}>
            {SEASONS.map((s, i) => {
              const picked = i === RESULT.index;
              return (
                <path
                  key={s.en}
                  d={segment(i)}
                  fill={s.key}
                  className={picked ? "rv-c-pick" : "rv-c-dim"}
                  style={
                    picked
                      ? vars({
                          "--dx": `${(14 * Math.sin(rad(centre))).toFixed(1)}px`,
                          "--dy": `${(-14 * Math.cos(rad(centre))).toFixed(1)}px`,
                        })
                      : undefined
                  }
                />
              );
            })}
          </g>
          <path d="M -7 -146 L 7 -146 L 0 -136 Z" className="rv-c-pointer" />
        </svg>
        <div className="rv-c-centre">
          <span className="rv-mono">{NUM} / 12</span>
          <strong>{RESULT.en}</strong>
          <span>{RESULT.vi}</span>
        </div>
        {RESULT.palette.map((hex, k) => (
          <span
            key={hex}
            className="rv-c-chip"
            style={vars({
              background: hex,
              "--i": k,
              "--x": `${(158 * Math.sin(rad(k * 30))).toFixed(1)}px`,
              "--y": `${(-158 * Math.cos(rad(k * 30))).toFixed(1)}px`,
            })}
          />
        ))}
      </div>
    </div>
  );
}

const STEP = 108; // card 96px + gap 12px
const LAND = 12 + RESULT.index; // land in the middle copy of the reel

/** D — game character select: a reel of 12 season cards spins, lands, and the chosen card flips. */
export function CardReveal() {
  const reel = [...SEASONS, ...SEASONS, ...SEASONS];
  return (
    <div className="rv-d">
      <p className="rv-label rv-d-head">Chọn mùa · Select season</p>
      <div className="rv-d-window">
        <div
          className="rv-d-reel"
          style={vars({ "--end": `${-(LAND * STEP + 48)}px` })}
        >
          {reel.map((s, i) => (
            <div
              key={`${s.en}-${i}`}
              className="rv-d-mini"
              style={{ background: s.key }}
            >
              <span className="rv-mono">{s.en}</span>
            </div>
          ))}
        </div>
        <span className="rv-d-cursor" />
      </div>
      <div className="rv-d-flipwrap">
        <div className="rv-d-flip">
          <div
            className="rv-d-face rv-d-back"
            style={{ background: RESULT.palette[0] }}
          />
          <div className="rv-d-face rv-d-front">
            <div className="rv-d-top rv-mono">
              <span>SEASON · {NUM}</span>
              <span>★ ACTIVE</span>
            </div>
            <div className="rv-d-art">
              {RESULT.palette.slice(0, 6).map((hex) => (
                <span key={hex} style={{ background: hex }} />
              ))}
            </div>
            <strong className="rv-d-name">{RESULT.en}</strong>
            <span className="rv-d-vi">{RESULT.vi}</span>
            {RESULT.axes.map((a, i) => (
              <div key={a.label} className="rv-d-stat">
                <span className="rv-mono">{a.label}</span>
                <span className="rv-d-bar">
                  <i style={vars({ "--v": a.value, "--i": i })} />
                </span>
                <span className="rv-mono">{Math.round(a.value * 100)}</span>
              </div>
            ))}
            <span className="rv-d-shine" />
          </div>
        </div>
      </div>
    </div>
  );
}
