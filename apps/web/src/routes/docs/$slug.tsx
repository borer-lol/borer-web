import { createFileRoute, Link } from '@tanstack/react-router';
import { getSection } from '../../server/content.ts';
import { DocPage, Html, NEAR, PrevNext } from '../../ui/page.tsx';

export const Route = createFileRoute('/docs/$slug')({
  loader: ({ params }) => getSection({ data: { slug: params.slug } }),
  head: ({ loaderData, params }) => ({
    meta: [{ title: loaderData === undefined ? 'borer docs' : `${loaderData.title} · borer` }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: `/docs/${params.slug}.md` }],
  }),
  component: Section,
});

function Section() {
  const s = Route.useLoaderData();
  const { slug } = Route.useParams();
  return (
    <DocPage title={s.title} toc={s.headings}>
      {slug === 'install' && !s.headings.some((h) => h.id === 'desktop-app') ? (
        <p className="mb-7 border-line border-b pb-6 text-soft leading-relaxed">
          For desktop installers, see the{' '}
          <Link
            to="/docs/$slug"
            params={{ slug: 'desktop' }}
            className="text-fg underline decoration-dim underline-offset-4 hover:decoration-fg"
          >
            desktop guide
          </Link>
          . The commands below install the CLI and MCP server.
        </p>
      ) : null}
      <Html html={s.html} />
      <PrevNext
        prev={
          s.prev === null ? null : (
            <Link to="/docs/$slug" params={{ slug: s.prev.slug }} className={NEAR}>
              ← {s.prev.title}
            </Link>
          )
        }
        next={
          s.next === null ? null : (
            <Link to="/docs/$slug" params={{ slug: s.next.slug }} className={NEAR}>
              {s.next.title} →
            </Link>
          )
        }
      />
    </DocPage>
  );
}
