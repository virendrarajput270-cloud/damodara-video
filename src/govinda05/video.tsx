const HOUSES: [number, number, number, number, number, string][] = [[-1000, -700, 360, 250, -6, "#ecd7ae"], [1000, -1000, 340, 240, 8, "#f2dfba"], [-760, -1500, 380, 260, -4, "#e6cfa2"], [760, -1700, 330, 250, 6, "#f0dcb4"], [-620, -2700, 380, 260, 0, "#e8d0a4"], [640, -2750, 360, 250, 4, "#efd9b0"]];
// VIDEO 05: "Yashoda Ne Krishna Ko Rassi Se Kaise Bandha?" (Damodara leela). Built on the Video 04 (Govinda) engine:
// same stage.tsx / sets.tsx / chars.js / paint.ts / framing.ts. Timed to src/govinda05/lines.json (replace with Whisper lines).
// UNTESTED CODE: not yet type-checked or rendered. Run `npx tsc --noEmit` and the stills first (see RENDER.md).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, camPath, clamp01, lerp, smoother, rnd, LIGHTS, Stage, Overlay, Card, Ground, House, Tree3, Cloud3, FarHills, Hill } from "../govinda/stage";
import { Actor, Actors, VILLAGE_HOUSES } from "../govinda/sets";
import * as paint from "../govinda/paint";
import { fixActors, shotKeys } from "../govinda/framing";
import LINES from "./lines.json";

export const FPS = 30;
const LN = LINES as { id: string; start: number; end: number }[];
export const TOTAL = Math.ceil(325.68 * FPS);
export const F = (n: number, frac = 0) => { const l = LN[n - 1]; return Math.round((l.start + (l.end - l.start) * frac) * FPS); };
const E = (n: number) => F(n, 1);
const INK = "#2b1a2e";

// ------------------------------------------------------------ props as SVG cards (origin = ground point, y up = negative)
const matkiSVG = (broken: number) => broken < 0.5
  ? `<path d="M -48 -70 Q -66 -20 -30 0 L 30 0 Q 66 -20 48 -70 Q 36 -86 0 -86 Q -36 -86 -48 -70 Z" fill="#c8693a" stroke="${INK}" stroke-width="5"/><path d="M -40 -62 Q 0 -50 40 -62" stroke="#8a4220" stroke-width="5" fill="none"/><ellipse cx="0" cy="-86" rx="36" ry="9" fill="#fff6e0" stroke="${INK}" stroke-width="4"/>`
  : `<path d="M -70 -4 L -30 -40 L -20 -6 Z M 10 -4 L 40 -50 L 66 -6 Z M -10 -2 L 4 -26 L 18 -2 Z" fill="#c8693a" stroke="${INK}" stroke-width="4"/><ellipse cx="0" cy="-6" rx="84" ry="14" fill="#fff6e0" stroke="${INK}" stroke-width="3" opacity="0.9"/>`;
