import crypto from 'node:crypto';
import type { Request, Response } from 'express';

export type SocialProviderId =
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'x'
  | 'twitch'
  | 'linkedin'
  | 'discord'
  | 'github';

export interface SocialProviderConfig {
  id: SocialProviderId;
  name: string;
  shortLabel: string;
  defaultCalculatorPlatform:
    | 'instagram_reels'
    | 'tiktok'
    | 'youtube_longform'
    | 'youtube_shorts'
    | 'instagram_story'
    | 'cross_post_bundle';
  envClientIdKey: string;
  envClientSecretKey: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  usesPkce: boolean;
  clientIdParam?: 'client_id' | 'client_key';
  tokenAuthMethod: 'body' | 'basic';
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

interface PendingStateEntry {
  provider: SocialProviderId;
  nonceHash: string;
  codeVerifier: string | null;
  existingSessionId: string | null;
  expiresAt: number;
}

interface SessionEntry {
  primaryProvider: SocialProviderId;
  tokens: Partial<Record<SocialProviderId, string>>;
  connectedAccounts: ConnectedSocialAccount[];
  expiresAt: number;
}

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;
const PROVIDER_FETCH_TIMEOUT_MS = 7000;

const globalStore = globalThis as typeof globalThis & {
  __creatorSocialPendingStates?: Map<string, PendingStateEntry>;
  __creatorSocialSessions?: Map<string, SessionEntry>;
};

const pendingStates = (globalStore.__creatorSocialPendingStates ??= new Map());
const sessions = (globalStore.__creatorSocialSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export const BASE_SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

export const BASE_STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

export const SOCIAL_PROVIDERS: SocialProviderConfig[] = [
  {
    id: 'youtube',
    name: 'Google / YouTube',
    shortLabel: 'YouTube',
    defaultCalculatorPlatform: 'youtube_longform',
    envClientIdKey: 'GOOGLE_CLIENT_ID',
    envClientSecretKey: 'GOOGLE_CLIENT_SECRET',
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile https://www.googleapis.com/auth/youtube.readonly',
    usesPkce: true,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://console.cloud.google.com/apis/credentials',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    shortLabel: 'TikTok',
    defaultCalculatorPlatform: 'tiktok',
    envClientIdKey: 'TIKTOK_CLIENT_KEY',
    envClientSecretKey: 'TIKTOK_CLIENT_SECRET',
    authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    scope: 'user.info.basic',
    usesPkce: true,
    clientIdParam: 'client_key',
    tokenAuthMethod: 'body',
    docsUrl: 'https://developers.tiktok.com/apps/',
  },
  {
    id: 'instagram',
    name: 'Instagram / Meta',
    shortLabel: 'Instagram',
    defaultCalculatorPlatform: 'instagram_reels',
    envClientIdKey: 'META_CLIENT_ID',
    envClientSecretKey: 'META_CLIENT_SECRET',
    authorizeUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v21.0/oauth/access_token',
    scope: 'public_profile email',
    usesPkce: false,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://developers.facebook.com/apps/',
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    shortLabel: 'X',
    defaultCalculatorPlatform: 'cross_post_bundle',
    envClientIdKey: 'X_CLIENT_ID',
    envClientSecretKey: 'X_CLIENT_SECRET',
    authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    scope: 'tweet.read users.read',
    usesPkce: true,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'basic',
    docsUrl: 'https://developer.x.com/en/portal/dashboard',
  },
  {
    id: 'twitch',
    name: 'Twitch',
    shortLabel: 'Twitch',
    defaultCalculatorPlatform: 'cross_post_bundle',
    envClientIdKey: 'TWITCH_CLIENT_ID',
    envClientSecretKey: 'TWITCH_CLIENT_SECRET',
    authorizeUrl: 'https://id.twitch.tv/oauth2/authorize',
    tokenUrl: 'https://id.twitch.tv/oauth2/token',
    scope: 'user:read:email',
    usesPkce: false,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://dev.twitch.tv/console/apps',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    shortLabel: 'LinkedIn',
    defaultCalculatorPlatform: 'cross_post_bundle',
    envClientIdKey: 'LINKEDIN_CLIENT_ID',
    envClientSecretKey: 'LINKEDIN_CLIENT_SECRET',
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    scope: 'openid profile email',
    usesPkce: false,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://www.linkedin.com/developers/apps',
  },
  {
    id: 'discord',
    name: 'Discord',
    shortLabel: 'Discord',
    defaultCalculatorPlatform: 'cross_post_bundle',
    envClientIdKey: 'DISCORD_CLIENT_ID',
    envClientSecretKey: 'DISCORD_CLIENT_SECRET',
    authorizeUrl: 'https://discord.com/api/oauth2/authorize',
    tokenUrl: 'https://discord.com/api/oauth2/token',
    scope: 'identify email',
    usesPkce: false,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://discord.com/developers/applications',
  },
  {
    id: 'github',
    name: 'GitHub',
    shortLabel: 'GitHub',
    defaultCalculatorPlatform: 'cross_post_bundle',
    envClientIdKey: 'GITHUB_CLIENT_ID',
    envClientSecretKey: 'GITHUB_CLIENT_SECRET',
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    usesPkce: false,
    clientIdParam: 'client_id',
    tokenAuthMethod: 'body',
    docsUrl: 'https://github.com/settings/developers',
  },
];

const PROVIDER_MAP = new Map<SocialProviderId, SocialProviderConfig>(
  SOCIAL_PROVIDERS.map((p) => [p.id, p])
);

export function getSocialProvider(id: unknown): SocialProviderConfig | null {
  if (typeof id !== 'string') return null;
  return PROVIDER_MAP.get(id as SocialProviderId) ?? null;
}

function getEnvValue(key: string): string {
  const val = process.env[key];
  return typeof val === 'string' ? val.trim() : '';
}

export function isProviderConfigured(provider: SocialProviderConfig): boolean {
  const clientId = getEnvValue(provider.envClientIdKey);
  const clientSecret = getEnvValue(provider.envClientSecretKey);
  return Boolean(
    clientId &&
      clientSecret &&
      !clientId.startsWith('MY_') &&
      !clientSecret.startsWith('MY_')
  );
}

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (cleaned === 'MY_APP_URL' || !cleaned.startsWith('http')) {
    return 'http://localhost:3000';
  }
  return cleaned;
}

export function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    return new URL(originHeader).origin === getExpectedOrigin();
  } catch {
    return false;
  }
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function safeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function cleanText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/\0/g, '').trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

