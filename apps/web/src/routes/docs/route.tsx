import { createFileRoute, Link, Outlet, useLocation } from '@tanstack/react-router';
import { ChevronRight, Menu } from 'lucide-react';
import { getDocsNav } from '../../server/content.ts';
import { ProductIcon } from '../../ui/icon.tsx';
import { PRODUCTS } from '../../ui/products.ts';

export const Route = createFileRoute('/docs')({
  loader: () => getDocsNav(),
  component: DocsLayout,
});

const ITEM = 'block rounded-lg px-3 py-2 text-soft text-sm transition-colors hover:bg-raised hover:text-fg';
const ACTIVE = { className: 'bg-fg/[0.08] font-medium text-fg!' } as const;
const LABEL = 'mx-3 mt-7 mb-2 font-medium text-[13px] text-fg first:mt-0';
const TAB =
  'flex min-h-9 items-center justify-center gap-2 rounded-lg px-2.5 text-sm text-soft transition-colors hover:text-fg sm:px-4';

function DocsNav({ path }: { readonly path: string }) {
  const nav = Route.useLoaderData();
  const project = ['contributing', 'license'];
  const sections = (group: boolean) =>
    nav.sections
      .filter((s) => project.includes(s.slug) === group)
      .map((s) => (
        <Link key={s.slug} to="/docs/$slug" params={{ slug: s.slug }} activeProps={ACTIVE} className={ITEM}>
          {s.title}
        </Link>
      ));
  return (
    <>
      <p className={LABEL}>Guide</p>
      {sections(false)}
      <p className={LABEL}>Reference</p>
      <Link to="/docs/tools" activeOptions={{ exact: true }} activeProps={ACTIVE} className={ITEM}>
        All tools
      </Link>
      <Link to="/docs/resources" activeProps={ACTIVE} className={ITEM}>
        Resources
      </Link>
      {nav.areas.map((a) => (
        <details
          key={a.area}
          className="group/area"
          open={a.tools.some((name) => path === `/docs/tools/${name}`)}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2 text-soft text-sm hover:bg-raised hover:text-fg">
            {a.area}
            <ChevronRight className="group-open/area:rotate-90" size={14} aria-hidden />
          </summary>
          <div className="ml-3 border-line border-l pl-1">
            {a.tools.map((name) => (
              <Link
                key={name}
                to="/docs/tools/$name"
                params={{ name }}
                activeProps={ACTIVE}
                className={`${ITEM} font-mono text-[13px] [overflow-wrap:anywhere]`}
              >
                {name}
              </Link>
            ))}
          </div>
        </details>
      ))}
      <p className={LABEL}>Plugins</p>
      <Link to="/docs/plugins" activeOptions={{ exact: true }} activeProps={ACTIVE} className={ITEM}>
        Overview
      </Link>
      {nav.plugins.map((s) => (
        <Link
          key={s.slug}
          to="/docs/plugins/$slug"
          params={{ slug: s.slug }}
          activeProps={ACTIVE}
          className={ITEM}
        >
          {s.title}
        </Link>
      ))}
      <p className={LABEL}>Project</p>
      {sections(true)}
    </>
  );
}

function DocsLayout() {
  const path = useLocation({ select: (location) => location.pathname });
  return (
    <div className="grid min-w-0 border-line border-b lg:grid-cols-[244px_minmax(0,1fr)]">
      <aside className="hidden border-line border-r lg:block">
        <nav
          aria-label="Documentation"
          className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto p-5 pt-8 [scrollbar-width:thin]"
        >
          <DocsNav path={path} />
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="relative flex items-center gap-1 border-line border-b px-3 py-3 sm:px-8">
          <details key={path} className="group lg:hidden">
            <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-lg border border-line text-soft group-open:bg-raised">
              <Menu size={17} aria-hidden />
              <span className="sr-only">Docs menu</span>
            </summary>
            <nav
              aria-label="Documentation"
              className="absolute inset-x-3 top-full z-10 max-h-[60dvh] overflow-y-auto rounded-xl border border-line bg-bg p-4 shadow-xl"
            >
              <DocsNav path={path} />
            </nav>
          </details>
          <nav
            aria-label="Start guides"
            className="flex flex-1 items-center justify-between sm:justify-start sm:gap-1"
          >
            <Link to="/docs" activeOptions={{ exact: true }} activeProps={ACTIVE} className={TAB}>
              Overview
            </Link>
            {PRODUCTS.map(({ slug, label }) => (
              <Link key={slug} to="/docs/$slug" params={{ slug }} activeProps={ACTIVE} className={TAB}>
                <span className="hidden sm:block">
                  <ProductIcon name={slug} size={15} />
                </span>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