const churnSVG = (f: number) => { const sw = 10 * Math.sin(f * 0.5); return matkiSVG(0).replace("</svg>", "") + `<path d="M 0 -86 L ${sw} -250" stroke="#7a4b2a" stroke-width="9" stroke-linecap="round"/><path d="M ${sw - 22} -250 L ${sw + 22} -250" stroke="#7a4b2a" stroke-width="9" stroke-linecap="round"/>`; };
const ukhalSVG = `<path d="M -62 0 L -48 -110 L 48 -110 L 62 0 Z" fill="#b9b2a4" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="-110" rx="48" ry="12" fill="#8f897c" stroke="${INK}" stroke-width="4"/>`;
const stoveSVG = (f: number) => `<path d="M -70 0 L -60 -50 L 60 -50 L 70 0 Z" fill="#9a6a44" stroke="${INK}" stroke-width="5"/><path d="M -22 -50 Q -30 -86 0 -112 Q 30 -86 22 -50 Z" fill="#ff9a2e" opacity="${0.8 + 0.2 * Math.sin(f)}"/><path d="M -52 -54 Q -56 -110 -30 -118 L 30 -118 Q 56 -110 52 -54 Z" fill="#cfd3d8" stroke="${INK}" stroke-width="5"/><path d="M -30 -118 Q ${-40 + 6 * Math.sin(f * 0.4)} -150 -20 -166 M 20 -118 Q ${34 + 6 * Math.sin(f * 0.5)} -150 14 -170" stroke="#fff" stroke-width="7" fill="none" opacity="0.8" stroke-linecap="round"/>`;
const sticherSVG = `<path d="M 0 0 L 0 -150" stroke="#7a4b2a" stroke-width="7" stroke-linecap="round"/>`;
const monkeySVG = (f: number, s: number) => `<g transform="translate(0 ${-3 * Math.abs(Math.sin(f * 0.2 + s))})"><ellipse cx="0" cy="-40" rx="30" ry="36" fill="#a8764a" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-92" r="24" fill="#a8764a" stroke="${INK}" stroke-width="4"/><ellipse cx="0" cy="-86" rx="14" ry="12" fill="#f0d0a8"/><circle cx="-8" cy="-96" r="3" fill="${INK}"/><circle cx="8" cy="-96" r="3" fill="${INK}"/><path d="M 28 -30 Q 70 -40 60 -90" stroke="#a8764a" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;
/** the rope: trailing from Krishna's waist (0,-105) to the holder dx away; n = ropes joined; closed = band meets (else a 2-finger gap) */
const ropeSVG = (dx: number, n: number, closed: boolean) => {
  const gap = closed ? 0 : 16, col = "#c9a35a", dk = "#7a5a28";
  const band = `<path d="M -54 -112 Q 0 ${-96 + gap * -1} 54 -112" stroke="${dk}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M -54 -112 Q 0 ${-96 - gap} 54 -112" stroke="${col}" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="9 5"/>`;
  const trail = `<path d="M 54 -112 Q ${dx * 0.5} ${-60 + 8 * n} ${dx} -118" stroke="${dk}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M 54 -112 Q ${dx * 0.5} ${-60 + 8 * n} ${dx} -118" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="8 5"/>`;
  const knots = Array.from({ length: Math.max(0, n - 1) }, (_, i) => { const u = (i + 1) / n, x = 54 + (dx - 54) * u; return `<circle cx="${x}" cy="${-110 + 28 * Math.sin(Math.PI * u) * (0.4 + 0.1 * n)}" r="7" fill="#e6c07a" stroke="${dk}" stroke-width="3"/>`; }).join("");
  return band + trail + knots;
};
const glowSVG = (op: number) => `<ellipse cx="0" cy="-200" rx="260" ry="300" fill="url(#halo)" opacity="${op}"/>`;

// ------------------------------------------------------------ set: Gokul courtyard (houses from Video 04, no altar)
function CourtyardSet({ f, actors, time, cards }: { f: number; actors: Actor[]; time: string; cards: React.ReactNode }) {
  const warm = time === "golden" || time === "divine";
  return (
    <>
      <Card x={-900} y={-1500} z={-7000} svg={`<circle cx="0" cy="0" r="160" fill="${warm ? "#ffcf7a" : "#fff4c2"}"/><circle cx="0" cy="0" r="320" fill="url(#halo)"/>`} box={[-340, -340, 340, 340]} s={2} noFog />
      {Array.from({ length: 6 }, (_, i) => <Cloud3 key={`c${i}`} x={-3000 + i * 1300 + f * 0.15} y={-2000 - rnd(i * 4) * 600} z={-6000} w={1800} seed={60 + i} tone={warm ? "gold" : "day"} />)}
      <FarHills z={-5600} w={14000} h={1100} col={warm ? "#b49aa8" : "#8fb2c9"} seed={8} count={8} />
      <Hill x={1400} z={-4300} rx={1250} rz={800} h={900} seed={9} tone="green" trees={12} rocks={4} />
      <Ground x0={-6000} x1={6000} z0={3000} z1={-4000} svg={paint.groundDay} vw={400} vh={400} />
      {HOUSES.map(([x, z, w, h, rot, col], i) => (
        <House key={`h${i}`} x={x} z={z} w={w} d={260} h={h} rh={150} rotY={rot} col={col}
          front={paint.wallTex(w, h, col, 1, i % 2 === 0, i + 1)} back={paint.wallTex(w, h, col, 1, false, i + 2)} side={paint.wallTex(260, h, col, 1, false, i + 3)}
          roofFront={paint.thatchTex(w + 24, 228, 1)} />
      ))}
      {[[-950, -500], [950, -800], [-1000, -1300], [1000, -1700], [-1100, -2400], [1100, -2400]].map(([x, z], i) => <Tree3 key={`t${i}`} x={x} z={z} s={1.4} seed={i + 3} />)}
      {cards}
      <Actors list={actors} f={f} />
    </>
  );
}

