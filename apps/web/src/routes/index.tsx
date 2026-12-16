import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowUpRight,
  Cpu,
  Download,
  Droplets,
  FileLock,
  GitCompareArrows,
  Hash,
  Layers as LayersIcon,
  LockOpen,
  type LucideIcon,
  MessageCircleQuestionMark,
  PackageOpen,
  Play,
  Repeat,
  ScanSearch,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestionMark,
  Sigma,
  Telescope,
  Timer,
  Zap,
} from 'lucide-react';
import { getHome } from '../server/content.ts';
import { CodeMark } from '../ui/codemark.tsx';
import { Cell, Grid, Heading, Hub, Sheen, Steps } from '../ui/feature.tsx';
import { ProductIcon } from '../ui/icon.tsx';
import { InstallPicker } from '../ui/install.tsx';
import { Hostile, IsoDefs, Layers, Overlay, Tile, Way } from '../ui/iso.tsx';
import { cTint, Output, Panel } from '../ui/panel.tsx';
import { PRODUCTS } from '../ui/products.ts';
import { REPO } from '../ui/shell.tsx';

export const Route = createFileRoute('/')({
  loader: () => getHome(),
  component: Home,
});

type Home = Awaited<ReturnType<typeof getHome>>;
type Sample = Home['samples'][number];

/** An icon for each resource the deep-analysis cell names. */
const DEEP: Readonly<Record<Home['deep'][number]['name'], LucideIcon>> = {
  why: MessageCircleQuestionMark,
  taint: Droplets,
  emulate: Play,
  solve: Sigma,
  devirt: LockOpen,
  unpack: PackageOpen,
  diff: GitCompareArrows,
  grep: ScanSearch,
};

/** Seconds one cycle of the lit steps takes: three steps, 1.2 s each. */
const CYCLE = 3.6;

const call = (s: Sample | undefined): string =>
  s === undefined
    ? ''
    : `$ borer ${s.tool} ${Object.entries(s.args)
        .map(
          ([k, v]) =>
            `${k}=${typeof v === 'string' ? `"${k === 'path' ? v.replace(/^.*[\\/]/, '') : v}"` : String(v)}`,
        )
        .join(' ')}`;

const output = (s: Sample | undefined): string[] =>
  (s?.output.trimEnd().split('\n') ?? []).filter((l) => !l.startsWith('# evidence'));

/** A sample's output as single-spaced lines, without comment lines. */
const rows = (s: { readonly output: string } | undefined): string[] =>
  (s?.output.trimEnd().split('\n') ?? [])
    .filter((l) => !l.startsWith('#'))
    .map((l) => l.trim().replace(/\s+/g, ' '));

