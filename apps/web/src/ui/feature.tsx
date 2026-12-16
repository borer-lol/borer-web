// The home page's parts: a centered column of hairline-ruled cells, each with
// a title and a sentence, most with a live illustration. Illustrations are real
// borer output in terminal windows on the sheen, or rendered objects that loop.
import sheen from '@borer/brand/assets/sheen.avif?url';
import type { LucideIcon } from 'lucide-react';
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { ProductIcon, TitleIcon } from './icon.tsx';
import { loop, still, travel } from './motion.ts';

const IN_VIEW: IntersectionObserverInit = { rootMargin: '0px 0px -12% 0px' };

/** Sets `data-in` on the element once it scrolls into view; CSS animates off it. */
function useIn<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting !== true) return;
      el.dataset['in'] = '';
      io.disconnect();
    }, IN_VIEW);
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** A centered heading between grids. */
export function Heading({ children, sub }: { readonly children: ReactNode; readonly sub?: ReactNode }) {
  return (
    <div className="px-6 pt-20 pb-12 text-center sm:pt-24 sm:pb-16">
      <h2 className="mx-auto max-w-[18ch] font-medium text-[34px] leading-[1.1] tracking-[-0.02em] sm:text-[44px]">
        {children}
      </h2>
      {sub === undefined ? null : (
        <p className="mx-auto mt-5 max-w-[52ch] text-soft leading-relaxed">{sub}</p>
      )}
    </div>
  );
}

/** A row of cells, two across on wide screens, ruled between and above. */
export function Grid({ children }: { readonly children: ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-[20px] border border-line md:grid-cols-2 md:[&>*:nth-child(even)]:border-l [&>*:nth-child(n+2)]:border-t md:[&>*:nth-child(2)]:border-t-0 md:[&>*:nth-child(n+3)]:border-t [&>*]:border-line">
      {children}
    </div>
  );
}

/** One feature: title and sentence on top, the illustration, when it has one, filling the rest. */
export function Cell({
  icon,
  title,
  text,
  art,
}: {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly text: ReactNode;
  readonly art?: ReactNode;
}) {
  const ref = useIn<HTMLDivElement>();
  return (
    <div ref={ref} className="cell flex min-w-0 flex-col">
      <div className={`px-7 pt-9 sm:px-9 ${art === undefined ? 'pb-9' : ''}`}>
        <h3 className="flex items-center gap-2.5 font-medium text-[19px] text-fg tracking-[-0.01em]">
          <TitleIcon icon={icon} />
          {title}
        </h3>
        <p className="mt-2 max-w-[46ch] text-[15px] text-soft leading-relaxed">{text}</p>
      </div>
      {art === undefined ? null : (
        <div className="relative mt-8 flex min-h-[300px] flex-1 items-center justify-center overflow-hidden">
          {art}
        </div>
      )}
    </div>
  );
}

/** Radius of the light that trails the pointer over the sheen, in pixels. */
const LAMP = 260;

/**
 * The brushed-metal ground a terminal window floats on. The metal drifts on its
 * own layer; a soft light trails the pointer, eased toward it every frame.
 */
export function Sheen({ children }: { readonly children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const light = lamp.current;
    if (el === null || light === null) return;
    let to = { x: 0, y: 0 };
    let at = { x: 0, y: 0 };
    let raf = 0;
    const place = () => {
      light.style.transform = `translate3d(${String(at.x - LAMP)}px, ${String(at.y - LAMP)}px, 0)`;
    };
    const follow = () => {
      at = { x: at.x + (to.x - at.x) * 0.14, y: at.y + (to.y - at.y) * 0.14 };
      place();
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    // On entry the light starts where the pointer is, so it never sweeps in from a corner.
    const enter = (e: PointerEvent) => {
      to = point(e);
      at = to;
      place();
    };
    const move = (e: PointerEvent) => {
      to = point(e);
      if (raf === 0) raf = requestAnimationFrame(follow);
    };
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointermove', move);
    };
  }, []);
  return (
    <div
      ref={ref}
      className="sheen relative flex size-full min-h-[300px] items-center justify-center overflow-hidden px-6 py-10"
    >
      <div
        aria-hidden="true"
        className="sheen-ground absolute -inset-[12%] bg-center bg-cover"
        style={{ backgroundImage: `url(${sheen})` }}
      />
      <div
        ref={lamp}
        aria-hidden="true"
        className="sheen-light pointer-events-none absolute top-0 left-0"
        style={{ width: LAMP * 2, height: LAMP * 2 }}
      />
      <div className="relative flex w-full justify-center">{children}</div>
    </div>
  );
}

/** Mono labels joined by hairlines, lit one after another in a loop. */
export function Steps({ items }: { readonly items: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-y-2 font-mono text-[11px]">
      {items.map((s, i) => (
        <Fragment key={s}>
          {i === 0 ? null : <span className="h-px w-6 bg-fg/20" />}
          {/* The lit copy fades over the dim one, so lighting up is an opacity change only. */}
          <span className="relative">
            <span className="glass block rounded-full border border-fg/12 px-3.5 py-1.5 text-mute">{s}</span>
            <span
              aria-hidden="true"
              className="glass glass-lit step-lit absolute inset-0 rounded-full border border-fg/45 px-3.5 py-1.5 text-fg"
              style={{
                animationDelay: `${String(i * 1.2)}s`,
                animationDuration: `${String(items.length * 1.2)}s`,
              }}
            >
              {s}
            </span>
          </span>
        </Fragment>
      ))}
    </div>
  );
}

