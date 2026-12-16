// Every still that carries the brand line, by format: where its copy sits, how
// big its type is, and where the bore turns behind it. card.html draws one;
// render.ts writes each to assets/banner/.
import type { Theme } from './tokens.ts';

/** A still's layout, in CSS pixels. */
export interface Card {
  /** File name under assets/banner/, without the extension; `{theme}` is replaced per theme. */
  readonly out: string;
  /** Width. */
  readonly w: number;
  /** Height. */
  readonly h: number;
  /** Device pixels per CSS pixel in the written PNG. */
  readonly scale: number;
  /** Grounds it is drawn on. */
  readonly themes: readonly Theme[];
  /** Copy box: left, top and bottom insets and width. */
  readonly box: { readonly x: number; readonly top: number; readonly bottom: number; readonly w: number };
  /** Lockup height; `top` pins it to the box's top, `text` sets it just above the headline. */
  readonly lock: { readonly h: number; readonly at: 'top' | 'text' };
  /** Headline size. */
  readonly h1: number;
  /** Summary size; no summary when absent. */
  readonly p?: number;
  /** Shows the site's address under the summary. */
  readonly url: boolean;
  /** Also written as a light JPEG: link crawlers skip or time out on a large PNG. */
  readonly jpg: boolean;
  /** The bore: center, pixels per mark unit, type size. */
  readonly bore: { readonly cx: number; readonly cy: number; readonly scale: number; readonly size: number };
}

/** Where the brand line breaks: three lines of near equal length. */
export const HEADLINE_BREAKS: readonly string[] = ['Rust-based', 'engineering tool'];
/** Where the summary breaks: what borer is, then its three faces on one line. */
export const SUMMARY_BREAKS: readonly string[] = [':'];

export const CARDS: readonly Card[] = [
  {
    out: 'banner-{theme}',
    w: 1280,
    h: 400,
    scale: 2,
    themes: ['dark', 'light'],
    box: { x: 72, top: 48, bottom: 50, w: 660 },
    lock: { h: 40, at: 'top' },
    h1: 42,
    p: 19,
    url: false,
    jpg: false,
    bore: { cx: 1000, cy: 250, scale: 17, size: 15 },
  },
  {
    out: 'social-preview',
    w: 1280,
    h: 640,
    scale: 1,
    themes: ['dark'],
    box: { x: 72, top: 72, bottom: 68, w: 680 },
    lock: { h: 52, at: 'top' },
    h1: 50,
    p: 22,
    url: true,
    jpg: true,
    bore: { cx: 1030, cy: 395, scale: 19, size: 17 },
  },
  {
    out: 'og',
    w: 1200,
    h: 630,
    scale: 1,
    themes: ['dark'],
    box: { x: 72, top: 72, bottom: 68, w: 660 },
    lock: { h: 50, at: 'top' },
    h1: 50,
    p: 22,
    url: true,
    jpg: true,
    bore: { cx: 975, cy: 390, scale: 18.5, size: 16 },
  },
  {
    out: 'x-header',
    w: 1500,
    h: 500,
    scale: 1,
    themes: ['dark'],
    box: { x: 440, top: 92, bottom: 92, w: 560 },
    lock: { h: 44, at: 'top' },
    h1: 40,
    p: 19,
    url: false,
    jpg: false,
    bore: { cx: 1270, cy: 300, scale: 18, size: 16 },
  },
  {
    out: 'discord-banner',
    w: 960,
    h: 540,
    scale: 1,
    themes: ['dark'],
    box: { x: 56, top: 120, bottom: 56, w: 540 },
    lock: { h: 44, at: 'text' },
    h1: 46,
    url: false,
    jpg: false,
    bore: { cx: 890, cy: 300, scale: 15, size: 14 },
  },
  {
    out: 'discord-splash',
    w: 1920,
    h: 1080,
    scale: 1,
    themes: ['dark'],
    box: { x: 120, top: 120, bottom: 112, w: 640 },
    lock: { h: 64, at: 'top' },
    h1: 56,
    p: 24,
    url: true,
    jpg: false,
    bore: { cx: 1560, cy: 640, scale: 30, size: 26 },
  },
];

/** A layout of the brand still, drawn at every size in `SIZES` (the strip at its own). */
export type Layout =
  | 'hero'
  | 'minimal'
  | 'logo'
  | 'short-humans'
  | 'short-fast'
  | 'short-next'
  | 'plate'
  | 'strip';

/** A canvas: its file name stem, CSS size and device pixels per CSS pixel. */
export interface Size {
  /** File name stem: the written PNG's pixel size. */
  readonly name: string;
  /** CSS width. */
  readonly w: number;
  /** CSS height. */
  readonly h: number;
  /** Device pixels per CSS pixel. */
  readonly scale: number;
}

/** README, social, Open Graph, X header, 16:9 slide, square post. */
const SIZES: readonly Size[] = [
  { name: '2560x800', w: 1280, h: 400, scale: 2 },
  { name: '1280x640', w: 1280, h: 640, scale: 1 },
  { name: '1200x630', w: 1200, h: 630, scale: 1 },
  { name: '1500x500', w: 1500, h: 500, scale: 1 },
  { name: '1920x1080', w: 1920, h: 1080, scale: 1 },
  { name: '1080x1080', w: 1080, h: 1080, scale: 1 },
];

/** The very wide, short strip. */
const STRIP: Size = { name: '3000x600', w: 1500, h: 300, scale: 2 };

/** The short lines, one per short layout: general, never a parts list, never agent-only. */
export const SHORT: Readonly<Record<'short-humans' | 'short-fast' | 'short-next', string>> = {
  'short-humans': 'Reverse engineering for humans and AI.',
  'short-fast': 'Blazing fast. Pure Rust.',
  'short-next': 'Next-generation reverse engineering.',
};

/** Every layout and the sizes it is drawn at. */
export const LAYOUTS: readonly (readonly [Layout, readonly Size[]])[] = [
  ...(['hero', 'minimal', 'logo', 'short-humans', 'short-fast', 'short-next', 'plate'] as const).map(
    (l): readonly [Layout, readonly Size[]] => [l, SIZES],
  ),
  ['strip', [STRIP]],
];
