import word from '../../generated/wordmark.json';
import { boreSvg } from '../bore.ts';
import { CARDS, HEADLINE_BREAKS, LAYOUTS, type Layout, SHORT, SUMMARY_BREAKS } from '../cards.ts';
import { HEADLINE, SUMMARY } from '../copy.ts';
import { byId, lines } from '../kit.ts';
import { lockupSvg, MARK } from '../mark.ts';
import { metal, type Theme } from '../tokens.ts';

const q = new URLSearchParams(location.search);
const theme: Theme = q.get('theme') === 'light' ? 'light' : 'dark';
document.documentElement.dataset['theme'] = theme;
const copy = byId('copy', HTMLDivElement);
const bore = byId('bore', HTMLDivElement);
const px = (n: number): string => `${n.toFixed(1)}px`;
/** The lockup `h` tall; `gap` below it, else the page's rule pushes the rest to the bottom. */
const lockup = (h: number, gap?: number): string =>
  `<div${gap === undefined ? '' : ` style="margin-bottom:${px(gap)}"`}>${lockupSvg(word, h, metal[theme], 'lk')}</div>`;
/** Lockup width per pixel of its height. */
const LOCK_W = word.width / MARK.size;

/** Draws one of the hand-placed split cards: copy on the left, the bore on the right. */
function split(name: string): void {
  const card = CARDS.find((c) => c.out === name);
  if (card === undefined) throw new Error(`no card named ${name}`);
  size(card.w, card.h);
  bore.innerHTML = boreSvg({ w: card.w, h: card.h, ...card.bore, theme, id: 'b' });
  const { x, top, bottom, w } = card.box;
  Object.assign(copy.style, { left: px(x), top: px(top), bottom: px(bottom), width: px(w) });
  copy.style.justifyContent = card.lock.at === 'text' ? 'flex-end' : 'flex-start';
  copy.style.setProperty('--h1', px(card.h1));
  copy.style.setProperty('--p', px(card.p ?? 0));
  copy.innerHTML = [
    lockup(card.lock.h, card.lock.at === 'text' ? card.h1 * 0.7 : undefined),
    `<h1>${lines(HEADLINE, HEADLINE_BREAKS)}</h1>`,
    card.p === undefined ? '' : `<p>${lines(SUMMARY, SUMMARY_BREAKS)}</p>`,
    card.url ? '<div class="url">borer.lol</div>' : '',
  ].join('');
}

function size(w: number, h: number): void {
  document.body.style.width = px(w);
  document.body.style.height = px(h);
}

/** Sets the bore with the point of its spiral at (x, y), `r` the outer turn's radius, faded to `alpha`. */
function backdrop(w: number, h: number, x: number, y: number, r: number, alpha: number): void {
  const scale = r / MARK.r0;
  bore.innerHTML = boreSvg({ w, h, cx: x - 2 * scale, cy: y, scale, size: scale * 0.88, theme, id: 'b' });
  bore.style.opacity = String(alpha);
}

/** Shrinks the headline until its widest line fits the headline's box. */
function fit(): void {
  const head = copy.querySelector('h1');
  if (head === null) return;
  const box = head.getBoundingClientRect().width;
  const widest = Math.max(...[...head.querySelectorAll('.ln')].map((l) => l.scrollWidth));
  const h1 = Number.parseFloat(copy.style.getPropertyValue('--h1'));
  if (widest > box) copy.style.setProperty('--h1', px((h1 * box) / widest - 0.5));
}

/** Draws a layout at `w` by `h` CSS pixels. */
function layout(name: Layout, w: number, h: number): void {
  size(w, h);
  const m = Math.max(40, 0.09 * Math.min(w, h));
  Object.assign(copy.style, { left: px(m), right: px(m), top: px(m), bottom: px(m) });
  copy.style.justifyContent = 'center';
  const centered = name !== 'minimal' && name !== 'strip';
  if (centered) Object.assign(copy.style, { alignItems: 'center', textAlign: 'center' });
  const room = { w: w - 2 * m, h: h - 2 * m };
  const tag = Math.min(room.h / 5.6, room.w / 13);
  const ring = Math.min(0.5 * Math.hypot(w, h), 0.95 * h);
  switch (name) {
    case 'hero':
      backdrop(w, h, w / 2, h / 2, ring, 0.32);
      copy.style.setProperty('--h1', px(tag));
      copy.innerHTML = lockup(tag * 1.15, tag * 0.75) + `<h1>${lines(HEADLINE, HEADLINE_BREAKS)}</h1>`;
      break;
    case 'minimal': {
      const t = Math.min(room.h / 5.2, (0.7 * w) / 13, room.w / 13);
      copy.style.setProperty('--h1', px(t));
      copy.innerHTML = lockup(t, t * 0.75) + `<h1>${lines(HEADLINE, HEADLINE_BREAKS)}</h1>`;
      break;
    }
    case 'logo':
      backdrop(w, h, w / 2, h / 2, ring, 0.22);
      copy.innerHTML = lockup(Math.min(0.28 * h, (0.5 * w) / LOCK_W), 0);
      break;
    case 'short-humans':
    case 'short-fast':
    case 'short-next': {
      const t = Math.min(0.13 * h, room.w / (0.52 * SHORT[name].length));
      backdrop(w, h, w / 2, h / 2, ring, 0.32);
      copy.style.setProperty('--h1', px(t));
      copy.innerHTML = lockup(t * 1.1, t * 0.6) + `<h1>${lines(SHORT[name], [])}</h1>`;
      break;
    }
    case 'plate':
      backdrop(w, h, w / 2, h / 2, ring, 0.6);
      break;
    case 'strip': {
      copy.style.flexDirection = 'row';
      copy.style.alignItems = 'center';
      copy.style.setProperty('--h1', px(0.12 * h));
      copy.innerHTML = `<div style="margin:0 ${px(0.2 * h)} 0 0">${lockupSvg(word, 0.15 * h, metal[theme], 'lk')}</div><h1 style="flex:1;min-width:0;align-self:center">${lines(HEADLINE, [])}</h1>`;
      break;
    }
  }
  void document.fonts.ready.then(fit);
}

const named = q.get('card');
if (named !== null) split(named);
else {
  const name = LAYOUTS.find(([l]) => l === q.get('layout'))?.[0];
  if (name === undefined) throw new Error(`no layout named ${String(q.get('layout'))}`);
  layout(name, Number(q.get('w')), Number(q.get('h')));
}