function createOAuthState(
  provider: SocialProviderId,
  usesPkce: boolean,
  existingSessionId: string | null
): { state: string; nonce: string; codeChallenge: string | null } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  let codeVerifier: string | null = null;
  let codeChallenge: string | null = null;

  if (usesPkce) {
    codeVerifier = base64UrlEncode(crypto.randomBytes(32));
    codeChallenge = base64UrlEncode(
      crypto.createHash('sha256').update(codeVerifier, 'ascii').digest()
    );
  }

  pendingStates.set(state, {
    provider,
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    existingSessionId,
    expiresAt: now + STATE_TTL_MS,
  });

  return { state, nonce, codeChallenge };
}

function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): PendingStateEntry | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }
  return entry;
}

function pruneExpiredSessions(now: number): void {
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

function getSession(sessionId: string | undefined): SessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

function upsertSessionAccount(
  existingSessionId: string | null,
  account: ConnectedSocialAccount,
  accessToken: string
): string {
  const now = Date.now();
  pruneExpiredSessions(now);

  const existing = existingSessionId ? getSession(existingSessionId) : null;
  if (existing && existingSessionId) {
    existing.tokens[account.provider] = accessToken;
    existing.connectedAccounts = [
      ...existing.connectedAccounts.filter((a) => a.provider !== account.provider),
      account,
    ];
    existing.expiresAt = now + SESSION_TTL_MS;
    return existingSessionId;
  }

  const newSessionId = crypto.randomBytes(32).toString('hex');
  sessions.set(newSessionId, {
    primaryProvider: account.provider,
    tokens: { [account.provider]: accessToken },
    connectedAccounts: [account],
    expiresAt: now + SESSION_TTL_MS,
  });
  return newSessionId;
}

function renderOAuthCallbackHtml(
  success: boolean,
  providerId?: SocialProviderId,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: providerId ?? null }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: providerId ?? null,
        error: cleanText(errorMessage, 240, 'Authentication failed.'),
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const heading = success
    ? 'Social account connected'
    : 'Connection could not be completed';
  const statusText = success
    ? 'Authentication successful. You can close this window if it does not close automatically.'
    : 'You can close this window and try again from Creator Rate Studio.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Creator Rate Studio — Sign-In</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 32px; background: #f8fafc; color: #0f172a; }
      h1 { font-size: 18px; margin: 0 0 8px; }
      p { font-size: 14px; color: #475569; margin: 0; line-height: 1.5; }
    </style>
  </head>
  <body>
    <h1>${heading}</h1>
    <p>${statusText}</p>
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
  </body>
</html>`;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { ...init, signal: controller.signal });
    const text = await resp.text();
    let parsed: Record<string, unknown> = {};
    try {
      const candidate = JSON.parse(text);
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = {};
    }
    return { ok: resp.ok, status: resp.status, data: parsed };
  } finally {
    clearTimeout(timer);
  }
}

async function exchangeAuthorizationCode(
  provider: SocialProviderConfig,
  code: string,
  codeVerifier: string | null
): Promise<string> {
  const clientId = getEnvValue(provider.envClientIdKey);
  const clientSecret = getEnvValue(provider.envClientSecretKey);
  const redirectUri = getRedirectUri('/auth/callback');

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });

  if (provider.clientIdParam === 'client_key') {
    body.set('client_key', clientId);
    body.set('client_secret', clientSecret);
  } else if (provider.tokenAuthMethod === 'body') {
    body.set('client_id', clientId);
    body.set('client_secret', clientSecret);
  }

  if (provider.usesPkce && codeVerifier) {
    body.set('code_verifier', codeVerifier);
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  if (provider.tokenAuthMethod === 'basic') {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`, 'utf8').toString('base64');
    headers.Authorization = `Basic ${credentials}`;
  }

  const { ok, data } = await fetchJsonWithTimeout(provider.tokenUrl, {
    method: 'POST',
    headers,
    body,
  });

  const nestedData =
    data.data && typeof data.data === 'object' && !Array.isArray(data.data)
      ? (data.data as Record<string, unknown>)
      : null;

  const accessToken =
    typeof data.access_token === 'string'
      ? data.access_token
      : typeof nestedData?.access_token === 'string'
        ? nestedData.access_token
        : null;

  if (!ok || !accessToken) {
    throw new Error(`Token exchange failed for ${provider.id}`);
  }
  return accessToken;
}

