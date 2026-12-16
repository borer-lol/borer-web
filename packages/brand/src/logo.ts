// The logo files as SVG strings: the mark, the wordmark beside or under it, in
// metal for a ground or in one flat ink, and the app icon, avatar and tile.
import { MARK, MARK_RIGHT, markPath, metalDefs, type Wordmark } from './mark.ts';
import { metal, palette, type Theme } from './tokens.ts';

/** Which ground a file is drawn for; `auto` follows prefers-color-scheme. */
type Ground = Theme | 'auto';

/** How a file is inked: the metal for a ground, or one flat color for print and engraving. */
export type Ink = Ground | 'black' | 'white';

/** The three arrangements of the mark and the wordmark. */
export type Shape = 'mark' | 'logo' | 'stacked';

/** The one-ink colors: the light ground's text black, and white. */
const MONO = { black: palette.light.fg, white: '#FFFFFF' } as const;

function svg(w: number, h: number, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${+w.toFixed(2)} ${+h.toFixed(2)}" width="${(w * 4).toFixed(0)}" height="${(h * 4).toFixed(0)}" role="img" aria-label="borer">
<title>borer</title>
${inner}
</svg>
`;
}

/** The defs, the mark's stroke and the wordmark's fill attribute for an ink. */
function paint(ink: Ink): { readonly defs: string; readonly stroke: string; readonly fill: string } {
  if (ink === 'black' || ink === 'white') return { defs: '', stroke: MONO[ink], fill: `fill="${MONO[ink]}"` };
  if (ink !== 'auto')
    return {
      defs: `<defs>${metalDefs('m', metal[ink])}</defs>`,
      stroke: 'url(#m)',
      fill: `fill="${palette[ink].fg}"`,
    };
  const [l0, , l2] = metal.light;
  const [d0, , d2] = metal.dark;
  return {
    defs: `<style>.m0{stop-color:${l0}}.m2{stop-color:${l2}}.w{fill:${palette.light.fg}}
@media (prefers-color-scheme:dark){.m0{stop-color:${d0}}.m2{stop-color:${d2}}.w{fill:${palette.dark.fg}}}</style>
<defs><linearGradient id="m" x1="6" y1="4" x2="42" y2="46" gradientUnits="userSpaceOnUse"><stop class="m0" offset="0"/><stop class="m0" offset=".42"/><stop class="m2" offset="1"/></linearGradient></defs>`,
    stroke: 'url(#m)',
    fill: 'class="w"',
  };
}

/** Returns the box the wordmark's outline points span, in mark units. */
function inkBox(d: string): {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
} {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Bottom of the mark's ink, and its horizontal center, in mark units. */
const MARK_BOTTOM = MARK.cy + MARK.r0 + MARK.stroke / 2;
const MARK_MID = (MARK.stem - MARK.stroke / 2 + MARK_RIGHT) / 2;

/** Returns a shape's size and drawing in mark units, inked with `stroke` and `fill`. */
function shape(
  kind: Shape,
  word: Wordmark,
  stroke: string,
  fill: string,
): { w: number; h: number; body: string } {
  const mark = markPath(stroke);
  if (kind === 'mark') return { w: MARK.size, h: MARK.size, body: mark };
  const text = `<path d="${word.d}" ${fill}/>`;
  if (kind === 'logo') return { w: word.width, h: MARK.size, body: mark + text };
  const b = inkBox(word.d);
  const side = MARK.stem - MARK.stroke / 2;
  const gap = b.x0 - MARK_RIGHT;
  const w = b.x1 - b.x0 + 2 * side;
  const ty = MARK_BOTTOM + gap - b.y0;
  return {
    w,
    h: b.y1 + ty + (MARK.size - MARK_BOTTOM),
    body: `<g transform="translate(${+(w / 2 - MARK_MID).toFixed(2)} 0)">${mark}</g><g transform="translate(${+(side - b.x0).toFixed(2)} ${+ty.toFixed(2)})">${text}</g>`,
  };
}

/**
 * Returns a logo file: the mark alone, the mark beside the wordmark, or the mark over it.
 *
 * # Arguments
 * - `ink`: the ground it is drawn for, or one flat color.
 * - `plate`: a ground to set it on, with half its height of clear space on every side; transparent
 *   when absent.
 */
export function artSvg(kind: Shape, word: Wordmark, ink: Ink, plate?: Theme): string {
  const p = paint(plate ?? ink);
  const s = shape(kind, word, p.stroke, p.fill);
  if (plate === undefined) return svg(s.w, s.h, p.defs + s.body);
  const pad = s.h / 2;
  return svg(
    s.w + 2 * pad,
    s.h + 2 * pad,
    `${p.defs}<rect width="100%" height="100%" fill="${palette[plate].bg}"/><g transform="translate(${+pad.toFixed(2)} ${+pad.toFixed(2)})">${s.body}</g>`,
  );
}

/** Returns the flat tile: the metal mark on the plain ground, `pad` and corner `round` as shares of `size`. */
export function tileSvg(theme: Theme, size: number, pad: number, round: number): string {
  const k = ((1 - 2 * pad) * size) / MARK.size;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="borer">
<title>borer</title>
<defs>${metalDefs('m', metal[theme])}</defs>
<rect width="${size}" height="${size}" rx="${size * round}" fill="${palette[theme].bg}"/>
<g transform="translate(${size * pad} ${size * pad}) scale(${k})">${markPath('url(#m)')}</g>
</svg>
`;
}

/**
 * Returns the app icon: black glass lit from the top left, sparse grain, the metal mark.
 *
 * # Arguments
 * - `rounded`: rounds the corners, for the app icon; the square avatar is left for sites to crop.
 * - `pad`: margin around the mark's box as a share of `size`.
 */
export function iconSvg(grainPng: string, size: number, rounded: boolean, pad: number): string {
  const k = ((1 - 2 * pad) * size) / MARK.size;
  const rx = rounded ? size * 0.225 : 0;
  const tile = (256 * size) / 1024;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="borer">
<title>borer</title>
<defs>
<radialGradient id="bg" cx=".34" cy="-.08" r="1.25"><stop offset="0" stop-color="#2E3036"/><stop offset=".45" stop-color="#16171B"/><stop offset="1" stop-color="#08090A"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".2"/><stop offset=".3" stop-color="#FFFFFF" stop-opacity=".04"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".02"/></linearGradient>
<pattern id="grain" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse"><image width="${tile}" height="${tile}" style="image-rendering:pixelated" href="data:image/png;base64,${grainPng}"/></pattern>
<clipPath id="c"><rect width="${size}" height="${size}" rx="${rx}"/></clipPath>
${metalDefs('m', metal.dark)}
</defs>
<g clip-path="url(#c)">
<rect width="${size}" height="${size}" fill="url(#bg)"/>
<rect width="${size}" height="${size}" fill="url(#grain)" opacity=".3" style="mix-blend-mode:screen"/>
<rect x="${size * 0.003}" y="${size * 0.003}" width="${size * 0.994}" height="${size * 0.994}" rx="${rx * 0.99}" fill="none" stroke="url(#rim)" stroke-width="${size * 0.004}"/>
</g>
<g transform="translate(${size * pad} ${size * pad}) scale(${k})">${markPath('url(#m)')}</g>
</svg>
`;
}
