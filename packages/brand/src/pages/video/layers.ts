import { boreSvg } from '../../bore.ts';
import { byId, type Cue, ease, edges, hold, lerp, play, seg } from '../../kit.ts';

interface Stage {
  readonly at: number;
  readonly say: string;
  readonly sub: string;
  readonly html: string;
}

const pre = (lines: readonly string[]): string => `<pre>${lines.join('\n')}</pre>`;
const COLS = 12;
const ROWS = 3;

const S: readonly Stage[] = [
  {
    at: 0.3,
    say: 'Bytes at 0x140001094.',
    sub: 'What is in the file, nothing more.',
    html: pre([
      '<span class="a">0x140001094</span>  40 55 48 8d 6c 24 e1 48  81 ec d0 00 00 00 48 8b',
      '<span class="a">0x1400010a4</span>  05 57 33 03 00 48 33 c4  48 89 45 0f 48 8b 45 7f',
      '<span class="a">0x1400010b4</span>  45 33 c9 48 89 45 ff 4c  8b d2 48 8b 45 77 48 83',
    ]),
  },
  {
    at: 3.0,
    say: 'Decoded with iced-x86.',
    sub: 'The same bytes as instructions.',
    html: pre(
      (
        [
          ['0x140001094', 'push', 'rbp'],
          ['0x140001096', 'lea ', 'rbp,[rsp-1Fh]'],
          ['0x14000109b', 'sub ', 'rsp,0D0h'],
          ['0x1400010a2', 'mov ', 'rax,[rel 140034400h]'],
          ['0x1400010a9', 'xor ', 'rax,rsp'],
          ['0x1400010ac', 'mov ', '[rbp+0Fh],rax'],
        ] as const
      ).map(([a, m, o]) => `<span class="a">${a}</span>  <span class="k">${m}</span> ${o}`),
    ),
  },
  {
    at: 5.9,
    say: 'Lifted to pseudo-C.',
    sub: 'The stack cookie is folded away and said so.',
    html: pre([
      '<span class="c">// folded: /GS cookie in local_18, 1 check</span>',
      '<span class="k">if</span> (a8-&gt;field_0x0 == 0) {',
      '  var1 = 2;',
      '  var2 = 0x14002b210;',
      '} <span class="k">else</span> {',
      '  var3 = <span class="k">wcslen</span>(a8-&gt;field_0x0);',
      '  var1 = (2 + var3 * 2) &amp; 0xffffffff;',
      '}',
    ]),
  },
  {
    at: 9.0,
    say: 'Every block run in the emulator.',
    sub: 'Three seeded states each, compared with what the C claims.',
    html: `<div class="grid">${Array.from({ length: COLS * ROWS }, (_, k) => `<div class="cell" id="c${k}"></div>`).join('')}</div>
    <div class="check">// checked vs binary: <b id="cnt">0/12</b> blocks x3 states</div>`,
  },
];
const duration = 13;
const last = S[S.length - 1]?.at ?? 0;
const ends = S.map((_, i) => S[i + 1]?.at ?? duration - 0.3);
const cellAt = (k: number): number => last + 0.6 + (k % COLS) * 0.13 + Math.floor(k / COLS) * 0.05;

const cues: Cue[] = [
  ...S.map((s): Cue => ({ t: s.at + 0.05, kind: 'wipe' })),
  ...Array.from(
    { length: COLS * ROWS },
    (_, k): Cue => ({
      t: cellAt(k),
      kind: 'cell',
      pitch: Math.floor(k / COLS) * 0.3,
      pan: ((k % COLS) / (COLS - 1) - 0.5) * 0.6,
    }),
  ),
  { t: cellAt(COLS - 1) + 0.25, kind: 'land' },
];

byId('stages', HTMLDivElement).innerHTML = S.map(
  (s, i) => `<div class="stage" id="s${i}">${s.html}</div>`,
).join('');
byId('bore', HTMLDivElement).innerHTML = boreSvg({
  w: 1920,
  h: 1080,
  cx: 1530,
  cy: 640,
  scale: 20,
  size: 16,
  theme: 'dark',
  drill: 'dr',
  id: 'b',
});
const dr = byId('dr', SVGPathElement);
const DL = dr.getTotalLength();
dr.style.strokeDasharray = `${DL} ${DL}`;
const stages = S.map((_, i) => byId(`s${i}`, HTMLDivElement));
const cells = Array.from({ length: COLS * ROWS }, (_, k) => byId(`c${k}`, HTMLDivElement));
const say = byId('say', HTMLDivElement);
const cnt = byId('cnt', HTMLElement);
const fade = byId('fade', HTMLDivElement);

play({
  duration,
  poster: 12,
  cues,
  frame: (t) => {
    fade.style.opacity = edges(t, duration).toFixed(3);
    let cur = 0;
    let depth = 0;
    S.forEach((s, i) => {
      if (t >= s.at) cur = i;
      const wipe = ease.inOut(seg(t, s.at + 0.1, s.at + 0.75));
      const el = stages[i];
      if (el !== undefined) {
        el.style.clipPath = `inset(0 0 ${(100 - wipe * 100).toFixed(2)}% 0)`;
        el.style.opacity = (1 - ease.inOut(seg(t, (ends[i] ?? duration) - 0.2, ends[i] ?? duration))).toFixed(
          3,
        );
      }
      depth = lerp(depth, (i + 1) / S.length, ease.inOut(seg(t, s.at, s.at + 1.4)));
    });
    dr.style.strokeDashoffset = (DL * (1 - depth)).toFixed(2);
    const s = S[cur];
    if (s !== undefined) {
      say.innerHTML = `${s.say}<small>${s.sub}</small>`;
      say.style.opacity = hold(t, s.at, ends[cur] ?? duration, 0.2).toFixed(3);
    }
    let done = 0;
    cells.forEach((c, k) => {
      const q = ease.out(seg(t, cellAt(k), cellAt(k) + 0.12));
      c.style.setProperty('--on', q.toFixed(3));
      if (Math.floor(k / COLS) === ROWS - 1 && q > 0.5) done++;
    });
    cnt.textContent = `${done}/${COLS}`;
  },
});
