// Site search: a dialog over every docs page, tool and resource. The index is
// a static /search.json; `loadIndex` fetches it once, and the shell calls it
// before the first open (on hover, focus or idle), so opening never waits.
import { Dialog } from '@base-ui/react/dialog';
import type { SearchEntry as Entry } from '@borer/data/llms';
import { Link } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { Kbd } from './kit.tsx';

let index: Promise<readonly Entry[]> | undefined;

const KINDS: ReadonlySet<unknown> = new Set(['Docs', 'Tool', 'Resource']);

/** One well-formed index entry. */
const isEntry = (v: unknown): v is Entry =>
  typeof v === 'object' &&
  v !== null &&
  'href' in v &&
  typeof v.href === 'string' &&
  'title' in v &&
  typeof v.title === 'string' &&
  'kind' in v &&
  KINDS.has(v.kind) &&
  'text' in v &&
  typeof v.text === 'string';

/** The search index, fetched once and shared. */
export const loadIndex = (): Promise<readonly Entry[]> => {
  index ??= fetch('/search.json')
    .then((r): Promise<unknown> => r.json())
    .then((data) => (Array.isArray(data) ? data.filter(isEntry) : []));
  return index;
};

/** Ranks by where the words appear: title start, then title, then text. */
function rank(entries: readonly Entry[], query: string): Entry[] {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w !== '');
  if (words.length === 0) return entries.filter((e) => e.kind === 'Docs');
  const score = (e: Entry): number => {
    const title = e.title.toLowerCase();
    const text = e.text.toLowerCase();
    let s = 0;
    for (const w of words) {
      if (title.startsWith(w)) s += 8;
      else if (title.includes(w)) s += 4;
      else if (text.includes(w)) s += 1;
      else return 0;
    }
    return s;
  };
  return entries
    .map((e) => ({ e, s: score(e) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 12)
    .map((x) => x.e);
}

export function Search({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (open && entries.length === 0) void loadIndex().then(setEntries);
  }, [open, entries.length]);
  const hits = useMemo(() => rank(entries, query), [entries, query]);
  const close = () => {
    onOpenChange(false);
    setQuery('');
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/50 transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-[12vh] left-1/2 w-[min(640px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-bg shadow-2xl outline-none">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <div className="flex items-center gap-3 border-line border-b px-4">
            <input
              // biome-ignore lint/a11y/noAutofocus: the dialog exists to type into
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, hits.length - 1));
                if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
                if (e.key === 'Enter') document.getElementById(`hit-${String(active)}`)?.click();
              }}
              placeholder="Search docs and tools"
              className="h-12 flex-1 bg-transparent text-fg outline-none placeholder:text-mute"
            />
            <Kbd>Esc</Kbd>
          </div>
          <ul className="max-h-[50vh] overflow-y-auto py-1">
            {hits.map((h, i) => (
              <li key={`${h.kind}:${h.title}`}>
                <Link
                  id={`hit-${String(i)}`}
                  to={h.href}
                  onClick={close}
                  onMouseEnter={() => setActive(i)}
                  className={`flex items-baseline justify-between gap-4 px-4 py-2.5 ${i === active ? 'bg-raised text-fg' : 'text-soft'}`}
                >
                  <span className={h.kind === 'Docs' ? '' : 'font-mono text-sm'}>{h.title}</span>
                  <span className="text-mute text-xs">{h.kind}</span>
                </Link>
              </li>
            ))}
            {hits.length === 0 && query !== '' ? (
              <li className="px-4 py-6 text-mute text-sm">Nothing matches.</li>
            ) : null}
          </ul>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
