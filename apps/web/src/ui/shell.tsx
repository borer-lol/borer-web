// The frame every page sits in: a fixed column with hairline rails, the header
// with its key hints, and the footer. Keys work anywhere outside a text field.
import { Link, useNavigate } from '@tanstack/react-router';
import { Download, Search as SearchIcon } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { Lockup } from './brand.tsx';
import { Kbd } from './kit.tsx';

const loadSearch = () => import('./search.tsx');
const Search = lazy(() => loadSearch().then((m) => ({ default: m.Search })));

/** Fetches search's code and index ahead of the first open. */
const warmSearch = (): void => {
  void loadSearch().then((m) => m.loadIndex());
};

export const REPO = 'https://github.com/borer-lol/borer';

/** Whose the names and marks on these pages are: the clients, systems and rival tools they show. */
const TRADEMARKS =
  'Claude, Claude Code and Claude Desktop are trademarks of Anthropic; IDA of Hex-Rays SA; Binary Ninja of Vector 35; Ghidra is a project of the NSA. Cursor, Windsurf, VS Code, Gemini CLI, Codex CLI, Zed, macOS, Linux, Windows and their logos belong to their owners, as do the other names here. borer is not affiliated with or endorsed by any of them.';

const NAV = [
  { to: '/docs', label: 'Docs' },
  { to: '/docs/tools', label: 'Tools' },
  { to: '/changelog', label: 'Changelog' },
  { to: '/sponsor', label: 'Sponsor' },
] as const;

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

export function Shell({ children }: { readonly children: ReactNode }) {
  const [searching, setSearching] = useState(false);
  // Mounted from the first open on, so later opens are a state flip.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (searching) setMounted(true);
  }, [searching]);
  // Warm search once the page is idle, so even the first open is instant.
  useEffect(() => {
    // Safari has no requestIdleCallback; a short timeout stands in.
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(warmSearch, { timeout: 3000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(warmSearch, 1500);
    return () => clearTimeout(id);
  }, []);
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
          e.preventDefault();
          setSearching(true);
        }
        return;
      }
      switch (e.key) {
        case 's':
        case '/':
          e.preventDefault();
          setSearching(true);
          break;
        case 'd':
          void navigate({ to: '/docs/$slug', params: { slug: 'install' } });
          break;
        case 'c':
          document.getElementById('copy-install')?.click();
          break;
        default:
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="relative mx-auto flex min-h-dvh max-w-[1280px] flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-line border-b bg-bg/90 px-4 backdrop-blur-md sm:gap-7 sm:px-8 lg:px-12">
          <Link to="/" aria-label="borer home" className="text-fg">
            <Lockup height={24} />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-4 text-soft text-sm sm:gap-5">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={`hover:text-fg ${n.to === '/changelog' || n.to === '/sponsor' ? 'hidden lg:inline' : ''}`}
                activeProps={{ className: 'text-fg!' }}
              >
                {n.label}
              </Link>
            ))}
            <a href={REPO} className="hidden hover:text-fg md:inline" rel="noreferrer">
              GitHub
            </a>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearching(true)}
              onPointerEnter={warmSearch}
              onFocus={warmSearch}
              aria-label="Search docs"
              className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-fg/10 bg-raised px-2.5 text-soft text-sm transition-colors hover:border-fg/25 hover:text-fg sm:w-48 xl:w-60"
            >
              <SearchIcon aria-hidden="true" size={14} strokeWidth={1.8} />
              <span className="hidden sm:inline">Search docs…</span>
              <span className="ml-auto hidden sm:inline-flex">
                <Kbd>S</Kbd>
              </span>
            </button>
            <Link
              to="/docs/$slug"
              params={{ slug: 'install' }}
              aria-label="Download"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-fg/15 px-2.5 font-medium text-fg text-sm transition-colors hover:border-fg/30 sm:pr-1.5"
            >
              <Download aria-hidden="true" size={14} strokeWidth={1.8} />
              <span className="hidden min-[380px]:inline">Download</span>
              <span className="ml-1 hidden text-mute sm:inline-flex">
                <Kbd>D</Kbd>
              </span>
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="grid gap-8 px-6 py-14 text-sm sm:grid-cols-[1fr_auto_auto_auto] sm:gap-x-14 sm:px-12">
          <div className="text-mute">
            <Lockup height={18} className="text-soft" />
            <p className="mt-3">Borer source is MIT licensed. Desktop builds ship under GPLv3.</p>
          </div>
          <FooterList
            title="Docs"
            links={[
              ['/docs', 'Introduction'],
              ['/docs/plugins', 'Plugins'],
              ['/docs/tools', 'Tools'],
              ['/docs/resources', 'Resources'],
            ]}
          />
          <FooterList
            title="Project"
            links={[
              ['/changelog', 'Changelog'],
              ['/sponsor', 'Sponsor'],
              ['/brand', 'Brand'],
              ['/privacy', 'Privacy'],
            ]}
          />
          <div>
            <p className="text-mute">Source</p>
            <ul className="mt-3 space-y-2 text-soft">
              <li>
                <a href={REPO} className="hover:text-fg" rel="noreferrer">
                  GitHub
                </a>
              </li>
              <li>
                <a href={`${REPO}/issues`} className="hover:text-fg" rel="noreferrer">
                  Issues
                </a>
              </li>
              <li>
                <a href="/llms.txt" className="hover:text-fg">
                  llms.txt
                </a>
              </li>
            </ul>
          </div>
          <p className="max-w-[110ch] border-line border-t pt-6 text-mute text-xs leading-relaxed sm:col-span-4">
            {TRADEMARKS}
          </p>
        </footer>
      </div>
      {searching || mounted ? (
        <Suspense fallback={null}>
          <Search open={searching} onOpenChange={setSearching} />
        </Suspense>
      ) : null}
    </div>
  );
}

function FooterList({
  title,
  links,
}: {
  readonly title: string;
  readonly links: readonly (readonly [
    (
      | '/docs'
      | '/docs/plugins'
      | '/docs/tools'
      | '/docs/resources'
      | '/changelog'
      | '/sponsor'
      | '/brand'
      | '/privacy'
    ),
    string,
  ])[];
}) {
  return (
    <div>
      <p className="text-mute">{title}</p>
      <ul className="mt-3 space-y-2 text-soft">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="hover:text-fg">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