// ------------------------------------------------------------ timeline
type Seg = { id: string; from: number; to: number; time: "morning" | "golden" | "divine"; keys: { f: number; cam: Cam }[];
  actors: (f: number) => Actor[]; cards?: (f: number) => React.ReactNode; trans?: "dissolve" | "flash" | "cut"; glow?: (f: number) => number };
const C = (x: number, y: number, z: number, o: Partial<Cam> = {}): Cam => ({ x, y, z, fov: 30, ...o });
const ZK = -900;                                  // action plane: the lane between the houses
const kr = (x: number, o: Partial<Actor> = {}): Actor => ({ id: "krishna", kind: "krishna", x, z: ZK, s: 0.8, ...o });   // toddler: 0.8 scale
const ya = (x: number, o: Partial<Actor> = {}): Actor => ({ id: "yashoda", kind: "yashoda", x, z: ZK, ...o });
const gp = (id: string, x: number, o: Partial<Actor> = {}): Actor => ({ id, kind: id, x, z: ZK - 120, ...o });

export function buildSegments(): Seg[] {
  const S: Seg[] = [];
  const bd = (f: number) => F(26) + 0;           // rope-phase start
  // A. hook L01-L04: the question, ropes always short
  S.push({ id: "A-hook", from: 0, to: F(5), time: "golden",
    keys: [{ f: 0, cam: C(0, -230, ZK + 520) }, { f: E(1), cam: C(0, -235, ZK + 470) },
      { f: F(2), cam: C(-150, -240, ZK + 560, { yaw: -4 }) }, { f: E(2), cam: C(-150, -240, ZK + 500, { yaw: -4 }) },
      { f: F(3), cam: C(30, -200, ZK + 360) }, { f: E(3), cam: C(30, -200, ZK + 320) },
      { f: F(4), cam: C(0, -300, ZK + 781, { fov: 34 }) }, { f: E(4), cam: C(0, -300, ZK + 760, { fov: 34 }) }],
    actors: (f) => [kr(120, { expr: f >= F(3) ? "calm" : "smile" }), ya(-200, { expr: f >= F(2) && f < F(3) ? "sad" : "calm" })],
    cards: (f) => <Card x={120} z={ZK + 4} s={0.8} svg={ropeSVG(-320, 4, false)} box={[-400, -160, 80, 0]} /> });
  // B. R1 L05-L12: Yashoda churns, Krishna runs in, milk boils
  S.push({ id: "B-churn", from: F(5), to: F(12), time: "morning", trans: "dissolve",
    keys: [{ f: F(5), cam: C(0, -420, ZK + 862, { pitch: -4, fov: 36 }) }, { f: E(5), cam: C(-100, -300, ZK + 781, { fov: 34 }) },
      { f: F(6), cam: C(-250, -250, ZK + 650) }, { f: E(6), cam: C(-250, -250, ZK + 590) },
      { f: F(7), cam: C(-230, -245, ZK + 520) }, { f: E(7), cam: C(-230, -245, ZK + 470) },
      { f: F(8), cam: C(-150, -250, ZK + 700) }, { f: E(8), cam: C(-150, -250, ZK + 640) },
      { f: F(9), cam: C(250, -230, ZK + 560, { yaw: 6 }) }, { f: E(9), cam: C(100, -230, ZK + 520) },
      { f: F(10), cam: C(-80, -240, ZK + 480) }, { f: E(10), cam: C(-80, -240, ZK + 430) },
      { f: F(11), cam: C(-20, -200, ZK + 380) }, { f: E(11), cam: C(-20, -200, ZK + 340) },
      { f: F(12), cam: C(-330, -250, ZK + 640, { yaw: -6 }) }, { f: E(12), cam: C(-330, -250, ZK + 590, { yaw: -6 }) }],
    actors: (f) => {
      const arrive = smoother((f - F(9)) / 36), lap = f >= F(10) && f < F(12, 0.2);
      const k = kr(lap ? -80 : lerp(900, 80, arrive), { expr: f < F(9) ? "smile" : f >= F(11) ? "happy" : "calm", walk: undefined });
      const y = ya(lap ? -140 : -260, { expr: f >= F(11) ? "happy" : "smile", prop: f >= F(10) && f < F(12) ? "baby" : undefined });
      const list: Actor[] = [y, { ...gp("g1", 560, { expr: "smile" }) }];
      if (f < F(10)) list.push(k); else if (f >= F(12, 0.2)) list.push(kr(260, { expr: "sad" })); else y.prop = "baby";
      return list;
    },
    cards: (f) => <>
      <Card x={-420} z={ZK + 2} svg={f < F(12) ? churnSVG(f) : matkiSVG(0)} box={[-80, -260, 80, 4]} />
      {f >= F(12) && <Card x={-560} z={ZK - 60} svg={stoveSVG(f)} box={[-90, -180, 90, 0]} />}
    </> });
  // C. L13-L16: stone, matki breaks, butter and monkeys, Yashoda returns
  S.push({ id: "C-mischief", from: F(12, 0.9), to: F(17), time: "morning", trans: "cut",
    keys: [{ f: F(12, 0.9), cam: C(150, -210, ZK + 520) }, { f: E(13), cam: C(120, -210, ZK + 470) },
      { f: F(14), cam: C(60, -240, ZK + 560) }, { f: E(14), cam: C(60, -240, ZK + 500) },
      { f: F(15), cam: C(150, -230, ZK + 620, { yaw: 4 }) }, { f: E(15), cam: C(150, -230, ZK + 560, { yaw: 4 }) },
      { f: F(16), cam: C(-250, -260, ZK + 720, { yaw: -6 }) }, { f: E(16), cam: C(-250, -260, ZK + 708, { yaw: -6 }) }],
    actors: (f) => {
      const L = [kr(f < F(14) ? -60 : 60, { expr: f < F(14) ? "pout" : f < F(16) ? "wink" : "surprise", prop: f >= F(14) && f < F(16) ? "butter" : undefined })];
      if (f >= F(16)) L.push(ya(-560, { expr: "surprise", walk: { x1: -300, z1: ZK, f0: F(16), f1: E(16) } }));
      return L;
    },
    cards: (f) => <>
      <Card x={-320} z={ZK + 2} svg={matkiSVG(f >= F(13, 0.55) ? 1 : 0)} box={[-100, -100, 100, 4]} />
      <Card x={60} z={ZK + 30} svg={ukhalSVG} box={[-70, -120, 70, 2]} />
      {f >= F(14) && [[230, 0], [330, 1], [-130, 2]].map(([x, s], i) => <Card key={`m${i}`} x={x} z={ZK - 40 + i * 20} svg={monkeySVG(f, s)} box={[-40, -130, 80, 2]} s={0.9} />)}
    </> });
  // D. R2 L17-L22: the chase around the courtyard, caught
  S.push({ id: "D-chase", from: F(17), to: F(23), time: "morning", trans: "cut",
    keys: [{ f: F(17), cam: C(0, -240, ZK + 712) }, { f: E(17), cam: C(0, -240, ZK + 700) },
      { f: F(18), cam: C(-100, -300, ZK + 781, { fov: 34 }) }, { f: E(19), cam: C(120, -300, ZK + 781, { fov: 34 }) },
      { f: F(20), cam: C(-60, -240, ZK + 620) }, { f: E(20), cam: C(-60, -240, ZK + 560) },
      { f: F(21), cam: C(40, -220, ZK + 600) }, { f: E(21), cam: C(40, -220, ZK + 540) },
      { f: F(22), cam: C(0, -190, ZK + 460) }, { f: E(22), cam: C(0, -190, ZK + 400) }],
    actors: (f) => {
      const t = clamp01((f - F(18)) / (F(22) - F(18)));
      const kx = f < F(22) ? 520 * Math.sin(t * 9) * (1 - 0.7 * t) : -20, yx = f < F(22) ? kx - 340 * Math.sign(Math.cos(t * 9)) * (1 - 0.8 * t) : -230;
      return [ya(yx, { expr: f >= F(20) && f < F(22) ? "calm" : "angry", bob: f >= F(18) && f < F(22) }), kr(kx, { expr: f < F(22) ? "happy" : "sad", bob: f >= F(18) && f < F(22) })];
    } });
  // E. L23-L25: her heart melts, then she decides
  S.push({ id: "E-melt", from: F(23), to: F(26), time: "morning", trans: "dissolve",
    keys: [{ f: F(23), cam: C(-20, -200, ZK + 440) }, { f: E(23), cam: C(-20, -200, ZK + 390) },
      { f: F(24), cam: C(40, -170, ZK + 340, { fov: 28 }) }, { f: E(24), cam: C(40, -170, ZK + 300, { fov: 28 }) },
      { f: F(25), cam: C(-150, -240, ZK + 560) }, { f: E(25), cam: C(-150, -240, ZK + 500) }],
    actors: (f) => [ya(-180, { expr: f < F(25) ? "sad" : "calm" }), kr(80, { expr: f < F(25) ? "sad" : "shy" })] });
  // F. R3 L26-L34: rope after rope, always two fingers short; gopis laugh
  const ropesAt = (f: number) => f < F(27) ? 1 : f < F(29) ? 2 : f < F(29, 0.5) ? 3 : f < F(30) ? 4 : 5;
  S.push({ id: "F-ropes", from: F(26), to: F(35), time: "morning", trans: "cut",
    keys: [{ f: F(26), cam: C(-60, -210, ZK + 520) }, { f: E(26), cam: C(-60, -210, ZK + 470) },
      { f: F(27), cam: C(-60, -150, ZK + 360, { fov: 28 }) }, { f: E(27), cam: C(-60, -150, ZK + 320, { fov: 28 }) },
      { f: F(28), cam: C(-150, -240, ZK + 560) }, { f: E(28), cam: C(-150, -240, ZK + 500) },
      { f: F(29), cam: C(-100, -230, ZK + 740, { fov: 34 }) }, { f: E(29), cam: C(-100, -230, ZK + 724, { fov: 34 }) },
      { f: F(30), cam: C(350, -240, ZK + 620, { yaw: 6 }) }, { f: E(30), cam: C(350, -240, ZK + 560, { yaw: 6 }) },
      { f: F(31), cam: C(440, -240, ZK + 520, { yaw: 6 }) }, { f: E(31), cam: C(440, -240, ZK + 470, { yaw: 6 }) },
      { f: F(32), cam: C(0, -220, ZK + 781, { fov: 36 }) }, { f: E(32), cam: C(0, -220, ZK + 760, { fov: 36 }) },
      { f: F(33), cam: C(-250, -200, ZK + 420) }, { f: E(33), cam: C(-250, -200, ZK + 370) },
      { f: F(34), cam: C(-250, -200, ZK + 340, { fov: 28 }) }, { f: E(34), cam: C(-250, -200, ZK + 300, { fov: 28 }) }],
    actors: (f) => {
      const L = [ya(-230, { expr: f >= F(33) ? "sad" : f >= F(29) ? "surprise" : "calm", bob: f >= F(29) && f < F(33) }), kr(110, { expr: f >= F(27) && f < F(29) ? "smile" : "calm" })];
      if (f >= F(29)) L.push(gp("g1", 560, { expr: "happy" }), gp("g2", 760, { expr: "surprise" }), gp("g3", -700, { expr: f >= F(31) ? "talk" : "happy" }));
      return L;
    },
    cards: (f) => <Card x={110} z={ZK + 4} s={0.8} svg={ropeSVG(-340 / 0.8 + 90, ropesAt(f), false)} box={[-520, -160, 80, 0]} /> });
  // G. L35-L37: he sees her tired, lets himself be tied; the rope closes
  S.push({ id: "G-tied", from: F(35), to: F(38), time: "golden", trans: "dissolve",
    keys: [{ f: F(35), cam: C(80, -190, ZK + 420) }, { f: E(35), cam: C(80, -190, ZK + 370) },
      { f: F(36), cam: C(0, -210, ZK + 480) }, { f: E(36), cam: C(0, -210, ZK + 430) },
      { f: F(37), cam: C(-20, -140, ZK + 330, { fov: 28 }) }, { f: E(37), cam: C(-20, -150, ZK + 300, { fov: 28 }) }],
    actors: (f) => [ya(-220, { expr: f < F(37) ? "sad" : "happy" }), kr(110, { expr: f >= F(35) && f < F(36) ? "calm" : "smile" })],
    cards: (f) => <Card x={110} z={ZK + 4} s={0.8} svg={ropeSVG(-340 / 0.8 + 90, 5, f >= F(37, 0.35))} box={[-520, -160, 80, 0]} /> });
  // H. L38-L42: the meaning: bound to the mortar by love, divine glow (no gods drawn: the text says Brahma and Shiva never got this)
  S.push({ id: "H-meaning", from: F(38), to: F(43), time: "divine", trans: "flash",
    keys: [{ f: F(38), cam: C(0, -230, ZK + 700) }, { f: E(38), cam: C(0, -230, ZK + 640) },
      { f: F(39), cam: C(0, -240, ZK + 712) }, { f: E(39), cam: C(0, -240, ZK + 700) },
      { f: F(40), cam: C(0, -300, ZK + 756, { fov: 34 }) }, { f: E(40), cam: C(0, -320, ZK + 781, { fov: 36 }) },
      { f: F(41), cam: C(-40, -140, ZK + 340, { fov: 28 }) }, { f: E(41), cam: C(-40, -140, ZK + 300, { fov: 28 }) },
      { f: F(42), cam: C(0, -280, ZK + 740, { fov: 34 }) }, { f: E(42), cam: C(0, -300, ZK + 760, { fov: 34 }) }],
    actors: (f) => [ya(-220, { expr: "happy", prop: f >= F(42) ? "pray" : undefined }), kr(60, { expr: f >= F(41) ? "happy" : "smile" })],
    cards: (f) => <>
      <Card x={160} z={ZK - 20} svg={ukhalSVG} box={[-70, -120, 70, 2]} />
      <Card x={60} z={ZK + 4} s={0.8} svg={ropeSVG(100 / 0.8, 5, true)} box={[-100, -160, 200, 0]} />
      <Card x={60} z={ZK - 6} svg={glowSVG(clamp01((f - F(38)) / 40))} box={[-260, -500, 260, 100]} opacity={0.8} noFog />
    </> });
  // I. L43-L45: today too, wave, subscribe, teaser
  S.push({ id: "I-outro", from: F(43), to: TOTAL, time: "golden", trans: "dissolve",
    keys: [{ f: F(43), cam: C(0, -240, ZK + 720) }, { f: E(43), cam: C(0, -240, ZK + 704) },
      { f: F(44), cam: C(120, -230, ZK + 520) }, { f: E(44), cam: C(120, -230, ZK + 470) },
      { f: F(45), cam: C(-40, -210, ZK + 560) }, { f: TOTAL, cam: C(-40, -210, ZK + 480) }],
    actors: (f) => [ya(-230, { expr: "smile" }), kr(120, { expr: f >= F(45, 0.55) ? "surprise" : "happy", pose: f >= F(44) && f < F(45) ? { R: { a: 150, b: 15 + 25 * Math.sin(f * 0.35), l1: 30, l2: 28 } } : undefined })] });
  return S;
}

