// VIDEO 05 v2: "Yashoda Ne Krishna Ko Rassi Se Kaise Bandha?" (Damodara leela). Built on the Video 04 (Govinda) engine.
// v2 = beat-based: every script line is cut into 2-5 shots (<= ~3 s) in 3 places (aangan, rasoi, puja-kaksh) following the
// "visual:" notes of SCRIPT.md. Timed to src/govinda05/lines.json (replace with Whisper lines).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, camPath, clamp01, lerp, smoother, rnd, LIGHTS, Stage, Overlay, Card, Ground, House, Tree3, Cloud3, FarHills, Hill, Disc, Pillar3 } from "../govinda/stage";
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
const churnSVG = (f: number) => { const sw = 10 * Math.sin(f * 0.5); return matkiSVG(0) + `<path d="M 0 -86 L ${sw} -250" stroke="#7a4b2a" stroke-width="9" stroke-linecap="round"/><path d="M ${sw - 22} -250 L ${sw + 22} -250" stroke="#7a4b2a" stroke-width="9" stroke-linecap="round"/>`; };
const ukhalSVG = `<path d="M -62 0 L -48 -110 L 48 -110 L 62 0 Z" fill="#b9b2a4" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="-110" rx="48" ry="12" fill="#8f897c" stroke="${INK}" stroke-width="4"/>`;
const stoveSVG = (f: number, boil: number) => `<path d="M -70 0 L -60 -50 L 60 -50 L 70 0 Z" fill="#9a6a44" stroke="${INK}" stroke-width="5"/><path d="M -22 -50 Q -30 -86 0 -112 Q 30 -86 22 -50 Z" fill="#ff9a2e" opacity="${0.8 + 0.2 * Math.sin(f)}"/><path d="M -52 -54 Q -56 -110 -30 -118 L 30 -118 Q 56 -110 52 -54 Z" fill="#d9a441" stroke="${INK}" stroke-width="5"/>` +
  `<path d="M -30 -118 Q ${-40 + 6 * Math.sin(f * 0.4)} -150 -20 -166 M 20 -118 Q ${34 + 6 * Math.sin(f * 0.5)} -150 14 -170" stroke="#fff" stroke-width="7" fill="none" opacity="0.8" stroke-linecap="round"/>` +
  (boil > 0 ? `${[[-40, 0, 22], [-14, -10, 26], [16, -6, 26], [42, 0, 21]].map(([x, dy, r]) => `<circle cx="${x}" cy="${-124 - dy - 30 * boil}" r="${r + 6 * boil}" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>`).join("")}<path d="M -56 -112 Q -68 -84 -58 -70 M 56 -112 Q 70 -84 60 -70" stroke="#fffaf0" stroke-width="12" fill="none" stroke-linecap="round"/>` : "");
