// Video 05 v3: pure SVG-string props that are ATTACHED to hands / bodies (no React). Imported by video.tsx and by the local preview.
export const INK = "#2b1a2e";
const SKIN = "#f3c9a2";
const fist = (skin: string, r = 9) => `<circle cx="0" cy="0" r="${r}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;

// ---- held items: card origin = the hand
export const stickHeld = (ang: number, skin = SKIN) => `<g transform="rotate(${ang})"><path d="M 0 40 L 0 -240" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M 0 40 L 0 -240" stroke="#a8764a" stroke-width="7" stroke-linecap="round"/></g>${fist(skin)}`;
export const stickFlying = (ang: number) => `<g transform="rotate(${ang})"><path d="M 0 140 L 0 -140" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M 0 140 L 0 -140" stroke="#a8764a" stroke-width="7" stroke-linecap="round"/></g>`;
export const stoneHeld = (skin = "#5487e0") => `<ellipse cx="0" cy="-13" rx="16" ry="12" fill="#9a9aa4" stroke="${INK}" stroke-width="3"/><path d="M -7 -17 q 6 -5 12 0" stroke="#c9c9d2" stroke-width="3" fill="none"/>${fist(skin, 8)}`;
export const stoneFlying = (ang: number) => `<g transform="rotate(${ang})"><ellipse cx="0" cy="0" rx="16" ry="12" fill="#9a9aa4" stroke="${INK}" stroke-width="3"/><path d="M -7 -4 q 6 -5 12 0" stroke="#c9c9d2" stroke-width="3" fill="none"/></g>`;
export const butterHeld = (skin = "#5487e0") => `<ellipse cx="0" cy="-12" rx="14" ry="11" fill="#fff1b8" stroke="${INK}" stroke-width="3"/><path d="M -6 -16 q 5 -5 10 0" stroke="#fff" stroke-width="3" fill="none"/>${fist(skin, 8)}`;
export const butterDrop = (r = 7) => `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 1.25}" fill="#fff1b8" stroke="${INK}" stroke-width="2.5"/>`;

// ---- ground / body props (origin = ground point)
export const splat = (seed: number) => [[-40, 0, 26, 7], [8, 4, 34, 9], [52, -2, 20, 6], [-8, -6, 14, 5]].map(([x, y, rx, ry], i) => `<ellipse cx="${x + (seed % 3) * 6}" cy="${y - 4}" rx="${rx}" ry="${ry}" fill="#fff6d0" stroke="${INK}" stroke-width="2.5"/>`).join("");
export const skirtSpread = (w: number) => `<ellipse cx="0" cy="-16" rx="${w / 2}" ry="36" fill="#b8304a" stroke="${INK}" stroke-width="4"/><ellipse cx="0" cy="-16" rx="${w / 2 - 12}" ry="28" fill="none" stroke="#f2b632" stroke-width="3" stroke-dasharray="3 9"/><path d="M ${-w / 4} -30 Q 0 -10 ${w / 4} -30" stroke="rgba(0,0,0,0.18)" stroke-width="3" fill="none"/>`;
export const spark = (f: number, x: number, y: number, r: number, ph: number) => { const k = 0.6 + 0.4 * Math.sin(f * 0.25 + ph), R = r * k; return `<path transform="translate(${x} ${y}) rotate(${(f * 3 + ph * 30) % 360})" d="M 0 ${-R} Q 2 -2 ${R} 0 Q 2 2 0 ${R} Q -2 2 ${-R} 0 Q -2 -2 0 ${-R} Z" fill="#fff6c8" stroke="#f2b632" stroke-width="2.5" opacity="${0.55 + 0.45 * k}"/>`; };
export const sparkles = (f: number) => spark(f, -70, -300, 16, 0) + spark(f, 76, -280, 12, 2) + spark(f, 12, -352, 14, 4) + spark(f, -92, -230, 10, 1) + spark(f, 96, -216, 11, 3);

