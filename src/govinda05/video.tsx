// VIDEO 05 v2: "Yashoda Ne Krishna Ko Rassi Se Kaise Bandha?" (Damodara leela). Built on the Video 04 (Govinda) engine.
// v2 = beat-based: every script line is cut into 2-5 shots (<= ~3 s) in 3 places (aangan, rasoi, puja-kaksh) following the
// "visual:" notes of SCRIPT.md. Timed to src/govinda05/lines.json (replace with Whisper lines).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, camPath, clamp01, lerp, smoother, rnd, LIGHTS, Stage, Overlay, Card, Ground, House, Tree3, Cloud3, FarHills, Hill, Disc, Pillar3 } from "../govinda/stage";
import { Actor, Actors, VILLAGE_HOUSES } from "../govinda/sets";
import { actorPos } from "../govinda/framing";
import * as G from "./geom";
import * as P from "./props";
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
const petals = (f: number, x: number, X: XF, n = 7) => Array.from({ length: n }, (_, i) => { const t = (f * 0.018 + i * 0.143) % 1; return <Card key={`p${i}`} x={X(x + (i - 3) * 16 + Math.sin(f * 0.1 + i) * 10)} y={-420 + 420 * t} z={ZK + 6} svg={petalSVG(i)} box={[-12, -12, 12, 12]} />; });
const kajal = (X: XF, x: number, y = 0) => <Card x={X(x)} y={y} z={ZK + 3} s={0.8} svg={`<path d="M -22 -272 Q -26 -250 -20 -232 M 22 -272 Q 26 -250 20 -232" stroke="#1d1424" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>`} box={[-40, -290, 40, -220]} />;

// ------------------------------------------------------------ v3: props ATTACHED to hands (IK) + realistic sitting / tying scenes
type Sc = { a: Actor[]; c: (X: XF) => React.ReactNode };
const S = (loc: Loc, lens: Lens, fx: number, fn: (f: number, p: number, r: R) => Sc, o: Partial<BDef> = {}): BDef => ({ loc, lens, fx, a: (f, p, r) => fn(f, p, r).a, c: (f, p, X, r) => fn(f, p, r).c(X), ...o });
type Hd = { x: number; y: number };
const hand = (X: XF, h: Hd, svg: string, z = ZK + 6) => <Card x={X(h.x)} y={h.y} z={z} svg={svg} box={[-300, -300, 300, 170]} />;
const skirt = (X: XF, x: number, w: number) => <Card x={X(x)} z={ZK + 10} svg={P.skirtSpread(w)} box={[-w / 2 - 14, -64, w / 2 + 14, 26]} />;
const ukhalC = (X: XF, x: number) => <Card x={X(x)} z={ZK - 16} svg={ukhalSVG} box={[-70, -120, 70, 2]} />;
const cupSVG = `<path d="M -13 -22 L 13 -22 L 9 8 L -9 8 Z" fill="#d9a066" stroke="${INK}" stroke-width="3"/><ellipse cx="0" cy="-22" rx="13" ry="4" fill="#fffaf0" stroke="${INK}" stroke-width="2.5"/><circle cx="0" cy="0" r="9" fill="#f3c9a2" stroke="${INK}" stroke-width="3"/>`;
const monkeys = (f: number, X: XF, xs: number[], hop = 1) => xs.map((x, i) => <Card key={`m${i}`} x={X(x)} z={ZK - 30 + i * 18} svg={P.monkey(f * hop, i, true)} box={[-60, -130, 90, 4]} s={0.9} flip={x > 400} />);
/** butter falling from Krishna's hand, drops + splats on the ground */
const butterRain = (f: number, X: XF, hx: number, n = 7) => <>
  {Array.from({ length: n }, (_, i) => { const t = (f * 0.028 + i / n) % 1; return <Card key={`bd${i}`} x={X(hx + ((i * 37) % 60) - 30)} y={-210 * (1 - t * t)} z={ZK + 12} svg={P.butterDrop(5 + (i % 3))} box={[-12, -16, 12, 16]} />; })}
  {[-34, 30, 84].map((d, i) => <Card key={`sp${i}`} x={X(hx + d)} z={ZK + 9} svg={P.splat(i)} box={[-80, -24, 90, 10]} />)}</>;

