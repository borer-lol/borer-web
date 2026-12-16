// The install picker: one short command per way in, with a copy button. The
// installers are served by this site at /install and /install.ps1. It opens
// on the tab for the visitor's system.
import { Check, Copy } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { ProductIcon } from './icon.tsx';

interface Way {
  readonly key: 'unix' | 'windows' | 'claude';
  /** The platforms the tab covers, each shown as its mark and name. */
  readonly parts: readonly string[];
  readonly lines: readonly string[];
}

/** Syntax colors for a shell line, in the GitHub dark palette. */
const SYNTAX = {
  command: 'text-[#d2a8ff]',
  flag: 'text-[#79c0ff]',
  string: 'text-[#a5d6ff]',
  operator: 'text-[#ff7b72]',
  plain: 'text-fg',
} as const;

/** What a word of a command line is: the command, a flag, an operator, a path or URL, or plain. */
function kind(word: string, first: boolean): keyof typeof SYNTAX {
  if (word === '|' || word === '&&' || word === ';') return 'operator';
  if (first) return 'command';
  if (word.startsWith('-')) return 'flag';
  if (/[/:.@]/.test(word)) return 'string';
  return 'plain';
}

/** A command line as highlighted spans, the spaces kept as they are. */
function paint(line: string) {
  let first = true;
  return line.split(/(\s+)/).map((w, i) => {
    if (w.trim() === '') return w;
    const k = kind(w, first);
    first = k === 'operator';
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: words of one fixed line
      <span key={i} className={SYNTAX[k]}>
        {w}
      </span>
    );
  });
}

/** Each mark's own color, shown while its tab is selected. */
const HUE: Readonly<Record<string, string>> = {
  macOS: '#e5e7eb',
  Linux: '#fcc624',
  Windows: '#4cc2ff',
  'Claude Code': '#d97757',
};

/** The tab for this visitor: Windows, else macOS and Linux. */
const guess = (): Way['key'] => (/windows/i.test(navigator.userAgent) ? 'windows' : 'unix');

export function InstallPicker({ plugin, id }: { readonly plugin: readonly string[]; readonly id?: string }) {
  const origin = import.meta.env.SITE_URL;
  const ways: readonly Way[] = [
    {
      key: 'unix',
      parts: ['macOS', 'Linux'],
      lines: [`curl -fsSL ${origin}/install | sh`],
    },
    {
      key: 'windows',
      parts: ['Windows'],
      lines: [`irm ${origin}/install.ps1 | iex`],
    },
    ...(plugin.length > 0
      ? [
          {
            key: 'claude' as const,
            parts: ['Claude Code'],
            lines: plugin,
          },
        ]
      : []),
  ];
  const [key, setKey] = useState<Way['key']>('unix');
  const [copied, setCopied] = useState(false);
  useEffect(() => setKey(guess()), []);
  const way = ways.find((w) => w.key === key) ?? ways[0];
  if (way === undefined) return null;
  return (
    <div className="w-full max-w-[560px] overflow-hidden rounded-lg border border-fg/12 bg-fg/[0.02]">
      <div className="flex items-center border-fg/10 border-b px-1.5" role="tablist">
        {ways.map((w) => (
          <button
            key={w.key}
            type="button"
            role="tab"
            aria-selected={w.key === key}
            onClick={() => {
              setKey(w.key);
              setCopied(false);
            }}
            className={`relative flex h-9 items-center gap-1.5 px-3 text-[13px] transition-colors ${w.key === key ? 'text-fg' : 'text-mute hover:text-soft'}`}
          >
            {w.parts.map((n, i) => (
              <Fragment key={n}>
                {i > 0 ? (
                  <span aria-hidden="true" className="text-dim">
                    ·
                  </span>
                ) : null}
                <span className="flex items-center gap-1.5">
                  <span className="transition-colors" style={w.key === key ? { color: HUE[n] } : undefined}>
                    <ProductIcon name={n} size={13} />
                  </span>
                  {n}
                </span>
              </Fragment>
            ))}
            {w.key === key ? <span className="absolute inset-x-3 -bottom-px h-px bg-fg" /> : null}
          </button>
        ))}
        <button
          type="button"
          id={id}
          onClick={() => {
            void navigator.clipboard.writeText(way.lines.join('\n')).then(
              () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              },
              () => undefined,
            );
          }}
          aria-label="Copy the install command"
          className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-md px-2 font-mono text-[11.5px] text-mute transition-colors hover:bg-fg/[0.06] hover:text-fg"
        >
          {copied ? <Check size={13} strokeWidth={2} /> : <Copy size={13} strokeWidth={1.8} />}
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 text-left font-mono text-[12.5px] leading-[1.75] [scrollbar-width:none]">
        {way.lines.map((l) => (
          <span key={l} className="block whitespace-pre">
            <span className="select-none text-mute">
              {way.key === 'claude' ? '> ' : way.key === 'windows' ? 'PS> ' : '$ '}
            </span>
            {paint(l)}
          </span>
        ))}
      </pre>
    </div>
  );
}
