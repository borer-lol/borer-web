// The site-authored guides use the same Markdown renderer as the synced README.
// bun src/plugins.ts writes both snapshots without needing the borer executable.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { groupSections, renderSections } from './markdown.ts';
import { Guide } from './schema.ts';

const here = fileURLToPath(new URL('..', import.meta.url));
const dir = join(here, 'content', 'plugins');

async function writeGuide(name: 'plugins' | 'start', md: string) {
  const { lead, groups } = groupSections(unified().use(remarkParse).use(remarkGfm).parse(md));
  if (lead.length > 0) throw new Error(`content/${name}: text before the first page heading`);
  const paths = new Map(
    groups.map(({ slug }, i) => {
      const path = name === 'start' ? `/docs/${slug}` : i === 0 ? '/docs/plugins' : `/docs/plugins/${slug}`;
      return [slug, path] as const;
    }),
  );
  const guide = Guide.parse({ sections: await renderSections(groups, (slug) => paths.get(slug)) });
  const path = join(here, 'generated', `${name}.json`);
  writeFileSync(path, `${JSON.stringify(guide, null, 2)}\n`);
  console.log(`wrote generated/${name}.json: ${String(guide.sections.length)} pages`);
}

const plugins = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n\n');
await writeGuide('plugins', plugins);
await writeGuide('start', readFileSync(join(here, 'content', 'start.md'), 'utf8'));
