import { sample, samples } from '@borer/data';
import { byId, type Cue, ease, edges, esc, play, seg, typed } from '../../kit.ts';

/** The calls shown and which lines of each real answer fit on screen. */
const SHOWN = [
  { id: 'load', lines: [0, 1, 2, 3, 4, 5, 6, 8, 9, 14, 17] },
  { id: 'find', lines: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'summary', lines: [0, 2, 3, 5, 6, 7, 8] },
  { id: 'decompile', lines: [0, 1, 2, 3, 6, 12, 14, 16, 18] },
] as const;

const argText = (args: Readonly<Record<string, string | number | boolean>>): string =>
  Object.entries(args)
    .map(([k, v]) => {
      if (typeof v !== 'string') return ` ${k}=${String(v)}`;
      return ` ${k}="${k === 'path' ? v.replace(/^.*[\\/]/, '') : v}"`;
    })
    .join('');

const steps = SHOWN.map(({ id, lines }) => {
  const s = sample(id);
  const all = s.output.split('\n');
  return { tool: s.tool, args: argText(s.args), lines: lines.map((i) => all[i] ?? '') };
});

const T0 = 0.8;
const STEP = 3.6;
const CPS = 70;
const duration = 16;
const ret = steps.map((s, i) => T0 + i * STEP + (s.tool.length + s.args.length) / CPS + 0.2);
const cues: Cue[] = steps.flatMap((s, i): Cue[] => [
  { t: T0 + i * STEP, kind: 'type', len: (s.tool.length + s.args.length) / CPS },
  { t: ret[i] ?? 0, kind: 'land' },
]);

byId('where', HTMLDivElement).textContent = `${samples.binary} over MCP, stdio`;
byId('calls', HTMLDivElement).innerHTML = steps.map((_, i) => `<div class="call" id="k${i}"></div>`).join('');
const rows = steps.map((_, i) => byId(`k${i}`, HTMLDivElement));
const out = byId('out', HTMLPreElement);
const fade = byId('fade', HTMLDivElement);
const isNote = (l: string): boolean => l.startsWith('#') || l.trimStart().startsWith('//');

play({
  duration,
  poster: 15,
  cues,
  frame: (t) => {
    fade.style.opacity = edges(t, duration).toFixed(3);
    let cur = -1;
    steps.forEach((s, i) => {
      const a = T0 + i * STEP;
      const row = rows[i];
      if (row === undefined) return;
      const txt = typed(s.tool + s.args, t, a, CPS);
      row.innerHTML =
        t < a
          ? ''
          : `<span class="tool">→ ${esc(txt.slice(0, s.tool.length))}</span><span class="arg">${esc(txt.slice(s.tool.length))}</span>`;
      row.className = `call${t >= a && t < a + STEP ? ' now' : t >= a + STEP ? ' done' : ''}`;
      if (t >= (ret[i] ?? Number.POSITIVE_INFINITY)) cur = i;
    });
    const s = steps[cur];
    if (s === undefined) {
      out.innerHTML = '';
      return;
    }
    const r = ret[cur] ?? 0;
    const next = ret[cur + 1] ?? Number.POSITIVE_INFINITY;
    const gone = ease.inOut(seg(t, next - 0.25, next));
    out.innerHTML = s.lines
      .map((l, k) => {
        const q = ease.out(seg(t, r + k * 0.03, r + k * 0.03 + 0.1)) * (1 - gone);
        return `<div class="${isNote(l) ? 'h' : ''}" style="opacity:${q.toFixed(3)}">${esc(l)}</div>`;
      })
      .join('');
  },
});
