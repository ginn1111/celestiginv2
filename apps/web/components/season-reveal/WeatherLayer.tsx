"use client";

// WebGL 1 weather over the Season reveal. One draw call of point sprites; every particle's
// position is computed in the vertex shader from a random seed and time, so the CPU does no
// per-frame work. Fails soft: without WebGL, or on a shader error, it draws nothing.
import { useEffect, useRef, useState } from "react";
import { WEATHERS, type Weather } from "./weather";

const VERT = `
attribute vec4 aSeed;
uniform float uTime;
uniform mediump float uKind;
uniform float uDpr;
uniform float uIntro;
uniform vec3 uColors[6];
varying vec3 vColor;
varying float vAlpha;
varying float vRot;
varying float vFlip;
void main() {
  float depth = mix(0.4, 1.0, aSeed.z);
  float speed; float size; float swayAmp; float swayFreq; float wind; float spin;
  if (uKind < 0.5)      { speed = 0.07;  size = 14.0; swayAmp = 0.05; swayFreq = 1.3; wind = 0.12; spin = 2.0; }
  else if (uKind < 1.5) { speed = 0.9;   size = 22.0; swayAmp = 0.0;  swayFreq = 0.0; wind = 0.12; spin = 0.0; }
  else if (uKind < 2.5) { speed = 0.06;  size = 20.0; swayAmp = 0.08; swayFreq = 0.9; wind = 0.06; spin = 1.4; }
  else                  { speed = 0.045; size = 7.0;  swayAmp = 0.03; swayFreq = 0.7; wind = 0.02; spin = 0.0; }
  float phase = aSeed.w * 6.2832;
  float y = fract(aSeed.y + uTime * speed * depth);
  float x = aSeed.x * 1.2 - 0.1 + sin(uTime * swayFreq + phase) * swayAmp * depth + wind * (y - 0.5);
  float sy = y * 1.2 - 0.1;
  gl_Position = vec4(x * 2.0 - 1.0, 1.0 - sy * 2.0, 0.0, 1.0);
  gl_PointSize = size * depth * uDpr;
  int idx = int(floor(fract(aSeed.w * 7.0) * 5.999));
  vec3 c = uColors[0];
  for (int i = 1; i < 6; i++) { if (i == idx) c = uColors[i]; }
  vColor = c;
  vAlpha = uIntro * mix(0.45, 0.95, depth);
  bool rain = uKind > 0.5 && uKind < 1.5;
  vRot = rain ? -0.2 : phase + uTime * spin * (aSeed.z - 0.5) * 2.0;
  vFlip = rain ? 1.0 : max(0.25, abs(cos(uTime * spin * 0.8 + phase)));
}`;

const FRAG = `
precision mediump float;
uniform mediump float uKind; // shared with the vertex shader: precisions must match or linking fails
varying vec3 vColor;
varying float vAlpha;
varying float vRot;
varying float vFlip;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float c = cos(vRot); float s = sin(vRot);
  vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  q.x /= vFlip;
  vec3 col = vColor;
  float a;
  if (uKind < 0.5) {
    a = 1.0 - smoothstep(0.75, 0.95, length(q * vec2(1.0, 1.8)));
    a *= smoothstep(0.0, 0.3, length(q - vec2(0.0, -0.6)));
  } else if (uKind < 1.5) {
    a = (1.0 - smoothstep(0.02, 0.07, abs(q.x))) * (1.0 - smoothstep(0.5, 1.0, abs(q.y))) * 0.7;
  } else if (uKind < 2.5) {
    float l = max(length(q - vec2(0.55, 0.0)), length(q + vec2(0.55, 0.0)));
    a = 1.0 - smoothstep(1.02, 1.1, l);
    col *= mix(0.7, 1.0, smoothstep(0.0, 0.05, abs(q.x)));
  } else {
    a = 1.0 - smoothstep(0.15, 1.0, length(p));
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a * vAlpha);
}`;

function startWeather(canvas: HTMLCanvasElement, weather: Weather) {
  const cfg = WEATHERS[weather];
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null; // no WebGL: the reveal still works, just without weather

  const program = gl.createProgram();
  const shaders: WebGLShader[] = [];
  const buffer = gl.createBuffer();
  let frame = 0;
  const ro = new ResizeObserver(() => resize());

  const stop = () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    for (const sh of shaders) gl.deleteShader(sh);
  };

  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) {
      stop();
      return null;
    }
    shaders.push(sh);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("weather shader:", gl.getShaderInfoLog(sh)); // skip weather, keep the reveal
      stop();
      return null;
    }
    gl.attachShader(program, sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("weather link:", gl.getProgramInfoLog(program));
    stop();
    return null;
  }
  gl.useProgram(program);

  const seeds = new Float32Array(cfg.count * 4).map(() => Math.random());
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const aSeed = gl.getAttribLocation(program, "aSeed");
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 0, 0);

  const rgb = cfg.colors.flatMap((hex) =>
    [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255),
  );
  gl.uniform3fv(gl.getUniformLocation(program, "uColors"), rgb);
  gl.uniform1f(gl.getUniformLocation(program, "uKind"), cfg.kind);
  const uTime = gl.getUniformLocation(program, "uTime");
  const uIntro = gl.getUniformLocation(program, "uIntro");
  const uDpr = gl.getUniformLocation(program, "uDpr");

  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  gl.clearColor(0, 0, 0, 0);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uDpr, dpr);
  };
  resize();
  ro.observe(canvas);

  const start = performance.now();
  const draw = (now: number) => {
    const t = (now - start) / 1000;
    gl.uniform1f(uTime, t + 20); // +20s so particles start spread over the screen, not bunched at the top
    gl.uniform1f(uIntro, Math.min(1, t / 1.2));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, cfg.count);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return () => {
    stop();
    // Release the context itself once the canvas has left the page. A development re-run of
    // this effect keeps the canvas mounted and reuses the context, so it is left alone.
    setTimeout(() => {
      if (!canvas.isConnected)
        gl.getExtension("WEBGL_lose_context")?.loseContext();
    }, 0);
  };
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function WeatherLayer({ weather }: { weather: Weather }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Mounted only after a tap, so the browser is always available here.
  const [reduced] = useState(() => window.matchMedia(REDUCED_MOTION).matches);

  useEffect(() => {
    if (reduced || !ref.current) return;
    return startWeather(ref.current, weather) ?? undefined;
  }, [weather, reduced]);

  if (reduced) return null;
  return (
    <canvas
      ref={ref}
      className="season-reveal-weather"
      data-weather={weather}
      aria-hidden
    />
  );
}
