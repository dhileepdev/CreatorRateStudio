import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight zero-dependency scroll-scrub progress hook (0..1) for GPU-only
 * parallax and timeline rail choreography. Returns 1 immediately under
 * prefers-reduced-motion so all content stays legible without scrolling motion.
 */
export function useScrollScrub<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.88;
      const end = vh * 0.2;
      const raw = (start - rect.top) / Math.max(1, start - end + rect.height * 0.45);
      const clamped = Math.min(1, Math.max(0, raw));
      setProgress((prev) => (Math.abs(prev - clamped) > 0.002 ? clamped : prev));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return { ref, progress };
}