const stickSVG = `<path d="M 0 0 L 16 -270" stroke="#7a4b2a" stroke-width="9" stroke-linecap="round"/><path d="M 0 0 L 16 -270" stroke="#a8764a" stroke-width="3" stroke-linecap="round"/>`;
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
// --- new props (v2)
const wallSVG = (a: string, b: string, w = 2800, h = 950) => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${a}" stroke="${INK}" stroke-width="6"/><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h * 0.3}" fill="${b}" opacity="0.55"/>` +
  Array.from({ length: 30 }, (_, i) => `<path d="M ${-w / 2 + i * 96 + (i % 3) * 17} ${-h * 0.85 + ((i * 53) % 700)} q 34 -12 74 0" stroke="${INK}" stroke-width="4" fill="none" opacity="0.18"/>`).join("");
const shelfSVG = () => [0, 1, 2].map((r) => { const y = -(r * 150 + 280); return `<rect x="-370" y="${y}" width="740" height="16" fill="#7a4b2a" stroke="${INK}" stroke-width="4"/>` + [-290, -150, 0, 150, 290].map((x, i) => `<g transform="translate(${x} ${y}) scale(${0.62 + 0.08 * ((i + r) % 2)})">${matkiSVG(0)}</g>`).join(""); }).join("");
const chhinkaSVG = (f: number) => `<path d="M -22 -780 L -46 -330 M 22 -780 L 46 -330 M 0 -780 L 0 -330" stroke="#7a5a28" stroke-width="7" fill="none"/><path d="M -60 -420 L 60 -420 M -54 -370 L 54 -370" stroke="#c9a35a" stroke-width="5" fill="none"/><g transform="translate(0 ${-250 + Math.sin(f * 0.08) * 3})">${matkiSVG(0)}</g><ellipse cx="0" cy="-338" rx="30" ry="10" fill="#fff1b8" stroke="${INK}" stroke-width="3"/>`;
const diyaSVG = (f: number, i: number) => `<ellipse cx="0" cy="-14" rx="26" ry="14" fill="#c8693a" stroke="${INK}" stroke-width="4"/><path d="M -10 -26 Q ${-12 + 3 * Math.sin(f * 0.4 + i)} -62 ${4 + 5 * Math.sin(f * 0.3 + i)} -84 Q 16 -56 10 -26 Z" fill="#ffb02e" stroke="#e86a1a" stroke-width="2"/><path d="M -4 -28 Q -2 -48 2 -58 Q 6 -46 4 -28 Z" fill="#fff4c4"/>`;
const pedestalSVG = `<path d="M -170 0 L -150 -70 L 150 -70 L 170 0 Z" fill="#e0a02e" stroke="${INK}" stroke-width="6"/><rect x="-160" y="-96" width="320" height="30" fill="#f2c24a" stroke="${INK}" stroke-width="5"/><path d="M -120 -66 L 120 -66" stroke="#9a6a14" stroke-width="4"/>`;
const garlandSVG = `<path d="M -560 -560 Q 0 -330 560 -560" stroke="#e8553a" stroke-width="20" fill="none" stroke-dasharray="3 18" stroke-linecap="round"/><path d="M -560 -560 Q 0 -330 560 -560" stroke="#f2a516" stroke-width="12" fill="none" stroke-dasharray="3 22" stroke-linecap="round"/>`;
const tulsiSVG = `<path d="M -60 0 L -46 -90 L 46 -90 L 60 0 Z" fill="#d8c4a0" stroke="${INK}" stroke-width="5"/><circle cx="-24" cy="-130" r="34" fill="#4c9a4a" stroke="${INK}" stroke-width="4"/><circle cx="20" cy="-146" r="38" fill="#5aae54" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-110" r="30" fill="#3f8a40"/>`;
const curdSVG = (p: number) => `<ellipse cx="0" cy="-4" rx="${20 + 150 * p}" ry="${6 + 26 * p}" fill="#fffaf0" stroke="${INK}" stroke-width="3" opacity="0.95"/>`;
const stoneSVG = `<path d="M -16 0 Q -22 -20 -6 -26 Q 14 -30 20 -10 Q 22 0 -16 0 Z" fill="#9a9aa4" stroke="${INK}" stroke-width="3"/>`;
const gapSVG = `<path d="M -190 -50 Q -100 -20 -14 -52" stroke="#7a5a28" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M -190 -50 Q -100 -20 -14 -52" stroke="#c9a35a" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="10 6"/><path d="M 14 -52 Q 100 -84 190 -50" stroke="#7a5a28" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M 14 -52 Q 100 -84 190 -50" stroke="#c9a35a" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="10 6"/><path d="M -14 -92 L -14 -80 M 14 -92 L 14 -80 M -14 -86 L 14 -86" stroke="#fff" stroke-width="4" fill="none"/>`;
const postSVG = `<rect x="-38" y="-420" width="76" height="400" fill="#8a5a34" stroke="${INK}" stroke-width="5"/><path d="M -20 -410 L -20 -30 M 8 -410 L 8 -30 M 26 -400 L 26 -60" stroke="#6e4426" stroke-width="4" fill="none"/><rect x="-54" y="-446" width="108" height="30" fill="#6e4426" stroke="${INK}" stroke-width="5"/><path d="M -58 0 L -46 -28 L 46 -28 L 58 0 Z" fill="#b9b2a4" stroke="${INK}" stroke-width="5"/>`;
const petalSVG = (i: number) => `<ellipse cx="0" cy="0" rx="9" ry="5" fill="${["#ff8fb0", "#ffd24a", "#fff", "#ff6a8a"][i % 4]}" stroke="${INK}" stroke-width="2" transform="rotate(${i * 40})"/>`;
const footSVG = `<ellipse cx="0" cy="-3" rx="9" ry="5" fill="#fffaf0"/><ellipse cx="22" cy="-3" rx="9" ry="5" fill="#fffaf0"/>`;
const coilSVG = (n: number) => Array.from({ length: n }, (_, i) => `<ellipse cx="${(i % 2) * 20 - 10}" cy="${-8 - i * 12}" rx="${54 - i * 3}" ry="14" fill="none" stroke="#c9a35a" stroke-width="9"/><ellipse cx="${(i % 2) * 20 - 10}" cy="${-8 - i * 12}" rx="${54 - i * 3}" ry="14" fill="none" stroke="#7a5a28" stroke-width="3" stroke-dasharray="8 6"/>`).join("");
const starsSVG = (f: number) => `<ellipse cx="0" cy="-170" rx="84" ry="160" fill="#101a4a" opacity="0.92"/>` + Array.from({ length: 34 }, (_, i) => `<circle cx="${(rnd(i + 3) - 0.5) * 150}" cy="${-170 + (rnd(i + 40) - 0.5) * 290}" r="${1.5 + 2.5 * rnd(i + 9)}" fill="#fff6c8" opacity="${0.5 + 0.5 * Math.sin(f * 0.2 + i)}"/>`).join("");
const raysSVG = (op: number) => Array.from({ length: 9 }, (_, i) => `<path d="M 0 -700 L ${-420 + i * 105} 0 L ${-380 + i * 105} 0 Z" fill="#fff2b0" opacity="${op * 0.22}"/>`).join("");
const cloudBlobSVG = `<ellipse cx="0" cy="-30" rx="150" ry="46" fill="#fff" opacity="0.95"/><ellipse cx="-80" cy="-50" rx="70" ry="40" fill="#fff"/><ellipse cx="70" cy="-56" rx="80" ry="44" fill="#fff"/>`;

// ------------------------------------------------------------ places: yard (aangan), rasoi (kitchen corner), puja (prayer room)
type Loc = "yard" | "rasoi" | "puja";
type Tod = "morning" | "golden" | "divine";
const OX: Record<Loc, number> = { yard: 0, rasoi: 2600, puja: 5200 };
const ZK = -900;                                  // action plane
const HOUSES: [number, number, number, number, number, string][] = [
  [-1000, -700, 360, 250, -6, "#ecd7ae"], [1000, -1000, 340, 240, 8, "#f2dfba"], [-760, -1500, 380, 260, -4, "#e6cfa2"],
  [760, -1700, 330, 250, 6, "#f0dcb4"], [-620, -2700, 380, 260, 0, "#e8d0a4"], [640, -2750, 360, 250, 4, "#efd9b0"],
];

