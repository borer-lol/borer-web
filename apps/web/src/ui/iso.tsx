// Isometric line drawings for the home page: slabs drawn with hairlines and
// faint fills in the page's own colors. Plain SVG, so they stay sharp at any
// size. Each moving part is its own stacked <svg> that CSS (`.iso-*` in
// styles.css) moves with transform and opacity only, so motion runs on the
// compositor and never repaints the rest of the drawing.
import grain from '@borer/brand/assets/grain.png?url';
import { MARK, spiral } from '@borer/brand/mark';
import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { EASE_IN_OUT, EASE_OUT, loop, still } from './motion.ts';

const C = Math.cos(Math.PI / 6);

type P3 = readonly [number, number, number];

/** Screen position of a point: x runs down-right, y down-left, z up. */
const at = ([x, y, z]: P3): readonly [number, number] => [(x - y) * C, (x + y) / 2 - z];

const pts = (ps: readonly P3[]): string =>
  ps
    .map((p) =>
      at(p)
        .map((n) => n.toFixed(2))
        .join(','),
    )
    .join(' ');

/** Lays a flat drawing in (u, v) onto the plane at height z, u along x and v along y from (x, y). */
const plane = (x: number, y: number, z: number): string => {
  const [sx, sy] = at([x, y, z]);
  return `matrix(${C.toFixed(4)} 0.5 ${(-C).toFixed(4)} 0.5 ${sx.toFixed(2)} ${sy.toFixed(2)})`;
};

type Box = {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  /** Corner radius of the slab's footprint. */
  readonly r?: number;
};

/** Points on an arc in the plane at height z, around (cx, cy), from angle a to b (radians). */
const arc = (cx: number, cy: number, r: number, a: number, b: number, z: number, steps = 10): P3[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / steps;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
  });

const Q = Math.PI / 4;

/**
 * The lower front outline of a rounded footprint at height z, split where its
 * two visible sides meet: from the leftmost point round the front corner, and
 * on from there to the rightmost point.
 */
function front({ x, y, w, d, r = 10 }: Box, z: number): readonly [P3[], P3[]] {
  return [
    [...arc(x + r, y + d - r, r, 3 * Q, 2 * Q, z), ...arc(x + w - r, y + d - r, r, 2 * Q, Q, z)],
    [...arc(x + w - r, y + d - r, r, Q, 0, z), ...arc(x + w - r, y + r, r, 0, -Q, z)],
  ];
}

/** The slab's leftmost, front-corner and rightmost points at height z, where its outline turns. */
function turns(box: Box, z: number): readonly [P3, P3, P3] {
  const [left, right] = front(box, z);
  const first = left[0];
  const mid = right[0];
  const last = right[right.length - 1];
  if (first === undefined || mid === undefined || last === undefined) throw new Error('empty outline');
  return [first, mid, last];
}

/**
 * A solid slab with rounded corners: two visible sides, a top, and whatever is
 * drawn on the top. Sides are filled without strokes; one outline traces the
 * bottom edge and the two silhouette verticals, so no seam shows between them.
 */
function Slab({ top, ...box }: Box & { readonly top?: ReactNode }) {
  const { x, y, z = 0, w, d, h, r = 10 } = box;
  const t = z + h;
  const [leftTop, rightTop] = front(box, t);
  const [leftLow, rightLow] = front(box, z);
  const [l, , rr] = turns(box, t);
  const [lz, , rz] = turns(box, z);
  const face = (upper: P3[], lower: P3[]) => pts([...upper, ...[...lower].reverse()]);
  return (
    <>
      {/* The page color behind the faint faces, so what lies behind stays hidden. */}
      <rect className="slab-base" transform={plane(x, y, t)} width={w} height={d} rx={r} />
      <polygon className="slab-base" points={face([...leftTop, ...rightTop], [...leftLow, ...rightLow])} />
      <polygon className="slab-l" points={face(leftTop, leftLow)} />
      <polygon className="slab-r" points={face(rightTop, rightLow)} />
      <polyline className="slab-edge" points={pts([l, lz, ...leftLow, ...rightLow, rz, rr])} />
      <rect className="slab-t" transform={plane(x, y, t)} width={w} height={d} rx={r} />
      {/* A faint grain over the faces, laid in each face's own plane. */}
      <polygon className="slab-grain" points={face([...leftTop, ...rightTop], [...leftLow, ...rightLow])} />
      <rect className="slab-grain" transform={plane(x, y, t)} width={w} height={d} rx={r} />
      {top === undefined ? null : <g transform={plane(x, y, t)}>{top}</g>}
    </>
  );
}

