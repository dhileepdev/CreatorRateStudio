export type PlatformId =
  | 'instagram_reels'
  | 'tiktok'
  | 'youtube_longform'
  | 'youtube_shorts'
  | 'instagram_story'
  | 'cross_post_bundle';

export type NicheId =
  | 'finance_tech'
  | 'tech_electronics'
  | 'health_wellness'
  | 'lifestyle_beauty'
  | 'food_travel'
  | 'gaming';

export type UsageRightsTerm =
  | 'organic_only'
  | 'paid_30d'
  | 'paid_90d'
  | 'paid_180d'
  | 'paid_365d'
  | 'perpetual_buyout';

export type ExclusivityType =
  | 'none'
  | 'named_competitors_30d'
  | 'named_competitors_60d'
  | 'named_competitors_90d'
  | 'blanket_vertical_prohibition';

export type AppView = 'landing' | 'workbench';