async function fetchConnectedProfile(
  provider: SocialProviderConfig,
  accessToken: string
): Promise<ConnectedSocialAccount> {
  const nowIso = new Date().toISOString();
  const baseAuth = { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' };

  try {
    if (provider.id === 'youtube') {
      const { ok, data } = await fetchJsonWithTimeout(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        { headers: baseAuth }
      );
      if (!ok) throw new Error('Google profile fetch failed');
      const email = cleanText(data.email, 160) || null;
      const name = cleanText(data.name, 120, 'YouTube Creator');
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(data.sub, 120, 'unknown'),
        displayName: name,
        handle: email || name,
        avatarUrl: safeHttpsUrl(data.picture),
        email,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'tiktok') {
      const { ok, data } = await fetchJsonWithTimeout(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url',
        { headers: baseAuth }
      );
      const user =
        ((data.data as Record<string, unknown> | undefined)?.user as Record<string, unknown> | undefined) ??
        {};
      if (!ok) throw new Error('TikTok profile fetch failed');
      const name = cleanText(user.display_name, 120, 'TikTok Creator');
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(user.open_id, 120, 'unknown'),
        displayName: name,
        handle: name,
        avatarUrl: safeHttpsUrl(user.avatar_url),
        email: null,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'instagram') {
      const { ok, data } = await fetchJsonWithTimeout(
        'https://graph.facebook.com/v21.0/me?fields=id,name,email,picture.type(large)',
        { headers: baseAuth }
      );
      if (!ok) throw new Error('Meta profile fetch failed');
      const pictureData =
        ((data.picture as Record<string, unknown> | undefined)?.data as Record<string, unknown> | undefined) ??
        {};
      const name = cleanText(data.name, 120, 'Instagram Creator');
      const email = cleanText(data.email, 160) || null;
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(data.id, 120, 'unknown'),
        displayName: name,
        handle: email || name,
        avatarUrl: safeHttpsUrl(pictureData.url),
        email,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'x') {
      const { ok, data } = await fetchJsonWithTimeout(
        'https://api.twitter.com/2/users/me?user.fields=profile_image_url,username,name',
        { headers: baseAuth }
      );
      const user = (data.data as Record<string, unknown> | undefined) ?? {};
      if (!ok) throw new Error('X profile fetch failed');
      const username = cleanText(user.username, 80);
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(user.id, 120, 'unknown'),
        displayName: cleanText(user.name, 120, username || 'X Creator'),
        handle: username ? `@${username}` : 'X Creator',
        avatarUrl: safeHttpsUrl(user.profile_image_url),
        email: null,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'twitch') {
      const { ok, data } = await fetchJsonWithTimeout('https://api.twitch.tv/helix/users', {
        headers: {
          ...baseAuth,
          'Client-Id': getEnvValue(provider.envClientIdKey),
        },
      });
      const list = Array.isArray(data.data) ? (data.data as Array<Record<string, unknown>>) : [];
      const user = list[0] ?? {};
      if (!ok) throw new Error('Twitch profile fetch failed');
      const login = cleanText(user.login, 80);
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(user.id, 120, 'unknown'),
        displayName: cleanText(user.display_name, 120, login || 'Twitch Creator'),
        handle: login ? `@${login}` : 'Twitch Creator',
        avatarUrl: safeHttpsUrl(user.profile_image_url),
        email: cleanText(user.email, 160) || null,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'linkedin') {
      const { ok, data } = await fetchJsonWithTimeout('https://api.linkedin.com/v2/userinfo', {
        headers: baseAuth,
      });
      if (!ok) throw new Error('LinkedIn profile fetch failed');
      const email = cleanText(data.email, 160) || null;
      const name = cleanText(data.name, 120, 'LinkedIn Creator');
      return {
        provider: provider.id,
        providerName: provider.name,
        id: cleanText(data.sub, 120, 'unknown'),
        displayName: name,
        handle: email || name,
        avatarUrl: safeHttpsUrl(data.picture),
        email,
        connectedAt: nowIso,
      };
    }

    if (provider.id === 'discord') {
      const { ok, data } = await fetchJsonWithTimeout('https://discord.com/api/users/@me', {
        headers: baseAuth,
      });
      if (!ok) throw new Error('Discord profile fetch failed');
      const userId = cleanText(data.id, 64);
      const avatarHash = cleanText(data.avatar, 120);
      const username = cleanText(data.username, 80);
      const avatarUrl =
        userId && avatarHash
          ? safeHttpsUrl(`https://cdn.discordapp.com/avatars/${encodeURIComponent(userId)}/${encodeURIComponent(avatarHash)}.png`)
          : null;
      return {
        provider: provider.id,
        providerName: provider.name,
        id: userId || 'unknown',
        displayName: cleanText(data.global_name, 120, username || 'Discord Creator'),
        handle: username ? `@${username}` : 'Discord Creator',
        avatarUrl,
        email: cleanText(data.email, 160) || null,
        connectedAt: nowIso,
      };
    }

    const { ok, data } = await fetchJsonWithTimeout('https://api.github.com/user', {
      headers: {
        ...baseAuth,
        'User-Agent': 'creator-rate-studio',
      },
    });
    if (!ok) throw new Error('GitHub profile fetch failed');
    const login = cleanText(data.login, 80);
    return {
      provider: provider.id,
      providerName: provider.name,
      id: cleanText(String(data.id ?? ''), 64, 'unknown'),
      displayName: cleanText(data.name, 120, login || 'GitHub Creator'),
      handle: login ? `@${login}` : 'GitHub Creator',
      avatarUrl: safeHttpsUrl(data.avatar_url),
      email: cleanText(data.email, 160) || null,
      connectedAt: nowIso,
    };
  } catch (err) {
    console.error(`Profile lookup failed for ${provider.id}:`, err);
    return {
      provider: provider.id,
      providerName: provider.name,
      id: 'connected',
      displayName: `${provider.shortLabel} Creator`,
      handle: provider.name,
      avatarUrl: null,
      email: null,
      connectedAt: nowIso,
    };
  }
}

export function handleGetAuthProviders(_req: Request, res: Response): void {
  res.json({
    redirectUri: getRedirectUri('/auth/callback'),
    providers: SOCIAL_PROVIDERS.map((p) => ({
      id: p.id,
      name: p.name,
      shortLabel: p.shortLabel,
      defaultCalculatorPlatform: p.defaultCalculatorPlatform,
      configured: isProviderConfigured(p),
      envClientIdKey: p.envClientIdKey,
      envClientSecretKey: p.envClientSecretKey,
      docsUrl: p.docsUrl,
    })),
  });
}

export function handleGetAuthUrl(req: Request, res: Response): void {
  const provider = getSocialProvider(req.query['provider']);
  if (!provider) {
    res.status(400).json({ error: 'Unsupported social platform selected.' });
    return;
  }

  if (!isProviderConfigured(provider)) {
    res.status(409).json({
      error: `${provider.name} sign-in is not configured yet. Add ${provider.envClientIdKey} and ${provider.envClientSecretKey} in Settings > Secrets.`,
      needsSetup: true,
      provider: provider.id,
      envClientIdKey: provider.envClientIdKey,
      envClientSecretKey: provider.envClientSecretKey,
      docsUrl: provider.docsUrl,
      redirectUri: getRedirectUri('/auth/callback'),
    });
    return;
  }

  const existingSessionId =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string' &&
    getSession(req.cookies[SESSION_COOKIE_NAME])
      ? (req.cookies[SESSION_COOKIE_NAME] as string)
      : null;

  const { state, nonce, codeChallenge } = createOAuthState(
    provider.id,
    provider.usesPkce,
    existingSessionId
  );

  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...BASE_STATE_COOKIE_OPTIONS,
    maxAge: STATE_TTL_MS,
  });

  const clientIdKey = provider.clientIdParam ?? 'client_id';
  const params = new URLSearchParams({
    [clientIdKey]: getEnvValue(provider.envClientIdKey),
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: provider.scope,
    state,
  });

  if (provider.usesPkce && codeChallenge) {
    params.set('code_challenge', codeChallenge);
    params.set('code_challenge_method', 'S256');
  }

  if (provider.id === 'youtube') {
    params.set('access_type', 'offline');
    params.set('prompt', 'select_account');
  }

  res.json({
    provider: provider.id,
    url: `${provider.authorizeUrl}?${params.toString()}`,
  });
}

