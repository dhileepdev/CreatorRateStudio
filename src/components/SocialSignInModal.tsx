import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  Unlink,
  X,
} from 'lucide-react';
import { SocialProviderId, useAuth } from '../context/AuthContext';
import { SocialPlatformGlyph } from './SocialPlatformGlyph';

interface SocialSignInModalProps {
  onContinueAsGuest: () => void;
  onNotify?: (message: string) => void;
}

const FALLBACK_PLATFORMS: Array<{
  id: SocialProviderId;
  name: string;
  shortLabel: string;
  configured: boolean;
}> = [
  { id: 'youtube', name: 'Google / YouTube', shortLabel: 'YouTube', configured: false },
  { id: 'tiktok', name: 'TikTok', shortLabel: 'TikTok', configured: false },
  { id: 'instagram', name: 'Instagram / Meta', shortLabel: 'Instagram', configured: false },
  { id: 'x', name: 'X (Twitter)', shortLabel: 'X', configured: false },
  { id: 'twitch', name: 'Twitch', shortLabel: 'Twitch', configured: false },
  { id: 'linkedin', name: 'LinkedIn', shortLabel: 'LinkedIn', configured: false },
  { id: 'discord', name: 'Discord', shortLabel: 'Discord', configured: false },
  { id: 'github', name: 'GitHub', shortLabel: 'GitHub', configured: false },
];

function isSafeHttpsUrl(raw: string): boolean {
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export const SocialSignInModal: React.FC<SocialSignInModalProps> = ({
  onContinueAsGuest,
  onNotify,
}) => {
  const {
    providers,
    session,
    authenticated,
    connectingProvider,
    authError,
    setupNotice,
    signInModalOpen,
    closeSignInModal,
    clearSetupNotice,
    connectProvider,
    disconnectProvider,
    signOut,
  } = useAuth();
  const [copiedUri, setCopiedUri] = useState(false);

  useEffect(() => {
    if (!signInModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSignInModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [signInModalOpen, closeSignInModal]);

  if (!signInModalOpen) return null;

  const list = providers.length > 0 ? providers : FALLBACK_PLATFORMS;
  const connectedIds = new Set(
    session?.connectedAccounts.map((a) => a.provider) ?? []
  );

  const handleCopyCallback = async (uri: string) => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedUri(true);
      onNotify?.('Copied OAuth callback URL to clipboard.');
      window.setTimeout(() => setCopiedUri(false), 2000);
    } catch {
      onNotify?.('Select and copy the callback URL shown in the panel.');
    }
  };

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSignInModal();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="social-signin-modal-title"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="social-signin-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {authenticated
                ? 'Manage Connected Social Platforms'
                : 'Sign In With Your Social Platform'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Connect one or more creator accounts via secure popup OAuth. Access tokens stay strictly on the server.
            </p>
          </div>
          <button
            type="button"
            onClick={closeSignInModal}
            aria-label="Close sign-in dialog"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {/* Setup Notice when selected provider lacks credentials */}
          {setupNotice && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {setupNotice.providerName} credentials required
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    To enable live {setupNotice.providerName} sign-in, register this callback URL in the developer console and add the two keys below in{' '}
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">
                      Settings &gt; Secrets
                    </strong>
                    .
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearSetupNotice}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Back
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Callback URL
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-2.5 py-1.5 font-mono text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 truncate">
                    {setupNotice.redirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyCallback(setupNotice.redirectUri)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedUri ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                <span>{setupNotice.envClientIdKey}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{setupNotice.envClientSecretKey}</span>
              </div>

              {isSafeHttpsUrl(setupNotice.docsUrl) && (
                <div>
                  <a
                    href={setupNotice.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-medium hover:underline"
                  >
                    Open {setupNotice.providerName} developer console
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Connected Accounts */}
          {session && session.connectedAccounts.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Connected Accounts ({session.connectedAccounts.length})
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {session.connectedAccounts.map((account) => (
                  <div
                    key={account.provider}
                    className="px-4 py-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {account.avatarUrl && isSafeHttpsUrl(account.avatarUrl) ? (
                        <img
                          src={account.avatarUrl}
                          alt={account.displayName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <SocialPlatformGlyph provider={account.provider} className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {account.displayName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {account.providerName} · {account.handle}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void disconnectProvider(account.provider)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
                      Disconnect
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Multi-Platform Sign-In Grid */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {authenticated ? 'Link Another Social Platform' : 'Choose a Creator Platform'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {list.map((provider) => {
                const isConnected = connectedIds.has(provider.id);
                const isConnecting = connectingProvider === provider.id;

                return (
                  <button
                    key={provider.id}
                    type="button"
                    disabled={isConnecting}
                    onClick={() => void connectProvider(provider.id)}
                    className={`min-h-[48px] px-4 py-2.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:opacity-60 ${
                      isConnected
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {isConnecting ? (
                        <Loader2 className="w-4 h-4 text-blue-700 dark:text-blue-400 motion-safe:animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <SocialPlatformGlyph provider={provider.id} className="w-4 h-4 shrink-0" />
                      )}
                      <span className="text-sm font-medium truncate">
                        {provider.name}
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                        isConnected
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : provider.configured
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isConnected
                        ? 'Connected'
                        : isConnecting
                          ? 'Waiting...'
                          : provider.configured
                            ? 'Ready'
                            : 'Setup'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3">
          {authenticated ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                closeSignInModal();
                onContinueAsGuest();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Continue to Workbench as Guest
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={closeSignInModal}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
