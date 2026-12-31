import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Loader2, Lock, SlidersHorizontal } from 'lucide-react';
import mobileDeskImg from '../assets/images/creator_mobile_desk_1798384948895.jpg';
import videoSetupImg from '../assets/images/creator_video_setup_1798384947757.jpg';
import heroStudioImg from '../assets/images/hero_creator_studio_1798384948606.jpg';
import { SocialProviderId, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  EXCLUSIVITY_SPECS,
  NICHE_BENCHMARKS,
  NICHE_LIST,
  PLATFORM_LIST,
  PLATFORM_SPECS,
  USAGE_LIST,
  USAGE_RIGHTS_SPECS,
} from '../data/benchmarks';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { ExclusivityType, NicheId, PlatformId, UsageRightsTerm } from '../types/calculator';
import { BenchmarksStage3D } from './BenchmarksStage3D';
import { CreatorRateSculpture3D } from './CreatorRateSculpture3D';
import { SocialPlatformGlyph } from './SocialPlatformGlyph';

interface CreatorLandingPageProps {
  onOpenWorkbench: (platform?: PlatformId) => void;
}

const KINETIC_WORDS = ['layer', 'license', 'buyout', 'deal'] as const;

const SOCIAL_PLATFORMS: Array<{
  id: SocialProviderId;
  name: string;
  scopeNote: string;
}> = [
  { id: 'youtube', name: 'YouTube', scopeNote: 'Long-form & Shorts' },
  { id: 'tiktok', name: 'TikTok', scopeNote: 'Short-form video' },
  { id: 'instagram', name: 'Instagram', scopeNote: 'Reels & Stories' },
  { id: 'x', name: 'X (Twitter)', scopeNote: 'Threads & launches' },
  { id: 'twitch', name: 'Twitch', scopeNote: 'Live broadcasts' },
  { id: 'linkedin', name: 'LinkedIn', scopeNote: 'B2B & SaaS' },
  { id: 'discord', name: 'Discord', scopeNote: 'Community hosts' },
  { id: 'github', name: 'GitHub', scopeNote: 'Dev educators' },
];

const DEAL_TIERS: Array<{
  id: 'organic' | 'paid90' | 'buyout';
  label: string;
  usage: UsageRightsTerm;
  exclusivity: ExclusivityType;
  note: string;
}> = [
  {
    id: 'organic',
    label: 'Organic Post',
    usage: 'organic_only',
    exclusivity: 'none',
    note: 'Single channel publish with no paid amplification or category lockout.',
  },
  {
    id: 'paid90',
    label: '90d Paid Ads',
    usage: 'paid_90d',
    exclusivity: 'named_competitors_30d',
    note: 'Includes 90-day brand whitelisting rights and 30-day named competitor exclusivity.',
  },
  {
    id: 'buyout',
    label: '1-Year Buyout',
    usage: 'paid_365d',
    exclusivity: 'blanket_vertical_prohibition',
    note: 'Full annual paid media license plus blanket category lockout rider.',
  },
];

