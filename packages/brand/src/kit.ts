// Deterministic timeline helpers: every frame is a pure function of t, so a
// render is identical every time and can start at any frame.

/** A sound cue the soundtrack synthesizes at time `t` (seconds). */
export type Cue =
  | { readonly t: number; readonly kind: 'type'; readonly len: number }
  | { readonly t: number; readonly kind: 'drill'; readonly len: number }
  | { readonly t: number; readonly kind: 'land' | 'wipe' | 'swell' | 'hit' | 'chime' }
  | { readonly t: number; readonly kind: 'tick'; readonly pan: number }
  | { readonly t: number; readonly kind: 'cell'; readonly pitch: number; readonly pan: number };

/** What a video page hands the renderer. */
export interface Scene {
  /** Length in seconds. */
  readonly duration: number;
  /** Second whose frame is the poster: the moment that says the most. */
  readonly poster: number;
  /** Sound cues, in any order. */
  readonly cues: readonly Cue[];
  /** Draws the frame at time t. */
  readonly frame: (t: number) => void;
}

declare global {
  interface Window {
    /** Set by `play` for the renderer to drive. */
    scene?: Scene;
  }
}

/** Registers the page's scene and draws its first frame. */
export function play(scene: Scene): void {
  window.scene = scene;
  scene.frame(0);
}

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const ease = {
  out: (p: number): number => 1 - (1 - p) ** 3,
  inOut: (p: number): number => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
} as const;
export const lerp = (a: number, b: number, p: number): number => a + (b - a) * p;

/** The part of `text` typed by time t at `cps` characters a second from `a`. */
export function typed(text: string, t: number, a: number, cps = 38): string {
  return text.slice(0, Math.floor(clamp((t - a) * cps, 0, text.length)));
}

/** Opacity for something shown from `a` to `b` with a short dissolve at both ends. */
export function hold(t: number, a: number, b: number, d = 0.25): number {
  return Math.min(ease.out(seg(t, a, a + d)), 1 - ease.inOut(seg(t, b - d, b)));
}

/** Fade in over the first 0.4 s and out over the last 0.6 s. */
export function edges(t: number, duration: number): number {
  return 1 - ease.out(seg(t, 0, 0.4)) + ease.inOut(seg(t, duration - 0.6, duration));
}

export const esc = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Returns `text` escaped and set as one block span per line, broken after each of `after`, so a
 * long line breaks where it was designed to. Throws when one is missing: a copy change that moves a
 * break must be seen, not wrapped wherever it lands.
 */
export function lines(text: string, after: readonly string[]): string {
  const out: string[] = [];
  let rest = text;
  for (const a of after) {
    const i = rest.indexOf(a);
    if (i < 0) throw new Error(`no "${a}" to break after in "${text}"`);
    out.push(rest.slice(0, i + a.length).trim());
    rest = rest.slice(i + a.length);
  }
  out.push(rest.trim());
  return out.map((l) => `<span class="ln">${esc(l)}</span>`).join('');
}

/** Returns the element with this id, or throws: a page that lacks one is broken. */
export function byId<T extends HTMLElement | SVGElement = HTMLElement>(id: string, kind: new () => T): T {
  const el = document.getElementById(id);
  if (!(el instanceof kind)) throw new Error(`#${id} is missing or not a ${kind.name}`);
  return el;
}