const SEGS = buildSegments().map((s) => {
  const actors = (f: number) => fixActors(s.actors(f), "village", f);
  const r = shotKeys(s.keys, actors, true, s.from, s.to - 1);
  return { ...s, actors, keys: r.keys, cuts: r.cuts };
});
export const GUARDED = SEGS;
const SKY: Record<string, string> = {
  morning: "linear-gradient(180deg, #3f86d6 0%, #8cbcec 42%, #dcecf8 62%, #f4f0dc 75%)",
  golden: "linear-gradient(180deg, #6a4f8c 0%, #c98aa0 35%, #ffc98a 60%, #ffe2b0 75%)",
  divine: "linear-gradient(180deg, #8a6fd0 0%, #f0b0c8 35%, #ffe0a0 60%, #fff4d8 76%)",
};
const LIGHT = { morning: LIGHTS.day, golden: LIGHTS.golden, divine: LIGHTS.divine };

function SegView({ seg, f, W, H }: { seg: (typeof SEGS)[number]; f: number; W: number; H: number }) {
  const cam = camPath(seg.keys, f), actors = seg.actors(f);
  return (
    <AbsoluteFill>
      <Stage cam={cam} haze={{ color: "#d6e8f7", near: 1500, far: 9000 }} bg={SKY[seg.time]} width={W} height={H} light={LIGHT[seg.time]}>
        <CourtyardSet f={f} actors={actors} time={seg.time} cards={seg.cards ? seg.cards(f) : null} />
      </Stage>
    </AbsoluteFill>
  );
}

