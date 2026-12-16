// Shared motion: the easing curves and the looping animations that need
// computed keyframes. Everything here animates transform and opacity only, so
// the browser runs it on the compositor without repainting the page.

/** True when the reader asked for less motion. */
export const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ease in and out, for moves that start and settle softly. */
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

/** Ease out, for things that arrive and settle. */
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Loops keyframes on an element forever; the caller cancels the returned animation. */
export const loop = (el: Element, frames: Keyframe[], ms: number, delay = 0): Animation =>
  el.animate(frames, { duration: ms, delay, iterations: Number.POSITIVE_INFINITY });

type Point = readonly [number, number];

const ease = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** A point on a cubic Bézier curve at parameter t. */
function bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const a = u ** 3;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t ** 3;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

/**
 * Keyframes that carry a dot along a cubic Bézier curve in `share` of the cycle,
 * easing in and out and fading at both ends, then resting hidden for the rest.
 */
export function travel(curve: readonly [Point, Point, Point, Point], share: number, steps = 32): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = bezier(...curve, ease(t));
    frames.push({
      offset: t * share,
      transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`,
      opacity: Math.min(1, t / 0.15, (1 - t) / 0.15),
    });
  }
  const last = frames[frames.length - 1];
  if (last !== undefined && share < 1) frames.push({ ...last, offset: 1, opacity: 0 });
  return frames;
}
