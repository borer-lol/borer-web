import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { getDocsNav } from '../../server/content.ts';

export const Route = createFileRoute('/docs')({
  loader: () => getDocsNav(),
  component: DocsLayout,
});

const ITEM = 'block py-1 text-soft text-sm hover:text-fg';
const ACTIVE = { className: 'text-fg' } as const;

function DocsNav() {
  const nav = Route.useLoaderData();
  return (
    <>
      <p className="mb-2 text-mute text-xs">Guide</p>
      <Link to="/docs" activeOptions={{ exact: true }} activeProps={ACTIVE} className={ITEM}>
        Introduction
      </Link>
      {nav.sections.map((s) => (
        <Link key={s.slug} to="/docs/$slug" params={{ slug: s.slug }} activeProps={ACTIVE} className={ITEM}>
          {s.title}
        </Link>
      ))}
      <p className="mt-8 mb-2 text-mute text-xs">Plugins</p>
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
      <p className="mt-8 mb-2 text-mute text-xs">Reference</p>
      <Link to="/docs/tools" activeOptions={{ exact: true }} activeProps={ACTIVE} className={ITEM}>
        Tools
      </Link>
      <Link to="/docs/resources" activeProps={ACTIVE} className={ITEM}>
        Resources
      </Link>
      {nav.areas.map((a) => (
        <div key={a.area} className="mt-5">
          <p className="mb-1 text-mute text-xs">{a.area}</p>
          {a.tools.map((t) => (
            <Link
              key={t}
              to="/docs/tools/$name"
              params={{ name: t }}
              activeProps={ACTIVE}
              className={`${ITEM} font-mono text-[13px]`}
            >
              {t}
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}

function DocsLayout() {
  return (
    <div className="grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-line border-r lg:block">
        <nav className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-5 py-8">
          <DocsNav />
        </nav>
      </aside>
      <details className="group border-line border-b lg:hidden">
        <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-5 text-soft text-sm">
          Docs menu
          <span className="text-mute group-open:rotate-45">+</span>
        </summary>
        <nav className="max-h-[60dvh] overflow-y-auto px-5 pb-6">
          <DocsNav />
        </nav>
      </details>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
