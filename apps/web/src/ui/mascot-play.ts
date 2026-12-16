// The mascot's drawing and its moves, loaded only when it nears the view.
// A pixel grub with a drill for a nose lives in a hole beside a byte. It waves
// when it comes into view, then every few seconds does one small thing: it
// blinks, looks around, ducks to peek, stretches, nibbles the byte, or bores
// out of sight and pops back. Its eyes follow the pointer. CSS draws every
// move (styles.css, `.bm`); this file only picks which and when.
import { still } from './motion.ts';

/** How long each move runs, in ms; the CSS keyframes match. */
const MOVES = { wave: 1500, peek: 2000, burrow: 2800, stretch: 1400, nibble: 1800, look: 1800 } as const;
type Move = keyof typeof MOVES;

/** The idle moves, a few times over where they should come up more often. */
const IDLE: readonly Move[] = ['look', 'look', 'nibble', 'nibble', 'peek', 'stretch', 'burrow'];

/** What it chews through: the first bytes of an executable, then some code. */
const BYTES = ['4d', '5a', '90', '00', '03', '48', '8b', 'c4', 'e8', 'ff', 'c3'];

const px = (d: string, c: string): string => `<path class="${c}" d="${d}"/>`;

let made = 0;

/** The drawing, on a 36 by 28 pixel grid; the ground is row 26. */
const drawing = (id: string): string =>
  `<svg viewBox="0 0 36 28" class="bm" shape-rendering="crispEdges">` +
  `<defs><clipPath id="${id}"><rect width="36" height="26"/></clipPath></defs>` +
  `<path class="bm-ground" d="M0 26h9v.34H0zM23 26h13v.34H23z"/>` +
  px('M8 25h2v1H8zM22 25h2v1h-2z', 'bm-dirt') +
  `<text class="bm-byte" x="25.6" y="25.4">4d</text>` +
  px('M26 22h1v1h-1zM29 21h1v1h-1zM28 23h1v1h-1z', 'bm-crumbs') +
  `<g clip-path="url(#${id})"><g class="bm-body">` +
  px('M13 7h6v2h-6zM14 6h4v1h-4zM15 4h2v2h-2z', 'bm-drill') +
  px('M13 8h1v1h-1zM14 7h1v1h-1zM15 6h1v1h-1zM16 8h1v1h-1zM17 7h1v1h-1zM16 4h1v1h-1z', 'bm-thread') +
  px('M14 8h1v1h-1zM15 7h1v1h-1zM16 5h1v1h-1zM17 8h1v1h-1zM18 7h1v1h-1z', 'bm-thread bm-turn') +
  px('M12 9h8v1h1v6h-1v1h-8v-1h-1v-6h1zM12 17h8v9h-8z', 'bm-skin') +
  px('M12 19h8v1h-8zM12 22h8v1h-8zM12 25h8v1h-8z', 'bm-ring') +
  px('M20 18h2v1h-2zM21 15h1v3h-1z', 'bm-skin bm-arm') +
  `<g class="bm-look"><g class="bm-eyes">` +
  px('M13 12h1v2h-1zM18 12h1v2h-1z', 'bm-eye') +
  `</g></g>` +
  px('M15 15h2v1h-2z', 'bm-mouth') +
  `</g></g></svg>`;

/** Draws the mascot into `host` and, unless the reader asked for less motion, starts it. */
export function mount(host: HTMLElement): () => void {
  host.innerHTML = drawing(`bm${String(++made)}`);
  const svg = host.querySelector('svg');
  const look = host.querySelector<SVGGElement>('.bm-look');
  const byte = host.querySelector('.bm-byte');
  if (svg === null || look === null || byte === null || still()) return () => undefined;

  let seen = false;
  let busy = false;
  let at = 0;
  let raf = 0;
  let glance = { x: 0, y: 0 };
  let free = true;
  const timers = new Set<number>();
  const later = (f: () => void, ms: number): void => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      f();
    }, ms);
    timers.add(t);
  };

  const gaze = (x: number, y: number): void => {
    look.style.transform = x === 0 && y === 0 ? '' : `translate(${String(x)}px,${String(y)}px)`;
  };
  const play = (m: Move): void => {
    svg.dataset['move'] = m;
    busy = true;
    if (m === 'look') {
      free = false;
      const side = Math.random() < 0.5 ? -1 : 1;
      gaze(side, 0);
      later(() => gaze(-side, 0), 700);
      later(() => gaze(0, -1), 1300);
    }
    if (m === 'nibble')
      later(() => {
        at = (at + 1) % BYTES.length;
        byte.textContent = BYTES[at] ?? '';
      }, 1150);
    later(() => {
      delete svg.dataset['move'];
      busy = false;
      free = true;
      gaze(glance.x, glance.y);
    }, MOVES[m]);
  };
  const idle = (): void => {
    if (seen && !busy && !document.hidden) play(IDLE[Math.floor(Math.random() * IDLE.length)] ?? 'look');
    later(idle, 3500 + Math.random() * 4500);
  };
  const blink = (): void => {
    if (seen && !busy) {
      svg.dataset['blink'] = '';
      later(() => delete svg.dataset['blink'], 180);
    }
    later(blink, 2200 + Math.random() * 3800);
  };
  // The pointer, relative to the mascot's eyes: one pixel of gaze each way.
  const point = (e: PointerEvent): void => {
    if (!seen || raf !== 0) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = svg.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width * 0.45);
      const dy = e.clientY - (r.top + r.height * 0.45);
      glance = { x: Math.abs(dx) < 24 ? 0 : Math.sign(dx), y: Math.abs(dy) < 24 ? 0 : Math.sign(dy) };
      if (free) gaze(glance.x, glance.y);
    });
  };
  // It waves each time it comes back into view, unless it is mid-move.
  const io = new IntersectionObserver(
    ([e]) => {
      const now = e?.isIntersecting === true;
      if (now && !seen && !busy) play('wave');
      seen = now;
    },
    { threshold: 0.9 },
  );
  io.observe(svg);
  later(idle, 4000);
  later(blink, 2500);
  window.addEventListener('pointermove', point, { passive: true });
  return () => {
    io.disconnect();
    for (const t of timers) window.clearTimeout(t);
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', point);
  };
}