// ---- Krishna's waist rope (Krishna local coords: waist sash at y = -110, torso +-30). open = two ends with the 2-finger gap
export function ropeRing(n: number, closed: boolean, gap = 14) {
  const seg = (d: string) => `<path d="${d}" stroke="${INK}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#7a5a28" stroke-width="12" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d2ab5e" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="8 5"/>`;
  const knotAt = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#e6c07a" stroke="${INK}" stroke-width="3"/><path d="M ${x - 4} ${y - 3} l 8 6 M ${x + 4} ${y - 3} l -8 6" stroke="#7a5a28" stroke-width="2"/>`;
  let s = closed ? seg("M -40 -116 Q 0 -86 40 -116") : seg(`M -40 -116 Q -26 -96 ${-gap} -97`) + seg(`M 40 -116 Q 26 -96 ${gap} -97`);
  if (!closed) s += `<path d="M ${-gap} -112 L ${-gap} -106 M ${gap} -112 L ${gap} -106 M ${-gap} -109 L ${gap} -109" stroke="#fffdf0" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const kx = [-30, 31, -20, 22, -10];
  for (let i = 0; i < Math.max(0, n - 1); i++) s += knotAt(kx[i % 5], -100 - (Math.abs(kx[i % 5]) > 25 ? 11 : 0) + (i > 4 ? 3 : 0));
  if (closed) s += knotAt(0, -90) + `<path d="M -6 -86 q -10 14 -14 24 M 6 -86 q 10 14 14 24" stroke="#7a5a28" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return s;
}
/** rope from Krishna's waist (his side) to the ukhal (card origin = ground at Krishna's x; dx = distance to ukhal) */
export const ropeToUkhal = (dx: number) => `<path d="M 36 -110 Q ${dx * 0.5} ${-50} ${dx - 50} -74" stroke="${INK}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M 36 -110 Q ${dx * 0.5} ${-50} ${dx - 50} -74" stroke="#a98544" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="8 5"/><circle cx="${dx - 52}" cy="-74" r="9" fill="#e6c07a" stroke="${INK}" stroke-width="3"/>`;
export const knotBig = `<circle cx="0" cy="0" r="10" fill="#e6c07a" stroke="${INK}" stroke-width="3.5"/><circle cx="14" cy="6" r="7" fill="#e6c07a" stroke="${INK}" stroke-width="3"/><path d="M -4 -4 l 8 8 M 4 -4 l -8 8" stroke="#7a5a28" stroke-width="2.5"/>`;
/** a loose rope lying between two ground points (origin = left end) with n-1 knots */
export function ropeLine(dx: number, dy: number, sag: number, knots: number) {
  const d = `M 0 0 Q ${dx / 2} ${dy / 2 + sag} ${dx} ${dy}`, k = Array.from({ length: knots }, (_, i) => { const t = (i + 1) / (knots + 1), x = 2 * (1 - t) * t * (dx / 2) + t * t * dx, y = 2 * (1 - t) * t * (dy / 2 + sag) + t * t * dy; return `<circle cx="${x}" cy="${y}" r="7" fill="#e6c07a" stroke="${INK}" stroke-width="3"/>`; }).join("");
  return `<path d="${d}" stroke="${INK}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#7a5a28" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d2ab5e" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="8 5"/>${k}`;
}
export const coil = (n: number) => Array.from({ length: n }, (_, i) => `<ellipse cx="${(i % 2) * 18 - 9}" cy="${-8 - i * 12}" rx="${54 - i * 3}" ry="14" fill="none" stroke="${INK}" stroke-width="13"/><ellipse cx="${(i % 2) * 18 - 9}" cy="${-8 - i * 12}" rx="${54 - i * 3}" ry="14" fill="none" stroke="#c9a35a" stroke-width="8"/><ellipse cx="${(i % 2) * 18 - 9}" cy="${-8 - i * 12}" rx="${54 - i * 3}" ry="14" fill="none" stroke="#7a5a28" stroke-width="3" stroke-dasharray="8 6"/>`).join("");

// ---- monkey (butter in hands, cream on the mouth)
export const monkey = (f: number, s: number, butter: boolean) => `<g transform="translate(0 ${-3 * Math.abs(Math.sin(f * 0.2 + s))})"><ellipse cx="0" cy="-40" rx="30" ry="36" fill="#a8764a" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-92" r="24" fill="#a8764a" stroke="${INK}" stroke-width="4"/><ellipse cx="0" cy="-86" rx="14" ry="12" fill="#f0d0a8"/><circle cx="-8" cy="-96" r="3" fill="${INK}"/><circle cx="8" cy="-96" r="3" fill="${INK}"/><path d="M 28 -30 Q 70 -40 60 -90" stroke="#a8764a" stroke-width="8" fill="none" stroke-linecap="round"/>` +
  (butter ? `<path d="M -22 -46 Q -42 -58 -26 -74" stroke="#a8764a" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="-24" cy="-78" rx="12" ry="10" fill="#fff1b8" stroke="${INK}" stroke-width="3"/><ellipse cx="0" cy="-80" rx="11" ry="4" fill="#fff6d0"/>` : "") + `</g>`;

// ---- churning: pot + rod; the rod top (where the hands go) follows rodHands()
export const churnSwing = (f: number) => 10 * Math.sin(f * 0.5);
export const churnPot = (f: number) => { const sw = churnSwing(f); return `<path d="M -48 -70 Q -66 -20 -30 0 L 30 0 Q 66 -20 48 -70 Q 36 -86 0 -86 Q -36 -86 -48 -70 Z" fill="#c8693a" stroke="${INK}" stroke-width="5"/><path d="M -40 -62 Q 0 -50 40 -62" stroke="#8a4220" stroke-width="5" fill="none"/><ellipse cx="0" cy="-86" rx="36" ry="9" fill="#fff6e0" stroke="${INK}" stroke-width="4"/><path d="M 0 -86 L ${sw} -138" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M 0 -86 L ${sw} -138" stroke="#7a4b2a" stroke-width="7" stroke-linecap="round"/><path d="M ${sw - 22} -138 L ${sw + 22} -138" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M ${sw - 22} -138 L ${sw + 22} -138" stroke="#7a4b2a" stroke-width="7" stroke-linecap="round"/>`; };
