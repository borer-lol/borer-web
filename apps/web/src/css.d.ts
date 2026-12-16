// Lets inline styles set CSS custom properties (`--dx`), which React's own
// style type has no slot for. Their values stay strings, as CSS reads them.
import 'react';

declare module 'react' {
  interface CSSProperties {
    readonly [property: `--${string}`]: string;
  }
}
