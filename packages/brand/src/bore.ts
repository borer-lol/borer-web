// The bore: real borer output set along a spiral that tightens toward a point
// and fades as it goes in. The one graphic besides the mark.
import { MARK, type Spiral, spiral } from './mark.ts';
import { palette, type Theme } from './tokens.ts';

/** One function's journey in the order borer reads it, ending in its check. */
export const BORE_TEXT: string = [
  '40 55 48 8d 6c 24 e1 48 81 ec d0 00 00 00 48 8b',
  '05 57 33 03 00 48 33 c4 48 89 45 0f 48 8b 45 7f',
  '45 33 c9 48 89 45 ff 4c 8b d2 48 8b 45 77 48 83',
  'push rbp',
  'lea rbp,[rsp-1Fh]',
  'sub rsp,0D0h',
  'mov rax,[rel 140034400h]',
  'xor rax,rsp',
  'mov [rbp+0Fh],rax',
  'mov rax,[rbp+7Fh]',
  'xor r9d,r9d',
  'mov [rbp-1],rax',
  'mov r10,rdx',
  'mov rax,[rbp+77h]',
  'or rcx,0FFFFFFFFFFFFFFFFh',
  'mov [rbp-11h],rax',
  'mov rax,[rbp+6Fh]',
  'if (a8->field_0x0 == 0) {',
  'var1 = 2;',
  'var2 = 0x14002b210;',
  '} else {',
  'var3 = wcslen(a8->field_0x0);',
  'var1 = (2 + var3 * 2) & 0xffffffff;',
  'var2 = a8->field_0x0;',
  '}',
  'var4 = -1;',
  'local_50 = var1;',
  '// checked vs binary: 12/12 blocks x3 states',
].join('   ');

/** Where and how big a bore is drawn. */
export interface BoreOptions {
  /** Canvas width in pixels. */
  readonly w: number;
  /** Canvas height in pixels. */
  readonly h: number;
  /** x of the first bowl's center in pixels. */
  readonly cx: number;
  /** y of the first bowl's center in pixels. */
  readonly cy: number;
  /** Pixels per mark unit. */
  readonly scale: number;
  /** Type size in pixels. */
  readonly size: number;
  /** Ground the bore sits on. */
  readonly theme: Theme;
  /** Distance between turns in mark units. */
  readonly gap?: number;
  /** Half-turns. */
  readonly turns?: number;
  /** Id for a mask path a page animates to drill the text in; no mask when absent. */
  readonly drill?: string;
  /** Id prefix, unique per page. */
  readonly id: string;
}

const escapeXml = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Returns the bore as an absolutely placed SVG string. */
export function boreSvg(o: BoreOptions): string {
  const gap = o.gap ?? 2.3;
  const m: Spiral = { ...MARK, gap, turns: o.turns ?? 9, top: -60 };
  const d = spiral(m);
  const at = `translate(${o.cx - (m.stem + m.r0) * o.scale} ${o.cy - m.cy * o.scale}) scale(${o.scale})`;
  const outer = palette[o.theme].fg;
  const inner = o.theme === 'dark' ? '#1C1D21' : '#D9D8D2';
  const mask =
    o.drill === undefined
      ? ''
      : `<mask id="${o.id}m" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="9000" height="9000"><path id="${o.drill}" d="${d}" transform="${at}" fill="none" stroke="#fff" stroke-width="${gap * 1.02}"/></mask>`;
  return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" style="position:absolute;left:0;top:0" aria-hidden="true">
<defs>
<path id="${o.id}p" d="${d}" transform="${at}"/>
<radialGradient id="${o.id}g" gradientUnits="userSpaceOnUse" cx="${o.cx + 2 * o.scale}" cy="${o.cy}" r="${m.r0 * o.scale * 1.05}">
<stop offset="0" stop-color="${inner}"/><stop offset=".55" stop-color="${outer}" stop-opacity=".55"/><stop offset="1" stop-color="${outer}"/></radialGradient>
${mask}
</defs>
<text ${o.drill === undefined ? '' : `mask="url(#${o.id}m)"`} font-family="IBM Plex Mono" font-size="${o.size}" fill="url(#${o.id}g)" letter-spacing=".02em"><textPath href="#${o.id}p" startOffset="100%" text-anchor="end">${escapeXml(BORE_TEXT)}</textPath></text>
</svg>`;
}