const TRANS = 12;
export const DamodaraVideo: React.FC = () => {
  const f = useCurrentFrame(), { width: W, height: H } = useVideoConfig();
  const i = SEGS.findIndex((s) => f >= s.from && f < s.to);
  const cur = SEGS[i < 0 ? SEGS.length - 1 : i], next = SEGS[i + 1], prev = SEGS[i - 1];
  const toNext = next ? next.from - f : 1e9, fromPrev = prev ? f - cur.from : 1e9;
  let layers = [{ seg: cur, op: 1 }], gold = 0;
  if (next && toNext <= TRANS / 2 && (next.trans === "dissolve" || next.trans === "flash")) { const t = 0.5 - toNext / TRANS; layers = [{ seg: cur, op: 1 }, { seg: next, op: t }]; if (next.trans === "flash") gold = Math.sin(t * Math.PI); }
  if (prev && fromPrev < TRANS / 2 && (cur.trans === "dissolve" || cur.trans === "flash")) { const t = 0.5 + fromPrev / TRANS; layers = [{ seg: prev, op: 1 }, { seg: cur, op: t }]; if (cur.trans === "flash") gold = Math.sin(t * Math.PI); }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers.map((l, j) => <AbsoluteFill key={l.seg.id + j} style={{ opacity: l.op }}><SegView seg={l.seg} f={f} W={W} H={H} /></AbsoluteFill>)}
      {gold > 0 && <Overlay style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,236,190,1), rgba(255,206,120,0.9) 50%, rgba(255,190,90,0.7))", opacity: gold * 0.85 }}><div /></Overlay>}
      <Overlay style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(20,8,30,0.42) 100%)" }}><div /></Overlay>
      <Audio src={staticFile("mix05.m4a")} />
    </AbsoluteFill>
  );
};
