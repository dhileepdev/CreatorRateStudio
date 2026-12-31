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
          ? 'bg-[#f5f7fb]/80 dark:bg-[#060a12]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.08] shadow-[0_6px_28px_-18px_rgba(15,23,42,0.22)] dark:shadow-[0_10px_32px_-16px_rgba(0,0,0,0.75)]'
          : 'bg-[#f5f7fb]/65 dark:bg-[#060a12]/65 backdrop-blur-md border-b border-slate-200/50 dark:border-white/[0.05]'
      }`}
    >
      {/* Slim GPU-composited scroll progress hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-blue-600/85 dark:bg-blue-400/90 pointer-events-none"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={onGoLanding}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          Creator Rate Studio
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
        >
          {[
            { id: 'platforms', label: 'Platforms' },
            { id: 'showcase', label: 'Overview' },
            { id: 'benchmarks', label: 'Benchmarks' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateLandingSection(item.id)}
              className="group relative whitespace-nowrap shrink-0 py-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-slate-400/70 dark:bg-slate-500 scale-x-0 origin-left transition-transform duration-200 group-hover:scale-x-100"
              />
            </button>
          ))}
          <button
            type="button"
            onClick={onGoWorkbench}
            className={`group relative whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeView === 'workbench'
                ? 'text-slate-900 dark:text-slate-100 font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Calculator
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full origin-left transition-transform duration-200 ${
                activeView === 'workbench'
                  ? 'bg-blue-700 dark:bg-blue-400 scale-x-100'
                  : 'bg-slate-400/70 dark:bg-slate-500 scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </button>
        </nav>

        {/* Zone 3: Theme switch + primary Sign In action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            className="inline-flex items-center justify-center w-9 h-9 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] active:scale-[0.94] transition-all shrink-0 cursor-pointer"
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
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 bg-white/80 dark:bg-slate-900/75 border border-slate-300/80 dark:border-white/15 rounded-lg hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SocialPlatformGlyph provider={primaryAccount.provider} className="w-4 h-4" />
              <span className="max-w-[140px] truncate">{primaryAccount.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openSignInModal()}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-white active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Compact single-row mobile nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-200/60 dark:border-white/[0.06] px-5 h-10 flex items-center gap-5 overflow-x-auto text-xs font-medium text-slate-600 dark:text-slate-400"
      >
        {[
          { id: 'platforms', label: 'Platforms' },
          { id: 'showcase', label: 'Overview' },
          { id: 'benchmarks', label: 'Benchmarks' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigateLandingSection(item.id)}
            className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 dark:hover:text-slate-100"
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onGoWorkbench}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeView === 'workbench'
              ? 'text-slate-900 dark:text-slate-100 font-semibold'
              : 'hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Calculator
        </button>
      </nav>
    </header>
  );
};