function Home() {
  const d = Route.useLoaderData();
  const sample = (id: string) => d.samples.find((s) => s.id === id);
  const { ready, whole } = d;
  const find = output(sample('find'));
  const more = find.find((l) => l.includes('more rows'));
  return (
    <div className="mx-3 mt-4 sm:mx-8 lg:mx-12">
      <IsoDefs />
      <section className="overflow-hidden rounded-[24px] border border-line">
        <div className="grid items-center gap-6 px-5 pt-7 pb-10 sm:px-10 md:grid-cols-[minmax(0,1.35fr)_1fr] md:gap-8 md:py-16 lg:px-14 lg:py-20">
          <div className="min-w-0">
            <h1 className="text-balance font-medium text-[clamp(2.4rem,4.6vw,4.25rem)] leading-[1.05] tracking-[-0.045em]">
              Reverse engineering in pure Rust.
            </h1>
            <p className="mt-5 max-w-[44ch] text-[17px] text-soft leading-relaxed">
              Read a binary as pseudo-C and see what borer checked against the machine code. Work in a desktop
              app, script the CLI or connect an AI assistant over MCP.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 lg:gap-x-5">
              <a
                href={`${REPO}/releases/latest`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-fg px-3 font-medium text-bg text-sm lg:px-4 transition-opacity hover:opacity-90"
              >
                <Download aria-hidden size={16} />
                <span className="lg:hidden">Desktop app</span>
                <span className="hidden lg:inline">Download desktop app</span>
              </a>
              <Link to="/docs" className="flex h-11 items-center gap-1.5 text-sm text-soft hover:text-fg">
                Read the docs
                <ArrowUpRight aria-hidden size={16} />
              </Link>
            </div>
            <div className="mt-8">
              <InstallPicker plugin={d.plugin} id="copy-install" />
            </div>
          </div>
          <div className="relative order-first flex items-center justify-center md:order-none">
            <div aria-hidden className="hero-glow absolute size-[160%]" />
            <CodeMark
              codes={[
                d.pseudo.join('  '),
                find.filter((l) => !l.startsWith('#')).join('  '),
                rows(sample('summary')).join('  '),
                rows(sample('load')).join('  '),
              ]}
              className="relative size-32 sm:size-48 md:size-full md:max-w-[400px]"
            />
          </div>
        </div>
        <nav
          aria-label="Start guides"
          className="grid divide-y divide-line border-line border-t md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {PRODUCTS.map(({ slug, title, art, label }) => (
            <Link
              key={slug}
              to="/docs/$slug"
              params={{ slug }}
              className="group flex items-center gap-3 px-5 py-5 transition-colors hover:bg-raised focus-visible:-outline-offset-2 sm:px-8 md:gap-1 md:px-4 md:py-6"
            >
              <span className="text-soft md:hidden">
                <ProductIcon name={slug} size={18} />
              </span>
              <div aria-hidden className="hidden w-[38%] max-w-36 md:block">
                <Way kind={art} label={title} />
              </div>
              <span className="font-medium text-base lg:text-lg">
                <span className="md:hidden lg:inline">{title}</span>
                <span className="hidden md:inline lg:hidden">{label}</span>
              </span>
              <ArrowUpRight
                aria-hidden
                size={17}
                className="ml-auto shrink-0 text-soft group-hover:text-fg motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 lg:mr-3"
              />
            </Link>
          ))}
        </nav>
      </section>

      <Heading
        sub={`Excerpts from borer’s output for ${d.binary}. Timings are medians across the benchmark files.`}
      >
        From file to pseudo-C
      </Heading>
      <Grid>
        {ready.n === 0 ? null : (
          <Cell
            icon={Zap}
            title="Time to first function list"
            text={`${ready.time} from a cold start to the function list, measured across ${String(ready.n)} binaries with ${d.measured.build} on ${d.measured.date}.`}
            art={
              <Sheen>
                <Output lines={[call(sample('load')), ...output(sample('load')).slice(0, 10)]} />
              </Sheen>
            }
          />
        )}
        <Cell
          icon={ShieldCheck}
          title="Checked output"
          text="Each function’s header reports how much of the decompilation borer could check against the machine code."
          art={
            <div className="flex size-full items-end justify-end pt-6 pl-8">
              <Panel className="w-full rounded-r-none rounded-b-none border-r-0 border-b-0">
                <pre className="overflow-hidden py-4 pr-6 pl-4 text-[12px] leading-[1.75]">
                  <span className="line block truncate pl-6 text-mute">{d.check}</span>
                  {d.pseudo.map((l, i) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: lines of one fixed answer
                      key={i}
                      className="line flex items-center gap-3.5"
                      style={{ animationDelay: `${String(0.25 + i * 0.09)}s` }}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 10 8"
                        className="tick h-2 w-2.5 shrink-0"
                        style={{ animationDelay: `${String(0.6 + i * 0.09)}s` }}
                      >
                        <path d="M1 4.2 3.8 7 9 1" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                      <span className="overflow-hidden text-ellipsis whitespace-pre text-soft">
                        {cTint(l)}
                      </span>
                    </span>
                  ))}
                </pre>
              </Panel>
            </div>
          }
        />
        <Cell
          icon={ScrollText}
          title="Paged results"
          text="The server filters long lists into pages. Ask again with since= to see only the changes."
          art={
            <div className="flex size-full items-end pt-6 pr-8">
              <Output
                className="max-w-none rounded-l-none rounded-b-none border-b-0 border-l-0"
                lines={[call(sample('find')), ...find.filter((l) => l !== more)]}
                foot={
                  <>
                    {[0.62, 0.48].map((w) => (
                      <span key={w} className="line flex h-[21px] items-center" aria-hidden="true">
                        <span
                          className="h-[5px] rounded-full bg-fg/[0.08]"
                          style={{ width: `${String(w * 100)}%` }}
                        />
                      </span>
                    ))}
                    <span className="line block truncate text-fg">{more}</span>
                  </>
                }
              />
            </div>
          }
        />
        {whole.n === 0 ? null : (
          <Cell
            icon={Timer}
            title="Whole-file decompilation"
            text={`${whole.time} from a cold start through the last function, measured across ${String(whole.n)} binaries with ${d.measured.build} on ${d.measured.date}.`}
            art={
              <Sheen>
                <Output lines={[call(sample('decompile')), ...output(sample('decompile')).slice(0, 10)]} />
              </Sheen>
            }
          />
        )}
      </Grid>

      <Heading sub="The desktop app, CLI and MCP server read the same formats through one Rust engine.">
        Supported clients and formats
      </Heading>
      <div className="border-line border-t">
        <Hub
          left={d.clients}
          center={
            <div className="w-[240px]">
              <Tile />
            </div>
          }
          right={d.formats}
          captions={['MCP clients', 'Binaries']}
          notes={[`and ${String(d.moreClients)} more`, d.arches.join(' · ')]}
        />
        <p className="px-6 pb-16 text-center text-[13px] text-mute">
          <Link
            to="/docs/$slug"
            params={{ slug: 'platforms' }}
            className="inline-flex items-center gap-2 text-sm text-soft hover:text-fg"
          >
            See support by architecture
            <ArrowUpRight size={15} aria-hidden />
          </Link>
        </p>
      </div>
      <Grid>
        <Cell
          icon={LayersIcon}
          title="From bytes to code"
          text="Borer loads the file and translates instructions into pseudo-C without starting another analysis tool."
          art={
            <div className="flex w-full flex-col items-center gap-4 px-6 pb-10">
              <div className="w-full max-w-[420px]">
                <Layers period={CYCLE} />
              </div>
              <Steps items={['bytes', 'instructions', 'pseudo-C']} />
            </div>
          }
        />
        <Cell
          icon={ShieldAlert}
          title="Handling malformed files"
          text="Borer checks read boundaries and limits the work it spends scanning a damaged file."
          art={
            <div className="w-full max-w-[400px] px-6 pb-10">
              <Hostile />
            </div>
          }
        />
        <Cell
          icon={FileLock}
          title="Edits stay separate"
          text="Renames and comments start as dry runs and live in a separate project file."
          art={
            <div className="flex w-full flex-col items-center gap-4 px-6 pb-10">
              <div className="w-full max-w-[420px]">
                <Overlay period={CYCLE} />
              </div>
              <Steps items={['set_name', 'dry_run=false', 'save_project']} />
            </div>
          }
        />
        <Cell
          icon={Telescope}
          title="Resource reference"
          text={`Browse ${String(d.resources)} borer:// resources by the questions they answer.`}
          art={
            <div className="w-full self-start px-7 pb-9 sm:px-9">
              <ul className="border-line border-y">
                {d.deep.map((r) => {
                  const Line = DEEP[r.name];
                  return (
                    <li key={r.name} className="border-line border-t first:border-t-0">
                      <Link
                        to="/docs/resources"
                        className="group grid grid-cols-[16px_112px_minmax(0,1fr)] items-center gap-3 py-2.5"
                      >
                        <Line
                          aria-hidden="true"
                          size={14}
                          strokeWidth={1.6}
                          className="text-mute transition-colors group-hover:text-fg"
                        />
                        <span className="font-mono text-[12.5px] text-soft transition-colors group-hover:text-fg">
                          {r.name}
                        </span>
                        <span className="truncate text-[13px] text-mute">{r.text}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link
                to="/docs/resources"
                className="mt-4 inline-block font-mono text-[12px] text-mute hover:text-fg"
              >
                all {d.resources} borer:// resources →
              </Link>
            </div>
          }
        />
      </Grid>

      <Heading>How to read the results</Heading>
      <Grid>
        <Cell
          icon={ShieldQuestionMark}
          title="Coverage"
          text="A function’s header shows the scope of its check. Unsupported instructions stay visible as /* asm */."
        />
        <Cell
          icon={Cpu}
          title="Emulation"
          text="Borer models the processor and memory to follow code without launching the binary."
        />
        <Cell
          icon={Repeat}
          title="Reproducibility"
          text="Repeat a query on the same binary and get the same results across thread counts."
        />
        <Cell
          icon={Hash}
          title="Evidence"
          text="Use the evidence ID at the end of a response to cite it or look it up again."
        />
      </Grid>

      <section className="flex flex-col items-center px-6 py-24 text-center">
        <h2 className="max-w-[18ch] font-medium text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
          Get started with borer
        </h2>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {PRODUCTS.map(({ slug, title }) => (
            <Link
              key={slug}
              to="/docs/$slug"
              params={{ slug }}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-fg/15 px-5 text-soft text-sm transition-colors hover:border-fg/40 hover:text-fg"
            >
              <ProductIcon name={slug} size={16} />
              {title}
            </Link>
          ))}
        </div>
        <ul className="mt-14 flex flex-wrap items-center justify-center gap-x-7 gap-y-4 text-mute">
          {d.clients.map((name) => (
            <li key={name} className="flex items-center gap-2 text-[13px] transition-colors hover:text-soft">
              <ProductIcon name={name} size={16} />
              {name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
