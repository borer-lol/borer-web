// Marks drawn in code: borer's own output as faint monospace text, darker
// toward the edges and in patches, leaning toward the pointer. The borer mark
// writes the text along its line; a filled mark fills its shape with rows.
import { MARK, spiral } from '@borer/brand/mark';
import { type PointerEvent as ReactPointerEvent, useEffect, useId, useRef, useState } from 'react';
import { still } from './motion.ts';

/** How far the mark leans toward the pointer: pixels of shift, degrees of tilt. */
const SHIFT = 14;
const TILT = 9;

/**
 * Leans an element toward the pointer with an eased 3D tilt. Only its transform
 * changes, so the browser never redraws what is inside to move it.
 */
function useLean<T extends HTMLElement>(on = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (el === null || !on || still()) return;
    let to = { x: 0, y: 0 };
    let at = { x: 0, y: 0 };
    let raf = 0;
    const follow = () => {
      at = { x: at.x + (to.x - at.x) * 0.08, y: at.y + (to.y - at.y) * 0.08 };
      el.style.transform = `perspective(900px) translate3d(${(at.x * SHIFT).toFixed(2)}px, ${(at.y * SHIFT).toFixed(2)}px, 0) rotateX(${(-at.y * TILT).toFixed(2)}deg) rotateY(${(at.x * TILT).toFixed(2)}deg)`;
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.001 ? requestAnimationFrame(follow) : 0;
    };
    // Where the pointer is relative to the element, as -1..1 across the window around it.
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const ny = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
      to = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) };
      if (raf === 0) raf = requestAnimationFrame(follow);
    };
    const leave = () => {
      to = { x: 0, y: 0 };
      if (raf === 0) raf = requestAnimationFrame(follow);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [on]);
  return ref;
}

