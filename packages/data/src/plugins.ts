// The plugin guide: content/plugins/*.md, in file-name order, rendered to
// generated/plugins.json the way sync.ts renders borer's README. Each file
// is one `##` page; the first is /docs/plugins, the rest /docs/plugins/<slug>.
// Needs no borer binary: every example in the guide was run by hand and its
// output pasted in, trimmed.
//
//   bun src/plugins.ts    write generated/plugins.json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { groupSections, renderSections } from './markdown.ts';
import { Plugins } from './schema.ts';

const here = fileURLToPath(new URL('..', import.meta.url));
const dir = join(here, 'content', 'plugins');

const md = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n\n');
const { lead, groups } = groupSections(unified().use(remarkParse).use(remarkGfm).parse(md));
if (lead.length > 0) throw new Error('content/plugins: text before the first `##` page heading');
const first = groups[0]?.slug;
const slugs = new Set(groups.map((g) => g.slug));
const pathOf = (slug: string): string | undefined =>
  slug === first ? '/docs/plugins' : slugs.has(slug) ? `/docs/plugins/${slug}` : undefined;
const plugins = Plugins.parse({ sections: await renderSections(groups, pathOf) });
const path = join(here, 'generated', 'plugins.json');
writeFileSync(path, `${JSON.stringify(plugins, null, 2)}\n`);
console.log(`wrote generated/plugins.json: ${String(plugins.sections.length)} pages`);