type Point = readonly [number, number];

/** One wire: its item, and the cubic Bézier from where it starts to where it ends. */
type Wire = { readonly key: string; readonly curve: readonly [Point, Point, Point, Point] };

const pathOf = ([a, b, c, d]: Wire['curve']): string =>
  `M${a.join(' ')}C${b.join(' ')} ${c.join(' ')} ${d.join(' ')}`;

/** Milliseconds one pulse cycle takes; it travels for PULSE_SHARE of it and rests the rest. */
const PULSE_MS = 3400;
const PULSE_SHARE = 0.62;

/**
 * Items on the left, a center piece, items on the right. Curves join every item
 * to the center and a lit dot glides along each, in from the left and out to the
 * right. The dots move by transform alone, so they never repaint the wires.
 */
export function Hub({
  left,
  center,
  right,
  captions,
  notes,
}: {
  readonly left: readonly string[];
  readonly center: ReactNode;
  readonly right: readonly string[];
  readonly captions: readonly [string, string];
  /** A muted line under each list, for what it does not draw. */
  readonly notes: readonly [string, string];
}) {
  const ref = useIn<HTMLDivElement>();
  const [wires, setWires] = useState<readonly Wire[]>([]);
  const [hot, setHot] = useState<string | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (root === null) return;
    const draw = () => {
      const box = root.getBoundingClientRect();
      const mid = root.querySelector('[data-hub-center]')?.getBoundingClientRect();
      if (mid === undefined) return;
      const cy = mid.top + mid.height / 2 - box.top;
      setWires(
        [...root.querySelectorAll<HTMLElement>('[data-hub-item]')].map((el) => {
          const r = el.getBoundingClientRect();
          const y = r.top + r.height / 2 - box.top;
          const isLeft = el.dataset['hubItem'] === 'l';
          const x0 = (isLeft ? r.right : r.left) - box.left;
          const x1 = (isLeft ? mid.left + mid.width * 0.105 : mid.right - mid.width * 0.105) - box.left;
          const mx = (x0 + x1) / 2;
          const item: Point = [x0, y];
          const hub: Point = [x1, cy];
          return {
            key: el.dataset['key'] ?? '',
            curve: isLeft ? [item, [mx, y], [mx, cy], hub] : [hub, [mx, cy], [mx, y], item],
          };
        }),
      );
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    return () => ro.disconnect();
  }, [ref]);

  // A dot per wire, started once the hub is in view and paused while it is not.
  useEffect(() => {
    const root = ref.current;
    if (root === null || wires.length === 0 || still()) return;
    const runs = wires.flatMap((w, i) => {
      const dot = root.querySelector(`[data-dot="${CSS.escape(w.key)}"]`);
      if (dot === null) return [];
      const run = loop(dot, travel(w.curve, PULSE_SHARE), PULSE_MS, ((i * 530) % PULSE_MS) + 200);
      run.pause();
      return [run];
    });
    const io = new IntersectionObserver(([e]) => {
      for (const run of runs) {
        if (e?.isIntersecting === true) run.play();
        else run.pause();
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      for (const run of runs) run.cancel();
    };
  }, [ref, wires]);

  const list = (items: readonly string[], side: 'l' | 'r', caption: string, note: string) => (
    <div
      className={`relative flex flex-wrap justify-center gap-2 md:flex-col md:pt-10 ${side === 'l' ? 'md:items-end' : 'md:items-start'}`}
    >
      {/* Both captions sit on the top line, however long each list is. */}
      <span className="mb-1 w-full text-center font-mono text-[10.5px] text-mute uppercase tracking-[0.14em] md:absolute md:top-0 md:mb-0 md:w-auto">
        {caption}
      </span>
      {items.map((it) => (
        <span
          key={it}
          data-hub-item={side}
          data-key={it}
          onPointerEnter={() => setHot(it)}
          onPointerLeave={() => setHot(null)}
          className="inline-flex items-center gap-2 rounded-md border border-fg/15 bg-bg px-3 py-1.5 font-mono text-[12px] text-soft transition-colors hover:border-fg/50 hover:text-fg [&>svg]:text-mute hover:[&>svg]:text-fg"
        >
          <ProductIcon name={it} size={13} />
          {it}
        </span>
      ))}
      <span className="w-full px-1 pt-1 text-center font-mono text-[11px] text-mute md:w-auto">{note}</span>
    </div>
  );

  return (
    <div ref={ref} className="hub relative grid gap-y-10 px-6 py-20 md:grid-cols-[1fr_auto_1fr] md:gap-x-24">
      <svg
        aria-hidden="true"
        className="hub-wires pointer-events-none absolute inset-0 hidden size-full md:block"
      >
        {wires.map((w) => (
          <path key={w.key} d={pathOf(w.curve)} className={`hub-wire ${hot === w.key ? 'hot' : ''}`} />
        ))}
      </svg>
      {wires.map((w) => (
        <span key={w.key} data-dot={w.key} aria-hidden="true" className="hub-dot hidden md:block" />
      ))}
      {list(left, 'l', captions[0], notes[0])}
      <div data-hub-center className="relative flex items-center justify-center self-center md:mt-10">
        {center}
      </div>
      {list(right, 'r', captions[1], notes[1])}
    </div>
  );
}