/** The metal fade, and a mask that darkens toward the edges and in soft patches. */
function Shading({ id, box }: { readonly id: string; readonly box: number }) {
  const pad = box / 12;
  return (
    <>
      <linearGradient id={`${id}-metal`} x1="0" y1="0" x2={box} y2={box} gradientUnits="userSpaceOnUse">
        <stop offset="0" style={{ stopColor: 'var(--brand-metal-0)' }} />
        <stop offset="0.42" style={{ stopColor: 'var(--brand-metal-1)' }} />
        <stop offset="1" style={{ stopColor: 'var(--brand-metal-2)' }} />
      </linearGradient>
      <radialGradient id={`${id}-fall`} cx="0.55" cy="0.6" r="0.6">
        <stop offset="0.35" stopColor="#fff" />
        <stop offset="1" stopColor="#222" />
      </radialGradient>
      {/* Soft patches: noise turned into a black veil of varying strength. */}
      <filter id={`${id}-patches`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency={(4.3 / box).toFixed(3)} numOctaves="2" seed="11" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -1.15" />
      </filter>
      <mask
        id={`${id}-shade`}
        maskUnits="userSpaceOnUse"
        x={-pad}
        y={-pad}
        width={box + 2 * pad}
        height={box + 2 * pad}
      >
        <rect x={-pad} y={-pad} width={box + 2 * pad} height={box + 2 * pad} fill={`url(#${id}-fall)`} />
        <rect
          x={-pad}
          y={-pad}
          width={box + 2 * pad}
          height={box + 2 * pad}
          filter={`url(#${id}-patches)`}
          opacity="0.7"
        />
      </mask>
    </>
  );
}

/** How a rewrite moves: the wipe out, the pause between texts, the write in. */
const WIPE_MS = 900;
const WRITE_MS = 1700;
const HOLD_MS = 6500;
const WRITE_EASE = 'cubic-bezier(.2,.7,.2,1)';

/**
 * The borer mark, its line written in borer's own output. It writes itself in
 * along the line on load; with more than one text, it wipes out and writes the
 * next one in every few seconds, a bright tip leading the pen.
 */
export function CodeMark({
  codes,
  className = '',
}: {
  readonly codes: readonly string[];
  readonly className?: string;
}) {
  const id = useId().replaceAll(':', '');
  const ref = useLean<HTMLDivElement>();
  const draw = useRef<SVGPathElement>(null);
  const tip = useRef<SVGPathElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (codes.length < 2 || still()) return;
    const stop = new AbortController();
    // A call, not a field read, so the check after each await is not narrowed away.
    const gone = () => stop.signal.aborted;
    let timer = 0;
    // The pen's front sits at 1 - offset while writing in and at -offset while
    // wiping out; the tip's one short dash follows it there.
    const move = (from: number, to: number, ms: number, easing: string, lead: number) =>
      Promise.all([
        draw.current?.animate([{ strokeDashoffset: from }, { strokeDashoffset: to }], {
          duration: ms,
          easing,
          fill: 'forwards',
        }).finished,
        tip.current?.animate(
          [
            { strokeDashoffset: from + lead, opacity: 0 },
            { opacity: 1, offset: 0.12 },
            { opacity: 1, offset: 0.85 },
            { strokeDashoffset: to + lead, opacity: 0 },
          ],
          { duration: ms, easing, fill: 'forwards' },
        ).finished,
      ]);
    const cycle = async () => {
      await move(0, -1, WIPE_MS, 'cubic-bezier(.5,0,.75,0)', 0);
      if (gone()) return;
      setAt((n) => (n + 1) % codes.length);
      await move(1, 0, WRITE_MS, WRITE_EASE, -1);
      if (!gone()) timer = window.setTimeout(() => void cycle(), HOLD_MS);
    };
    timer = window.setTimeout(() => void cycle(), HOLD_MS + WRITE_MS);
    return () => {
      stop.abort();
      window.clearTimeout(timer);
    };
  }, [codes.length]);
  const line = `${codes[at] ?? ''}  `.repeat(4);
  const pen = {
    fill: 'none',
    stroke: '#fff',
    strokeWidth: MARK.stroke * 1.7,
    strokeLinecap: 'round',
  } as const;
  return (
    <div ref={ref} className={`codemark ${className}`}>
      <svg
        viewBox={`0 0 ${String(MARK.size)} ${String(MARK.size)}`}
        className="size-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <path id={`${id}-line`} d={spiral()} />
          <Shading id={id} box={MARK.size} />
          <mask id={`${id}-draw`} maskUnits="userSpaceOnUse" x="-8" y="-8" width="64" height="64">
            <path ref={draw} className="codemark-draw" d={spiral()} pathLength={1} {...pen} />
          </mask>
          <mask id={`${id}-tip`} maskUnits="userSpaceOnUse" x="-8" y="-8" width="64" height="64">
            <path ref={tip} className="codemark-tip" d={spiral()} pathLength={1} {...pen} />
          </mask>
        </defs>
        <g mask={`url(#${id}-shade)`}>
          <use
            href={`#${id}-line`}
            fill="none"
            stroke={`url(#${id}-metal)`}
            strokeWidth={MARK.stroke}
            strokeLinejoin="round"
            opacity="0.12"
          />
          <g mask={`url(#${id}-draw)`}>
            <Written id={id} line={line} fill={`url(#${id}-metal)`} />
          </g>
        </g>
        <g mask={`url(#${id}-tip)`} className="codemark-glow">
          <Written id={id} line={line} fill="#fff" />
        </g>
      </svg>
    </div>
  );
}

/** The two rows of text along the mark's line. */
function Written({ id, line, fill }: { readonly id: string; readonly line: string; readonly fill: string }) {
  return (
    <>
      <text className="codemark-text" fill={fill}>
        <textPath href={`#${id}-line`}>
          <tspan dy="-0.32">{line}</tspan>
        </textPath>
      </text>
      <text className="codemark-text" fill={fill} opacity="0.75">
        <textPath href={`#${id}-line`} startOffset="3">
          <tspan dy="0.98">{line}</tspan>
        </textPath>
      </text>
    </>
  );
}

/**
 * A filled mark (a 24-unit simple-icons path) written in code: rows of borer's
 * output, clipped to the mark's shape (even-odd, so an inner contour cuts a hole),
 * over a faint ghost of it.
 */