/** Yashoda sits beside the churn pot, right hand on the swinging rod */
const churnS = (yx: number, expr = "smile", plus?: { a?: Actor[]; c?: (X: XF, f: number) => React.ReactNode }) => (f: number): Sc => {
  const sw = P.churnSwing(f), px = 62, yy = 100, rh = G.aimW(G.RIG_Y, yx, yy, 1, yx + px + 0.9 * sw * 0.45, -98);
  return { a: [ya(yx, { y: yy, expr, pose: { R: { ...rh.pose, front: true } } }), ...(plus?.a ?? [])], c: (X) => <>
    <Card x={X(yx + px)} z={ZK + 4} s={0.9} svg={P.churnPot(f)} box={[-80, -170, 80, 4]} />{skirt(X, yx, 300)}{plus?.c?.(X, f)}</> };
};
/** Yashoda holds Krishna in her lap (arms around him); milk = she gives him milk from a cup */
const lapS = (yx: number, milk = false, plus?: (X: XF, f: number) => React.ReactNode) => (f: number): Sc => {
  const yy = 110, kx = yx + 104, ky = 98, ls = G.aimW(G.RIG_Y, yx, yy, -1, kx - 44, -22), rs = milk ? G.aimW(G.RIG_Y, yx, yy, 1, kx + 38, -96) : G.aimW(G.RIG_Y, yx, yy, 1, kx + 44, -22);
  return { a: [ya(yx, { y: yy, expr: "happy", pose: { L: ls.pose, R: rs.pose } }), kr(kx, { y: ky, s: 0.95, expr: milk ? "calm" : "happy" })], c: (X) => <>
    {skirt(X, yx + 14, 260)}{milk && hand(X, rs, cupSVG, ZK + 7)}{plus?.(X, f)}</> };
};
const akimbo = (yx: number, expr: string, plus?: (X: XF) => React.ReactNode) => (f: number, p: number): Sc => {
  const l = G.aimW(G.RIG_Y, yx, 0, -1, yx - 52, -138), r = G.aimW(G.RIG_Y, yx, 0, 1, yx + 52, -138);
  return { a: [ya(yx, { expr: p > 0.5 && expr === "angry" ? "angry" : expr, pose: { L: l.pose, R: r.pose } })], c: (X) => <>{plus?.(X)}</> };
};
/** Yashoda holding the stick (up = raised to strike, low = hanging), attached to her hand every frame, also while walking */
const yStick = (base: Actor, f: number, up = true) => {
  const p = actorPos(base, f), ay = base.y ?? 0, h = G.aimW(G.RIG_Y, p.x, ay, 1, p.x + (up ? 70 : 40), ay + (up ? -250 : -105));
  return { act: { ...base, pose: { ...(base.pose || {}), R: { ...h.pose, front: up } } } as Actor, card: (X: XF) => hand(X, h, P.stickHeld(up ? 14 : 62, "#f3c9a2"), p.z + 6) };
};
const chase = (list: (f: number, r: R) => Actor[], up = true, plus?: (f: number, X: XF) => React.ReactNode) => (f: number, p: number, r: R): Sc => {
  const acts = list(f, r), i = acts.findIndex((a) => a.id === "yashoda"), s = yStick(acts[i], f, up); acts[i] = s.act;
  return { a: acts, c: (X) => <>{s.card(X)}{plus?.(f, X)}</> };
};
/** L22: Yashoda catches Krishna: her right hand holds his hand (hands at the same point), stick in her left hand */
const catchS = (yx: number, kx: number, yexp: string, kexp: string, plus?: (X: XF) => React.ReactNode) => (f: number): Sc => {
  const M = { x: (yx + kx) / 2, y: -150 }, yr = G.aimW(G.RIG_Y, yx, 0.01, 1, M.x, M.y), kl = G.aimW(G.RIG_K, kx, 0, -1, M.x, M.y), ls = G.aimW(G.RIG_Y, yx, 0.01, -1, yx - 62, -250);
  return { a: [ya(yx, { y: 0.01, expr: yexp, pose: { R: yr.pose, L: { ...ls.pose, front: true } } }), kr(kx, { expr: kexp, pose: { L: kl.pose } })], c: (X) => <>{hand(X, ls, P.stickHeld(-14, "#f3c9a2"), ZK + 6)}{plus?.(X)}</> };
};
/** L23: she lets go of the stick, it flies and tumbles, lands on the ground; then she kneels and holds him */
const throwS = (yx: number, kx: number) => (f: number, p: number): Sc => {
  const M = { x: (yx + kx) / 2, y: -150 }, yr = G.aimW(G.RIG_Y, yx, 0.01, 1, M.x, M.y), kl = G.aimW(G.RIG_K, kx, 0, -1, M.x, M.y), ls = G.aimW(G.RIG_Y, yx, 0.01, -1, yx - 62, -250);
  const t = clamp01((p - 0.28) / 0.5), ex = yx - 230;
  const held = p < 0.28, pose: any = { R: yr.pose }; if (held) pose.L = { ...ls.pose, front: true };
  const c = (X: XF) => held ? hand(X, ls, P.stickHeld(-14, "#f3c9a2"), ZK + 6)
    : <Card x={X(lerp(ls.x, ex, t))} y={lerp(ls.y - 120, -10, t) - 90 * Math.sin(t * Math.PI)} z={ZK + 6} svg={P.stickFlying(t < 1 ? -14 - 560 * t : 84)} box={[-200, -200, 200, 200]} />;
  return { a: [ya(yx, { y: 0.01, expr: "sad", pose }), kr(kx, { expr: "sad", pose: { L: kl.pose } })], c };
};
const stickLying = (X: XF, x: number) => <Card x={X(x)} y={-9} z={ZK + 12} svg={P.stickFlying(84)} box={[-200, -200, 200, 200]} />;
/** Yashoda kneels beside Krishna, one hand on his shoulder */
const kneelS = (kx: number, yexp: string, kexp: string, plus?: (X: XF) => React.ReactNode) => (f: number): Sc => {
  const yx = kx - 100, yy = 100, rs = G.aimW(G.RIG_Y, yx, yy, 1, kx - 24, -126);
  return { a: [ya(yx, { y: yy, z: ZK + 6, expr: yexp, pose: { R: rs.pose } }), kr(kx, { expr: kexp })], c: (X) => <>{skirt(X, yx, 210)}{plus?.(X)}</> };
};
/** the waist rope: Krishna at kx, Yashoda kneeling at his side with her hand at the rope gap (or knot); n = ropes joined */
const tieS = (kx: number, n: number, o: { closed?: boolean; yexp?: string; kexp?: string; yx?: number; coil?: number; gap?: number; extra?: (X: XF, f: number) => React.ReactNode; acts?: Actor[]; noUkhal?: boolean } = {}) => (f: number): Sc => {
  const yx = o.yx ?? kx - 90, yy = 100, gap = o.gap ?? 14, tg = o.closed ? { x: kx + 2 * Math.sin(f * 0.2), y: -72 } : { x: kx - 0.8 * gap + 5 * Math.sin(f * 0.17), y: -77.6 + 2 * Math.sin(f * 0.3) }, rh = G.aimW(G.RIG_Y, yx, yy, 1, tg.x, tg.y);
  return { a: [kr(kx, { expr: o.kexp ?? "calm" }), ya(yx, { y: yy, z: ZK + 6, expr: o.yexp ?? "calm", pose: { R: rh.pose } }), ...(o.acts ?? [])], c: (X) => <>
    {!o.noUkhal && ukhalC(X, kx + 230)}
    <Card x={X(kx)} z={ZK + 4} s={0.8} svg={P.ropeRing(n, !!o.closed, gap)} box={[-70, -140, 70, 0]} />
    {o.closed && !o.noUkhal && <Card x={X(kx)} z={ZK + 3} s={0.8} svg={P.ropeToUkhal(262)} box={[-60, -160, 360, 0]} />}
    {skirt(X, yx - 6, 240)}
    <Card x={X(yx - 170)} z={ZK + 12} svg={P.coil(o.coil ?? n)} box={[-90, -110, 90, 6]} />
    {o.extra?.(X, f)}</> };
};
/** two ropes joined: both hands on the knot between them */
const joinS = (kx: number, n: number) => (f: number): Sc => {
  const yx = kx - 120, yy = 100, J = { x: yx + 10, y: -70 }, r = G.aimW(G.RIG_Y, yx, yy, 1, J.x + 6, J.y), l = G.aimW(G.RIG_Y, yx, yy, -1, J.x - 6, J.y), ox = kx - 35, oy = -64;
  return { a: [kr(kx, { expr: "calm" }), ya(yx, { y: yy, z: ZK + 6, expr: "calm", pose: { L: l.pose, R: r.pose } })], c: (X) => <>
    {ukhalC(X, kx + 230)}
    <Card x={X(kx)} z={ZK + 4} s={0.8} svg={P.ropeRing(n, false)} box={[-70, -140, 70, 0]} />
    <Card x={X(ox)} y={oy} z={ZK + 5} svg={P.ropeLine(J.x - ox, J.y - oy, 14, 1)} box={[-260, -90, 120, 90]} />
    <Card x={X(J.x)} y={J.y} z={ZK + 8} svg={P.knotBig} box={[-20, -20, 30, 24]} />
    {skirt(X, yx - 6, 250)}<Card x={X(yx - 170)} z={ZK + 12} svg={P.coil(n)} box={[-90, -110, 90, 6]} /></> };
};
const sweat = (X: XF, x: number) => <Card x={X(x)} z={ZK + 12} svg={`<path d="M 40 -150 Q 50 -130 40 -118 Q 30 -130 40 -150 Z" fill="#bfe6ff" stroke="${INK}" stroke-width="2"/>`} box={[20, -170, 70, -100]} />;
const sparkC = (X: XF, x: number, f: number) => <Card x={X(x)} z={ZK + 6} svg={P.sparkles(f)} box={[-140, -380, 140, -180]} />;
/** Krishna on the ukhal: right hand up to the chhinka, left hand holds butter toward the monkeys */
const ukhalK = (kx: number, f: number, mouth = false, o: Partial<Actor> = {}) => {
  const rh = G.aimW(G.RIG_K, kx, -112, 1, mouth ? kx + 14 : kx + 22, mouth ? -268 : -330), lh = G.aimW(G.RIG_K, kx, -112, -1, kx - 120, -200);
  return { act: kr(kx, { y: -112, pose: { R: { ...rh.pose, front: true }, L: lh.pose }, ...o }), lh };
};
/** L13: Krishna throws a stone at the matki */
const stoneS = (kx: number, mx: number, mode: "hold" | "throw" | "after") => (f: number, p: number): Sc => {
  const lh = G.aimW(G.RIG_K, kx, 0, -1, kx - 46, -160), t = mode === "throw" ? clamp01((p - 0.4) / 0.4) : mode === "after" ? 1 : 0, flying = mode === "throw" && t > 0 && t < 1;
  const broken = mode === "after" || (mode === "throw" && t >= 1);
  return { a: [kr(kx, { expr: mode === "after" ? "smile" : mode === "throw" ? "angry" : "pout", pose: mode === "after" ? undefined : { L: { ...lh.pose, front: true } } })], c: (X) => <>
    <Card x={X(mx)} z={ZK + 4} svg={matkiSVG(broken ? 1 : 0)} box={[-100, -100, 100, 4]} />
    {mode === "after" && <Card x={X(mx)} z={ZK + 2} svg={curdSVG(clamp01(p * 1.5 + 0.3))} box={[-200, -40, 200, 4]} />}
    {mode !== "after" && !flying && !broken && hand(X, lh, P.stoneHeld(), ZK + 6)}
    {flying && <Card x={X(lerp(lh.x, mx, t))} y={lerp(lh.y, -24, t) - 70 * Math.sin(t * Math.PI)} z={ZK + 6} svg={P.stoneFlying(t * 540)} box={[-40, -40, 40, 40]} />}</> };
};
const tiedCards = (X: XF, kx = 120, closed = true, n = 6) => <>{ukhalC(X, kx + 230)}<Card x={X(kx)} z={ZK + 4} s={0.8} svg={P.ropeRing(n, closed)} box={[-70, -140, 70, 0]} />{closed && <Card x={X(kx)} z={ZK + 3} s={0.8} svg={P.ropeToUkhal(262)} box={[-60, -160, 360, 0]} />}</>;

