// The mascot: a little pixel grub with a drill for a nose. The page carries
// only this box; the drawing and its idle moves load when it nears the view.
import { useEffect, useRef } from 'react';

/** The mascot, decorative. Its box is 108 by 84 pixels, so nothing shifts when it arrives. */
export function Mascot({ className = '' }: { readonly className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    let off = (): void => undefined;
    let gone = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting !== true) return;
        io.disconnect();
        void import('./mascot-play.ts').then((m) => {
          if (!gone) off = m.mount(el);
        });
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => {
      gone = true;
      io.disconnect();
      off();
    };
  }, []);
  return <div ref={ref} aria-hidden="true" className={`mascot ${className}`} />;
}
