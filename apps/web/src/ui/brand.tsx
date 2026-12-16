// The mark and the lockup, drawn from the brand package's geometry. The metal
// follows the page's theme through CSS variables.
import { MARK, metalDefs, spiral } from '@borer/brand/mark';
import word from '@borer/brand/wordmark.json';
import { useId } from 'react';

const METAL = ['var(--brand-metal-0)', 'var(--brand-metal-1)', 'var(--brand-metal-2)'] as const;

function Metal({ id }: { readonly id: string }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: brand geometry, no user input
  return <defs dangerouslySetInnerHTML={{ __html: metalDefs(id, METAL) }} />;
}

function Line({ id }: { readonly id: string }) {
  return (
    <path
      d={spiral()}
      fill="none"
      stroke={`url(#${id})`}
      strokeWidth={MARK.stroke}
      strokeLinejoin="round"
      strokeLinecap="butt"
    />
  );
}

export function Mark({ size, className }: { readonly size: number; readonly className?: string }) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${MARK.size} ${MARK.size}`}
      className={className}
      aria-hidden="true"
    >
      <Metal id={id} />
      <Line id={id} />
    </svg>
  );
}

export function Lockup({ height, className }: { readonly height: number; readonly className?: string }) {
  const id = useId();
  return (
    <svg
      height={height}
      width={(word.width / MARK.size) * height}
      viewBox={`0 0 ${word.width} ${MARK.size}`}
      className={className}
      role="img"
      aria-label="borer"
    >
      <Metal id={id} />
      <Line id={id} />
      <path d={word.d} fill="currentColor" />
    </svg>
  );
}
