// Markdown to the site's HTML and back to Markdown for agents, shared by
// sync.ts (borer's README) and plugins.ts (the plugin guide). Each `##`
// heading starts a page; its `###` headings become the page's table of
// contents; its code is highlighted by Shiki at build time.
import rehypeShiki from '@shikijs/rehype';
import GithubSlugger from 'github-slugger';
import type { Element, Root as HastRoot } from 'hast';
import type { Root as MdRoot, RootContent } from 'mdast';
import { toString as mdText } from 'mdast-util-to-string';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import remarkStringify from 'remark-stringify';
import { createCssVariablesTheme } from 'shiki';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import type { Section } from './schema.ts';

const REPO_URL = 'https://github.com/borer-lol/borer';

/** Code colors as CSS variables, so the site's palette sets them. */
const TOKENS = createCssVariablesTheme({ name: 'borer', variablePrefix: '--code-' });

/** Languages Shiki has no grammar for, highlighted with a close one. */
const LANG_ALIAS = { rhai: 'rust', borer: 'ini' } as const;

/** Where a section's slug lives on the site, or undefined when it is no page. */
export type PathOf = (slug: string) => string | undefined;

/**
 * Where a link goes on the site: anchors to the pages `pathOf` knows, site
 * paths as written, files to borer's repository on GitHub.
 */
function siteHref(href: string, pathOf: PathOf): string {
  if (href.startsWith('#')) return pathOf(href.slice(1)) ?? href;
  if (href.startsWith('/') || /^[a-z]+:/i.test(href)) return href;
  return `${REPO_URL}/blob/main/${href.replace(/^\.\//, '')}`;
}

/** A site link as its Markdown twin: `/docs/x#y` is `/docs/x.md#y`. */
function markdownHref(href: string): string {
  if (!href.startsWith('/docs/')) return href;
  const [path = '', hash] = href.split('#');
  return `${path}.md${hash === undefined ? '' : `#${hash}`}`;
}

/** Gives every h3 an id, rewrites links and records the headings it saw. */
function rehypeSite(pathOf: PathOf, headings: { id: string; text: string; depth: number }[]) {
  const slugger = new GithubSlugger();
  return () => (tree: HastRoot) => {
    visit(tree, 'element', (el: Element) => {
      if (el.tagName === 'a') {
        const href = el.properties['href'];
        if (typeof href === 'string') el.properties['href'] = siteHref(href, pathOf);
      }
      if (el.tagName === 'h3') {
        const text = el.children.map((c) => ('value' in c ? c.value : '')).join('');
        const id = slugger.slug(text);
        el.properties['id'] = id;
        headings.push({ id, text, depth: 3 });
      }
    });
    // Every code block gets a header: its language, and a copy button the site wires up.
    visit(tree, 'element', (el: Element, i, parent) => {
      if (el.tagName !== 'pre' || parent === undefined || i === undefined) return;
      const lang = el.properties['dataLang'];
      parent.children[i] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code'] },
        children: [
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['code-head'] },
            children: [
              {
                type: 'element',
                tagName: 'span',
                properties: {},
                children: [{ type: 'text', value: typeof lang === 'string' ? lang : 'text' }],
              },
              {
                type: 'element',
                tagName: 'button',
                properties: { type: 'button', className: ['copy'], dataCopy: true },
                children: [{ type: 'text', value: 'Copy' }],
              },
            ],
          },
          el,
        ],
      };
      return 'skip';
    });
  };
}

/** Markdown nodes as the site's HTML, with the h3 headings they hold. */
export async function renderHtml(nodes: readonly RootContent[], pathOf: PathOf) {
  const headings: { id: string; text: string; depth: number }[] = [];
  const md: MdRoot = { type: 'root', children: [...nodes] };
  const hast = await unified()
    .use(remarkRehype)
    .use(rehypeShiki, {
      theme: TOKENS,
      langAlias: LANG_ALIAS,
      transformers: [
        {
          pre(node) {
            node.properties['dataLang'] = this.options.lang;
          },
        },
      ],
    })
    .use(rehypeSite(pathOf, headings))
    .run(md);
  const html = unified().use(rehypeStringify).stringify(hast);
  return { html, headings };
}

/** Markdown nodes back to Markdown, with links rewritten to the site's `.md` pages. */
function renderMarkdown(nodes: readonly RootContent[], pathOf: PathOf): string {
  const md: MdRoot = structuredClone({ type: 'root', children: [...nodes] });
  visit(md, 'link', (l) => {
    l.url = markdownHref(siteHref(l.url, pathOf));
  });
  return unified().use(remarkGfm).use(remarkStringify, { bullet: '-', fences: true }).stringify(md).trim();
}

/** A document's `##` headings, each with the nodes under it; what precedes the first is `lead`. */
export function groupSections(root: MdRoot): {
  lead: RootContent[];
  groups: { title: string; slug: string; nodes: RootContent[] }[];
} {
  const slugger = new GithubSlugger();
  const groups: { title: string; slug: string; nodes: RootContent[] }[] = [];
  const lead: RootContent[] = [];
  for (const node of root.children) {
    if (node.type === 'heading' && node.depth === 2) {
      const title = mdText(node);
      groups.push({ title, slug: slugger.slug(title), nodes: [] });
    } else if (groups.length === 0) {
      lead.push(node);
    } else {
      groups.at(-1)?.nodes.push(node);
    }
  }
  return { lead, groups };
}

/** Each group as a page: its HTML, its Markdown and its plain text for search. */
export async function renderSections(
  groups: readonly { title: string; slug: string; nodes: RootContent[] }[],
  pathOf: PathOf,
): Promise<Section[]> {
  const sections: Section[] = [];
  for (const g of groups) {
    const { html, headings } = await renderHtml(g.nodes, pathOf);
    sections.push({
      slug: g.slug,
      title: g.title,
      html,
      markdown: renderMarkdown(g.nodes, pathOf),
      headings,
      text: g.nodes.map((n) => mdText(n)).join('\n'),
    });
  }
  return sections;
}