// each script line -> its shots (equal time slices)
const BEATS: Record<number, BDef[]> = {
  // ---- HOOK L01-L05
  1: [
    b("yard", "low", 200, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
    b("yard", "full", 30, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
    b("yard", "close", -300, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "sad" })], (f, p, X) => tiedCards(X)),
  ],
  2: [
    b("yard", "xclose", 120, () => [kr(120, { expr: "smile" }), ya(-300, { expr: "calm" })], (f, p, X) => tiedCards(X, 120, false, 1), { tod: "golden" }),
    b("yard", "close", 160, () => [kr(120, { expr: "happy" }), ya(-300, { expr: "calm" })], (f, p, X) => tiedCards(X)),
  ],
  3: [
    b("yard", "xclose", 120, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(120)} z={ZK - 6} svg={glowSVG(clamp01(p * 2))} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tr: "flash" }),
    b("yard", "mid", 150, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(120)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>),
    b("yard", "wide", 40, () => [kr(120, { expr: "calm" }), ya(-300, { expr: "calm" })], (f, p, X) => <>{tiedCards(X)}<Card x={X(120)} z={ZK - 6} svg={glowSVG(1)} box={[-260, -500, 260, 100]} noFog /></>),
  ],
  4: [
    S("yard", "full", -60, churnS(-120, "smile"), { cy: -150, tod: "morning", tr: "dissolve" }),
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
    S("yard", "full", -60, churnS(-120, "smile"), { cy: -150, tod: "morning", tr: "dissolve" }),
    S("yard", "full", -60, churnS(-120, "smile")),
  ],
  7: [
    S("yard", "close", -90, churnS(-120, "happy")),
    S("yard", "low", -70, churnS(-120, "smile")),
  ],
  8: [
    S("yard", "mid", -30, churnS(-170, "happy", { a: [kr(90, { expr: "happy" })], c: (X, f) => sparkC(X, 90, f) })),
    S("yard", "close", 90, (f) => ({ a: [kr(90, { expr: "happy" }), ya(-170, { y: 100, expr: "happy" })], c: (X) => <>{sparkC(X, 90, f)}{skirt(X, -170, 300)}</> })),
    b("rasoi", "wide", 80, (f) => [kr(40, { expr: "smile" })], (f, p, X) => <><Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />{sparkC(X, 40, f)}</>),
    S("yard", "full", 150, (f, p, r) => churnS(-120, "smile", { a: [kr(560, { expr: "smile", flip: true })] })(f)),
  ],
  9: [
    S("yard", "wide", 120, (f, p, r) => churnS(-120, "smile", { a: [kr(700, { expr: "happy", walk: walk(40, r) })] })(f)),
    S("yard", "mid", -40, (f) => churnS(-120, "surprise", { a: [kr(60, { expr: "smile" })] })(f)),
  ],
  10: [
    S("yard", "ots", -100, lapS(-130)),
    S("yard", "close", -100, lapS(-130, true)),
  ],
  11: [
    S("yard", "close", -100, lapS(-130, true)),
    S("yard", "ots", -100, lapS(-130)),
    S("yard", "full", -130, lapS(-130, false, (X) => <Card x={X(-330)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />)),
  ],
  12: [
    b("rasoi", "mid", -480, (f) => [], (f, p, X, r) => <Card x={X(-480)} z={ZK} svg={stoveSVG(f, clamp01(p * 1.6))} box={[-100, -240, 100, 2]} />, { cy: -120 }),
    b("yard", "mid", -150, (f, p, r) => [ya(-120, { expr: "surprise", walk: walk(-900, r) }), kr(-30, { expr: "sad" })], (f, p, X) => <Card x={X(-300)} z={ZK + 4} svg={matkiSVG(0)} box={[-80, -100, 80, 4]} />),
  ],
  13: [
    S("yard", "low", -240, stoneS(-200, -330, "hold")),
    S("yard", "close", -260, stoneS(-200, -330, "throw")),
    S("yard", "wide", -250, stoneS(-200, -330, "after")),
  ],
  14: [
    b("rasoi", "mid", 400, (f) => [ukhalK(400, f, false, { expr: "smile" }).act], (f, p, X) => { const k = ukhalK(400, f); return <><Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{monkeys(f, X, [250, 560, 640])}</>; }),
    b("rasoi", "low", 450, (f) => [ukhalK(400, f, false, { expr: "happy" }).act], (f, p, X) => { const k = ukhalK(400, f); return <><Card x={X(400)} z={ZK - 100} svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{monkeys(f, X, [250, 560, 640], 2)}</>; }),
  ],
  15: [
    b("rasoi", "close", 400, (f) => [ukhalK(400, f, true, { expr: "happy", opts: { butterFace: true } }).act], (f, p, X) => { const k = ukhalK(400, f, true); return <>{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{butterRain(f, X, 280)}</>; }),
    b("rasoi", "mid", 440, (f) => [ukhalK(400, f, true, { expr: "happy", opts: { butterFace: true } }).act], (f, p, X) => { const k = ukhalK(400, f, true); return <>{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{butterRain(f, X, 280)}{monkeys(f, X, [210, 560, 640, 720], 2.5)}</>; }),
    b("rasoi", "full", 300, (f) => [ukhalK(400, f, true, { expr: "smile", opts: { butterFace: true } }).act, { id: "cow1", kind: "cow", x: 900, z: ZK - 60, flip: true }], (f, p, X) => { const k = ukhalK(400, f, true); return <>{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{butterRain(f, X, 280)}{monkeys(f, X, [210, 560, 640], 2)}</>; }),
    b("rasoi", "xclose", 400, (f) => [ukhalK(400, f, true, { expr: "happy", opts: { butterFace: true } }).act], (f, p, X) => { const k = ukhalK(400, f, true); return <>{ukhalC(X, 400)}{hand(X, k.lh, P.butterHeld(), ZK + 6)}{butterRain(f, X, 280)}</>; }),
  ],
  16: [
    S("rasoi", "low", -100, akimbo(-300, "angry", (X) => <><Card x={X(-180)} z={ZK + 6} svg={matkiSVG(1)} box={[-100, -100, 100, 4]} />{[0, 1, 2, 3].map((i) => <Card key={`f${i}`} x={X(-60 + i * 110)} z={ZK + 6 + (i % 2) * 8} svg={footSVG} box={[-20, -14, 40, 2]} />)}</>)),
    S("rasoi", "mid", -300, (f, p) => akimbo(-300, p < 0.5 ? "surprise" : "angry", (X) => <Card x={X(-180)} z={ZK + 6} svg={matkiSVG(1)} box={[-100, -100, 100, 4]} />)(f, p)),
  ],
  // ---- R2 L17-L25: the chase
  17: [
    S("yard", "low", -100, chase((f, r) => [kr(0, { expr: "smile", walk: walk(-420, r), flip: true }), ya(240, { expr: "angry", walk: walk(-190, r) })], true, (f, X) => ukhalC(X, 160))),
    S("yard", "wide", -450, chase((f, r) => [kr(-400, { expr: "happy", walk: walk(-900, r) }), ya(-120, { expr: "angry", walk: walk(-640, r) })])),
  ],
  18: [
    S("yard", "wide", -300, chase((f, r) => [kr(300, { expr: "happy", walk: walk(-700, r) }), ya(520, { expr: "angry", walk: walk(-460, r) })])),
    S("yard", "full", 300, chase((f, r) => [kr(-200, { expr: "happy", walk: walk(900, r) }), ya(-480, { expr: "angry", walk: walk(520, r) }), gp("g1", 560, { expr: "happy" }), gp("g2", 760, { expr: "happy" })])),
    S("yard", "low", -100, chase((f, r) => [ya(500, { expr: "angry", walk: walk(-300, r) })])),
  ],
  19: [
    S("yard", "mid", 0, chase((f) => [kr(Math.sin(f * 0.09) * 150, { expr: "smile", flip: Math.cos(f * 0.09) < 0 }), ya(-260, { expr: "angry" })], true, (f, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />)),
    S("yard", "full", 0, chase((f) => [kr(Math.sin(f * 0.09 + 2) * 150, { expr: "happy" }), ya(-200 + Math.sin(f * 0.05) * 60, { expr: "surprise" })], true, (f, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />)),
    S("yard", "low", 0, chase((f) => [kr(Math.sin(f * 0.09 + 4) * 150, { expr: "smile" }), ya(-220, { expr: "angry" })], true, (f, X) => <Card x={X(0)} z={ZK + 25} svg={postSVG} box={[-60, -450, 60, 2]} />)),
  ],
  20: [
    S("yard", "low", -140, chase(() => [ya(-140, { expr: "sad" })], false, (f, X) => <>{petals(f, -140, X, 8)}</>)),
    S("yard", "mid", -140, chase((f) => [ya(-140, { expr: "sad", tilt: 2 * Math.sin(f * 0.3) })], false, (f, X) => <>{petals(f, -140, X, 8)}</>)),
  ],
  21: [
    S("yard", "wide", 0, chase((f, r) => [kr(800, { expr: "happy", walk: walk(-800, r) }), ya(1100, { expr: "sad", walk: walk(-500, r) })], false), { tod: "golden", tr: "dissolve" }),
    S("yard", "high", -100, chase((f, r) => [kr(-300, { expr: "happy", walk: walk(300, r) }), ya(-700, { expr: "sad", walk: walk(-100, r) })], false), { tod: "golden" }),
    S("yard", "full", 0, chase(() => [ya(-200, { expr: "sad" }), kr(150, { expr: "smile" })], false), { tod: "golden" }),
  ],
  22: [
    S("yard", "full", -20, catchS(-60, 40, "happy", "sad"), { tod: "morning", tr: "dissolve" }),
    S("yard", "close", 0, catchS(-60, 40, "sad", "sad", (X) => kajal(X, 40))),
  ],
  23: [
    S("yard", "low", -100, throwS(-60, 40)),
    S("yard", "mid", -20, kneelS(60, "sad", "sad", (X) => <>{kajal(X, 60)}{stickLying(X, -230)}</>)),
  ],
  24: [
    S("yard", "close", 0, kneelS(60, "sad", "sad", (X) => stickLying(X, -230))),
    S("yard", "close", 60, kneelS(60, "sad", "sad", (X) => <>{kajal(X, 60)}{stickLying(X, -230)}</>)),
    S("yard", "full", -20, kneelS(60, "sad", "calm", (X) => stickLying(X, -230))),
  ],
  25: [
    S("yard", "mid", -100, (f, p) => ({ a: [ya(-160, { expr: "calm", flip: p < 0.5 }), kr(120, { expr: "sad" })], c: (X) => <>{ukhalC(X, 260)}{stickLying(X, -330)}</> })),
    S("rasoi", "close", -300, (f) => { const yx = -330, yy = 100, rs = G.aimW(G.RIG_Y, yx, yy, 1, yx + 112, -62); return { a: [ya(yx, { y: yy, expr: "calm", pose: { R: rs.pose } })], c: (X) => <>{skirt(X, yx, 240)}<Card x={X(yx + 120)} z={ZK + 4} svg={P.coil(4)} box={[-90, -110, 90, 6]} /></> }; }),
  ],
  // ---- R3 L26-L35: the rope that was too short
  26: [
    S("yard", "xclose", -20, tieS(0, 1)),
    S("yard", "mid", -40, tieS(0, 1, { yexp: "smile" })),
  ],
  27: [
    S("yard", "close", -60, joinS(0, 2)),
    S("yard", "xclose", -20, tieS(0, 2, { yexp: "surprise" })),
  ],
  28: [
    S("yard", "close", -60, (f) => tieS(0, 2, { yexp: f % 100 < 50 ? "calm" : "surprise" })(f)),
    S("yard", "xclose", -20, tieS(0, 2)),
    S("yard", "full", -60, tieS(0, 2, { yexp: "surprise", kexp: "smile" })),
  ],
  29: [
    S("yard", "wide", -40, tieS(0, 3, { coil: 3, acts: [gp("g1", 520, { expr: "smile" })] })),
    S("yard", "mid", -60, tieS(0, 4, { coil: 4, acts: [gp("g1", 520, { expr: "smile" }), gp("g2", 700, { expr: "surprise" })] })),
    S("yard", "wide", -40, tieS(0, 6, { coil: 6, acts: [gp("g1", 400, { expr: "smile" }), gp("g2", 560, { expr: "surprise" }), gp("g3", -560, { expr: "happy" })] })),
  ],
  30: [
    b("yard", "close", 520, () => [gp("g1", 520, { expr: "happy" }), kr(0, { expr: "calm" })]),
    b("yard", "close", 700, () => [gp("g2", 700, { expr: "surprise" })]),
    S("yard", "mid", 300, tieS(0, 6, { acts: [gp("g1", 520, { expr: "sad" }), gp("g2", 700, { expr: "sad" })] })),
  ],
  31: [
    S("yard", "mid", 300, (f, p, r) => tieS(0, 6, { acts: [gp("g1", 520, { expr: "talk", talk: [r.from, r.to] }), gp("g2", 700, { expr: "surprise" })] })(f)),
    S("yard", "close", -60, tieS(0, 6)),
    S("yard", "full", 100, tieS(0, 6, { acts: [gp("g1", 520, { expr: "smile" }), gp("g2", 700, { expr: "pout" }), gp("g3", -700, { expr: "surprise" })] })),
    S("yard", "close", -60, (f) => tieS(0, 6, { yexp: f % 60 < 30 ? "calm" : "smile" })(f)),
    S("yard", "wide", 0, tieS(0, 6, { kexp: "smile", acts: [gp("g1", 520, { expr: "surprise" }), gp("g3", -700, { expr: "happy" })] })),
  ],
  32: [
    S("yard", "wide", -200, (f) => { const yx = -560, rh = G.aimW(G.RIG_Y, yx, 0, 1, yx + 60, -112); return { a: [kr(0, { expr: "calm" }), ya(yx, { expr: "calm", pose: { R: rh.pose } })], c: (X) => <>{ukhalC(X, 230)}<Card x={X(0)} z={ZK + 4} s={0.8} svg={P.ropeRing(6, false)} box={[-70, -140, 70, 0]} /><Card x={X(rh.x)} y={rh.y} z={ZK + 12} svg={P.ropeLine(-12 - rh.x, -78 - rh.y, 70, 5)} box={[-100, -300, 900, 300]} />{hand(X, rh, `<circle cx="0" cy="0" r="10" fill="#f3c9a2" stroke="${INK}" stroke-width="3"/>`)}</> }; }),
    S("yard", "high", -200, tieS(0, 6, { coil: 6 })),
    S("yard", "sky" as Lens, 0, tieS(0, 6, { coil: 6 })),
  ],
  33: [
    S("yard", "close", -60, (f) => tieS(0, 6, { yexp: "sad", extra: (X) => sweat(X, -90) })(f)),
    S("yard", "xclose", -20, tieS(0, 6)),
  ],
  34: [
    S("yard", "close", -60, (f, p, r) => tieS(0, 6, { yexp: "talk" })(f)),
    S("yard", "xclose", -90, (f, p, r) => ({ a: [ya(-90, { y: 100, expr: "talk", talk: [r.from, r.to] })], c: (X) => skirt(X, -96, 240) })),
    S("yard", "mid", -40, tieS(0, 6, { yexp: "sad" })),
  ],
  35: [
    S("yard", "close", -40, tieS(0, 6, { yexp: "sad" }), { tod: "golden" }),
    S("yard", "close", -60, tieS(0, 6, { yexp: "sad", extra: (X) => sweat(X, -90) }), { tod: "golden" }),
  ],
  // ---- E L36-L42: the answer
  36: [
    S("yard", "mid", -40, (f, p) => tieS(0, 6, { yexp: "sad", kexp: "smile", gap: 14 * (1 - 0.6 * p) })(f), { tod: "golden" }),
    S("yard", "xclose", -20, (f, p) => tieS(0, 6, { yexp: "happy", kexp: "smile", closed: p > 0.7, gap: 7 })(f), { tod: "golden" }),
  ],
  37: [
    S("yard", "xclose", -20, (f, p) => { const s = tieS(0, 6, { yexp: "happy", kexp: "happy", closed: true })(f); return { a: s.a, c: (X) => <>{s.c(X)}<Card x={X(0)} z={ZK - 6} svg={glowSVG(clamp01(p * 1.6))} box={[-260, -500, 260, 100]} s={0.8} noFog /></> }; }, { tod: "golden", tr: "flash" }),
    S("yard", "mid", -80, (f) => { const s = tieS(0, 6, { yexp: "happy", kexp: "happy", closed: true })(f); return { a: s.a, c: (X) => <>{s.c(X)}<Card x={X(0)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></> }; }, { tod: "golden" }),
  ],
  38: [
    b("yard", "close", 0, () => [kr(0, { expr: "calm", filter: "brightness(0.25)" }), ya(-300, { expr: "calm" })], (f, p, X) => <><Card x={X(0)} z={ZK + 5} s={0.8} svg={starsSVG(f)} box={[-100, -340, 100, 0]} />{tiedCards(X, 0)}</>, { tod: "divine", tr: "dissolve" }),
    b("yard", "wide", 0, () => [kr(0, { expr: "calm", filter: "brightness(0.25)" }), ya(-300, { expr: "calm" })], (f, p, X) => <><Card x={X(0)} z={ZK + 5} s={0.8} svg={starsSVG(f)} box={[-100, -340, 100, 0]} />{tiedCards(X, 0)}</>, { tod: "divine" }),
    S("yard", "mid", -60, tieS(0, 6, { closed: true, yexp: "smile", kexp: "happy" }), { tod: "divine" }),
  ],
  39: [
    S("yard", "wide", -40, tieS(0, 6, { closed: true, yexp: "happy", kexp: "happy" }), { tod: "morning", tr: "dissolve" }),
    S("yard", "full", -60, tieS(0, 6, { closed: true, yexp: "happy", kexp: "happy" }), { tod: "morning" }),
    S("yard", "close", -60, tieS(0, 6, { closed: true, yexp: "happy", kexp: "happy" }), { tod: "morning" }),
  ],
  40: [
    b("yard", "high", -150, () => [ya(-150, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine", tr: "dissolve" }),
    b("yard", "wide", -150, (f, p) => [ya(-150, { expr: "happy" }), { id: "brahma", kind: "brahmana", x: -420, z: ZK - 420, y: -480, s: 0.5, tilt: 14 * Math.sin(Math.min(1, p * 1.4) * Math.PI) , filter: "brightness(0.35)", noShadow: true }, { id: "shiva", kind: "garga", x: 80, z: ZK - 420, y: -520, s: 0.5, tilt: 14 * Math.sin(Math.min(1, p * 1.4) * Math.PI), filter: "brightness(0.35)", noShadow: true }], (f, p, X) => <><Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog /><Card x={X(-420)} y={-430} z={ZK - 440} svg={cloudBlobSVG} box={[-160, -120, 160, 0]} noFog /><Card x={X(80)} y={-470} z={ZK - 440} svg={cloudBlobSVG} box={[-160, -120, 160, 0]} noFog /></>, { tod: "divine" }),
    b("yard", "close", -150, () => [ya(-150, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(1)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine" }),
    b("yard", "full", -100, () => [ya(-150, { expr: "happy" }), kr(40, { expr: "happy" })], (f, p, X) => <Card x={X(-150)} z={ZK - 6} svg={raysSVG(0.8)} box={[-460, -700, 460, 0]} noFog />, { tod: "divine" }),
  ],
  41: [
    b("yard", "xclose", 0, () => [kr(0, { expr: "happy" }), ya(-300, { expr: "happy" })], (f, p, X) => <>{tiedCards(X, 0)}<Card x={X(0)} z={ZK - 6} svg={glowSVG(0.9)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "divine" }),
    b("yard", "close", 0, () => [kr(0, { expr: "happy" })], (f, p, X) => <><Card x={X(0)} z={ZK - 6} svg={glowSVG(1)} box={[-260, -500, 260, 100]} s={0.8} noFog />{tiedCards(X, 0)}</>, { tod: "divine" }),
    b("yard", "mid", -80, () => [kr(0, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => <>{tiedCards(X, 0)}<Card x={X(0)} z={ZK - 6} svg={glowSVG(0.8)} box={[-260, -500, 260, 100]} s={0.8} noFog /></>, { tod: "divine" }),
  ],
  42: [
    b("yard", "full", -60, () => [kr(0, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => tiedCards(X, 0), { tod: "golden", tr: "dissolve" }),
    b("yard", "sky" as Lens, 0, () => [kr(0, { expr: "happy" }), ya(-300, { expr: "smile" })], (f, p, X) => tiedCards(X, 0), { tod: "golden" }),
  ],
  // ---- outro L43-L45
  43: [
    b("yard", "wide", 0, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "mid", -230, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
    b("yard", "mid", 120, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "happy" })], undefined, { tod: "golden" }),
  ],
  44: [
    S("yard", "mid", 120, (f) => { const rh = G.aimW(G.RIG_K, 120, 0, 1, 168, -250 + 14 * Math.sin(f * 0.35)); return { a: [ya(-230, { expr: "smile" }), kr(120, { expr: "happy", pose: { R: { ...rh.pose, front: true } } })], c: () => null }; }, { tod: "golden" }),
    S("yard", "close", 120, (f) => { const rh = G.aimW(G.RIG_K, 120, 0, 1, 168, -250 + 14 * Math.sin(f * 0.35)); return { a: [ya(-230, { expr: "smile" }), kr(120, { expr: "happy", pose: { R: { ...rh.pose, front: true } } })], c: () => null }; }, { tod: "golden" }),
    S("yard", "full", -90, lapS(-200), { tod: "golden" }),
  ],
  45: [
    S("yard", "full", -90, lapS(-200), { tod: "golden" }),
    b("yard", "close", 120, () => [ya(-230, { expr: "smile" }), kr(120, { expr: "wink" })], undefined, { tod: "golden" }),
    S("yard", "mid", -90, lapS(-200), { tod: "golden" }),
    S("yard", "wide", -90, lapS(-200), { tod: "golden" }),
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
