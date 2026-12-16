// borer's releases as GitHub holds them now, so a new release reaches the
// changelog with no rebuild. Read on the server only, kept for ten minutes,
// and the copy the build synced stands in whenever GitHub does not answer.
//
// A release's notes are Markdown with `## Added`, `## Improved`, `## Fixed`,
// `## Removed` and `## Other` sections of bullets, and a `**Full Changelog**:` link;
// each becomes a typed list the page labels. Notes without those sections
// keep the rendered HTML the build made.
import { releases as built } from '@borer/data';
import { z } from 'zod';

const SOURCE = 'https://api.github.com/repos/borer-lol/borer/releases?per_page=30';
/** How long fetched releases are used before asking again. */
const KEEP_MS = 10 * 60_000;
/** How long one ask may take before the held copy answers instead. */
const WAIT_MS = 3_000;

const KINDS = ['added', 'improved', 'fixed', 'removed', 'other'] as const;
type Kind = (typeof KINDS)[number];

/** One kind of change in a release, its bullets as safe inline HTML. */
interface Change {
  readonly kind: Kind;
  readonly items: readonly string[];
}

/** A release as the changelog shows it. */
export interface Entry {
  readonly tag: string;
  readonly name: string;
  readonly date: string;
  readonly url: string;
  /** The full changelog's link, else the release page. */
  readonly more: string;
  /** Its notes as HTML: each kind of change labelled, or GitHub's rendering. */
  readonly html: string;
}

/** Sections as the changelog's HTML: a labelled list per kind of change. */
function render(changes: readonly Change[]): string {
  return changes
    .map(
      (c) =>
        `<div class="change"><span class="change-tag change-${c.kind}">${c.kind}</span><ul>${c.items
          .map((i) => `<li>${i}</li>`)
          .join('')}</ul></div>`,
    )
    .join('');
}

const GhRelease = z.object({
  tag_name: z.string(),
  name: z.string().nullable(),
  published_at: z.string().nullable(),
  html_url: z.url(),
  body: z.string().nullable(),
  body_html: z.string().nullable().optional(),
  draft: z.boolean(),
});

const escapeHtml = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** A bullet's Markdown as inline HTML: code spans, bold, and https links; the rest escaped. */
export function inline(md: string): string {
  return md
    .split('`')
    .map((part, i) =>
      i % 2 === 1
        ? `<code>${escapeHtml(part)}</code>`
        : escapeHtml(part)
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(
              /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,
              (_, text: string, url: string) => `<a href="${url}" rel="noreferrer">${text}</a>`,
            ),
    )
    .join('');
}

/** The sections and full-changelog link of a release's notes. */
export function sections(body: string): { changes: Change[]; more: string | undefined } {
  const lists = new Map<Kind, string[]>();
  let kind: Kind | undefined;
  let more: string | undefined;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^#{2,3}\s+(.+)$/.exec(line)?.[1]?.trim().toLowerCase();
    if (heading !== undefined) {
      kind = KINDS.find((k) => k === heading);
      continue;
    }
    const link = /^\*\*Full Changelog\*\*:\s*(https:\/\/\S+)$/.exec(line)?.[1];
    if (link !== undefined) {
      more = link;
      continue;
    }
    if (kind === undefined) continue;
    const bullet = /^[-*]\s+(.+)$/.exec(line)?.[1];
    const list = lists.get(kind) ?? [];
    if (bullet !== undefined) list.push(bullet);
    else if (line !== '' && list.length > 0) list[list.length - 1] = `${list.at(-1) ?? ''} ${line}`;
    lists.set(kind, list);
  }
  const changes = KINDS.flatMap((k) => {
    const items = lists.get(k) ?? [];
    return items.length === 0 ? [] : [{ kind: k, items: items.map(inline) }];
  });
  return { changes, more };
}

const fromBuild = (): Entry[] =>
  built.map((r) => ({
    tag: r.tag,
    name: r.name,
    date: r.date,
    url: r.url,
    changes: [],
    more: r.url,
    html: r.html,
  }));

let held: { readonly entries: Entry[]; readonly at: number } | undefined;
let asking: Promise<Entry[]> | undefined;

async function ask(): Promise<Entry[]> {
  try {
    const token = process.env['GITHUB_TOKEN'];
    const res = await fetch(SOURCE, {
      headers: {
        accept: 'application/vnd.github.full+json',
        'user-agent': 'borer-web',
        ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      },
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!res.ok) throw new Error(`${SOURCE}: ${String(res.status)}`);
    const list = z.array(GhRelease).parse(await res.json());
    const entries = list
      .filter((r) => !r.draft)
      .map((r) => {
        const { changes, more } = sections(r.body ?? '');
        return {
          tag: r.tag_name,
          name: r.name ?? r.tag_name,
          date: r.published_at ?? '',
          url: r.html_url,
          more: more ?? r.html_url,
          html: changes.length > 0 ? render(changes) : (r.body_html ?? ''),
        };
      });
    held = { entries, at: Date.now() };
    return entries;
  } catch (e) {
    console.warn(`releases: kept the held copy (${e instanceof Error ? e.message : String(e)})`);
    return held?.entries ?? fromBuild();
  } finally {
    asking = undefined;
  }
}

/** The releases: fresh from GitHub at most every ten minutes, one ask at a time. */
export function liveReleases(): Promise<Entry[]> {
  if (held !== undefined && Date.now() - held.at < KEEP_MS) return Promise.resolve(held.entries);
  asking ??= ask();
  return asking;
}
