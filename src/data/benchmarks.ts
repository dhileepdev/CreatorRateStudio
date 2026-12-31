import {
  ExclusivityType,
  NicheId,
  PlatformId,
  UsageRightsTerm,
} from '../types/calculator';

export const PLATFORM_SPECS: Record<
  PlatformId,
  {
    id: PlatformId;
    label: string;
    shortLabel: string;
    deliverableUnit: string;
    multiplier: number;
  }
> = {
  youtube_longform: {
    id: 'youtube_longform',
    label: 'YouTube Dedicated Video',
    shortLabel: 'YouTube Long-Form',
    deliverableUnit: '1 integrated / dedicated video',
    multiplier: 4.5,
  },
  youtube_shorts: {
    id: 'youtube_shorts',
    label: 'YouTube Shorts',
    shortLabel: 'YT Shorts',
    deliverableUnit: '1 vertical short (<=60s)',
    multiplier: 1.0,
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok Sponsored Post',
    shortLabel: 'TikTok',
    deliverableUnit: '1 vertical video (30-60s)',
    multiplier: 1.0,
  },
  instagram_reels: {
    id: 'instagram_reels',
    label: 'Instagram Reel',
    shortLabel: 'IG Reel',
    deliverableUnit: '1 vertical Reel (30-60s)',
    multiplier: 1.15,
  },
  instagram_story: {
    id: 'instagram_story',
    label: 'Instagram Story Set',
    shortLabel: 'IG Stories',
    deliverableUnit: '3-frame Story sequence',
    multiplier: 0.65,
  },
  cross_post_bundle: {
    id: 'cross_post_bundle',
    label: 'Cross-Platform Bundle',
    shortLabel: 'Cross-Post',
    deliverableUnit: 'Multi-platform creator package',
    multiplier: 1.85,
  },
};

export const NICHE_BENCHMARKS: Record<
  NicheId,
  { id: NicheId; label: string; minCpm: number; avgCpm: number; maxCpm: number }
> = {
  finance_tech: {
    id: 'finance_tech',
    label: 'Finance & SaaS',
    minCpm: 30,
    avgCpm: 45,
    maxCpm: 65,
  },
  tech_electronics: {
    id: 'tech_electronics',
    label: 'Tech & Hardware',
    minCpm: 25,
    avgCpm: 35,
    maxCpm: 50,
  },
  health_wellness: {
    id: 'health_wellness',
    label: 'Health & Fitness',
    minCpm: 20,
    avgCpm: 28,
    maxCpm: 40,
  },
  lifestyle_beauty: {
    id: 'lifestyle_beauty',
    label: 'Lifestyle & Beauty',
    minCpm: 16,
    avgCpm: 24,
    maxCpm: 35,
  },
  food_travel: {
    id: 'food_travel',
    label: 'Food & Travel',
    minCpm: 15,
    avgCpm: 22,
    maxCpm: 32,
  },
  gaming: {
    id: 'gaming',
    label: 'Gaming & Streaming',
    minCpm: 12,
    avgCpm: 18,
    maxCpm: 26,
  },
};

export const USAGE_RIGHTS_SPECS: Record<
  UsageRightsTerm,
  { id: UsageRightsTerm; label: string; multiplier: number }
> = {
  organic_only: { id: 'organic_only', label: 'Organic post only', multiplier: 0 },
  paid_30d: { id: 'paid_30d', label: '30-day paid ad usage', multiplier: 0.25 },
  paid_90d: { id: 'paid_90d', label: '90-day paid ad usage', multiplier: 0.5 },
  paid_180d: { id: 'paid_180d', label: '180-day paid ad usage', multiplier: 0.8 },
  paid_365d: { id: 'paid_365d', label: '1-year paid ad usage', multiplier: 1.25 },
  perpetual_buyout: { id: 'perpetual_buyout', label: 'Perpetual buyout (avoid discounting)', multiplier: 2.5 },
};

export const EXCLUSIVITY_SPECS: Record<
  ExclusivityType,
  { id: ExclusivityType; label: string; multiplier: number }
> = {
  none: { id: 'none', label: 'No exclusivity', multiplier: 0 },
  named_competitors_30d: { id: 'named_competitors_30d', label: 'Named competitors (30d)', multiplier: 0.2 },
  named_competitors_60d: { id: 'named_competitors_60d', label: 'Named competitors (60d)', multiplier: 0.35 },
  named_competitors_90d: { id: 'named_competitors_90d', label: 'Named competitors (90d)', multiplier: 0.5 },
  blanket_vertical_prohibition: {
    id: 'blanket_vertical_prohibition',
    label: 'Blanket category lockout',
    multiplier: 1.0,
  },
};

export const PLATFORM_LIST = Object.values(PLATFORM_SPECS);
export const NICHE_LIST = Object.values(NICHE_BENCHMARKS);
export const USAGE_LIST = Object.values(USAGE_RIGHTS_SPECS);
export const EXCLUSIVITY_LIST = Object.values(EXCLUSIVITY_SPECS);