function CourtyardSet({ f, actors, time, cards, loc }: { f: number; actors: Actor[]; time: Tod; cards: React.ReactNode; loc: Loc }) {
  const warm = time === "golden" || time === "divine", ox = OX[loc];
  return (
    <>
      <Card x={-900 + ox} y={-1500} z={-7000} svg={`<circle cx="0" cy="0" r="160" fill="${warm ? "#ffcf7a" : "#fff4c2"}"/><circle cx="0" cy="0" r="320" fill="url(#halo)"/>`} box={[-340, -340, 340, 340]} s={2} noFog />
      {Array.from({ length: 6 }, (_, i) => <Cloud3 key={`c${i}`} x={ox - 3000 + i * 1300 + f * 0.15} y={-2000 - rnd(i * 4) * 600} z={-6000} w={1800} seed={60 + i} tone={warm ? "gold" : "day"} />)}
      <FarHills x={ox} z={-5600} w={14000} h={1100} col={warm ? "#b49aa8" : "#8fb2c9"} seed={8} count={8} />
      <Hill x={1400 + ox} z={-4300} rx={1250} rz={800} h={900} seed={9} tone="green" trees={12} rocks={4} />
      <Ground x0={-6000} x1={6600} z0={3000} z1={-4000} svg={paint.groundDay} vw={400} vh={400} />
      {loc === "yard" && HOUSES.map(([x, z, w, h, rot, col], i) => (
        <House key={`h${i}`} x={x} z={z} w={w} d={260} h={h} rh={150} rotY={rot} col={col}
          front={paint.wallTex(w, h, col, 1, i % 2 === 0, i + 1)} back={paint.wallTex(w, h, col, 1, false, i + 2)} side={paint.wallTex(260, h, col, 1, false, i + 3)}
          roofFront={paint.thatchTex(w + 24, 228, 1)} />
      ))}
      {loc === "yard" && [[-950, -500], [950, -800], [-1000, -1300], [1000, -1700], [-1100, -2400], [1100, -2400]].map(([x, z], i) => <Tree3 key={`t${i}`} x={x} z={z} s={1.4} seed={i + 3} />)}
      {loc === "yard" && <Card x={680} z={ZK - 80} svg={tulsiSVG} box={[-70, -190, 70, 2]} />}
      {loc === "rasoi" && <>
        <Card x={ox} z={ZK - 300} svg={wallSVG("#d9b98a", "#f0dcb4")} box={[-1400, -950, 1400, 0]} noFog />
        <Card x={ox - 300} z={ZK - 290} svg={shelfSVG()} box={[-380, -760, 380, 0]} noFog />
        <Card x={ox + 520} z={ZK - 290} svg={shelfSVG()} box={[-380, -760, 380, 0]} noFog />
        <Disc x={ox} z={ZK - 40} rx={1000} rz={440} color="#c9a07a" ink={false} op={0.85} />
      </>}
      {loc === "puja" && <>
        <Card x={ox} z={ZK - 300} svg={wallSVG("#6a2438", "#a8485c")} box={[-1400, -950, 1400, 0]} noFog />
        <Card x={ox} z={ZK - 290} svg={garlandSVG} box={[-600, -600, 600, 0]} noFog />
        <Card x={ox} z={ZK - 260} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={1.6} noFog />
        <Card x={ox} z={ZK - 40} svg={pedestalSVG} box={[-180, -100, 180, 0]} />
        <Disc x={ox} z={ZK + 300} rx={1800} rz={1000} color="#8a2c3c" ink={false} op={1} />
        {[-330, -190, 190, 330].map((x, i) => <Card key={`d${i}`} x={ox + x} z={ZK + 60} svg={diyaSVG(f, i)} box={[-30, -100, 30, 2]} noFog />)}
      </>}
      {cards}
      <Actors list={actors} f={f} />
    </>
  );
}

// ------------------------------------------------------------ the beat system
type R = { from: number; to: number };
type XF = (x: number) => number;
type BDef = {
  loc: Loc; lens: Lens; fx?: number; cy?: number; dx?: number; dz?: number; tod?: Tod; tr?: "dissolve" | "flash" | "cut";
  a: (f: number, p: number, r: R) => Actor[]; c?: (f: number, p: number, X: XF, r: R) => React.ReactNode;
};
type Lens = "wide" | "full" | "mid" | "close" | "xclose" | "low" | "high" | "ots" | "sky";
type Seg = { id: string; from: number; to: number; time: Tod; loc: Loc; keys: { f: number; cam: Cam }[];
  actors: (f: number) => Actor[]; cards?: (f: number) => React.ReactNode; trans?: "dissolve" | "flash" | "cut" };
const C = (x: number, y: number, z: number, o: Partial<Cam> = {}): Cam => ({ x, y, z, fov: 30, ...o });
const LENS = (l: Lens, x: number): Cam => {
  switch (l) {
    case "wide": return C(x, -310, ZK + 880, { fov: 34 });
    case "full": return C(x, -250, ZK + 600);
    case "mid": return C(x, -230, ZK + 440);
    case "close": return C(x, -200, ZK + 330, { fov: 28 });
    case "xclose": return C(x, -100, ZK + 250, { fov: 26 });
    case "low": return C(x, -80, ZK + 520, { fov: 32 });
    case "high": return C(x, -480, ZK + 780, { fov: 34, pitch: -6 });
    case "ots": return C(x + 130, -230, ZK + 420, { yaw: 7 });
    case "sky": return C(x, -900, ZK + 1400, { fov: 40, pitch: -12 });
  }
};
const kr = (x: number, o: Partial<Actor> = {}): Actor => ({ id: "krishna", kind: "krishna", x, z: ZK, s: 0.8, ...o });   // toddler: 0.8 scale
const ya = (x: number, o: Partial<Actor> = {}): Actor => ({ id: "yashoda", kind: "yashoda", x, z: ZK, ...o });
const gp = (id: string, x: number, o: Partial<Actor> = {}): Actor => ({ id, kind: id, x, z: ZK - 60, ...o });
const SEAT = 120;                                  // Yashoda "sits": her legs sink under the ground, the pot hides the cut
const walk = (x1: number, r: R, z1 = ZK) => ({ x1, z1, f0: r.from, f1: r.to });
const b = (loc: Loc, lens: Lens, fx: number, a: BDef["a"], c?: BDef["c"], o: Partial<BDef> = {}): BDef => ({ loc, lens, fx, a, c, ...o });

