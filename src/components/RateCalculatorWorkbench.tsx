import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  EXCLUSIVITY_LIST,
  EXCLUSIVITY_SPECS,
  NICHE_BENCHMARKS,
  NICHE_LIST,
  PLATFORM_LIST,
  PLATFORM_SPECS,
  USAGE_LIST,
  USAGE_RIGHTS_SPECS,
} from '../data/benchmarks';
import {
  ExclusivityType,
  NicheId,
  PlatformId,
  UsageRightsTerm,
} from '../types/calculator';
import { SocialPlatformGlyph } from './SocialPlatformGlyph';

interface RateCalculatorWorkbenchProps {
  initialPlatform?: PlatformId;
  onNotify?: (message: string) => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const RateCalculatorWorkbench: React.FC<RateCalculatorWorkbenchProps> = ({
  initialPlatform = 'youtube_longform',
  onNotify,
}) => {
  const { session, authenticated, openSignInModal } = useAuth();
  const [platform, setPlatform] = useState<PlatformId>(initialPlatform);
  const [niche, setNiche] = useState<NicheId>('finance_tech');
  const [medianViews, setMedianViews] = useState<number>(45000);
  const [engagementRate, setEngagementRate] = useState<number>(4.2);
  const [usageRights, setUsageRights] = useState<UsageRightsTerm>('paid_90d');
  const [exclusivity, setExclusivity] = useState<ExclusivityType>('named_competitors_30d');
  const [copied, setCopied] = useState(false);

  const estimate = useMemo(() => {
    const safeViews = Math.max(100, Math.min(50_000_000, Number.isFinite(medianViews) ? medianViews : 0));
    const safeEr = Math.max(0.1, Math.min(35, Number.isFinite(engagementRate) ? engagementRate : 1));
    const platformSpec = PLATFORM_SPECS[platform];
    const nicheSpec = NICHE_BENCHMARKS[niche];
    const usageSpec = USAGE_RIGHTS_SPECS[usageRights];
    const exclusivitySpec = EXCLUSIVITY_SPECS[exclusivity];

    const erFactor = safeEr >= 6 ? 1.25 : safeEr >= 4 ? 1.1 : safeEr >= 2 ? 1.0 : 0.85;
    const baseCreationFee = (safeViews / 1000) * nicheSpec.avgCpm * (platformSpec.multiplier / 4.5) * erFactor * 1.0;
    const normalizedBase = Math.max(150, Math.round(baseCreationFee));
    const usageFee = Math.round(normalizedBase * usageSpec.multiplier);
    const exclusivityFee = Math.round(normalizedBase * exclusivitySpec.multiplier);
    const totalQuote = normalizedBase + usageFee + exclusivityFee;

    return {
      platformSpec,
      nicheSpec,
      usageSpec,
      exclusivitySpec,
      baseFee: normalizedBase,
      usageFee,
      exclusivityFee,
      totalQuote,
      erFactor,
    };
  }, [platform, niche, medianViews, engagementRate, usageRights, exclusivity]);

  const handleCopyQuote = async () => {
    const summary = [
      `Creator Rate Estimate — ${estimate.platformSpec.label}`,
      `Niche: ${estimate.nicheSpec.label} ($${estimate.nicheSpec.avgCpm} avg CPM)`,
      `Median Views: ${medianViews.toLocaleString('en-US')} | Engagement Rate: ${engagementRate.toFixed(1)}%`,
      `Base Creation Fee: ${formatUsd(estimate.baseFee)}`,
      `Usage Rights (${estimate.usageSpec.label}): ${formatUsd(estimate.usageFee)}`,
      `Exclusivity (${estimate.exclusivitySpec.label}): ${formatUsd(estimate.exclusivityFee)}`,
      `Total Recommended Quote: ${formatUsd(estimate.totalQuote)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      onNotify?.('Copied rate estimate to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Could not access clipboard in this browser context.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sponsorship Rate Calculator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Itemize your deliverable base fee separately from paid ad usage rights and category exclusivity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openSignInModal()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {authenticated && session?.connectedAccounts[0] ? (
            <>
              <SocialPlatformGlyph provider={session.connectedAccounts[0].provider} className="w-4 h-4" />
              <span>{session.connectedAccounts.length} Platform{session.connectedAccounts.length === 1 ? '' : 's'} Connected</span>
            </>
          ) : (
            <>
              <Link2 className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Connect Social Account</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Platform Format</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PlatformId)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {PLATFORM_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Content Niche</span>
              <select
                value={niche}
                onChange={(e) => setNiche(e.target.value as NicheId)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {NICHE_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} (${item.avgCpm} avg CPM)
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Median Views per Post</span>
              <input
                type="number"
                min={100}
                max={50000000}
                step={500}
                value={medianViews}
                onChange={(e) => setMedianViews(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Engagement Rate (%)</span>
              <input
                type="number"
                min={0.1}
                max={35}
                step={0.1}
                value={engagementRate}
                onChange={(e) => setEngagementRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Paid Usage Rights</span>
              <select
                value={usageRights}
                onChange={(e) => setUsageRights(e.target.value as UsageRightsTerm)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {USAGE_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-slate-700 dark:text-slate-300">Exclusivity Window</span>
              <select
                value={exclusivity}
                onChange={(e) => setExclusivity(e.target.value as ExclusivityType)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {EXCLUSIVITY_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Output Breakdown */}
        <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Recommended Total Quote
              </div>
              <div className="font-mono text-4xl font-bold tabular-nums text-blue-700 dark:text-blue-400 mt-1">
                {formatUsd(estimate.totalQuote)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyQuote()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Quote
                </>
              )}
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-slate-600 dark:text-slate-400">
                Base creation fee ({estimate.platformSpec.shortLabel}, {estimate.erFactor.toFixed(2)}x ER)
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatUsd(estimate.baseFee)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-slate-600 dark:text-slate-400">
                Usage rights ({estimate.usageSpec.label})
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatUsd(estimate.usageFee)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-slate-600 dark:text-slate-400">
                Exclusivity ({estimate.exclusivitySpec.label})
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatUsd(estimate.exclusivityFee)}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Deliverable unit: {estimate.platformSpec.deliverableUnit}. Always keep paid media rights and competitor lockouts itemized separately from your organic post fee.
          </p>
        </div>
      </div>
    </div>
  );
};
