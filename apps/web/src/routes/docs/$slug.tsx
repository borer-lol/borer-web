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
  return (
    <DocPage title={s.title} toc={s.headings}>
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
