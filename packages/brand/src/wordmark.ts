// Writes generated/wordmark.json: "borer" set in Geist Regular, outlined and
// placed after the mark, so neither the logo files nor the site need the font.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { MARK_RIGHT, WORD, type Wordmark } from './mark.ts';

const ttf = new URL('./fonts/geist-sans/Geist-Regular.ttf', import.meta.resolve('geist/font'));
const file = readFileSync(ttf);
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const scale = WORD.size / font.unitsPerEm;
const glyphs = font.stringToGlyphs('borer');

let x = MARK_RIGHT + WORD.gap;
let d = '';
glyphs.forEach((g, i) => {
  d += g.getPath(x, WORD.baseline, WORD.size).toPathData(2);
  x += (g.advanceWidth ?? 0) * scale + WORD.tracking * WORD.size;
  const next = glyphs[i + 1];
  if (next !== undefined) x += font.getKerningValue(g, next) * scale;
});

const word: Wordmark = { d, width: +(x - WORD.tracking * WORD.size + 2).toFixed(2) };
const out = new URL('../generated/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('wordmark.json', out), JSON.stringify(word));
console.log('wrote generated/wordmark.json');
