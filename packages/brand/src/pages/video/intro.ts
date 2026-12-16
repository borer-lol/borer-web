import word from '../../../generated/wordmark.json';
import { boreSvg } from '../../bore.ts';
import { HEADLINE_BREAKS } from '../../cards.ts';
import { HEADLINE } from '../../copy.ts';
import { byId, ease, edges, hold, lerp, lines, play, seg } from '../../kit.ts';
import { MARK, MARK_RIGHT, markPath, metalDefs } from '../../mark.ts';
import { metal, palette } from '../../tokens.ts';

const B = { cx: 960, cy: 600, scale: 27 };
const bore = byId('bore', HTMLDivElement);
bore.innerHTML = boreSvg({
  w: 1920,
  h: 1080,
  cx: B.cx,
  cy: B.cy,
  scale: B.scale,
  size: 21,
  theme: 'dark',
  drill: 'dr',
  id: 'b',
});
bore.style.transformOrigin = `${B.cx + 2 * B.scale}px ${B.cy}px`;
const dr = byId('dr', SVGPathElement);
const DL = dr.getTotalLength();
dr.style.strokeDasharray = `${DL} ${DL}`;

const s1 = 150 / MARK.size;
const lw = word.width * s1;
const lock = byId('lock', SVGSVGElement);
lock.setAttribute('width', String(lw));
lock.setAttribute('height', String(MARK.size * s1));
lock.setAttribute('viewBox', `0 0 ${word.width} ${MARK.size}`);
lock.style.left = `${(1920 - lw) / 2}px`;
lock.style.top = '420px';
lock.innerHTML = `<defs>${metalDefs('m', metal.dark)}<clipPath id="wc"><rect id="wr" x="${MARK_RIGHT}" y="0" width="0" height="48"/></clipPath></defs>
${markPath('url(#m)').replace('<path ', '<path id="mk" ')}
<path d="${word.d}" fill="${palette.dark.fg}" clip-path="url(#wc)"/>`;
const mk = byId('mk', SVGPathElement);
const ML = mk.getTotalLength();
mk.style.strokeDasharray = `${ML} ${ML}`;
const wr = byId('wr', SVGRectElement);
const line = byId('line', HTMLDivElement);
line.innerHTML = lines(HEADLINE, HEADLINE_BREAKS);
const fade = byId('fade', HTMLDivElement);
const duration = 8;

play({
  duration,
  poster: 7,
  cues: [
    { t: 0.2, kind: 'drill', len: 4.4 },
    { t: 4.45, kind: 'hit' },
    { t: 5.6, kind: 'chime' },
  ],
  frame: (t) => {
    fade.style.opacity = edges(t, duration).toFixed(3);
    dr.style.strokeDashoffset = (DL * (1 - ease.inOut(seg(t, 0.2, 4.4)))).toFixed(2);
    bore.style.transform = `scale(${lerp(1, 1.5, ease.inOut(seg(t, 0.2, 5.0))).toFixed(4)})`;
    bore.style.opacity = (1 - ease.inOut(seg(t, 4.2, 5.0))).toFixed(3);
    mk.style.strokeDashoffset = (ML * (1 - ease.inOut(seg(t, 4.5, 5.8)))).toFixed(2);
    wr.setAttribute('width', ((word.width - MARK_RIGHT + 2) * ease.out(seg(t, 5.6, 6.3))).toFixed(2));
    line.style.opacity = hold(t, 6.2, 99, 0.5).toFixed(3);
  },
});
