import { useEffect, useLayoutEffect, useState } from 'react';

interface PreloaderProps {
  visible?: boolean;
  label?: string;
  durationMs?: number;
}

const FADE_OUT_DURATION_MS = 500;

/**
 * Curva logarítmica normalizada [0, 1] -> [0, 1]:
 * arranca rápido y desacelera suavemente hacia el final.
 */
function logarithmicProgress(t: number): number {
  const clamped = Math.min(Math.max(t, 0), 1);
  const k = 4.5;
  const maxVal = 1 - Math.exp(-k);
  return (1 - Math.exp(-k * clamped)) / maxVal;
}

export function Preloader({
  visible = true,
  label = 'Loading',
  durationMs = 950,
}: PreloaderProps) {
  const [shouldRender, setShouldRender] = useState(visible);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    if (!visible) return;

    setShouldRender(true);
    setIsFadingOut(false);
    setProgress(0);

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(elapsed / Math.max(durationMs, 1), 1);
      const eased = logarithmicProgress(rawT);

      setProgress(rawT >= 1 ? 1 : eased);

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, durationMs]);

  useEffect(() => {
    if (visible || !shouldRender) return;

    setProgress(1);
    setIsFadingOut(true);

    const timer = window.setTimeout(() => {
      setIsFadingOut(false);
      setShouldRender(false);
      setProgress(0);
    }, FADE_OUT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [visible, shouldRender]);

  if (!shouldRender) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface text-on-surface select-none px-gutter ${
        isFadingOut
          ? 'opacity-0 pointer-events-none transition-opacity duration-500 ease-in-out'
          : 'opacity-100 transition-none'
      }`}
    >
      <div
        className={`flex flex-col items-center space-y-3 ${
          isFadingOut
            ? 'opacity-0 -translate-y-1.5 transition-all duration-500 ease-in-out'
            : 'opacity-100 translate-y-0 transition-none'
        }`}
      >
        <span className="font-headline-md md:font-headline-lg font-bold tracking-[0.35em] text-primary uppercase">
          TBC
        </span>

        <div className="w-24 h-0.5 bg-surface-container-highest overflow-hidden">
          <div
            className="h-full w-full bg-primary origin-left will-change-transform"
            style={{
              transform: `scaleX(${progress})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}