export async function handleOAuthCallback(req: Request, res: Response): Promise<void> {
  const oauthError =
    typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const cookieNonce =
    typeof req.cookies?.[STATE_COOKIE_NAME] === 'string'
      ? (req.cookies[STATE_COOKIE_NAME] as string)
      : undefined;

  res.clearCookie(STATE_COOKIE_NAME, BASE_STATE_COOKIE_OPTIONS);

  const pending = consumeOAuthState(state, cookieNonce);
  if (oauthError || !code || !pending) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          pending?.provider,
          oauthError || 'Sign-in session expired or did not match. Please try again.'
        )
      );
    return;
  }

  const provider = getSocialProvider(pending.provider);
  if (!provider || !isProviderConfigured(provider)) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          pending.provider,
          'This social platform is not currently configured.'
        )
      );
    return;
  }

  try {
    const accessToken = await exchangeAuthorizationCode(
      provider,
      code,
      pending.codeVerifier
    );
    const account = await fetchConnectedProfile(provider, accessToken);
    const sessionId = upsertSessionAccount(
      pending.existingSessionId,
      account,
      accessToken
    );

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_SESSION_COOKIE_OPTIONS,
      maxAge: SESSION_TTL_MS,
    });
    res.type('html').send(renderOAuthCallbackHtml(true, provider.id));
  } catch (err) {
    console.error('OAuth callback error:', err);
    res
      .status(500)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          provider.id,
          'Could not complete sign-in with the provider. Please try again.'
        )
      );
  }
}