function computeRate(
  platform: PlatformId,
  niche: NicheId,
  views: number,
  usage: UsageRightsTerm,
  exclusivity: ExclusivityType,
  engagementRate = 4.2
) {
  const platformSpec = PLATFORM_SPECS[platform];
  const nicheSpec = NICHE_BENCHMARKS[niche];
  const usageSpec = USAGE_RIGHTS_SPECS[usage];
  const exclusivitySpec = EXCLUSIVITY_SPECS[exclusivity];
  const erFactor =
    engagementRate >= 6 ? 1.25 : engagementRate >= 4 ? 1.1 : engagementRate >= 2 ? 1.0 : 0.85;
  const baseFee = Math.max(
    150,
    Math.round((views / 1000) * nicheSpec.avgCpm * (platformSpec.multiplier / 4.5) * erFactor)
  );
  const usageFee = Math.round(baseFee * usageSpec.multiplier);
  const exclusivityFee = Math.round(baseFee * exclusivitySpec.multiplier);
  return {
    baseFee,
    usageFee,
    exclusivityFee,
    total: baseFee + usageFee + exclusivityFee,
  };
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function handleGlassSpotlight(event: React.MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  event.currentTarget.style.setProperty('--mx', `${x}px`);
  event.currentTarget.style.setProperty('--my', `${y}px`);
}

export const CreatorLandingPage: React.FC<CreatorLandingPageProps> = ({
  onOpenWorkbench,
}) => {
  const { isDark } = useTheme();
  const {
    providers,
    session,
    authenticated,
    connectingProvider,
    connectProvider,
    openSignInModal,
  } = useAuth();

  const [wordIndex, setWordIndex] = useState(0);
  const [selectedTierId, setSelectedTierId] = useState<'organic' | 'paid90' | 'buyout'>('paid90');
  const [quickPlatform, setQuickPlatform] = useState<PlatformId>('youtube_longform');
  const [quickNiche, setQuickNiche] = useState<NicheId>('finance_tech');
  const [quickViews, setQuickViews] = useState<number>(45000);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const showcaseReveal = useScrollReveal<HTMLElement>(0.08);
  const benchmarksReveal = useScrollReveal<HTMLElement>(0.1);
  const closingReveal = useScrollReveal<HTMLElement>(0.12);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const interval = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % KINETIC_WORDS.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, []);

  const configuredMap = new Map(providers.map((p) => [p.id, p.configured]));
  const connectedIds = new Set(
    session?.connectedAccounts.map((a) => a.provider) ?? []
  );

  const selectedTier = DEAL_TIERS.find((t) => t.id === selectedTierId) ?? DEAL_TIERS[1];
  const showcaseBreakdown = useMemo(
    () =>
      computeRate(
        'youtube_longform',
        'finance_tech',
        45000,
        selectedTier.usage,
        selectedTier.exclusivity,
        3.5
      ),
    [selectedTier]
  );

  const quickEstimate = useMemo(
    () =>
      computeRate(
        quickPlatform,
        quickNiche,
        quickViews,
        'paid_90d',
        'named_competitors_30d'
      ),
    [quickPlatform, quickNiche, quickViews]
  );

  const marqueeItems = useMemo(
    () => [
      ...SOCIAL_PLATFORMS.map((p) => ({ kind: 'platform' as const, id: p.id, label: p.name, detail: p.scopeNote })),
      ...NICHE_LIST.map((n) => ({
        kind: 'cpm' as const,
        id: n.id,
        label: n.label,
        detail: `$${n.minCpm}–$${n.maxCpm} CPM`,
      })),
    ],
    []
  );

  return (
    <div className="space-y-20 sm:space-y-24 pb-14">
      {/* 1. 3D Hero + Kinetic Typography */}
      <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-3 lg:pt-8">
        {/* Restrained architectural ambient wash behind text only (never behind WebGL canvas) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-16 w-[460px] h-[420px] rounded-full bg-blue-500/12 dark:bg-blue-500/18 blur-[100px] -z-10"
        />

        <div className="lg:col-span-5 space-y-6">
          <h1
            className="font-display font-bold tracking-[-0.035em] text-slate-900 dark:text-slate-100 leading-[1.06] [text-wrap:balance]"
            style={{ fontSize: 'clamp(2.45rem, 4.4vw, 4.05rem)' }}
          >
            <span className="hero-mask-line">
              <span className="hero-mask-inner" style={{ animationDelay: '40ms' }}>
                Price every
              </span>
            </span>{' '}
            <span className="hero-mask-line">
              <span className="hero-mask-inner" style={{ animationDelay: '130ms' }}>
                brand{' '}
                <span className="inline-block overflow-hidden align-bottom min-w-[3.4ch] text-blue-700 dark:text-blue-400">
                  <span key={KINETIC_WORDS[wordIndex]} className="kinetic-word-in">
                    {KINETIC_WORDS[wordIndex]}
                  </span>
                </span>
              </span>
            </span>{' '}
            <span className="hero-mask-line">
              <span className="hero-mask-inner" style={{ animationDelay: '220ms' }}>
                before you sign
              </span>
            </span>
          </h1>

          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-[46ch]">
            Connect your creator channels to price brand deals from median view velocity, 2026 niche CPM benchmarks, paid ad rights, and exclusivity riders.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
            <button
              type="button"
              onClick={() => openSignInModal()}
              className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-blue-700 dark:bg-blue-600 rounded-xl hover:bg-blue-800 dark:hover:bg-blue-500 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-[0_10px_28px_-12px_rgba(29,78,216,0.65)]"
            >
              {authenticated ? 'Manage Platforms' : 'Sign In With Your Platform'}
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenWorkbench()}
              className="group inline-flex items-center gap-1 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700 hover:decoration-slate-600 dark:hover:decoration-slate-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Try calculator as guest
              <ArrowUpRight
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Interactive Three.js PBR WebGL Sculpture (zero backdrop-filter over canvas) */}
        <div className="lg:col-span-7">
          <CreatorRateSculpture3D isDark={isDark} />
        </div>
      </section>

      {/* 2. Kinetic Seamless Platform & CPM Marquee */}
      <section
        aria-label="Supported networks and 2026 CPM ranges"
        className="marquee-wrapper relative overflow-hidden border-y border-slate-200/80 dark:border-white/[0.08] py-4"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        <div className="marquee-track items-center gap-10 pr-10">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <div
              key={`${item.kind}-${item.id}-${idx}`}
              className="flex items-center gap-2.5 text-sm whitespace-nowrap shrink-0"
            >
              {item.kind === 'platform' ? (
                <SocialPlatformGlyph provider={item.id} className="w-4 h-4 shrink-0" />
              ) : (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-blue-600/75 dark:bg-blue-400/80 shrink-0"
                />
              )}
              <span className="font-display font-semibold text-slate-800 dark:text-slate-200">
                {item.label}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {item.detail}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Asymmetric Architectural Bento Grid + Frosted Glassmorphism */}
      <section
        id="showcase"
        ref={showcaseReveal.ref}
        data-visible={showcaseReveal.isVisible}
        className="reveal-section relative scroll-mt-24 space-y-8"
      >
        {/* Subtle diffused ambient mesh light wells strictly behind frosted glass bento tiles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 right-12 w-[420px] h-[420px] rounded-full bg-blue-500/12 dark:bg-blue-600/18 blur-[110px] -z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-8 w-[380px] h-[340px] rounded-full bg-sky-400/12 dark:bg-sky-500/14 blur-[110px] -z-10"
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              Everything needed to quote cleanly
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Connect your social accounts, inspect real rights multipliers, and preview live quotes inside one workspace.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Tile A (col-span-7): Real studio photo + interactive deal layer breakdown */}
          <article
            onMouseMove={handleGlassSpotlight}
            className="group lg:col-span-7 relative min-h-[420px] rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-[0_18px_46px_-22px_rgba(15,23,42,0.28)] dark:shadow-[0_22px_54px_-22px_rgba(0,0,0,0.75)] flex flex-col justify-between"
          >
            {brokenImages.hero ? (
              <div className="absolute inset-0 bg-slate-900" aria-hidden="true" />
            ) : (
              <img
                src={heroStudioImg}
                alt="Independent creator desk with camera, microphone, and production lighting"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((prev) => ({ ...prev, hero: true }))}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#060a12]/92 via-[#060a12]/52 to-[#060a12]/20"
            />

            <div className="relative z-10 p-6 sm:p-8 flex items-start justify-between gap-4">
              <div className="max-w-md">
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Itemize every deal layer before sending a rate
                </h3>
              </div>
            </div>

            {/* Frosted dark glass control bar anchored over the studio photograph */}
            <div className="relative z-10 p-4 sm:p-6">
              <div className="rounded-2xl bg-slate-950/62 backdrop-blur-xl border border-white/15 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Example deal structures">
                  {DEAL_TIERS.map((tier) => {
                    const active = tier.id === selectedTierId;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-[0.97] cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white/10 text-slate-200 hover:bg-white/18'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 border-t border-white/10">
                  <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
                    {selectedTier.note}
                    <span className="block text-[11px] font-mono text-slate-400 mt-1">
                      Sample: YouTube · Finance &amp; SaaS · 45k views · 3.5% ER
                    </span>
                  </p>
                  <div className="font-mono tabular-nums text-left sm:text-right shrink-0">
                    <div className="text-2xl sm:text-3xl font-bold text-white leading-none">
                      {formatUsd(showcaseBreakdown.total)}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1.5">
                      Base {formatUsd(showcaseBreakdown.baseFee)} · Rights {formatUsd(showcaseBreakdown.usageFee)} · Excl {formatUsd(showcaseBreakdown.exclusivityFee)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Tile B (col-span-5): Frosted Glass 8-Platform OAuth Hub */}
          <article
            id="platforms"
            onMouseMove={handleGlassSpotlight}
            className="bento-glass scroll-mt-24 lg:col-span-5 rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Connect your social platforms
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  8 OAuth
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Sign in with any channel below or inspect its setup requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SOCIAL_PLATFORMS.map((platform) => {
                const isConfigured = configuredMap.get(platform.id) ?? false;
                const isConnected = connectedIds.has(platform.id);
                const isConnecting = connectingProvider === platform.id;

                return (
                  <button
                    key={platform.id}
                    type="button"
                    disabled={isConnecting}
                    onClick={() => void connectProvider(platform.id)}
                    className="group min-h-[56px] px-3.5 py-2.5 rounded-xl bg-white/75 dark:bg-slate-950/50 border border-slate-200/85 dark:border-white/10 hover:border-blue-400/70 dark:hover:border-blue-500/60 hover:bg-white dark:hover:bg-slate-900/80 active:scale-[0.98] transition-all flex items-center justify-between gap-2.5 text-left cursor-pointer disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {isConnecting ? (
                        <Loader2
                          className="w-4 h-4 text-blue-700 dark:text-blue-400 motion-safe:animate-spin shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <SocialPlatformGlyph provider={platform.id} className="w-4 h-4 shrink-0" />
                      )}
                      <span className="min-w-0">
                        <span className="block font-display text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {platform.name}
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {isConnected
                            ? 'Connected'
                            : isConnecting
                              ? 'Connecting…'
                              : isConfigured
                                ? 'Sign in'
                                : 'Configure'}
                        </span>
                      </span>
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
                        isConnected
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isConfigured
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </article>

          {/* Tile C (col-span-4): Studio Video Photo + Real Usage Rights Multipliers */}
          <article
            onMouseMove={handleGlassSpotlight}
            className="bento-glass group lg:col-span-4 rounded-3xl overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-44 overflow-hidden border-b border-slate-200/70 dark:border-white/[0.08]">
              {brokenImages.video ? (
                <div className="w-full h-full bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
              ) : (
                <img
                  src={videoSetupImg}
                  alt="Creator video camera rig and monitor setup"
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenImages((prev) => ({ ...prev, video: true }))}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
              />
              <h3 className="absolute bottom-3.5 left-5 right-5 font-display text-lg font-bold text-white">
                Usage rights multipliers
              </h3>
            </div>

            <div className="p-5 divide-y divide-slate-200/75 dark:divide-white/[0.07] text-xs">
              {USAGE_LIST.slice(1, 6).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-slate-300 truncate">{item.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    +{Math.round(item.multiplier * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </article>

          {/* Tile D (col-span-4): Frosted Interactive Mini Rate Estimator */}
          <article
            onMouseMove={handleGlassSpotlight}
            className="bento-glass lg:col-span-4 rounded-3xl p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Live quick estimator
                  </h3>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-400">Deliverable</span>
                  <select
                    value={quickPlatform}
                    onChange={(e) => setQuickPlatform(e.target.value as PlatformId)}
                    className="w-full h-9 px-3 rounded-lg bg-white/85 dark:bg-slate-950/70 border border-slate-300/80 dark:border-white/15 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  >
                    {PLATFORM_LIST.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-medium text-slate-600 dark:text-slate-400">Niche</span>
                  <select
                    value={quickNiche}
                    onChange={(e) => setQuickNiche(e.target.value as NicheId)}
                    className="w-full h-9 px-3 rounded-lg bg-white/85 dark:bg-slate-950/70 border border-slate-300/80 dark:border-white/15 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  >
                    {NICHE_LIST.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label} (${n.avgCpm} avg CPM)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-slate-400">Median views</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {quickViews.toLocaleString('en-US')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={250000}
                    step={5000}
                    value={quickViews}
                    onChange={(e) => setQuickViews(Number(e.target.value))}
                    className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.08] flex items-end justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Est. total (4.2% ER · 90d ads + 30d excl.)
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400 leading-tight mt-0.5">
                  {formatUsd(quickEstimate.total)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenWorkbench(quickPlatform)}
                className="group inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Customize
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Tile E (col-span-4): Mobile Desk Photo + Factual OAuth Security Architecture */}
          <article
            onMouseMove={handleGlassSpotlight}
            className="bento-glass group lg:col-span-4 rounded-3xl overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-44 overflow-hidden border-b border-slate-200/70 dark:border-white/[0.08]">
              {brokenImages.desk ? (
                <div className="w-full h-full bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
              ) : (
                <img
                  src={mobileDeskImg}
                  alt="Minimal mobile creator desk with smartphone and notebook"
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenImages((prev) => ({ ...prev, desk: true }))}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
              />
              <h3 className="absolute bottom-3.5 left-5 right-5 font-display text-lg font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                Server-side OAuth sessions
              </h3>
            </div>

            <div className="p-5 space-y-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                Every social sign-in runs through popup OAuth 2.0 with single-use CSRF state and PKCE where supported.
              </p>
              <p>
                Provider tokens remain strictly on the server inside HTTP-only session cookies—never stored in browser localStorage.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* 4. Interactive 3D-Perspective CPM Benchmarks Stage */}
      <section
        id="benchmarks"
        ref={benchmarksReveal.ref}
        data-visible={benchmarksReveal.isVisible}
        className="reveal-section scroll-mt-24 pt-12 border-t border-slate-200/80 dark:border-white/[0.08] space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              2026 CPM ranges and format multipliers
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Select a niche column or ledger row to inspect the baseline USD ranges powering the calculator.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenWorkbench()}
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Open calculator
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>

        <BenchmarksStage3D />
      </section>

      {/* 5. Frosted Glass Closing Action Band */}
      <section
        ref={closingReveal.ref}
        data-visible={closingReveal.isVisible}
        className="reveal-section relative"
      >
        <div
          onMouseMove={handleGlassSpotlight}
          className="bento-glass rounded-3xl p-8 sm:p-10 lg:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-blue-500/15 dark:bg-blue-500/20 blur-[80px]"
          />
          <div className="relative space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              Price your next brand deal with clear numbers
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Sign in with any supported social platform or run an itemized estimate immediately as a guest.
            </p>
          </div>

          <div className="relative flex flex-wrap items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => openSignInModal()}
              className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 dark:bg-blue-600 rounded-xl hover:bg-blue-800 dark:hover:bg-blue-500 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-[0_10px_28px_-12px_rgba(29,78,216,0.65)]"
            >
              {authenticated ? 'Connected Accounts' : 'Sign In'}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkbench()}
              className="px-5 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white/75 dark:bg-slate-900/65 border border-slate-300/80 dark:border-white/15 rounded-xl hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              Open Calculator
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
