import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { CreatorLandingPage } from './components/CreatorLandingPage';
import { Header } from './components/Header';
import { RateCalculatorWorkbench } from './components/RateCalculatorWorkbench';
import { SocialSignInModal } from './components/SocialSignInModal';
import { AuthProvider, SocialProviderId } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppView, PlatformId } from './types/calculator';

function mapSocialProviderToCalculator(providerId: SocialProviderId | null): PlatformId {
  switch (providerId) {
    case 'youtube':
      return 'youtube_longform';
    case 'tiktok':
      return 'tiktok';
    case 'instagram':
      return 'instagram_reels';
    default:
      return 'cross_post_bundle';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>('youtube_longform');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleNavigateLandingSection = useCallback(
    (sectionId: string) => {
      if (activeView !== 'landing') {
        setActiveView('landing');
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [activeView]
  );

  const handleAuthenticated = useCallback(
    (providerId: SocialProviderId | null) => {
      setSelectedPlatform(mapSocialProviderToCalculator(providerId));
      setActiveView('workbench');
      showToast('Social platform connected. Opening your rate calculator.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showToast]
  );

  return (
    <ThemeProvider>
      <AuthProvider onAuthenticated={handleAuthenticated} onNotify={showToast}>
        <div className="min-h-screen flex flex-col bg-[#f5f7fb] dark:bg-[#060a12] text-slate-900 dark:text-slate-100 transition-colors">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-slate-900 focus:text-white dark:focus:bg-slate-100 dark:focus:text-slate-950 focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            Skip to main content
          </a>

          <Header
            activeView={activeView}
            onGoLanding={() => {
              setActiveView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoWorkbench={() => {
              setActiveView('workbench');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateLandingSection={handleNavigateLandingSection}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 max-w-[1400px] w-full mx-auto px-5 sm:px-8 py-8 sm:py-12 focus:outline-none"
          >
            {activeView === 'landing' ? (
              <CreatorLandingPage
                onOpenWorkbench={(platform) => {
                  if (platform) setSelectedPlatform(platform);
                  setActiveView('workbench');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : (
              <RateCalculatorWorkbench
                key={selectedPlatform}
                initialPlatform={selectedPlatform}
                onNotify={showToast}
              />
            )}
          </main>

          <footer className="border-t border-slate-200 dark:border-slate-800 mt-10 transition-colors">
            <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-display font-semibold text-slate-700 dark:text-slate-200">
                Creator Rate Studio
              </span>
              <span>OAuth tokens stay strictly server-side in HTTP-only sessions.</span>
            </div>
          </footer>

          <SocialSignInModal
            onContinueAsGuest={() => {
              setActiveView('workbench');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNotify={showToast}
          />

          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-5 right-5 z-50 max-w-md bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 dark:border-slate-600 flex items-center gap-3 text-xs sm:text-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="flex-1">{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
