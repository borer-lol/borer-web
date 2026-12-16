import { createFileRoute, Link } from '@tanstack/react-router';
import { getTools } from '../../../server/content.ts';
import { Ticks } from '../../../ui/code.tsx';
import { DocPage } from '../../../ui/page.tsx';

export const Route = createFileRoute('/docs/tools/')({
  loader: () => getTools(),
  head: () => ({
    meta: [{ title: 'Tools · borer' }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: '/docs/tools.md' }],
  }),
  component: Tools,
});

const slug = (s: string): string => s.toLowerCase().replaceAll(' ', '-');

function Tools() {
  const { areas } = Route.useLoaderData();
  return (
    <DocPage title="Tools" toc={areas.map((a) => ({ id: slug(a.area), text: a.area }))}>
      <p className="text-soft leading-relaxed">
        Read from the server's own <code className="text-fg">tools/list</code>, grouped the way the README
        groups them.
      </p>
      {areas.map((a) => (
        <section key={a.area} id={slug(a.area)} className="mt-12 scroll-mt-20">
          <h2 className="font-medium text-fg text-lg">{a.area}</h2>
          <div className="mt-4 border-line border-t">
            {a.tools.map((t) => (
              <Link
                key={t.name}
                to="/docs/tools/$name"
                params={{ name: t.name }}
                className="grid gap-1 rounded-md border-line border-b py-3.5 hover:bg-raised sm:grid-cols-[220px_1fr] sm:gap-6 sm:px-2"
              >
                <span className="font-mono text-fg text-sm">{t.name}</span>
                <span className="text-soft text-sm leading-relaxed">
                  <Ticks text={t.description} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </DocPage>
  );
}