/**
 * One stacked <svg> of a drawing: a still part, or a part that moves as one.
 * `motion` moves the <svg> itself (fades, quick moves). `glide` moves a box
 * around it, for slow drifts: its keyframes carry a hair of rotation, because
 * Firefox's renderer snaps a pure translation to whole pixels and a slow drift
 * then jumps a pixel at a time. With the rotation it moves between pixels.
 */
type Layer = {
  readonly key: string;
  /** Motion class from styles.css for the whole <svg>; none for a still layer. */
  readonly motion?: string;
  readonly style?: CSSProperties;
  /** Motion class from styles.css for the drawing inside the <svg>. */
  readonly glide?: string;
  readonly glideStyle?: CSSProperties;
  /** Motion with computed keyframes, started with the drawing's others in one frame. */
  readonly play?: (el: SVGSVGElement) => Animation;
  readonly children: ReactNode;
};

/** A drawing: a faint dotted floor fading out from the middle, a glow, and its layers. */
function Art({
  view,
  label,
  floor = 150,
  layers,
}: {
  readonly view: readonly [number, number, number, number];
  readonly label: string;
  readonly floor?: number;
  readonly layers: readonly Layer[];
}) {
  const box = view.join(' ');
  const els = useRef(new Map<string, SVGSVGElement>());
  const root = useRef<HTMLDivElement>(null);
  // Drawings off screen hold still (styles.css pauses them), so only the ones
  // in view spend frames redrawing their glides.
  useEffect(() => {
    const el = root.current;
    if (el === null) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting === true) el.dataset['live'] = '';
      else delete el.dataset['live'];
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (still()) return;
    const runs = layers.flatMap((l) => {
      const el = els.current.get(l.key);
      return l.play === undefined || el === undefined ? [] : [l.play(el)];
    });
    return () => {
      for (const run of runs) run.cancel();
    };
  }, [layers]);
  return (
    <div
      ref={root}
      role="img"
      aria-label={label}
      className="iso-art relative w-full"
      style={{ aspectRatio: `${String(view[2])} / ${String(view[3])}` }}
    >
      <svg aria-hidden="true" viewBox={box} className="absolute inset-0 size-full">
        <g mask="url(#iso-fade)">
          <rect
            transform={plane(-floor, -floor, 0)}
            width={floor * 2}
            height={floor * 2}
            fill="url(#iso-dots)"
          />
        </g>
        <ellipse cx="0" cy="10" rx={floor * 0.9} ry={floor * 0.45} fill="url(#iso-glow)" />
      </svg>
      {layers.map((l) => {
        const svg = (
          <svg
            key={l.key}
            ref={(el) => {
              if (el === null) els.current.delete(l.key);
              else els.current.set(l.key, el);
            }}
            aria-hidden="true"
            viewBox={box}
            className={`iso absolute inset-0 size-full overflow-visible ${l.motion ?? ''}`}
            style={l.style}
          >
            {l.children}
          </svg>
        );
        return l.glide === undefined ? (
          svg
        ) : (
          <div key={l.key} className={`absolute inset-0 ${l.glide}`} style={l.glideStyle}>
            {svg}
          </div>
        );
      })}
    </div>
  );
}