export function CodeShape({
  path,
  code,
  label,
  reveal,
  className = '',
}: {
  readonly path: string;
  readonly code: readonly string[];
  readonly label: string;
  /**
   * The mark's own color. While the pointer hovers, the code near it glows in
   * that color and the rows slide with the pointer, alternate rows each way.
   */
  readonly reveal?: string;
  readonly className?: string;
}) {
  const id = useId().replaceAll(':', '');
  // A mark with a hover glow holds still: a tilt would move the code out from under the pointer.
  const ref = useLean<HTMLDivElement>(reveal === undefined);
  const lens = useLens(reveal !== undefined);
  const rows = 34;
  const pitch = 24 / rows;
  // The rows tick sideways with the pointer, a character at a time, alternate
  // rows each way; both layers rotate the same text, so they stay aligned.
  const lines = (fill: string) =>
    Array.from({ length: rows }, (_, i) => {
      const line = code[i % code.length] ?? '';
      const text = `${line}  ${line}  ${line}  ${line}`;
      return (
        <text
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed rows
          key={i}
          className="codeshape-text"
          x={-14 - ((i * 7) % 11)}
          y={(i + 0.85) * pitch}
          fill={fill}
        >
          {rotate(text, i % 2 === 0 ? lens.shift : -lens.shift)}
        </text>
      );
    });
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={`codemark relative ${className}`}
      onPointerMove={lens.move}
      onPointerEnter={lens.move}
      onPointerLeave={lens.leave}
    >
      <svg ref={lens.svg} viewBox="0 0 24 24" className="size-full overflow-visible" aria-hidden="true">
        <defs>
          <Shading id={id} box={24} />
          <clipPath id={`${id}-shape`}>
            <path d={path} clipRule="evenodd" />
          </clipPath>
        </defs>
        <g mask={`url(#${id}-shade)`}>
          <path d={path} fillRule="evenodd" fill={`url(#${id}-metal)`} opacity="0.1" />
          <g clipPath={`url(#${id}-shape)`}>{lines(`url(#${id}-metal)`)}</g>
        </g>
      </svg>
      {reveal === undefined ? null : (
        // The same rows in the mark's color, seen through a soft spot that follows the pointer.
        <div
          ref={lens.glow}
          className="codeshape-lit pointer-events-none absolute inset-0"
          style={{ color: reveal }}
        >
          <svg viewBox="0 0 24 24" className="size-full overflow-visible" aria-hidden="true">
            <defs>
              <clipPath id={`${id}-lit`}>
                <path d={path} clipRule="evenodd" />
              </clipPath>
            </defs>
            <path d={path} fillRule="evenodd" fill="currentColor" opacity="0.2" />
            <g clipPath={`url(#${id}-lit)`}>{lines('currentColor')}</g>
          </svg>
        </div>
      )}
    </div>
  );
}

/** Text turned by n characters: positive moves it left, negative right. */
const rotate = (text: string, n: number): string => {
  const k = ((n % text.length) + text.length) % text.length;
  return k === 0 ? text : text.slice(k) + text.slice(0, k);
};

/** The radius of the hover glow, and how far the rows slide per unit of pointer travel. */
const LENS_R = 10;
/** Characters the rows turn per unit of pointer travel across the mark. */
const TICK = 1.4;

/**
 * The hover glow over a mark: it fades up where the pointer enters, trails it,
 * and fades when it leaves, while the rows tick sideways with the pointer's
 * position. The spot changes once per frame while it moves.
 */
function useLens(on: boolean) {
  const svg = useRef<SVGSVGElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const state = useRef({ x: 12, y: 12, r: 0, tx: 12, ty: 12, tr: 0, raf: 0 });
  const [shift, setShift] = useState(0);
  const tick = () => {
    const s = state.current;
    const k = still() ? 1 : 0.18;
    s.x += (s.tx - s.x) * k;
    s.y += (s.ty - s.y) * k;
    s.r += (s.tr - s.r) * (still() ? 1 : 0.1);
    const g = glow.current;
    if (g !== null) {
      // Set whole, not through custom properties: Chrome repaints a mask fed by
      // changing variables only in part.
      const px = (Math.max(0, s.r) / 24) * g.clientWidth;
      g.style.maskImage = `radial-gradient(circle at ${((s.x / 24) * 100).toFixed(2)}% ${((s.y / 24) * 100).toFixed(2)}%, #000 0, #000 ${(px * 0.45).toFixed(1)}px, transparent ${px.toFixed(1)}px)`;
    }
    const moving = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tr - s.r) > 0.005;
    s.raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (state.current.raf === 0) state.current.raf = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);
  const move = (e: ReactPointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!on || box === undefined || still()) return;
    const s = state.current;
    s.tx = ((e.clientX - box.left) / box.width) * 24;
    s.ty = ((e.clientY - box.top) / box.height) * 24;
    // Opening: start from where the pointer came in, not from the last spot.
    if (s.tr === 0 && s.r < 0.2) {
      s.x = s.tx;
      s.y = s.ty;
    }
    s.tr = LENS_R;
    setShift(Math.round((s.tx - 12) * TICK));
    wake();
  };
  const leave = () => {
    const s = state.current;
    s.tr = 0;
    wake();
  };
  return { svg, glow, shift, move, leave };
}
