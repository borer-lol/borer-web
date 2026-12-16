import bannerDark from '@borer/brand/assets/banner/banner-dark.png?url';
import bannerLight from '@borer/brand/assets/banner/banner-light.png?url';
import social from '@borer/brand/assets/banner/social-preview.png?url';
import avatar from '@borer/brand/assets/logo/avatar-1024.png?url';
import iconSvg from '@borer/brand/assets/logo/icon.svg?url';
import icon from '@borer/brand/assets/logo/icon-1024.png?url';
import logo from '@borer/brand/assets/logo/logo.svg?url';
import logoDark from '@borer/brand/assets/logo/logo-dark.svg?url';
import logoLight from '@borer/brand/assets/logo/logo-light.svg?url';
import mark from '@borer/brand/assets/logo/mark.svg?url';
import markDark from '@borer/brand/assets/logo/mark-dark.svg?url';
import markLight from '@borer/brand/assets/logo/mark-light.svg?url';
import { createFileRoute } from '@tanstack/react-router';
import { Lockup, Mark } from '../ui/brand.tsx';
import { DocPage } from '../ui/page.tsx';

export const Route = createFileRoute('/brand')({
  head: () => ({ meta: [{ title: 'Brand · borer' }] }),
  component: Brand,
});

const FILES = [
  ['Mark, follows the viewer’s theme', mark],
  ['Mark, for dark grounds', markDark],
  ['Mark, for light grounds', markLight],
  ['Logo, follows the viewer’s theme', logo],
  ['Logo, for dark grounds', logoDark],
  ['Logo, for light grounds', logoLight],
  ['App icon (SVG)', iconSvg],
  ['App icon, 1024 px', icon],
  ['Avatar, square, 1024 px', avatar],
  ['README banner, dark', bannerDark],
  ['README banner, light', bannerLight],
  ['Social preview, 1280 x 640', social],
] as const;

function Brand() {
  return (
    <DocPage title="Brand" toc={[]}>
      <p className="text-soft leading-relaxed">
        One line. The stem of a lowercase b turns into its bowl and keeps turning, a spiral bored down to a
        point. The line is the only shape: no fill, no dot, no second color.
      </p>
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <div className="flex h-56 items-center justify-center rounded-xl border border-line bg-raised">
          <Mark size={120} />
        </div>
        <div className="flex h-56 items-center justify-center rounded-xl border border-line">
          <Lockup height={64} className="text-fg" />
        </div>
      </div>
      <h2 className="mt-12 font-medium text-fg text-lg">Files</h2>
      <ul className="mt-4 border-line border-t">
        {FILES.map(([label, href]) => (
          <li
            key={href}
            className="flex items-center justify-between gap-4 border-line border-b py-3 text-sm"
          >
            <span className="text-soft">{label}</span>
            <a href={href} download className="font-mono text-fg text-xs hover:underline">
              Download
            </a>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 font-medium text-fg text-lg">Use</h2>
      <ul className="mt-4 space-y-2 text-soft">
        <li>Keep the metal fade. Do not recolor the mark, add an accent, or outline it.</li>
        <li>Put it in no box but the app icon’s tile.</li>
        <li>Give it at least half its height of clear space on every side.</li>
      </ul>
    </DocPage>
  );
}
