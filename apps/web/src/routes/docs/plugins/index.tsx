import { createFileRoute } from '@tanstack/react-router';
import { getPlugin } from '../../../server/content.ts';
import { GuidePage } from '../../../ui/guide.tsx';

export const Route = createFileRoute('/docs/plugins/')({
  loader: () => getPlugin({ data: { slug: null } }),
  head: () => ({
    meta: [{ title: 'Plugins · borer' }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: '/docs/plugins.md' }],
  }),
  component: Plugins,
});

function Plugins() {
  return <GuidePage page={Route.useLoaderData()} />;
}