/** Gradients and patterns every drawing shares; rendered once on the page. */
export function IsoDefs() {
  const stop = (offset: string, alpha: number) => (
    <stop offset={offset} style={{ stopColor: 'var(--color-fg)', stopOpacity: alpha }} />
  );
  return (
    <svg aria-hidden="true" className="absolute size-0 overflow-hidden">
      <defs>
        <linearGradient id="iso-top" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 0.11)}
          {stop('1', 0.03)}
        </linearGradient>
        <linearGradient id="iso-top-lit" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 0.22)}
          {stop('1', 0.07)}
        </linearGradient>
        <linearGradient id="iso-left" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 0.06)}
          {stop('1', 0.015)}
        </linearGradient>
        <linearGradient id="iso-right" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 0.035)}
          {stop('1', 0.008)}
        </linearGradient>
        <linearGradient id="iso-shine" x1="0" y1="0" x2="1" y2="0">
          {stop('0', 0)}
          {stop('0.5', 0.14)}
          {stop('1', 0)}
        </linearGradient>
        <radialGradient id="iso-shadow">
          <stop offset="0" style={{ stopColor: '#000', stopOpacity: 0.6 }} />
          <stop offset="1" style={{ stopColor: '#000', stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="iso-glow">
          {stop('0', 0.07)}
          {stop('1', 0)}
        </radialGradient>
        <radialGradient id="iso-fade-g">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id="iso-fade" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#iso-fade-g)" />
        </mask>
        <pattern id="iso-grain" width="64" height="64" patternUnits="userSpaceOnUse">
          <image href={grain} width="64" height="64" />
        </pattern>
        <pattern id="iso-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="1" style={{ fill: 'var(--color-fg)', fillOpacity: 0.22 }} />
        </pattern>
        <pattern
          id="iso-hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: 'var(--color-fg)', strokeOpacity: 0.55 }} />
        </pattern>
        <linearGradient id="iso-metal" x1="6" y1="4" x2="42" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--brand-metal-0)' }} />
          <stop offset="0.42" style={{ stopColor: 'var(--brand-metal-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--brand-metal-2)' }} />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** The mark on a floating tile, a light passing over its face now and then. */
export function Tile() {
  const s = 120;
  const h = 14;
  const k = 1.7;
  const o = (s - MARK.size * k) / 2;
  const r = 16;
  return (
    <Art
      view={[-122, -104, 244, 186]}
      label="The borer mark on a tile"
      floor={130}
      layers={[
        {
          key: 'shadow',
          motion: 'iso-shadow',
          children: <ellipse cx="0" cy="6" rx="98" ry="42" fill="url(#iso-shadow)" />,
        },
        {
          key: 'tile',
          glide: 'iso-bob',
          children: (
            <Slab
              x={-s / 2}
              y={-s / 2}
              w={s}
              d={s}
              h={h}
              r={r}
              top={
                <>
                  <clipPath id="iso-tile-face">
                    <rect width={s} height={s} rx={r} />
                  </clipPath>
                  <path
                    d={spiral()}
                    transform={`translate(${String(o)} ${String(o)}) scale(${String(k)})`}
                    fill="none"
                    stroke="url(#iso-metal)"
                    strokeWidth={MARK.stroke}
                    strokeLinejoin="round"
                  />
                  <g clipPath="url(#iso-tile-face)">
                    <rect className="iso-shine" x={-60} width={60} height={s} fill="url(#iso-shine)" />
                  </g>
                </>
              }
            />
          ),
        },
      ]}
    />
  );
}

/** Deterministic texture rows: `n` values in [0, 1) from a seed. */
const seq = (seed: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => (((seed + i) * 2654435761) % 1000) / 1000);

const BYTES = seq(7, 64);
const OPERANDS = seq(3, 8);
const C_LINES = [
  [0, 70],
  [1, 56],
  [2, 44],
  [2, 60],
  [1, 48],
  [1, 36],
  [0, 62],
  [0, 22],
] as const;

/** The top of one layer: bytes, instructions or pseudo-C, as a texture. */
function Face({ kind }: { readonly kind: 'bytes' | 'instructions' | 'pseudo' }) {
  if (kind === 'bytes')
    return (
      <>
        {BYTES.map((b, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed grid
            key={i}
            className="tex"
            x={14 + (i % 8) * 13}
            y={14 + Math.floor(i / 8) * 13}
            width="8"
            height="8"
            rx="1.5"
            style={{ opacity: 0.25 + b * 0.75 }}
          />
        ))}
      </>
    );
  if (kind === 'instructions')
    return (
      <>
        {OPERANDS.map((b, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed listing
          <g key={i}>
            <rect className="tex" x="14" y={15 + i * 13.5} width="18" height="5" rx="2.5" />
            <rect className="tex" x="38" y={15 + i * 13.5} width={28 + b * 50} height="5" rx="2.5" />
          </g>
        ))}
      </>
    );
  return (
    <>
      {C_LINES.map(([indent, w], i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed listing
          key={i}
          className="tex"
          x={14 + indent * 12}
          y={15 + i * 13.5}
          width={w}
          height="5"
          rx="2.5"
        />
      ))}
    </>
  );
}

/** Three layers lifting and lighting in turn: bytes, then instructions, then pseudo-C. */
export function Layers({ period }: { readonly period: number }) {
  const s = 130;
  const h = 7;
  const edge = s * C;
  const layers = [
    { kind: 'bytes', z: 0, label: 'bytes', side: 'r' },
    { kind: 'instructions', z: 54, label: 'instructions', side: 'l' },
    { kind: 'pseudo', z: 108, label: 'pseudo-C', side: 'r' },
  ] as const;
  return (
    <Art
      view={[-240, -200, 480, 286]}
      label="Bytes, instructions and pseudo-C as three stacked layers"
      layers={layers.flatMap((l, i) => {
        const style = {
          animationDelay: `${String((i * period) / 3)}s`,
          animationDuration: `${String(period)}s`,
        };
        const y = -(l.z + h / 2);
        const plate = (lit: boolean) => (
          <>
            <Slab x={-s / 2} y={-s / 2} z={l.z} w={s} d={s} h={h} r={14} top={<Face kind={l.kind} />} />
            <line
              className="iso-lead"
              x1={l.side === 'r' ? edge + 8 : -edge - 8}
              x2={l.side === 'r' ? edge + 34 : -edge - 34}
              y1={y}
              y2={y}
            />
            <text
              className={`iso-label ${lit ? 'iso-label-on' : ''}`}
              x={l.side === 'r' ? edge + 40 : -edge - 40}
              y={y + 3.5}
              textAnchor={l.side === 'r' ? 'start' : 'end'}
            >
              {l.label}
            </text>
          </>
        );
        return [
          { key: l.kind, glide: 'iso-lift', glideStyle: style, children: plate(false) },
          {
            key: `${l.kind}-lit`,
            motion: 'iso-lit',
            style,
            glide: 'iso-lift',
            glideStyle: style,
            children: plate(true),
          },
        ];
      })}
    />
  );
}

/** Milliseconds of one read of the file in Hostile. */
const READ_MS = 6000;

/** The reader's walk as [offset, segment, opacity]: glide, pause, glide, then rest on the bad one. */
const WALK: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.05, 0, 1],
  [0.09, 0, 1],
  [0.15, 1, 1],
  [0.19, 1, 1],
  [0.25, 2, 1],
  [0.29, 2, 1],
  [0.35, 3, 1],
  [0.39, 3, 1],
  [0.45, 4, 1],
  [0.49, 4, 1],
  [0.56, 5, 1],
  [0.86, 5, 1],
  [0.92, 5, 0],
  [1, 5, 0],
];

