import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AppView } from '../types/calculator';
import { SocialPlatformGlyph } from './SocialPlatformGlyph';

interface HeaderProps {
  activeView: AppView;
  onGoLanding: () => void;
  onGoWorkbench: () => void;
  onNavigateLandingSection: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onGoLanding,
  onGoWorkbench,
  onNavigateLandingSection,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const { authenticated, session, openSignInModal } = useAuth();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const primaryAccount = session?.connectedAccounts[0] ?? null;

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const top = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, top / max)));
      setIsScrolled(top > 12);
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
  }, [activeView]);

  return (
    <header
      className={`sticky top-0 z-30 transition-[background-color,border-color,box-shadow] duration-200 ${
        isScrolled
          ? 'bg-[#f3f4f6]/82 dark:bg-[#090e1a]/82 backdrop-blur-xl border-b border-slate-200/85 dark:border-white/[0.08] shadow-[0_8px_32px_-20px_rgba(17,24,39,0.22)] dark:shadow-[0_12px_36px_-18px_rgba(0,0,0,0.8)]'
          : 'bg-[#f3f4f6]/68 dark:bg-[#090e1a]/68 backdrop-blur-md border-b border-slate-200/55 dark:border-white/[0.05]'
      }`}
    >
      {/* GPU-composited scroll progress hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-[#4f46e5] dark:bg-[#818cf8] pointer-events-none"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={onGoLanding}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer min-h-[44px] inline-flex items-center"
        >
          Creator Rate Studio
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {[
            { id: 'architecture', label: 'How it works' },
            { id: 'showcase', label: 'Platforms' },
            { id: 'benchmarks', label: 'Benchmarks' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateLandingSection(item.id)}
              className="group relative whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-2.5 h-[2px] rounded-full bg-indigo-500/70 dark:bg-indigo-400/80 scale-x-0 origin-left transition-transform duration-200 group-hover:scale-x-100"
              />
            </button>
          ))}
          <button
            type="button"
            onClick={onGoWorkbench}
            className={`group relative whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center transition-colors cursor-pointer ${
              activeView === 'workbench'
                ? 'text-slate-950 dark:text-white font-semibold'
                : 'hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Calculator
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 bottom-2.5 h-[2px] rounded-full origin-left transition-transform duration-200 ${
                activeView === 'workbench'
                  ? 'bg-[#4f46e5] dark:bg-[#818cf8] scale-x-100'
                  : 'bg-indigo-500/70 dark:bg-indigo-400/80 scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </button>
        </nav>

        {/* Zone 3: Theme switch (44x44px touch target) + Sign In */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] active:scale-[0.95] transition-all shrink-0 cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {authenticated && primaryAccount ? (
            <button
              type="button"
              onClick={() => openSignInModal()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 bg-white/85 dark:bg-slate-900/80 border border-slate-300/85 dark:border-white/15 rounded-xl hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SocialPlatformGlyph provider={primaryAccount.provider} className="w-4 h-4" />
              <span className="max-w-[140px] truncate">{primaryAccount.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openSignInModal()}
              className="min-h-[44px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#4f46e5] dark:bg-[#6366f1] rounded-xl hover:bg-[#4338ca] dark:hover:bg-[#4f46e5] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_22px_-10px_rgba(79,70,229,0.65)]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Compact single-row mobile nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-200/70 dark:border-white/[0.06] px-5 h-11 flex items-center gap-5 overflow-x-auto text-xs font-medium text-slate-600 dark:text-slate-300"
      >
        {[
          { id: 'architecture', label: 'How it works' },
          { id: 'showcase', label: 'Platforms' },
          { id: 'benchmarks', label: 'Benchmarks' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigateLandingSection(item.id)}
            className="whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center hover:text-slate-950 dark:hover:text-white"
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onGoWorkbench}
          className={`whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center ${
            activeView === 'workbench'
              ? 'text-indigo-700 dark:text-indigo-400 font-semibold'
              : 'hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          Calculator
        </button>
      </nav>
    </header>
  );
};
