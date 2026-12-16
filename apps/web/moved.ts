// Docs pages borer's README no longer has, and where serve.ts sends them.

/** An old docs slug, and the page that covers its content now. */
export const MOVED: ReadonlyMap<string, string> = new Map([
  ['why-borer-exists', '/docs/why-borer'],
  ['what-it-is-for', '/docs/why-borer'],
  ['where-it-is-going', '/docs/why-borer'],
  ['use-it-from-an-agent', '/docs/quick-start'],
  ['use-it-from-the-command-line', '/docs/quick-start'],
  ['more', '/docs'],
  ['workspace', '/docs/contributing'],
]);

/**
 * Where a moved docs page lives now, or undefined when the path did not move:
 * `/docs/use-it-from-an-agent`, with or without a trailing slash, is
 * `/docs/quick-start`, and its `.md` twin is that page's twin (`/llms.txt`
 * for `/docs`, which has none).
 */
export function movedTo(path: string): string | undefined {
  const [, slug = '', tail] = /^\/docs\/([a-z-]+)(\.md|\/)?$/.exec(path) ?? [];
  const to = MOVED.get(slug);
  if (to === undefined || tail !== '.md') return to;
  return to === '/docs' ? '/llms.txt' : `${to}.md`;
}