/** The hit and its error note: hidden while the reader walks, shown while it rests. */
const HIT: Keyframe[] = [
  { offset: 0, opacity: 0 },
  { offset: 0.54, opacity: 0, easing: EASE_IN_OUT },
  { offset: 0.6, opacity: 1 },
  { offset: 0.84, opacity: 1, easing: EASE_IN_OUT },
  { offset: 0.92, opacity: 0 },
  { offset: 1, opacity: 0 },
];
const POP: Keyframe[] = [
  { offset: 0, opacity: 0, transform: 'translateY(8px)' },
  { offset: 0.55, opacity: 0, transform: 'translateY(8px)', easing: EASE_OUT },
  { offset: 0.64, opacity: 1, transform: 'translateY(0)' },
  { offset: 0.84, opacity: 1, transform: 'translateY(0)', easing: EASE_IN_OUT },
  { offset: 0.92, opacity: 0, transform: 'translateY(-4px)' },
  { offset: 1, opacity: 0, transform: 'translateY(-4px)' },
];

/** A file read segment by segment; the reader glides to the malformed part and stops with an error. */
export function Hostile() {
  const view = [-135, -100, 270, 182] as const;
  const w = 220;
  const d = 60;
  const n = 8;
  const bad = 5;
  const seg = w / n;
  const x = -w / 2;
  const y = -d / 2;
  const top = plane(x, y, 12);
  const [cx, cy] = at([x + (bad + 0.5) * seg, 0, 12]);
  // One segment along x as a share of the drawing's box: the reader's stride.
  const dx = ((seg * C) / view[2]) * 100;
  const dy = (seg / 2 / view[3]) * 100;
  const walk: Keyframe[] = WALK.map(([offset, k, opacity]) => ({
    offset,
    opacity,
    transform: `translate(${(k * dx).toFixed(3)}%, ${(k * dy).toFixed(3)}%)`,
    easing: EASE_IN_OUT,
  }));
  return (
    <Art
      view={view}
      label="A file read in bounds, stopping with an error at a malformed part"
      layers={[
        {
          key: 'file',
          children: (
            <>
              <g transform={plane(x, y, 0)}>
                <rect className="iso-bounds" x={-10} y={-10} width={w + 20} height={d + 20} rx={14} />
              </g>
              <Slab
                x={x}
                y={y}
                w={w}
                d={d}
                h={12}
                r={8}
                top={
                  <>
                    {Array.from({ length: n - 1 }, (_, i) => (i + 1) * seg).map((u) => (
                      <line key={u} className="iso-seam" x1={u} x2={u} y1="0" y2={d} />
                    ))}
                    <rect x={bad * seg} width={seg} height={d} fill="url(#iso-hatch)" opacity="0.5" />
                  </>
                }
              />
            </>
          ),
        },
        {
          key: 'hit',
          motion: 'iso-hit',
          play: (el) => loop(el, HIT, READ_MS),
          children: (
            <g transform={top}>
              <rect x={bad * seg} width={seg} height={d} fill="url(#iso-hatch)" />
            </g>
          ),
        },
        {
          key: 'reader',
          motion: 'iso-scan',
          play: (el) => loop(el, walk, READ_MS),
          children: (
            <g transform={top}>
              <rect className="iso-reader" width={seg} height={d} rx={6} />
            </g>
          ),
        },
        {
          key: 'error',
          motion: 'iso-pop',
          play: (el) => loop(el, POP, READ_MS),
          children: (
            <>
              <line className="iso-lead" x1={cx} x2={cx} y1={cy - 6} y2={-50} />
              <rect className="iso-chip" x={cx - 68} y={-72} width="136" height="22" rx="11" />
              <rect className="iso-chip-grain" x={cx - 68} y={-72} width="136" height="22" rx="11" />
              <text className="iso-label iso-chip-text" x={cx} y={-57.6} textAnchor="middle">
                error, not a crash
              </text>
            </>
          ),
        },
      ]}
    />
  );
}

