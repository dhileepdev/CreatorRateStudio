import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { PlatformId } from '../types/calculator';

export type SocialProviderId =
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'x'
  | 'twitch'
  | 'linkedin'
  | 'discord'
  | 'github';

export interface SocialProviderMeta {
  id: SocialProviderId;
  name: string;
  shortLabel: string;
  defaultCalculatorPlatform: PlatformId;
  configured: boolean;
  envClientIdKey: string;
  envClientSecretKey: string;
  docsUrl: string;
}

export interface ConnectedSocialAccount {
  provider: SocialProviderId;
  providerName: string;
  id: string;
  displayName: string;
  handle: string;
  avatarUrl: string | null;
  email: string | null;
  connectedAt: string;
}

export interface AuthSessionState {
  primaryProvider: SocialProviderId;
  connectedAccounts: ConnectedSocialAccount[];
}

export interface ProviderSetupNotice {
  providerId: SocialProviderId;
  providerName: string;
  envClientIdKey: string;
  envClientSecretKey: string;
  docsUrl: string;
  redirectUri: string;
}

interface AuthContextValue {
  providers: SocialProviderMeta[];
  redirectUri: string;
  session: AuthSessionState | null;
  authenticated: boolean;
  loading: boolean;
  connectingProvider: SocialProviderId | null;
  authError: string | null;
  setupNotice: ProviderSetupNotice | null;
  signInModalOpen: boolean;
  openSignInModal: (preselectProvider?: SocialProviderId) => void;
  closeSignInModal: () => void;
  clearSetupNotice: () => void;
  clearAuthError: () => void;
  connectProvider: (providerId: SocialProviderId) => Promise<void>;
  disconnectProvider: (providerId: SocialProviderId) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export const AuthProvider: React.FC<{
  children: React.ReactNode;
  onAuthenticated?: (providerId: SocialProviderId | null) => void;
  onNotify?: (message: string) => void;
}> = ({ children, onAuthenticated, onNotify }) => {
  const [providers, setProviders] = useState<SocialProviderMeta[]>([]);
  const [redirectUri, setRedirectUri] = useState<string>(
    () => `${window.location.origin}/auth/callback`
  );
  const [session, setSession] = useState<AuthSessionState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [connectingProvider, setConnectingProvider] =
    useState<SocialProviderId | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [setupNotice, setSetupNotice] = useState<ProviderSetupNotice | null>(
    null
  );
  const [signInModalOpen, setSignInModalOpen] = useState<boolean>(false);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const onAuthenticatedRef = useRef(onAuthenticated);
  const onNotifyRef = useRef(onNotify);

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
    onNotifyRef.current = onNotify;
  }, [onAuthenticated, onNotify]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refreshStatus = useCallback(async (): Promise<AuthSessionState | null> => {
    try {
      const resp = await fetch('/api/auth/status', { credentials: 'include' });
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        authenticated?: boolean;
        session?: AuthSessionState | null;
      };
      const nextSession = data.authenticated && data.session ? data.session : null;
      setSession(nextSession);
      return nextSession;
    } catch {
      return null;
    }
  }, []);

  const loadProviders = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/providers', { credentials: 'include' });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        redirectUri?: string;
        providers?: SocialProviderMeta[];
      };
      if (Array.isArray(data.providers)) {
        setProviders(data.providers);
      }
      if (typeof data.redirectUri === 'string' && data.redirectUri.startsWith('http')) {
        setRedirectUri(data.redirectUri);
      }
    } catch {
      // Keep empty list; UI falls back gracefully
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadProviders(), refreshStatus()]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadProviders, refreshStatus]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      const payload = event.data as {
        type?: string;
        provider?: SocialProviderId | null;
        error?: string;
      } | null;

      if (payload?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        setAuthError(null);
        setSetupNotice(null);
        void refreshStatus().then((nextSession) => {
          if (nextSession) {
            onAuthenticatedRef.current?.(payload.provider ?? nextSession.primaryProvider);
            setSignInModalOpen(false);
          }
        });
      } else if (payload?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        setAuthError(payload.error || 'Could not complete social sign-in.');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [refreshStatus, stopPolling]);

  const showSetupForProvider = useCallback(
    (provider: SocialProviderMeta, serverRedirectUri?: string) => {
      setSetupNotice({
        providerId: provider.id,
        providerName: provider.name,
        envClientIdKey: provider.envClientIdKey,
        envClientSecretKey: provider.envClientSecretKey,
        docsUrl: provider.docsUrl,
        redirectUri: serverRedirectUri || `${window.location.origin}/auth/callback`,
      });
      setSignInModalOpen(true);
    },
    []
  );

  const openSignInModal = useCallback(
    (preselectProvider?: SocialProviderId) => {
      setAuthError(null);
      if (preselectProvider) {
        const meta = providers.find((p) => p.id === preselectProvider);
        if (meta && !meta.configured) {
          showSetupForProvider(meta);
          return;
        }
      }
      setSetupNotice(null);
      setSignInModalOpen(true);
    },
    [providers, showSetupForProvider]
  );

  const closeSignInModal = useCallback(() => {
    setSignInModalOpen(false);
    setAuthError(null);
  }, []);

  const connectProvider = useCallback(
    async (providerId: SocialProviderId) => {
      setAuthError(null);
      const localMeta = providers.find((p) => p.id === providerId);
      if (localMeta && !localMeta.configured) {
        showSetupForProvider(localMeta);
        return;
      }

      setConnectingProvider(providerId);
      setSetupNotice(null);

      try {
        const resp = await fetch(
          `/api/auth/url?provider=${encodeURIComponent(providerId)}`,
          { credentials: 'include' }
        );
        const data = (await resp.json()) as {
          url?: string;
          error?: string;
          needsSetup?: boolean;
          envClientIdKey?: string;
          envClientSecretKey?: string;
          docsUrl?: string;
          redirectUri?: string;
        };

        if (!resp.ok || !data.url) {
          setConnectingProvider(null);
          if (data.needsSetup && data.envClientIdKey && data.envClientSecretKey) {
            setSetupNotice({
              providerId,
              providerName: localMeta?.name ?? providerId,
              envClientIdKey: data.envClientIdKey,
              envClientSecretKey: data.envClientSecretKey,
              docsUrl: data.docsUrl ?? localMeta?.docsUrl ?? 'https://developer.mozilla.org',
              redirectUri: data.redirectUri ?? `${window.location.origin}/auth/callback`,
            });
            setSignInModalOpen(true);
            return;
          }
          setAuthError(data.error || 'Could not start social sign-in.');
          return;
        }

        const popup = window.open(
          data.url,
          'creator_social_oauth',
          'width=600,height=720,resizable=yes,scrollbars=yes'
        );

        if (!popup) {
          setConnectingProvider(null);
          setAuthError('Popups are blocked in your browser. Please allow popups and try again.');
          setSignInModalOpen(true);
          return;
        }

        popupRef.current = popup;
        stopPolling();
        pollTimerRef.current = window.setInterval(() => {
          if (!popup.closed) return;
          stopPolling();
          popupRef.current = null;
          setConnectingProvider(null);
          // Re-check session status in case a provider's COOP policy severed window.opener.
          void refreshStatus().then((nextSession) => {
            if (
              nextSession?.connectedAccounts.some((a) => a.provider === providerId)
            ) {
              onAuthenticatedRef.current?.(providerId);
              setSignInModalOpen(false);
            }
          });
        }, 500);
      } catch {
        setConnectingProvider(null);
        setAuthError('Unable to reach the sign-in service. Please try again.');
        setSignInModalOpen(true);
      }
    },
    [providers, refreshStatus, showSetupForProvider, stopPolling]
  );

  const disconnectProvider = useCallback(async (providerId: SocialProviderId) => {
    setAuthError(null);
    try {
      const resp = await fetch('/api/auth/disconnect', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: providerId }),
      });
      if (!resp.ok) {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        setAuthError(errData.error || 'Could not disconnect platform.');
        return;
      }
      const data = (await resp.json()) as {
        authenticated?: boolean;
        session?: AuthSessionState | null;
      };
      setSession(data.authenticated && data.session ? data.session : null);
      onNotifyRef.current?.('Disconnected social account.');
    } catch {
      setAuthError('Unable to disconnect account right now.');
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      const resp = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!resp.ok) {
        setAuthError('Could not sign out right now.');
        return;
      }
      setSession(null);
      setSignInModalOpen(false);
      onNotifyRef.current?.('Signed out.');
    } catch {
      setAuthError('Unable to sign out right now.');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        providers,
        redirectUri,
        session,
        authenticated: Boolean(session && session.connectedAccounts.length > 0),
        loading,
        connectingProvider,
        authError,
        setupNotice,
        signInModalOpen,
        openSignInModal,
        closeSignInModal,
        clearSetupNotice: () => setSetupNotice(null),
        clearAuthError: () => setAuthError(null),
        connectProvider,
        disconnectProvider,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