export function handleGetAuthStatus(req: Request, res: Response): void {
  const sid =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? (req.cookies[SESSION_COOKIE_NAME] as string)
      : undefined;
  const session = getSession(sid);
  if (!session) {
    res.json({ authenticated: false, session: null });
    return;
  }
  res.json({
    authenticated: true,
    session: {
      primaryProvider: session.primaryProvider,
      connectedAccounts: session.connectedAccounts,
    },
  });
}

export function handleDisconnectProvider(req: Request, res: Response): void {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin.' });
    return;
  }
  const sid =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? (req.cookies[SESSION_COOKIE_NAME] as string)
      : undefined;
  const session = getSession(sid);
  if (!session || !sid) {
    res.status(401).json({ error: 'No active session.' });
    return;
  }
  const provider = getSocialProvider((req.body as { provider?: unknown } | undefined)?.provider);
  if (!provider) {
    res.status(400).json({ error: 'Invalid social platform.' });
    return;
  }

  delete session.tokens[provider.id];
  session.connectedAccounts = session.connectedAccounts.filter(
    (a) => a.provider !== provider.id
  );

  if (session.connectedAccounts.length === 0) {
    sessions.delete(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_SESSION_COOKIE_OPTIONS);
    res.json({ ok: true, authenticated: false, session: null });
    return;
  }

  if (session.primaryProvider === provider.id) {
    session.primaryProvider = session.connectedAccounts[0].provider;
  }

  res.json({
    ok: true,
    authenticated: true,
    session: {
      primaryProvider: session.primaryProvider,
      connectedAccounts: session.connectedAccounts,
    },
  });
}

export function handleLogout(req: Request, res: Response): void {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin.' });
    return;
  }
  const sid =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? (req.cookies[SESSION_COOKIE_NAME] as string)
      : undefined;
  if (sid) {
    sessions.delete(sid);
  }
  res.clearCookie(SESSION_COOKIE_NAME, BASE_SESSION_COOKIE_OPTIONS);
  res.json({ ok: true });
}