/** Names go on a sheet over the binary, never into it, then save to a project file. */
export function Overlay({ period }: { readonly period: number }) {
  const s = 120;
  const tags = [
    [22, 58],
    [48, 42],
    [74, 66],
  ] as const;
  const r = 14;
  const binary: Box = { x: -s / 2, y: -s / 2, w: s, d: s, h: 18, r };
  const lows = turns(binary, 18);
  const highs = turns({ ...binary, z: 62, h: 2 }, 62);
  const [tx, ty] = at([-s / 2, -s / 2, 64]);
  const [bx, by] = at([-s / 2, s / 2, 9]);
  const [ox, oy] = at([s / 2, -s / 2, 63]);
  // The sheet and its tags float together; the tags fade on the steps' beat.
  const beat = { animationDuration: `${String(period)}s` };
  const tagRects = (className: string) => (
    <g transform={plane(-s / 2, -s / 2, 64)}>
      {tags.map(([v, w]) => (
        <rect key={v} className={className} x="16" y={v} width={w} height="14" rx="5" />
      ))}
    </g>
  );
  return (
    <Art
      view={[-215, -178, 430, 258]}
      label="Names on an overlay above the binary, saved to a project file"
      layers={[
        {
          key: 'binary',
          children: (
            <>
              <Slab
                x={-s / 2}
                y={-s / 2}
                w={s}
                d={s}
                h={18}
                r={r}
                top={BYTES.map((b, i) => (
                  <rect
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed grid
                    key={i}
                    className="tex"
                    x={14 + (i % 8) * 12}
                    y={14 + Math.floor(i / 8) * 12}
                    width="7"
                    height="7"
                    rx="1.5"
                    style={{ opacity: 0.15 + b * 0.35 }}
                  />
                ))}
              />
              {lows.map((low, i) => {
                const [x1, y1] = at(low);
                const [, y2] = at(highs[i] ?? low);
                return <line key={`${String(x1)}`} className="iso-post" x1={x1} x2={x1} y1={y1} y2={y2} />;
              })}
              <line className="iso-lead" x1={bx - 8} x2={bx - 30} y1={by} y2={by} />
              <text className="iso-label" x={bx - 36} y={by + 3.5} textAnchor="end">
                notepad.exe
              </text>
              <line className="iso-lead" x1={ox + 8} x2={ox + 30} y1={oy} y2={oy} />
              <text className="iso-label" x={ox + 36} y={oy + 3.5}>
                overlay
              </text>
              <line className="iso-lead" x1={tx} x2={tx} y1={ty - 8} y2={-140} />
            </>
          ),
        },
        {
          key: 'sheet',
          glide: 'iso-bob',
          children: (
            <g className="iso-sheet-face">
              <Slab x={-s / 2} y={-s / 2} z={62} w={s} d={s} h={2} r={r} />
            </g>
          ),
        },
        {
          key: 'draft',
          motion: 'iso-draft',
          style: beat,
          glide: 'iso-bob',
          children: tagRects('iso-tag-draft'),
        },
        { key: 'apply', motion: 'iso-apply', style: beat, glide: 'iso-bob', children: tagRects('iso-tag') },
        {
          key: 'save',
          motion: 'iso-save',
          style: { animationDuration: `${String(period)}s` },
          children: (
            <>
              <rect className="iso-chip" x={tx - 52} y={-164} width="104" height="22" rx="11" />
              <rect className="iso-chip-grain" x={tx - 52} y={-164} width="104" height="22" rx="11" />
              <text className="iso-label iso-chip-text" x={tx} y={-149.6} textAnchor="middle">
                project.json
              </text>
            </>
          ),
        },
      ]}
    />
  );
}

