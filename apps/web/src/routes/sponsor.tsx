import { createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, Heart } from 'lucide-react';
import { getHome } from '../server/content.ts';
import { CodeMark, CodeShape } from '../ui/codemark.tsx';

export const Route = createFileRoute('/sponsor')({
  head: () => ({
    meta: [
      { title: 'Sponsor · borer' },
      {
        name: 'description',
        content: 'borer is free and open source. Sponsoring keeps it moving.',
      },
    ],
  }),
  loader: () => getHome(),
  component: Sponsor,
});

/** A filled heart on the 24-unit grid CodeShape draws in. */
const HEART =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

const SPONSORS = 'https://github.com/sponsors/imjustprism';

type Tier = { readonly price: number; readonly what: string; readonly lead?: boolean };

/** The tiers on GitHub Sponsors, as published there. */
const MONTHLY: readonly Tier[] = [
  { price: 1, what: 'A small thank-you every month. It adds up more than you’d think.' },
  { price: 5, what: 'Helps cover the time that goes into fixes, docs and releases.' },
  {
    price: 15,
    what: 'For people who use borer regularly. Your name on the sponsors list in the readme.',
    lead: true,
  },
  {
    price: 50,
    what: 'For professionals and small teams. Your name or logo in the readme and on this page, and your bug reports looked at first.',
  },
  {
    price: 250,
    what: 'For companies that rely on borer. A large logo in the readme and here, priority on issues, and a direct line for questions about your use.',
  },
];

const ONCE: readonly Tier[] = [
  { price: 5, what: 'A one-time thank-you, with the sponsor badge on your profile.' },
  { price: 25, what: 'For when borer saved you an afternoon.' },
  { price: 100, what: 'For when borer saved you a week. Your name on the sponsors list in the readme.' },
];

/** What sponsorship pays for. */
const FUNDS = [
  [
    'Formats and architectures',
    'More of the binaries people actually open, as complete as PE and ELF on x86 are.',
  ],
  ['The decompiler', 'Cleaner pseudo-C, with every block still checked against the machine.'],
  [
    'Honest numbers',
    'Speed benchmarks to be rerun on every release, each run published with its build and date.',
  ],
  ['Time', 'Issues answered, packs reviewed, releases cut without waiting for a free weekend.'],
] as const;

function Sponsor() {
  const { pseudo } = Route.useLoaderData();
  return (
    <div className="mx-auto max-w-[1120px] border-line border-x">
      <section className="flex flex-col items-center px-6 pt-20 pb-20 text-center">
        {/* The mark and a heart, both written in borer's own output. */}
        <div className="relative flex items-center justify-center gap-4 sm:gap-6">
          <div aria-hidden="true" className="hero-glow absolute size-[180%]" />
          <CodeMark codes={[pseudo.join('  ')]} className="relative size-28 sm:size-36" />
          <CodeShape
            path={HEART}
            code={pseudo}
            label="A heart, written in borer's output"
            reveal="#ff5a6e"
            className="relative size-24 sm:size-32"
          />
        </div>
        <h1 className="mt-10 max-w-[18ch] font-medium text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
          Keep borer moving.
        </h1>
        <p className="mt-6 max-w-[52ch] text-[17px] text-soft leading-relaxed">
          borer is free, open source, and built in the open. If it saves you hours in a binary, sponsoring is
          how the next hours get spent on it.
        </p>
        <a
          href={SPONSORS}
          rel="noreferrer"
          className="mt-9 inline-flex h-11 items-center gap-2 rounded-md bg-fg px-5 font-medium text-bg text-sm hover:opacity-90"
        >
          <Heart aria-hidden="true" size={15} strokeWidth={2} />
          Sponsor on GitHub
        </a>
      </section>

      <Tiers title="Monthly" tiers={MONTHLY} href={`${SPONSORS}?frequency=recurring`} action="Sponsor" />
      <Tiers title="One time" tiers={ONCE} href={`${SPONSORS}?frequency=one-time`} action="Give once" />

      <section className="border-line border-t px-6 py-20 sm:px-12">
        <h2 className="font-medium text-2xl tracking-[-0.02em]">Where it goes</h2>
        <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {FUNDS.map(([title, text]) => (
            <div key={title}>
              <dt className="font-medium text-fg">{title}</dt>
              <dd className="mt-2 text-soft text-sm leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-line border-t px-6 py-16 text-center sm:px-12">
        <p className="mx-auto max-w-[60ch] text-mute text-sm leading-relaxed">
          Can’t sponsor? A star on{' '}
          <a
            href="https://github.com/borer-lol/borer"
            rel="noreferrer"
            className="text-soft underline decoration-dim underline-offset-4 hover:text-fg"
          >
            GitHub
          </a>
          , a bug report, or telling one person who reverse engineers helps just as much.
        </p>
      </section>
    </div>
  );
}

/** A ruled list of tiers: the amount, what it is for, and a link to start it on GitHub. */
function Tiers({
  title,
  tiers,
  href,
  action,
}: {
  readonly title: string;
  readonly tiers: readonly Tier[];
  readonly href: string;
  readonly action: string;
}) {
  return (
    <section className="border-line border-t px-6 py-14 sm:px-12">
      <h2 className="font-medium text-2xl tracking-[-0.02em]">{title}</h2>
      <ul className="mt-8 divide-y divide-line border-line border-y">
        {tiers.map((t) => (
          <li key={t.price}>
            <a
              href={href}
              rel="noreferrer"
              className="group grid items-center gap-x-8 gap-y-3 py-6 sm:grid-cols-[120px_minmax(0,1fr)_auto]"
            >
              <span className="flex items-baseline gap-1.5">
                <span className="font-medium text-[32px] leading-none tracking-[-0.03em]">${t.price}</span>
                {title === 'Monthly' && <span className="text-mute text-sm">/mo</span>}
              </span>
              <span className="max-w-[60ch] text-soft text-sm leading-relaxed">{t.what}</span>
              <span
                className={`inline-flex h-9 w-fit items-center gap-1.5 rounded-md px-4 text-[13px] transition-colors ${
                  t.lead === true
                    ? 'bg-fg font-medium text-bg group-hover:opacity-90'
                    : 'border border-fg/15 text-soft group-hover:border-fg/40 group-hover:text-fg'
                }`}
              >
                {action}
                <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.8} />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
