import word from '../../generated/wordmark.json';
import { HEADLINE_BREAKS, LAYOUTS, SUMMARY_BREAKS } from '../cards.ts';
import { HEADLINE, SUMMARY } from '../copy.ts';
import { byId, esc, lines } from '../kit.ts';
import { artSvg, type Shape } from '../logo.ts';
import { lockupSvg } from '../mark.ts';
import { metal, palette, type Theme } from '../tokens.ts';

/** A logo file as an image, so each keeps its own gradient ids. */
const img = (kind: Shape, theme: Theme, h: number): string =>
  `<img height="${String(h)}" alt="" src="data:image/svg+xml,${encodeURIComponent(artSvg(kind, word, theme))}">`;

const tile = (kind: Shape, theme: Theme, h: number, label: string): string =>
  `<div class="tile" style="background:${palette[theme].bg};color:${palette[theme].mute}">${img(kind, theme, h)}<span>${label}</span></div>`;

const swatch = (name: string, paint: string, hex: string, use: string): string =>
  `<div class="sw"><i style="background:${paint}"></i><div><b>${name}</b>${hex}<br><em>${use}</em></div></div>`;

const COLORS = (t: Theme): string => {
  const [a, , c] = metal[t];
  return [
    ...(
      [
        ['bg', 'ground'],
        ['fg', 'headline, wordmark'],
        ['soft', 'second line'],
        ['mute', 'labels, url'],
      ] as const
    ).map(([k, use]) => swatch(`${t} ${k}`, palette[t][k], palette[t][k], use)),
    swatch(`${t} metal`, `linear-gradient(135deg, ${a} 42%, ${c})`, `${a} → ${c}`, 'the mark, nothing else'),
  ].join('');
};

const RULES: readonly (readonly [string, string])[] = [
  ['do', 'Lead with the line as written: fast, Rust, humans and AI.'],
  ['do', 'Name the desktop app, the CLI and the MCP server together, as equals.'],
  ['do', 'Keep the metal fade; use one flat ink only where it cannot print.'],
  ['do', 'Leave half the logo’s height clear on every side.'],
  ['do', 'Keep the lockup at least 24 px tall and the mark alone at least 16 px.'],
  ["don't", 'Put a parts list (decompiler, emulator, lifter) in a headline.'],
  ["don't", 'Call borer agent-only or agent-first, or credit AI review.'],
  ["don't", 'Recolor or outline the mark, add an accent, or box it outside the icon tile.'],
  ["don't", 'Redraw the wordmark or set it in a live font.'],
];

/** One rendered thumbnail per layout: the social size, or the strip's own, on dark. */
const THUMBS: Readonly<Record<string, string>> = import.meta.glob<string>(
  '../../assets/banner/*/{1280x640,3000x600}-dark.png',
  { eager: true, query: '?url', import: 'default' },
);

const layouts = (): string =>
  LAYOUTS.map(([name, sizes]) => {
    const size = sizes.length > 1 ? '1280x640' : (sizes[0]?.name ?? '');
    const src = THUMBS[`../../assets/banner/${name}/${size}-dark.png`];
    if (src === undefined) throw new Error(`no thumbnail for ${name}; render the banners first`);
    const note = sizes.length > 1 ? `${String(sizes.length)} sizes` : size;
    return `<figure><img src="${src}" alt=""><figcaption><b>${name}</b> ${note}, dark and light</figcaption></figure>`;
  }).join('');

const FILES: readonly (readonly [string, string])[] = [
  ['banner/banner-{dark,light}.png', 'README header, 2560 x 800, by color scheme'],
  ['banner/social-preview.png', 'GitHub social preview, site share image, 1280 x 640'],
  ['banner/og.png', 'Open Graph card at the common 1200 x 630'],
  ['banner/x-header.png', 'X profile header, 1500 x 500, clear of the avatar'],
  ['banner/discord-banner.png', 'Discord server banner, 960 x 540'],
  ['banner/discord-splash.png', 'Discord invite background, 1920 x 1080'],
  ['banner/<layout>/*.png', 'More layouts at six sizes; banner/index.json lists them'],
  ['logo/avatar-{512,1024}.png', 'GitHub, package registries, Discord server icon'],
  ['logo/icon-*.png, icon.svg', 'App icon, rounded'],
  ['logo/{mark,logo,stacked}-*.svg', 'Mark and lockups; -dark, -light by ground'],
  ['logo/*-on-{dark,light}.*', 'Lockups on their ground with clear space'],
  ['logo/*-{black,white}.*', 'One flat ink for print and engraving'],
  ['favicon/favicon-*.png', 'Browser tab, touch icon, web manifest'],
];

byId('sheet', HTMLElement).innerHTML = `
<section class="top">
  <div>
    ${lockupSvg(word, 56, metal.dark, 'lk')}
    <h1>${lines(HEADLINE, HEADLINE_BREAKS)}</h1>
    <p class="lede">${lines(SUMMARY, SUMMARY_BREAKS)}</p>
  </div>
  <section class="type">
    <h2>Type</h2>
    <div><small>Headline</small><span style="font:500 26px 'IBM Plex Sans'">IBM Plex Sans Medium</span></div>
    <div><small>Text</small><span style="font:400 20px 'IBM Plex Sans';color:var(--brand-soft)">IBM Plex Sans Regular</span></div>
    <div><small>Code, labels</small><span style="font:400 18px 'IBM Plex Mono'">IBM Plex Mono</span></div>
    <div><small>Wordmark</small><span style="font:400 18px 'IBM Plex Sans';color:var(--brand-soft)">Geist Regular, outlined; never typed</span></div>
  </section>
</section>
<section>
  <h2>Mark and lockups</h2>
  <div class="row tiles">
    ${tile('mark', 'dark', 120, 'mark-dark')}
    ${tile('mark', 'light', 120, 'mark-light')}
    ${tile('stacked', 'dark', 128, 'stacked-dark')}
    ${tile('logo', 'light', 64, 'logo-light')}
  </div>
</section>
<section>
  <h2>Color</h2>
  <div class="row swatches">${COLORS('dark')}${COLORS('light')}</div>
</section>
<section>
  <h2>Layouts, under banner/&lt;layout&gt;/&lt;size&gt;-&lt;dark|light&gt;.png</h2>
  <div class="row layouts">${layouts()}</div>
</section>
<section class="cols">
  <div><h2>Use</h2><ul>${RULES.map(([k, r]) => `<li data-k="${k}">${esc(r)}</li>`).join('')}</ul></div>
  <div><h2>Files, under packages/brand/assets</h2><table>${FILES.map(([f, u]) => `<tr><td>${esc(f)}</td><td>${esc(u)}</td></tr>`).join('')}</table></div>
</section>`;