/** A rectangle on a slab's face: x, y, width and height in the face's 120-unit plane. */
type Mark4 = readonly [number, number, number, number];

/** What each way in draws on its slab's face. */
const FACES: Readonly<Record<'app' | 'cli' | 'mcp', readonly Mark4[]>> = {
  // A window: a title bar, a list on the left, lines of code on the right.
  app: [
    [16, 16, 88, 9],
    ...[0, 1, 2, 3, 4, 5].map((i): Mark4 => [16, 32 + i * 12, 24, 6]),
    ...[60, 44, 52, 36, 48, 28].map((w, i): Mark4 => [48, 32 + i * 12, w, 6]),
  ],
  // A terminal: a prompt and a line on each row, a cursor on the last.
  cli: [
    ...[56, 40, 64, 32].flatMap((w, i): Mark4[] => [
      [16, 18 + i * 16, 6, 6],
      [28, 18 + i * 16, w, 6],
    ]),
    [28, 82, 8, 10],
  ],
  // A plug: two prongs, the body, and the cable.
  mcp: [
    [46, 20, 6, 18],
    [68, 20, 6, 18],
    [38, 38, 44, 30],
    [56, 68, 8, 34],
  ],
};

/** One way into borer: its own slab floating over the engine slab every way shares. */
export function Way({ kind, label }: { readonly kind: keyof typeof FACES; readonly label: string }) {
  const s = 120;
  const r = 14;
  const engine: Box = { x: -s / 2, y: -s / 2, w: s, d: s, h: 18, r };
  const lows = turns(engine, 18);
  const highs = turns({ ...engine, z: 62, h: 12 }, 62);
  const [bx, by] = at([-s / 2, s / 2, 9]);
  return (
    <Art
      view={[-185, -150, 370, 230]}
      label={`The ${label} over the engine every way shares`}
      layers={[
        {
          key: 'engine',
          children: (
            <>
              <Slab
                {...engine}
                top={BYTES.map((b, i) => (
                  <rect
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed grid
                    key={i}
                    className="tex"
                    x={14 + (i % 8) * 12}
                    y={14 + Math.floor(i / 8) * 12}
                    width="7"
                    height="7"
                    rx="1.5"
                    style={{ opacity: 0.15 + b * 0.35 }}
                  />
                ))}
              />
              {lows.map((low, i) => {
                const [x1, y1] = at(low);
                const [, y2] = at(highs[i] ?? low);
                return <line key={`${String(x1)}`} className="iso-post" x1={x1} x2={x1} y1={y1} y2={y2} />;
              })}
              <line className="iso-lead" x1={bx - 8} x2={bx - 30} y1={by} y2={by} />
              <text className="iso-label" x={bx - 36} y={by + 3.5} textAnchor="end">
                engine
              </text>
            </>
          ),
        },
        {
          key: 'way',
          glide: 'iso-bob',
          children: (
            <Slab
              x={-s / 2}
              y={-s / 2}
              z={62}
              w={s}
              d={s}
              h={12}
              r={r}
              top={FACES[kind].map(([x, y, w, h]) => (
                <rect
                  key={`${String(x)}-${String(y)}`}
                  className="tex"
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="1.5"
                />
              ))}
            />
          ),
        },
      ]}
    />
  );
}