// recurring cards
const churnCard = (X: XF, x: number, f: number) => <Card x={X(x)} z={ZK + 8} svg={churnSVG(f)} box={[-80, -270, 80, 4]} />;
const tiedCards = (X: XF, n = 4, closed = false) => <>
  <Card x={X(160)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} />
  <Card x={X(120)} z={ZK + 4} s={0.8} svg={ropeSVG(-320, n, closed)} box={[-420, -160, 80, 0]} /></>;
const ropeCard = (X: XF, kx: number, yx: number, n: number, closed = false) => <Card x={X(kx)} z={ZK + 4} s={0.8} svg={ropeSVG((yx - kx) / 0.8, n, closed)} box={[-Math.abs(yx - kx) / 0.8 - 80, -170, 80, 0]} />;
const petals = (f: number, x: number, X: XF, n = 7) => Array.from({ length: n }, (_, i) => { const t = (f * 0.018 + i * 0.143) % 1; return <Card key={`p${i}`} x={X(x + (i - 3) * 16 + Math.sin(f * 0.1 + i) * 10)} y={-420 + 420 * t} z={ZK + 6} svg={petalSVG(i)} box={[-12, -12, 12, 12]} />; });
const monkeys = (f: number, X: XF, xs: number[], hop = 1) => xs.map((x, i) => <Card key={`m${i}`} x={X(x)} z={ZK - 30 + i * 18} svg={monkeySVG(f * hop, i)} box={[-40, -130, 80, 2]} s={0.9} />);
const kajal = (X: XF, x: number, y = 0) => <Card x={X(x)} y={y} z={ZK + 3} s={0.8} svg={`<path d="M -22 -272 Q -26 -250 -20 -232 M 22 -272 Q 26 -250 20 -232" stroke="#1d1424" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>`} box={[-40, -290, 40, -220]} />;
const butterFace = (X: XF, x: number, y = 0) => <Card x={X(x)} y={y} z={ZK + 3} s={0.8} svg={`<ellipse cx="-34" cy="-262" rx="11" ry="7" fill="#fff1b8"/><ellipse cx="34" cy="-262" rx="11" ry="7" fill="#fff1b8"/><ellipse cx="6" cy="-236" rx="8" ry="5" fill="#fff1b8"/>`} box={[-50, -290, 50, -220]} />;

