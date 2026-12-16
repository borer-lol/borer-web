// Code blocks: a header with the language and a copy button over the code. The
// README's blocks come with this markup from sync; the site's own use CodeBlock.
// Both share the `.code` styles and copy through `useCopy`.
import { Fragment, type ReactNode, type RefObject, useEffect } from 'react';

/** Copies a block's code when its `[data-copy]` button inside `ref` is pressed. */
export function useCopy(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (root === null) return;
    const click = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest('[data-copy]') : null;
      const code = button?.closest('.code')?.querySelector('pre')?.textContent;
      if (!(button instanceof HTMLElement) || code === undefined) return;
      void navigator.clipboard.writeText(code).then(
        () => {
          button.dataset['copied'] = '';
          button.textContent = 'Copied';
          setTimeout(() => {
            delete button.dataset['copied'];
            button.textContent = 'Copy';
          }, 1400);
        },
        // A denied clipboard (an unfocused page, a blocked permission) copies nothing.
        () => undefined,
      );
    };
    root.addEventListener('click', click);
    return () => root.removeEventListener('click', click);
  }, [ref]);
}

/** JSON, colored with the same code tokens shiki writes for the README. */
function json(text: string): ReactNode {
  // Tokens land at odd indexes, the text between them at even ones.
  const parts = text.split(/("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?|[{}[\],:])/);
  return parts.map((p, i) => {
    const key = parts[i + 1]?.trim() === '' && parts[i + 2] === ':';
    const color =
      i % 2 === 0
        ? null
        : p.startsWith('"')
          ? key
            ? 'function'
            : 'string'
          : /^-?\d/.test(p)
            ? 'constant'
            : 'punctuation';
    return color === null ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed text
      <Fragment key={i}>{p}</Fragment>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed text
      <span key={i} style={{ color: `var(--code-token-${color})` }}>
        {p}
      </span>
    );
  });
}

/** A block of the site's own code, in the README's code block frame. */
export function CodeBlock({ lang, code }: { readonly lang: 'json'; readonly code: string }) {
  return (
    <div className="code">
      <div className="code-head">
        <span>{lang}</span>
        <button type="button" className="copy" data-copy>
          Copy
        </button>
      </div>
      <pre>
        <code>{json(code)}</code>
      </pre>
    </div>
  );
}

/** Text from borer's own descriptions, its `backticked` spans set as inline code. */
export function Ticks({ text }: { readonly text: string }) {
  return text.split(/`([^`]+)`/).map((part, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed text
      <code key={i} className="rounded bg-raised px-1 py-px text-[0.92em] text-fg">
        {part}
      </code>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed text
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
