// Small pieces the pages share: key hints, actions, copyable commands, labels.
import type { ReactNode } from 'react';

export function Kbd({ children }: { readonly children: ReactNode }) {
  return (
    <kbd className="pointer-coarse:hidden inline-flex h-5 min-w-5 items-center justify-center rounded border border-current/25 px-1 font-mono text-[11px] leading-none opacity-70">
      {children}
    </kbd>
  );
}
