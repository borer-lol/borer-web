import { createFileRoute } from '@tanstack/react-router';
import { getPlugin } from '../../../server/content.ts';
import { GuidePage } from '../../../ui/guide.tsx';

export const Route = createFileRoute('/docs/plugins/$slug')({
  loader: ({ params }) => getPlugin({ data: { slug: params.slug } }),
  head: ({ loaderData, params }) => ({
    meta: [{ title: loaderData === undefined ? 'borer docs' : `${loaderData.title} · borer plugins` }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: `/docs/plugins/${params.slug}.md` }],
  }),
  component: Plugin,
});

function Plugin() {
  return <GuidePage page={Route.useLoaderData()} />;
}