// each script line -> its shots (equal time slices)
const BEATS: Record<number, BDef[]> = {
  // ---- HOOK L01-L05
  1: [
    b("yard", "low", 140, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
    b("yard", "full", -60, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
    b("yard", "close", -300, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
  ],
  2: [
    b("yard", "xclose", -100, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "calm" })], (f, p, X) => <><Card x={X(-100)} z={ZK + 12} svg={gapSVG} box={[-200, -110, 200, 0]} />{tiedCards(X)}</>, { tod: "golden" }),
    b("yard", "close", 120, () => [kr(120, { expr: "happy" }), ya(-300, { expr: "calm" })], (f, p, X) => tiedCards(X)),
  ],
  3: [
    b("yard", "xclose", -60, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(-60)} z={ZK + 14} svg={glowSVG(clamp01(p * 2))} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tr: "flash" }),
    b("yard", "mid", 120, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(120)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>),
    b("yard", "wide", 0, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(120)} z={ZK - 6} svg={glowSVG(1)} box={[-260, -500, 260, 100]} noFog /></>),
  ],
  4: [
    b("yard", "high", 0, () => [ya(-120, { y: SEAT, expr: "smile" })], (f, p, X) => churnCard(X, -120, f), { tod: "morning", tr: "dissolve" }),
    b("yard", "xclose", -320, () => [], (f, p, X) => <Card x={X(-320)} z={ZK + 4} svg={matkiSVG(0)} box={[-100, -100, 100, 4]} />, { tod: "morning" }),
  ],
  5: [
    b("puja", "wide", 0, () => [{ id: "murti", kind: "balKrishna", x: 0, z: ZK - 20, y: -96, s: 0.55, expr: "calm", noShadow: true }], undefined, { tod: "golden", tr: "dissolve" }),
    b("puja", "low", -260, () => [{ id: "murti", kind: "balKrishna", x: 0, z: ZK - 20, y: -96, s: 0.55, expr: "calm", noShadow: true }], undefined, { tod: "golden" }),
    b("puja", "mid", 0, () => [{ id: "murti", kind: "balKrishna", x: 0, z: ZK - 20, y: -96, s: 0.55, expr: "smile", noShadow: true }], undefined, { tod: "golden" }),
    b("puja", "close", 0, () => [{ id: "murti", kind: "balKrishna", x: 0, z: ZK - 20, y: -96, s: 0.55, expr: "smile", noShadow: true }], undefined, { tod: "golden" }),
  ],
  // ---- R1 L06-L16: the butter pot
  6: [
    b("yard", "high", 0, () => [ya(-120, { y: SEAT, expr: "smile" })], (f, p, X) => churnCard(X, -120, f), { tod: "morning", tr: "dissolve" }),
    b("yard", "full", -120, () => [ya(-120, { y: SEAT, expr: "smile" })], (f, p, X) => churnCard(X, -120, f)),
  ],
  7: [
    b("yard", "close", -120, () => [ya(-120, { y: SEAT, expr: "happy", tilt: 3 * Math.sin(0) })], (f, p, X) => churnCard(X, -120, f)),
    b("yard", "low", -100, () => [ya(-120, { y: SEAT, expr: "smile" })], (f, p, X) => churnCard(X, -120, f)),
  ],
  8: [
    b("rasoi", "mid", -300, () => [], undefined, { cy: -420 }),
    b("rasoi", "mid", 420, () => [], (f, p, X) => <Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />, { cy: -430 }),
    b("rasoi", "wide", 60, () => [], (f, p, X) => <Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />),
    b("yard", "full", 150, (f) => [ya(-120, { y: SEAT, expr: "smile" }), kr(560, { expr: "smile", flip: true })], (f, p, X) => churnCard(X, -120, f)),
  ],
  9: [
    b("yard", "wide", 120, (f, p, r) => [ya(-120, { y: SEAT, expr: "smile" }), kr(700, { expr: "happy", walk: walk(40, r) })], (f, p, X) => churnCard(X, -120, f)),
    b("yard", "mid", -40, () => [ya(-120, { y: SEAT, expr: "surprise" }), kr(10, { expr: "smile" })], (f, p, X) => <Card x={X(-120)} z={ZK + 8} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />),
  ],
  10: [
    b("yard", "ots", -130, () => [ya(-130, { prop: "baby", expr: "happy" })], (f, p, X) => <Card x={X(-300)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />),
    b("yard", "close", -130, () => [ya(-130, { prop: "baby", expr: "happy" })]),
  ],
  11: [
    b("yard", "close", -120, () => [ya(-130, { prop: "baby", expr: "happy", tilt: 2 })]),
    b("yard", "ots", -130, () => [ya(-130, { prop: "baby", expr: "smile" })]),
    b("yard", "full", -130, () => [ya(-130, { prop: "baby", expr: "happy" })], (f, p, X) => <Card x={X(-300)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />),
  ],
  12: [
    b("rasoi", "mid", -480, (f) => [], (f, p, X, r) => <Card x={X(-480)} z={ZK} svg={stoveSVG(f, clamp01(p * 1.6))} box={[-100, -240, 100, 2]} />, { cy: -120 }),
    b("yard", "mid", -150, (f, p, r) => [ya(-120, { expr: "surprise", walk: walk(-900, r) }), kr(-30, { expr: "sad" })], (f, p, X) => <Card x={X(-300)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />),
  ],
  13: [
    b("yard", "low", -240, () => [kr(-200, { expr: "pout" })], (f, p, X) => <><Card x={X(-320)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} /><Card x={X(-160)} z={ZK + 6} svg={stoneSVG} box={[-30, -40, 30, 2]} /></>),
    b("yard", "close", -300, () => [kr(-200, { expr: "angry" })], (f, p, X) => <Card x={X(-320)} z={ZK + 4} svg={matkiSVG(p > 0.5 ? 1 : 0)} box={[-100, -100, 100, 4]} />),
    b("yard", "wide", -250, () => [kr(-200, { expr: "smile" })], (f, p, X) => <><Card x={X(-320)} z={ZK + 4} svg={matkiSVG(1)} box={[-100, -100, 100, 4]} /><Card x={X(-320)} z={ZK + 2} svg={curdSVG(clamp01(p * 1.5 + 0.3))} box={[-200, -40, 200, 4]} /></>),
  ],
  14: [
    b("rasoi", "mid", 400, (f) => [kr(400, { y: -112, expr: "smile", pose: { R: { a: 160, b: 10, l1: 30, l2: 28 } } })], (f, p, X) => <><Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} /><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{monkeys(f, X, [250, 560, 640])}</>),
    b("rasoi", "low", 450, (f) => [kr(400, { y: -112, expr: "happy" })], (f, p, X) => <><Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} /><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{monkeys(f, X, [250, 560, 640], 2)}</>),
  ],
  15: [
    b("rasoi", "close", 400, () => [kr(400, { y: -112, expr: "happy" })], (f, p, X) => <><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{butterFace(X, 400, -112)}</>),
    b("rasoi", "mid", 520, () => [kr(400, { y: -112, expr: "happy" })], (f, p, X) => <><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{monkeys(f, X, [250, 560, 640, 720], 2.5)}</>),
    b("rasoi", "full", 300, () => [kr(400, { y: -112, expr: "smile" }), { id: "cow1", kind: "cow", x: 900, z: ZK - 60, flip: true }], (f, p, X) => <><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{monkeys(f, X, [250, 560, 640], 2)}</>),
    b("rasoi", "xclose", 400, () => [kr(400, { y: -112, expr: "happy" })], (f, p, X) => <><Card x={X(400)} z={ZK - 10} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{butterFace(X, 400, -112)}</>),
  ],
  16: [
    b("rasoi", "low", -100, (f, p, r) => [ya(-300, { expr: "angry" })], (f, p, X) => <><Card x={X(-180)} z={ZK + 6} svg={matkiSVG(1)} box={[-100, -100, 100, 4]} />{[0, 1, 2, 3].map((i) => <Card key={`f${i}`} x={X(-60 + i * 110)} z={ZK + 6 + (i % 2) * 8} svg={footSVG} box={[-20, -14, 40, 2]} />)}</>),
    b("rasoi", "mid", -300, (f, p) => [ya(-300, { expr: p < 0.5 ? "surprise" : "angry", pose: { L: { a: 150, b: 30, l1: 30, l2: 28 } } })], (f, p, X) => <Card x={X(-180)} z={ZK + 6} svg={matkiSVG(1)} box={[-100, -100, 100, 4]} />),
  ],
  // ---- R2 L17-L25: the chase
  17: [
    b("yard", "low", -100, (f, p, r) => [kr(200, { expr: "smile", walk: walk(-300, r), flip: true }), ya(-100, { expr: "angry", walk: walk(-200, r) })], (f, p, X) => <><Card x={X(160)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} /><Card x={X(-40)} z={ZK + 4} svg={stickSVG} box={[-20, -280, 30, 2]} /></>),
    b("yard", "wide", -150, (f, p, r) => [kr(-400, { expr: "happy", walk: walk(-900, r) }), ya(-650, { expr: "angry", walk: walk(-1000, r) })]),
  ],
  18: [
    b("yard", "wide", -300, (f, p, r) => [kr(300, { expr: "happy", walk: walk(-700, r) }), ya(60, { expr: "angry", walk: walk(-500, r) })]),
    b("yard", "full", 300, (f, p, r) => [kr(-200, { expr: "happy", walk: walk(900, r) }), ya(-480, { expr: "angry", walk: walk(520, r) }), gp("g1", 560, { expr: "happy" }), gp("g2", 760, { expr: "happy" })]),
    b("yard", "low", -100, (f, p, r) => [ya(500, { expr: "angry", walk: walk(-300, r) })]),
  ],
  19: [
    b("yard", "mid", 0, (f) => [kr(Math.sin(f * 0.09) * 150, { expr: "smile", flip: Math.cos(f * 0.09) < 0 }), ya(-260, { expr: "angry" })], (f, p, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />),
    b("yard", "full", 0, (f) => [kr(Math.sin(f * 0.09 + 2) * 150, { expr: "happy" }), ya(-200 + Math.sin(f * 0.05) * 60, { expr: "surprise" })], (f, p, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />),
    b("yard", "low", 0, (f) => [kr(Math.sin(f * 0.09 + 4) * 150, { expr: "smile" }), ya(-220, { expr: "angry" })], (f, p, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />),
  ],
  20: [
    b("yard", "low", -140, () => [ya(-140, { expr: "sad" })], (f, p, X) => <>{petals(f, -140, X, 8)}</>),
    b("yard", "mid", -140, (f) => [ya(-140, { expr: "sad", tilt: 2 * Math.sin(f * 0.3) })], (f, p, X) => <>{petals(f, -140, X, 8)}</>),
  ],
  21: [
    b("yard", "wide", 0, (f, p, r) => [kr(800, { expr: "happy", walk: walk(-800, r) }), ya(1100, { expr: "sad", walk: walk(-500, r) })], undefined, { tod: "golden", tr: "dissolve" }),
    b("yard", "high", -100, (f, p, r) => [kr(-300, { expr: "happy", walk: walk(300, r) }), ya(-700, { expr: "sad", walk: walk(-100, r) })], undefined, { tod: "golden" }),
    b("yard", "full", 0, (f, p, r) => [ya(-200, { expr: "sad" }), kr(150, { expr: "smile" })], undefined, { tod: "golden" }),
  ],
  22: [
    b("yard", "full", -20, () => [ya(-90, { expr: "happy" }), kr(60, { expr: "sad" })], undefined, { tod: "morning", tr: "dissolve" }),
    b("yard", "close", 60, () => [ya(-90, { expr: "sad" }), kr(60, { expr: "sad" })], (f, p, X) => kajal(X, 60)),
  ],
  23: [
    b("yard", "low", -40, (f) => [ya(-90, { expr: "sad" }), kr(60, { expr: "sad" })], (f, p, X) => <Card x={X(-40 + 190 * p)} y={-80 * Math.sin(p * 3)} z={ZK + 8} svg={stickSVG} box={[-20, -280, 30, 2]} rotY={0} />),
    b("yard", "mid", -10, () => [ya(-90, { y: 60, expr: "sad" }), kr(60, { expr: "sad" })], (f, p, X) => kajal(X, 60)),
  ],
  24: [
    b("yard", "close", -90, (f, p) => [ya(-90, { y: 60, expr: p < 0.4 ? "angry" : "sad" }), kr(60, { expr: "sad" })]),
    b("yard", "close", 60, () => [ya(-90, { y: 60, expr: "sad" }), kr(60, { expr: "sad" })], (f, p, X) => kajal(X, 60)),
    b("yard", "full", -20, () => [ya(-90, { y: 60, expr: "sad" }), kr(60, { expr: "calm" })]),
  ],
  25: [
    b("yard", "mid", -100, (f, p) => [ya(-160, { expr: "calm", flip: p < 0.5 }), kr(120, { expr: "sad" })], (f, p, X) => <Card x={X(260)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} />),
    b("rasoi", "close", -300, () => [], (f, p, X) => <Card x={X(-300)} y={-120} z={ZK - 250} svg={coilSVG(4)} box={[-70, -80, 70, 4]} />),
  ],
  // ---- R3 L26-L35: the rope that was too short
  26: [
    b("yard", "xclose", 0, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 1)),
    b("yard", "mid", -150, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "smile" })], (f, p, X) => ropeCard(X, 0, -300, 1)),
  ],
  27: [
    b("yard", "xclose", -100, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "smile" })], (f, p, X) => ropeCard(X, 0, -300, 2)),
    b("yard", "mid", -150, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "surprise" })], (f, p, X) => ropeCard(X, 0, -300, 2)),
  ],
  28: [
    b("yard", "close", -300, (f, p) => [kr(0, { expr: "calm" }), ya(-300, { expr: p < 0.5 ? "calm" : "surprise", tilt: 2 * Math.sin(f * 0.1) })], (f, p, X) => ropeCard(X, 0, -300, 2)),
    b("yard", "xclose", -140, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 2)),
    b("yard", "full", -150, () => [kr(0, { expr: "smile" }), ya(-300, { expr: "surprise" })], (f, p, X) => ropeCard(X, 0, -300, 2)),
  ],
  29: [
    b("yard", "wide", -100, (f, p, r) => [kr(0, { expr: "calm" }), ya(-420, { expr: "calm" }), gp("g1", 520, { expr: "smile" })], (f, p, X) => <>{ropeCard(X, 0, -420, 3)}<Card x={X(-500)} z={ZK + 16} svg={coilSVG(2)} box={[-70, -80, 70, 4]} /></>),
    b("yard", "mid", -150, () => [kr(0, { expr: "calm" }), ya(-420, { expr: "calm" }), gp("g1", 520, { expr: "smile" }), gp("g2", 700, { expr: "surprise" })], (f, p, X) => <>{ropeCard(X, 0, -420, 4)}<Card x={X(-500)} z={ZK + 16} svg={coilSVG(4)} box={[-70, -80, 70, 4]} /></>),
    b("yard", "wide", -60, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "calm" }), gp("g1", 400, { expr: "smile" }), gp("g2", 560, { expr: "surprise" }), gp("g3", -560, { expr: "happy" })], (f, p, X) => <>{ropeCard(X, 0, -300, 6)}<Card x={X(-420)} z={ZK + 16} svg={coilSVG(6)} box={[-70, -100, 70, 4]} /></>),
  ],
  30: [
    b("yard", "close", 520, () => [gp("g1", 520, { expr: "happy" }), kr(0, { expr: "calm" })]),
    b("yard", "close", 700, () => [gp("g2", 700, { expr: "surprise" })]),
    b("yard", "mid", 600, () => [gp("g1", 520, { expr: "sad" }), gp("g2", 700, { expr: "sad" }), kr(0, { expr: "calm" })]),
  ],
  31: [
    b("yard", "mid", 600, (f, p, r) => [gp("g1", 520, { expr: "talk", talk: [r.from, r.to] }), gp("g2", 700, { expr: "surprise" }), ya(-300, { expr: "calm" }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
    b("yard", "close", -300, () => [ya(-300, { expr: "calm" }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
    b("yard", "full", 100, () => [gp("g1", 520, { expr: "smile" }), gp("g2", 700, { expr: "pout" }), gp("g3", -700, { expr: "surprise" }), ya(-300, { expr: "calm" }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
    b("yard", "close", -300, (f) => [ya(-300, { expr: "calm", tilt: 2 * Math.sin(f * 0.2) }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
    b("yard", "wide", 0, () => [ya(-300, { expr: "calm" }), kr(0, { expr: "smile" }), gp("g1", 520, { expr: "surprise" }), gp("g3", -700, { expr: "happy" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
  ],
  32: [
    b("yard", "wide", -380, () => [kr(0, { expr: "calm" }), ya(-760, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -760, 6)),
    b("yard", "high", -380, () => [kr(0, { expr: "calm" }), ya(-760, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -760, 6)),
    b("yard", "sky" as Lens, 0, () => [kr(0, { expr: "calm" }), ya(-760, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -760, 6)),
  ],
  33: [
    b("yard", "close", -300, (f) => [ya(-300, { expr: "sad", tilt: 2.5 * Math.sin(f * 0.8) }), kr(0, { expr: "calm" })], (f, p, X) => <><Card x={X(-300)} z={ZK + 5} svg={`<path d="M 52 -372 Q 62 -352 52 -342 Q 42 -352 52 -372 Z" fill="#bfe6ff" stroke="${INK}" stroke-width="2"/>`} box={[30, -390, 80, -330]} />{ropeCard(X, 0, -300, 6)}</>),
    b("yard", "xclose", -200, () => [ya(-300, { expr: "calm" }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
  ],
  34: [
    b("yard", "close", -300, (f, p, r) => [ya(-300, { expr: "calm", talk: [r.from, r.to] }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
    b("yard", "xclose", -300, (f, p, r) => [ya(-300, { expr: "calm", talk: [r.from, r.to] })], undefined),
    b("yard", "mid", -150, () => [ya(-300, { expr: "sad" }), kr(0, { expr: "calm" })], (f, p, X) => ropeCard(X, 0, -300, 6)),
  ],
  35: [
    b("yard", "close", 0, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "sad" })], (f, p, X) => ropeCard(X, 0, -300, 6), { tod: "golden" }),
    b("yard", "close", -300, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "sad" })], (f, p, X) => ropeCard(X, 0, -300, 6), { tod: "golden" }),
  ],
  // ---- E L36-L42: the answer
  36: [
    b("yard", "mid", -100, (f, p, r) => [kr(0, { expr: "calm", walk: walk(-110, r) }), ya(-300, { expr: "sad" })], (f, p, X) => ropeCard(X, -50, -300, 6), { tod: "golden" }),
    b("yard", "xclose", -60, () => [kr(-110, { expr: "calm" }), ya(-300, { expr: "sad" })], (f, p, X) => ropeCard(X, -110, -300, 6, p > 0.7), { tod: "golden" }),
  ],
  37: [
    b("yard", "xclose", -110, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "happy" })], (f, p, X) => <>{ropeCard(X, -110, -300, 6, true)}<Card x={X(-110)} z={ZK - 6} svg={glowSVG(clamp01(p * 1.6))} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "golden", tr: "flash" }),
    b("yard", "mid", -190, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "happy" })], (f, p, X) => <>{ropeCard(X, -110, -300, 6, true)}<Card x={X(-110)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "golden" }),
  ],
  38: [
    b("yard", "close", -110, () => [kr(-110, { expr: "calm", filter: "brightness(0.25)" }), ya(-300, { expr: "calm" })], (f, p, X) => <Card x={X(-110)} z={ZK + 5} s={0.8} svg={starsSVG(f)} box={[-100, -340, 100, 0]} />, { tod: "divine", tr: "dissolve" }),
    b("yard", "wide", -110, () => [kr(-110, { expr: "calm", filter: "brightness(0.25)" }), ya(-300, { expr: "calm" })], (f, p, X) => <Card x={X(-110)} z={ZK + 5} s={0.8} svg={starsSVG(f)} box={[-100, -340, 100, 0]} />, { tod: "divine" }),
    b("yard", "mid", -190, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => ropeCard(X, -110, -300, 6, true), { tod: "divine" }),
  ],
  39: [
    b("yard", "wide", -100, () => [ya(-280, { expr: "happy" }), kr(-80, { expr: "happy" })], (f, p, X) => <><Card x={X(60)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{ropeCard(X, -80, -280, 6, true)}</>, { tod: "morning", tr: "dissolve" }),
    b("yard", "full", -150, () => [ya(-280, { expr: "happy" }), kr(-80, { expr: "happy" })], (f, p, X) => <><Card x={X(60)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} />{ropeCard(X, -80, -280, 6, true)}</>, { tod: "morning" }),
    b("yard", "close", -80, () => [ya(-280, { expr: "happy" }), kr(-80, { expr: "happy" })], (f, p, X) => ropeCard(X, -80, -280, 6, true), { tod: "morning" }),
  ],
  40: [
    b("yard", "high", -150, () => [ya(-150, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine", tr: "dissolve" }),
    b("yard", "wide", -150, (f, p) => [ya(-150, { expr: "happy" }), { id: "brahma", kind: "brahmana", x: -420, z: ZK - 420, y: -480, s: 0.5, tilt: 14 * Math.sin(Math.min(1, p * 1.4) * Math.PI) , filter: "brightness(0.35)", noShadow: true }, { id: "shiva", kind: "garga", x: 80, z: ZK - 420, y: -520, s: 0.5, tilt: 14 * Math.sin(Math.min(1, p * 1.4) * Math.PI), filter: "brightness(0.35)", noShadow: true }], (f, p, X) => <><Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog /><Card x={X(-420)} y={-430} z={ZK - 440} svg={cloudBlobSVG} box={[-160, -120, 160, 0]} noFog /><Card x={X(80)} y={-470} z={ZK - 440} svg={cloudBlobSVG} box={[-160, -120, 160, 0]} noFog /></>, { tod: "divine" }),
    b("yard", "close", -150, () => [ya(-150, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine" }),
    b("yard", "full", -100, () => [ya(-150, { expr: "happy" }), kr(40, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(0.8)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine" }),
  ],
  41: [
    b("yard", "xclose", -110, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "happy" })], (f, p, X) => <>{ropeCard(X, -110, -300, 6, true)}<Card x={X(-110)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "divine" }),
    b("yard", "close", -110, () => [kr(-110, { expr: "happy" })], (f, p, X) => <Card x={X(-110)} z={ZK - 6} svg={glowSVG(1)} box={[-260, -500, 260, 100]} s={0.8} noFog />, { tod: "divine" }),
    b("yard", "mid", -190, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => <>{ropeCard(X, -110, -300, 6, true)}<Card x={X(-110)} z={ZK - 6} svg={glowSVG(0.8)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "divine" }),
  ],
  42: [
    b("yard", "full", -100, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => ropeCard(X, -110, -300, 6, true), { tod: "golden", tr: "dissolve" }),
    b("yard", "sky" as Lens, 0, () => [kr(-110, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => ropeCard(X, -110, -300, 6, true), { tod: "golden" }),
  ],
  // ---- outro L43-L45
  43: [
    b("yard", "wide", 0, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "mid", -230, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "mid", 120, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
  ],
  44: [
    b("yard", "mid", 120, (f) => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy", pose: { R: { a: 150, b: 15 + 25 * Math.sin(f * 0.35), l1: 30, l2: 28 } } })], undefined, { tod: "golden" }),
    b("yard", "close", 120, (f) => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy", pose: { R: { a: 150, b: 15 + 25 * Math.sin(f * 0.35), l1: 30, l2: 28 } } })], undefined, { tod: "golden" }),
    b("yard", "full", -50, () => [ya(-230, { expr: "happy" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
  ],
  45: [
    b("yard", "full", -50, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "close", 120, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "wink" })], undefined, { tod: "golden" }),
    b("yard", "mid", -50, () => [ya(-230, { expr: "happy" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "wide", -50, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "surprise" })], undefined, { tod: "golden" }),
  ],
};

const TOD_OF = (n: number): Tod => (n <= 3 || n === 5 ? "golden" : n === 4 ? "morning" : n <= 20 ? "morning" : n === 21 ? "golden" : n <= 34 ? "morning" : n <= 37 ? "golden" : n <= 41 ? "divine" : "golden");

export function buildSegments(): Seg[] {
  const S: Seg[] = [];
  for (const k of Object.keys(BEATS).map(Number).sort((a, b) => a - b)) {
    const defs = BEATS[k], a0 = k === 1 ? 0 : F(k), a1 = k === 45 ? TOTAL : E(k);
    let tod = TOD_OF(k);
    defs.forEach((d, i) => {
      const from = Math.round(lerp(a0, a1, i / defs.length)), to = i === defs.length - 1 ? a1 : Math.round(lerp(a0, a1, (i + 1) / defs.length));
      if (to - from < 6) return;
      const r: R = { from, to }, ox = OX[d.loc]; tod = d.tod ?? tod;
      const X: XF = (x) => x + ox, c0 = (() => { const c = LENS(d.lens, ox + (d.fx ?? 0)); return d.cy !== undefined ? { ...c, y: d.cy } : c; })();
      const c1: Cam = { ...c0, x: c0.x + (d.dx ?? 0), z: c0.z + (d.dz ?? -70) };
      S.push({ id: `L${k}.${i + 1}`, from, to, time: tod, loc: d.loc, trans: d.tr ?? "cut",
        keys: [{ f: from, cam: c0 }, { f: to - 1, cam: c1 }],
        actors: (f) => d.a(f, clamp01((f - from) / (to - from)), r).map((a) => ({ ...a, x: a.x + ox, walk: a.walk ? { ...a.walk, x1: a.walk.x1 + ox } : undefined })),
        cards: d.c ? (f) => d.c!(f, clamp01((f - from) / (to - from)), X, r) : undefined });
    });
  }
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
        <CourtyardSet f={f} actors={actors} time={seg.time} loc={seg.loc} cards={seg.cards ? seg.cards(f) : null} />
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
