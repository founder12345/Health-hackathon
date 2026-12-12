import { useEffect, useRef, useState } from 'react';
import type { EliasHandle, EliasMood } from './eliasScene';
import { EliasFallback } from './EliasFallback';

interface Props {
  mood: EliasMood;
  className?: string;
}

/** Lazy-loads the 3D scene (three.js ships in its own chunk) with an SVG stand-in meanwhile. */
export function EliasAvatar({ mood, className }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<EliasHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('./eliasScene')
      .then(({ createElias }) => {
        if (cancelled || !host.current) return;
        try {
          handle.current = createElias(host.current, { reducedMotion, onReady: () => setReady(true) });
        } catch (err) {
          console.warn('[Elias] WebGL unavailable, using fallback', err);
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, []);

  useEffect(() => {
    handle.current?.setMood(mood);
  }, [mood, ready]);

  return (
    <div className={`elias-avatar ${className ?? ''}`} aria-hidden="true">
      {(!ready || failed) && <EliasFallback />}
      <div ref={host} className="elias-avatar__canvas" style={{ opacity: ready && !failed ? 1 : 0 }} />
    </div>
  );
}
