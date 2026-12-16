// The mark: one line. The stem of a lowercase b turns into its bowl and keeps
// turning, a spiral bored down to a point. Half-turn arcs on two alternating
// centers, each `gap` tighter than the last.

/** Spiral geometry in mark units; the mark's box is `size` square. */
export interface Spiral {
  /** Width and height of the mark's box. */
  readonly size: number;
  /** Line width. */
  readonly stroke: number;
  /** x of the stem. */
  readonly stem: number;
  /** y where the stem starts. */
  readonly top: number;
  /** y of every arc's ends. */
  readonly cy: number;
  /** Radius of the outer half-turn. */
  readonly r0: number;
  /** Distance between neighboring turns. */
  readonly gap: number;
  /** Half-turns after the stem. */
  readonly turns: number;
}

export const MARK: Spiral = { size: 48, stroke: 2.6, stem: 9.5, top: 4, cy: 30, r0: 14, gap: 4.6, turns: 5 };

/** Right edge of the mark's ink, where the wordmark's gap starts. */
export const MARK_RIGHT: number = MARK.stem + 2 * MARK.r0 + MARK.stroke / 2;

/** Returns the SVG path of a spiral. */
export function spiral(m: Spiral = MARK): string {
  let d = `M${m.stem} ${m.top}V${m.cy}`;
  let x = m.stem;
  let r = m.r0;
  for (let i = 0; i < m.turns; i++) {
    const nx = i % 2 === 0 ? x + 2 * r : x - 2 * r;
    d += `A${r} ${r} 0 0 0 ${+nx.toFixed(2)} ${m.cy}`;
    x = nx;
    r -= m.gap / 2;
  }
  return d;
}

/** Returns a linear gradient across the mark's box from three color stops. */
export function metalDefs(id: string, stops: readonly [string, string, string]): string {
  const [a, b, c] = stops;
  return `<linearGradient id="${id}" x1="6" y1="4" x2="42" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
}

/** Returns the mark's line as an SVG path element stroked with `stroke`. */
export function markPath(stroke: string, m: Spiral = MARK): string {
  return `<path d="${spiral(m)}" fill="none" stroke="${stroke}" stroke-width="${m.stroke}" stroke-linejoin="round" stroke-linecap="butt"/>`;
}

/** Wordmark setting: Geist Regular, tight, baseline on the bottom of the bowl. */
export const WORD = { size: 34, tracking: -0.035, gap: 8, baseline: 45.3 } as const;

/** The outlined wordmark, as `render` writes it to generated/wordmark.json. */
export interface Wordmark {
  /** Path data of "borer", already placed after the mark. */
  readonly d: string;
  /** Width of the whole lockup in mark units. */
  readonly width: number;
}

/** Returns an inline lockup SVG `h` pixels tall; the wordmark fills with `currentColor`. */
export function lockupSvg(
  word: Wordmark,
  h: number,
  stops: readonly [string, string, string],
  id: string,
): string {
  const w = (word.width / MARK.size) * h;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${word.width} ${MARK.size}" role="img" aria-label="borer"><defs>${metalDefs(id, stops)}</defs>${markPath(`url(#${id})`)}<path d="${word.d}" fill="currentColor"/></svg>`;
}
