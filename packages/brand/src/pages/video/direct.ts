import { readme } from '@borer/data';
import { byId, type Cue, ease, edges, esc, hold, lerp, play, seg } from '../../kit.ts';

interface Leg {
  readonly a: number;
  readonly b: number;
  readonly x0: number;
  readonly x1: number;
  /** The stop the packet waits at, when this leg is a wait. */
  readonly at?: number;
  /** The stop the packet reaches at the end, when this leg moves. */
  readonly arrive?: number;
}
interface Route {
  readonly legs: readonly Leg[];
  readonly len: number;
}

const W = 1680;
const A = ['agent', 'mcp wrapper', 'http bridge', 'host tool (JVM)', 'binary'] as const;
const B = ['agent', 'borer', 'binary'] as const;
const ax = A.map((_, i) => 60 + i * ((W - 120) / 4));
const left = ax[0] ?? 0;
const right = ax[ax.length - 1] ?? 0;
const bx = [left, (left + right) / 2, right];
const x = (xs: readonly number[], i: number): number => xs[i] ?? 0;

/** Lays out one row of names joined by wires; returns each name's half width plus padding. */
function build(id: string, names: readonly string[], xs: readonly number[]): number[] {
  const el = byId(id, HTMLDivElement);
  el.innerHTML = `${names.map((n, i) => `<div class="node" id="${id}${i}" style="left:${x(xs, i)}px">${n}</div>`).join('')}<div class="pk" id="${id}k"></div>`;
  const half = names.map((_, i) => byId(`${id}${i}`, HTMLDivElement).offsetWidth / 2 + 22);
  for (let i = 0; i < names.length - 1; i++) {
    const l = x(xs, i) + x(half, i);
    const r = x(xs, i + 1) - x(half, i + 1);
    el.insertAdjacentHTML('afterbegin', `<div class="wire" style="left:${l}px;width:${r - l}px"></div>`);
  }
  return half;
}

/** A round trip through the stops, waiting `pause` at each middle one. */
function route(xs: readonly number[], half: readonly number[], speed: number, pause: number): Route {
  const idx = [...xs.keys(), ...[...xs.keys()].reverse().slice(1)];
  const legs: Leg[] = [];
  let t = 0;
  for (let i = 0; i < idx.length - 1; i++) {
    const from = idx[i] ?? 0;
    const to = idx[i + 1] ?? 0;
    const dir = Math.sign(x(xs, to) - x(xs, from));
    const x0 = x(xs, from) + dir * x(half, from);
    const x1 = x(xs, to) - dir * x(half, to);
    const d = Math.abs(x1 - x0) / speed;
    legs.push({ a: t, b: t + d, x0, x1, arrive: to });
    t += d;
    if (i < idx.length - 2) {
      legs.push({ a: t, b: t + pause, x0: x1, x1, at: to });
      t += pause;
    }
  }
  return { legs, len: t };
}

const RA = route(ax, build('pa', A, ax), 1100, 0.3);
const RB = route(bx, build('pb', B, bx), 1100, 0.3);
const START = 1.8;
const STOP = 7.8;
const duration = 12;

const cues: Cue[] = [];
for (const [R, pan] of [
  [RA, -0.3],
  [RB, 0.3],
] as const) {
  for (let base = START; base < STOP; base += R.len)
    for (const l of R.legs)
      if (l.arrive !== undefined && base + l.b < STOP) cues.push({ t: base + l.b, kind: 'tick', pan });
}
cues.push({ t: 8.3, kind: 'swell' });

const { columns, rows, note } = readme.benchmarks;
byId('end', HTMLDivElement).innerHTML = `<table>
<tr><th></th>${columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
${rows
  .slice(0, 2)
  .map(
    (r) =>
      `<tr><td>${esc(r.measure)}</td>${r.values.map((v, i) => `<td class="${i === 0 ? 'b' : ''}">${esc(v)}</td>`).join('')}</tr>`,
  )
  .join('')}
</table><p>${esc(note.replaceAll('\n', ' '))}</p>`;

function place(id: string, R: Route, n: number, t: number): void {
  const pk = byId(`${id}k`, HTMLDivElement);
  for (let i = 0; i < n; i++) byId(`${id}${i}`, HTMLDivElement).classList.remove('on');
  const live = t >= START && t < STOP;
  pk.style.opacity = live ? '1' : '0';
  if (!live) return;
  const tt = (t - START) % R.len;
  for (const l of R.legs) {
    if (tt < l.a || tt >= l.b) continue;
    pk.style.opacity = l.at === undefined ? '1' : '0';
    pk.style.left = `${lerp(l.x0, l.x1, ease.inOut(seg(tt, l.a, l.b))).toFixed(1)}px`;
    if (l.at !== undefined) byId(`${id}${l.at}`, HTMLDivElement).classList.add('on');
  }
}
const fade = byId('fade', HTMLDivElement);
const end = byId('end', HTMLDivElement);
const before = ['ra', 'rb', 'say'].map((id) => byId(id, HTMLDivElement));

play({
  duration,
  poster: 4,
  cues,
  frame: (t) => {
    fade.style.opacity = edges(t, duration).toFixed(3);
    place('pa', RA, A.length, t);
    place('pb', RB, B.length, t);
    const out = 1 - ease.inOut(seg(t, 7.9, 8.4));
    for (const el of before) el.style.opacity = out.toFixed(3);
    end.style.opacity = hold(t, 8.5, 99, 0.6).toFixed(3);
  },
});
