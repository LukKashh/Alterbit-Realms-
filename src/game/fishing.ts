import { getItemDef, ITEM_IDS } from './catalog.ts';
import { PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from './constants.ts';
import type { WorldState } from './worldGen.ts';
import { ensureFluidArrays } from './fluids.ts';

// ============================================================================
// 1. TUNABLE MINIGAME CONSTANTS (FISHING_MINIGAME_CONFIG)
//    Zero magic numbers inside update loops — all parameters centralized here.
// ============================================================================

export type RodHandlingTier = 'poor' | 'average' | 'good' | 'excellent' | 'master';
export type RodHandlingQualityLevel = 1 | 2 | 3 | 4 | 5;
export type LureStolenTrigger = 'on_bite' | 'on_hook';
export type FishSizeTier = 'tiny' | 'small' | 'medium' | 'large' | 'huge';

export const ROD_HANDLING_TIER_ORDER: ReadonlyArray<RodHandlingTier> = [
  'poor',
  'average',
  'good',
  'excellent',
  'master',
];

export const ROD_HANDLING_TIER_LABELS: Record<RodHandlingTier, string> = {
  poor: 'Lv 1 · Poor',
  average: 'Lv 2 · Average',
  good: 'Lv 3 · Good',
  excellent: 'Lv 4 · Excellent',
  master: 'Lv 5 · Master',
};

export function clampRodHandlingQuality(level?: number | null): RodHandlingQualityLevel {
  const n = Math.round(Number(level) || 1);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  return 5;
}

export function handlingQualityLevelToTier(level?: number | null): RodHandlingTier {
  const clamped = clampRodHandlingQuality(level);
  return ROD_HANDLING_TIER_ORDER[clamped - 1];
}

export function handlingTierToQualityLevel(tier?: RodHandlingTier | null): RodHandlingQualityLevel {
  const idx = tier ? ROD_HANDLING_TIER_ORDER.indexOf(tier) : 0;
  return clampRodHandlingQuality(idx >= 0 ? idx + 1 : 1);
}

export const FISHING_CAST_MAX_RANGE_TILES = 2;

export interface DepthWaitLimit {
  minSec: number;
  maxSec: number;
}

export type DepthWaitLimitsByDepth = Record<1 | 2 | 3 | 4 | 5 | 6, DepthWaitLimit>;

export const DEFAULT_DEPTH_WAIT_LIMITS_SEC: DepthWaitLimitsByDepth = {
  1: { minSec: 6, maxSec: 12 },
  2: { minSec: 10, maxSec: 18 },
  3: { minSec: 14, maxSec: 25 },
  4: { minSec: 19, maxSec: 33 },
  5: { minSec: 25, maxSec: 42 },
  6: { minSec: 32, maxSec: 54 },
};

export interface FishingMinigameConfig {
  /** Tunable: minimum base seconds waiting before a bite triggers (Depth 1 fallback) */
  base_wait_min_sec: number;
  /** Tunable: maximum base seconds waiting before a bite triggers (Depth 1 fallback) */
  base_wait_max_sec: number;
  /** Tunable: per-depth preset [minSec, maxSec] waiting limits — deeper depths wait strictly longer */
  depth_wait_limits_sec: DepthWaitLimitsByDepth;
  /** Tunable: base reaction window seconds during STRIKE_WINDOW */
  base_strike_window_sec: number;
  /** Tunable: base probability [0..1] that the fish steals the lure */
  base_lure_stolen_chance: number;
  /** Tunable: when lure steal is evaluated ("on_bite" or "on_hook") */
  lure_stolen_trigger: LureStolenTrigger;
  /** Tunable: initial catch progress [0..1] when live fish is hooked */
  initial_progress_ratio: number;
  /** Tunable: base catch progress fill rate per second while overlapping */
  base_fill_rate_per_sec: number;
  /** Tunable: base catch progress drain rate per second while off-target */
  base_drain_rate_per_sec: number;
  /** Tunable: multiplier applied to off-target drain during an active Fish Run */
  fish_run_drain_multiplier: number;
  /** Tunable: multiplier applied to fish dart speed during an active Fish Run */
  fish_run_speed_multiplier: number;
  /** Tunable: duration in seconds of a Fish Run surge */
  fish_run_duration_sec: number;
  /** Tunable: continuous off-target seconds during a severe Fish Run that snaps the line */
  fish_run_line_snap_stress_sec: number;
  /** Tunable: horizontal acceleration applied to the green target zone (track units / s^2) */
  reticle_accel: number;
  /** Tunable: exponential velocity damping per second when Left/Right released */
  reticle_drag: number;
  /** Tunable: max horizontal speed of the green target zone (track units / s) */
  reticle_max_speed: number;
  /** Tunable: normalized [0..1] width of the green target zone per Rod Handling quality tier (1..5) */
  handling_tier_zone_widths: Record<RodHandlingTier, number>;
  /** Tunable: sideways maneuvering speed multiplier per Rod Handling quality tier (1..5) */
  handling_tier_reticle_speed_multipliers: Record<RodHandlingTier, number>;
  /** Tunable: reeling speed (to 100%) multiplier per Rod Handling quality tier (1..5) */
  handling_tier_reeling_speed_multipliers: Record<RodHandlingTier, number>;
  /** Tunable: consume 1 lure/bait immediately on cast start (true per Alteria rule) */
  consume_lure_on_cast_start: boolean;
  /** Tunable: consume 1 lure if player cancels early during WAITING (when not already consumed on cast) */
  consume_lure_on_early_cancel: boolean;
  /** Tunable: consume 1 lure if STRIKE_WINDOW times out without tapping Hook (when not already consumed on cast) */
  consume_lure_on_missed_strike: boolean;
  /** Tunable: probability [0..1] that a bite yields an instant-catch non-fish item instead of a live fish */
  instant_catch_chance: number;
}

export const FISHING_MINIGAME_CONFIG: FishingMinigameConfig = {
  base_wait_min_sec: 6,
  base_wait_max_sec: 12,
  depth_wait_limits_sec: {
    1: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[1] },
    2: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[2] },
    3: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[3] },
    4: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[4] },
    5: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[5] },
    6: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[6] },
  },
  base_strike_window_sec: 2.8,
  base_lure_stolen_chance: 0.02,
  lure_stolen_trigger: 'on_hook',
  initial_progress_ratio: 0.36,
  base_fill_rate_per_sec: 0.34,
  base_drain_rate_per_sec: 0.14,
  fish_run_drain_multiplier: 1.48,
  fish_run_speed_multiplier: 1.48,
  fish_run_duration_sec: 1.65,
  fish_run_line_snap_stress_sec: 3.1,
  reticle_accel: 5.8,
  reticle_drag: 7.6,
  reticle_max_speed: 1.38,
  handling_tier_zone_widths: {
    poor: 0.22,
    average: 0.27,
    good: 0.32,
    excellent: 0.37,
    master: 0.43,
  },
  handling_tier_reticle_speed_multipliers: {
    poor: 0.78,
    average: 0.94,
    good: 1.10,
    excellent: 1.28,
    master: 1.48,
  },
  handling_tier_reeling_speed_multipliers: {
    poor: 0.78,
    average: 0.94,
    good: 1.10,
    excellent: 1.28,
    master: 1.48,
  },
  consume_lure_on_cast_start: true,
  consume_lure_on_early_cancel: false,
  consume_lure_on_missed_strike: false,
  instant_catch_chance: 0.08,
};

// ============================================================================
// 2. EXTERNAL MODIFIER HOOKS & AUDIO/VFX CALLBACKS
// ============================================================================

export interface FishingModifiers {
  /** Fraction of horizontal top bar width occupied by Green Target Zone (driven by Rod Handling quality) */
  target_zone_width: number;
  /** Multiplier on player sideways reticle accel & max speed (driven by Rod Handling quality 1..5 & rod power) */
  reticle_speed_multiplier: number;
  /** Dampens fish agility & acceleration bursts (driven by Rod Drag Strength & species size) */
  fish_resistance_damping: number;
  /** Multiplier on catch progress fill speed while overlapping (driven by Rod Handling quality 1..5 & Rod Drag Strength) */
  progress_fill_rate: number;
  /** Multiplier on fish horizontal speed & sharpness (driven by species difficulty, species size & Rod Reeler Reflex) */
  fish_move_speed: number;
  /** Multiplier on Fish Run trigger frequency (driven by fish species, species size & gear) */
  fish_run_probability: number;
  /** Reaction window duration in seconds during STRIKE_WINDOW */
  strike_window_duration: number;
  /** Multiplier on bite arrival speed (driven by connected liquid area & bait/depth match) */
  bite_wait_rate: number;
  /** Sensitivity to smaller bites [0..1] (driven by rod weight class & perks) */
  small_bite_sensitivity: number;
  /** When true, completely disables the Lure Stolen branch */
  prevent_lure_stolen: boolean;
}

export interface FishingBitePayload {
  kind: 'fish' | 'instant_item';
  itemId: number;
  name: string;
  depth: number;
  /** Present when kind === 'fish' */
  weightGrams?: number;
  sizeTier?: FishSizeTier;
  difficulty?: number;
  fishRunBias?: number;
  isRecord?: boolean;
  /** Present when kind === 'instant_item' */
  qty?: number;
  /** Optional appraised gem value */
  gemValue?: number;
}

export interface FishingAudioHooks {
  onCastStart?: (info: { bobberTx: number; bobberTy: number; depth: number }) => void;
  onWaitLoopStart?: () => void;
  onWaitLoopStop?: () => void;
  onStrikeAppear?: (payload: FishingBitePayload) => void;
  onHookSuccess?: (payload: FishingBitePayload) => void;
  onLureStolen?: () => void;
  onReelStateChange?: (info: {
    overlapping: boolean;
    stress: number;
    fishRunActive: boolean;
    catchProgress: number;
  }) => void;
  onFishRunStart?: () => void;
  onFishRunEnd?: () => void;
  onLineSnapOrEscape?: (reason: 'escaped' | 'line_snap') => void;
  onLandReady?: () => void;
  onCatchLanded?: (payload: FishingBitePayload) => void;
}

// ============================================================================
// 3. RODS (6 PRE-EXISTING), BAITS/LURES (12), DEPTHS (D1-D6) & 20 REAL FISH
// ============================================================================

export interface FishingRodProfile {
  rodType: 1 | 2 | 3 | 4 | 5 | 6;
  itemId: number;
  name: string;
  maxDepth: 1 | 2 | 3 | 4 | 5 | 6;
  /** Higher Reeler Reflex = smoother, less sharp/quick fish movement (0.2..2.0) */
  reelerReflex: number;
  /** Higher Drag Strength = faster catch progress fill & stronger damping (0.4..2.5) */
  dragStrength: number;
  handlingTier: RodHandlingTier;
}

export interface FishingBaitProfile {
  itemId: number;
  key: string;
  name: string;
  intendedDepth: 1 | 2 | 3 | 4 | 5 | 6;
  /** 1 = standard tier bait, 2 = upgraded pair bait */
  pairRank: 1 | 2;
  /** Bonus shift toward larger weight percentiles [0..1] */
  bigFishMagnet: number;
  /** Bonus shift toward rarer species within the depth [0..1] */
  exoticFilter: number;
  /** Factor multiplied per depth step away from intendedDepth (default 0.5 = halves per step) */
  depthFalloffFactor: number;
  gemPrice: number;
}

export interface FishingFishSpecies {
  itemId: number;
  key: string;
  name: string;
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  /** Bite probability percentage within its water pool (all species in a pool sum to 100%) */
  biteChancePct: number;
  /** Realistic minimum weight in grams */
  minWeightGrams: number;
  /** Realistic maximum weight in grams */
  maxWeightGrams: number;
  /** Base horizontal fight agility (0.5..2.5) */
  difficulty: number;
  /** Multiplier for Fish Run surge frequency (0.4..2.5) */
  fishRunBias: number;
  /** Base gem appraisal value (scales with rolled weight) */
  gemValue: number;
  xpValue: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export interface DepthSizeChances {
  tiny: number;
  small: number;
  medium: number;
  large: number;
  huge: number;
}

export interface FishingDepthConfig {
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  /** Preset size-tier percentages for this water pool (sum to 100) */
  sizeChances: DepthSizeChances;
  /** Species native to this water pool (biteChancePct sums to 100%) */
  species: FishingFishSpecies[];
}

export interface FishingSystemConfig {
  rods: FishingRodProfile[];
  baits: FishingBaitProfile[];
  depths: FishingDepthConfig[];
  minigame: FishingMinigameConfig;
}

export const DEFAULT_FISHING_RODS: FishingRodProfile[] = [
  {
    rodType: 1,
    itemId: ITEM_IDS.TOY_OF_A_ROD,
    name: 'Shallow Water Rod',
    maxDepth: 1,
    reelerReflex: 0.65,
    dragStrength: 0.92,
    handlingTier: 'poor',
  },
  {
    rodType: 2,
    itemId: ITEM_IDS.RUSTY_DUSTY_ROD,
    name: 'Ocean Water Rod',
    maxDepth: 2,
    reelerReflex: 1.05,
    dragStrength: 1.28,
    handlingTier: 'poor',
  },
  {
    rodType: 3,
    itemId: ITEM_IDS.HOBBYIST_FISHING_ROD,
    name: 'Darkdepth Water Rod',
    maxDepth: 3,
    reelerReflex: 1.55,
    dragStrength: 1.68,
    handlingTier: 'poor',
  },
];

export const DEFAULT_FISHING_BAITS: FishingBaitProfile[] = [
  // Shallow Water Baits (Tier 1)
  {
    itemId: ITEM_IDS.BAIT_D1_EARTHWORM,
    key: 'bait_d1_earthworm',
    name: 'Earthworm Bait',
    intendedDepth: 1,
    pairRank: 1,
    bigFishMagnet: 0.08,
    exoticFilter: 0.06,
    depthFalloffFactor: 0.5,
    gemPrice: 15,
  },
  {
    itemId: ITEM_IDS.BAIT_D1_GOLDEN_CRICKET,
    key: 'bait_d1_golden_cricket',
    name: 'Golden Cricket Lure',
    intendedDepth: 1,
    pairRank: 2,
    bigFishMagnet: 0.20,
    exoticFilter: 0.16,
    depthFalloffFactor: 0.5,
    gemPrice: 40,
  },
  {
    itemId: ITEM_IDS.BAIT_D2_MINNOW_JIG,
    key: 'bait_d2_minnow_jig',
    name: 'Minnow Jig',
    intendedDepth: 1,
    pairRank: 1,
    bigFishMagnet: 0.14,
    exoticFilter: 0.12,
    depthFalloffFactor: 0.5,
    gemPrice: 30,
  },
  {
    itemId: ITEM_IDS.BAIT_D2_SHIMMER_SPINNER,
    key: 'bait_d2_shimmer_spinner',
    name: 'Shimmer Spinner Lure',
    intendedDepth: 1,
    pairRank: 2,
    bigFishMagnet: 0.28,
    exoticFilter: 0.24,
    depthFalloffFactor: 0.5,
    gemPrice: 75,
  },
  // Ocean Water Baits (Tier 2)
  {
    itemId: ITEM_IDS.BAIT_D3_SAND_SHRIMP,
    key: 'bait_d3_sand_shrimp',
    name: 'Sand Shrimp Bait',
    intendedDepth: 2,
    pairRank: 1,
    bigFishMagnet: 0.16,
    exoticFilter: 0.14,
    depthFalloffFactor: 0.5,
    gemPrice: 55,
  },
  {
    itemId: ITEM_IDS.BAIT_D3_EMERALD_SPOON,
    key: 'bait_d3_emerald_spoon',
    name: 'Emerald Spoon Lure',
    intendedDepth: 2,
    pairRank: 2,
    bigFishMagnet: 0.32,
    exoticFilter: 0.28,
    depthFalloffFactor: 0.5,
    gemPrice: 130,
  },
  {
    itemId: ITEM_IDS.BAIT_D4_SQUID_STRIP,
    key: 'bait_d4_squid_strip',
    name: 'Squid Strip Bait',
    intendedDepth: 2,
    pairRank: 1,
    bigFishMagnet: 0.22,
    exoticFilter: 0.20,
    depthFalloffFactor: 0.5,
    gemPrice: 95,
  },
  {
    itemId: ITEM_IDS.BAIT_D4_LUMINOUS_PLUG,
    key: 'bait_d4_luminous_plug',
    name: 'Luminous Plug Lure',
    intendedDepth: 2,
    pairRank: 2,
    bigFishMagnet: 0.38,
    exoticFilter: 0.34,
    depthFalloffFactor: 0.5,
    gemPrice: 210,
  },
  // Darkdepth Water Baits (Tier 3)
  {
    itemId: ITEM_IDS.BAIT_D5_LANTERN_GRUB,
    key: 'bait_d5_lantern_grub',
    name: 'Lantern Grub Bait',
    intendedDepth: 3,
    pairRank: 1,
    bigFishMagnet: 0.25,
    exoticFilter: 0.22,
    depthFalloffFactor: 0.5,
    gemPrice: 160,
  },
  {
    itemId: ITEM_IDS.BAIT_D5_ABYSSAL_CRANK,
    key: 'bait_d5_abyssal_crank',
    name: 'Abyssal Crank Lure',
    intendedDepth: 3,
    pairRank: 2,
    bigFishMagnet: 0.44,
    exoticFilter: 0.40,
    depthFalloffFactor: 0.5,
    gemPrice: 340,
  },
  {
    itemId: ITEM_IDS.BAIT_D6_VIPERFISH_CHUNK,
    key: 'bait_d6_viperfish_chunk',
    name: 'Viperfish Chunk Bait',
    intendedDepth: 3,
    pairRank: 1,
    bigFishMagnet: 0.30,
    exoticFilter: 0.26,
    depthFalloffFactor: 0.5,
    gemPrice: 260,
  },
  {
    itemId: ITEM_IDS.BAIT_D6_CELESTIAL_LURE,
    key: 'bait_d6_celestial_lure',
    name: 'Celestial Deep-Sea Lure',
    intendedDepth: 3,
    pairRank: 2,
    bigFishMagnet: 0.52,
    exoticFilter: 0.48,
    depthFalloffFactor: 0.5,
    gemPrice: 520,
  },
];

export const DEFAULT_FISHING_DEPTHS: FishingDepthConfig[] = [
  {
    depth: 1,
    label: 'Shallow Water',
    sizeChances: { tiny: 26, small: 34, medium: 24, large: 12, huge: 4 },
    // 11 Species: Common x4 (12.5% each = 50%), Uncommon x3 (10% each = 30%), Rare x2 (7.5% each = 15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 260,
        key: 'fish_bluegill',
        name: 'Bluegill Sunfish',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 100,
        maxWeightGrams: 900,
        difficulty: 0.65,
        fishRunBias: 0.45,
        gemValue: 8,
        xpValue: 5,
        rarity: 'common',
        description: 'Bright freshwater panfish common in sunlit shallow pools and reeds.',
        colorPrimary: '#3b82f6',
        colorSecondary: '#1e3a8a',
        colorAccent: '#f97316',
      },
      {
        itemId: 261,
        key: 'fish_yellow_perch',
        name: 'Yellow Perch',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 150,
        maxWeightGrams: 1400,
        difficulty: 0.72,
        fishRunBias: 0.52,
        gemValue: 10,
        xpValue: 6,
        rarity: 'common',
        description: 'Golden-olive banded perch prized along shallow lake shelves.',
        colorPrimary: '#eab308',
        colorSecondary: '#365314',
        colorAccent: '#ef4444',
      },
      {
        itemId: 262,
        key: 'fish_creek_chub',
        name: 'Creek Chub',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 120,
        maxWeightGrams: 1100,
        difficulty: 0.70,
        fishRunBias: 0.50,
        gemValue: 9,
        xpValue: 6,
        rarity: 'common',
        description: 'Hardy bronze-backed stream minnow thriving in rippling shallow runs.',
        colorPrimary: '#a3e635',
        colorSecondary: '#3f6212',
        colorAccent: '#fef08a',
      },
      {
        itemId: 263,
        key: 'fish_brook_silverside',
        name: 'Brook Silverside',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 80,
        maxWeightGrams: 650,
        difficulty: 0.68,
        fishRunBias: 0.48,
        gemValue: 8,
        xpValue: 5,
        rarity: 'common',
        description: 'Translucent silver surface darter flashing across sunlit creek beds.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#0369a1',
        colorAccent: '#e0f2fe',
      },
      {
        itemId: 264,
        key: 'fish_rainbow_trout',
        name: 'Rainbow Trout',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 400,
        maxWeightGrams: 4500,
        difficulty: 0.92,
        fishRunBias: 0.75,
        gemValue: 22,
        xpValue: 11,
        rarity: 'uncommon',
        description: 'Sleek iridescent trout with a crimson lateral stripe that darts in clear streams.',
        colorPrimary: '#94a3b8',
        colorSecondary: '#334155',
        colorAccent: '#f472b6',
      },
      {
        itemId: 265,
        key: 'fish_spotted_bass',
        name: 'Spotted Bass',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 500,
        maxWeightGrams: 4800,
        difficulty: 0.96,
        fishRunBias: 0.78,
        gemValue: 24,
        xpValue: 12,
        rarity: 'uncommon',
        description: 'Aggressive olive-green sun-water bass marked with diamond lateral spots.',
        colorPrimary: '#22c55e',
        colorSecondary: '#14532d',
        colorAccent: '#fde047',
      },
      {
        itemId: 266,
        key: 'fish_redear_sunfish',
        name: 'Redear Sunfish',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 250,
        maxWeightGrams: 2200,
        difficulty: 0.88,
        fishRunBias: 0.70,
        gemValue: 20,
        xpValue: 10,
        rarity: 'uncommon',
        description: 'Deep-bodied shellcracker sunfish sporting a bright scarlet gill crescent.',
        colorPrimary: '#f59e0b',
        colorSecondary: '#78350f',
        colorAccent: '#ef4444',
      },
      {
        itemId: 267,
        key: 'fish_northern_pike',
        name: 'Northern Pike',
        depth: 1,
        biteChancePct: 7.5,
        minWeightGrams: 1500,
        maxWeightGrams: 16000,
        difficulty: 1.18,
        fishRunBias: 1.05,
        gemValue: 48,
        xpValue: 20,
        rarity: 'rare',
        description: 'Torpedo-shaped ambush hunter lurking in shallow weedbeds with razor teeth.',
        colorPrimary: '#65a30d',
        colorSecondary: '#1a2e05',
        colorAccent: '#fef9c3',
      },
      {
        itemId: 268,
        key: 'fish_channel_catfish',
        name: 'Channel Catfish',
        depth: 1,
        biteChancePct: 7.5,
        minWeightGrams: 1800,
        maxWeightGrams: 18500,
        difficulty: 1.22,
        fishRunBias: 1.08,
        gemValue: 52,
        xpValue: 22,
        rarity: 'rare',
        description: 'Whiskered bottom-prowler of warm shallows with dogged diving power.',
        colorPrimary: '#64748b',
        colorSecondary: '#1e293b',
        colorAccent: '#cbd5e1',
      },
      {
        itemId: 269,
        key: 'fish_golden_dorado',
        name: 'Golden Dorado',
        depth: 1,
        biteChancePct: 3.5,
        minWeightGrams: 3500,
        maxWeightGrams: 24000,
        difficulty: 1.48,
        fishRunBias: 1.38,
        gemValue: 115,
        xpValue: 38,
        rarity: 'epic',
        description: 'gleaming river king clad in burnished gold scales that leaps violently when hooked.',
        colorPrimary: '#facc15',
        colorSecondary: '#a16207',
        colorAccent: '#fef08a',
      },
      {
        itemId: 270,
        key: 'fish_arapaima_gigas',
        name: 'Arapaima Gigas',
        depth: 1,
        biteChancePct: 1.5,
        minWeightGrams: 18000,
        maxWeightGrams: 160000,
        difficulty: 1.75,
        fishRunBias: 1.62,
        gemValue: 240,
        xpValue: 65,
        rarity: 'legendary',
        description: 'Colossal armor-plated freshwater leviathan rimmed with glowing crimson tail scales.',
        colorPrimary: '#dc2626',
        colorSecondary: '#1e293b',
        colorAccent: '#fca5a5',
      },
    ],
  },
  {
    depth: 2,
    label: 'Ocean Water',
    sizeChances: { tiny: 18, small: 28, medium: 28, large: 17, huge: 9 },
    // 9 Species: Common x4 (12.5% each = 50%), Uncommon x2 (15% each = 30%), Rare x1 (15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 271,
        key: 'fish_atlantic_mackerel',
        name: 'Atlantic Mackerel',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 250,
        maxWeightGrams: 1800,
        difficulty: 0.92,
        fishRunBias: 0.80,
        gemValue: 18,
        xpValue: 10,
        rarity: 'common',
        description: 'Fast schooling pelagic swimmer marked with metallic blue-green tiger stripes.',
        colorPrimary: '#0ea5e9',
        colorSecondary: '#1e3a5f',
        colorAccent: '#e2e8f0',
      },
      {
        itemId: 272,
        key: 'fish_silver_herring',
        name: 'Silver Herring',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 180,
        maxWeightGrams: 1100,
        difficulty: 0.88,
        fishRunBias: 0.74,
        gemValue: 16,
        xpValue: 9,
        rarity: 'common',
        description: 'Mirror-scaled oceanic shoal fish glinting beneath rolling cobalt swells.',
        colorPrimary: '#94a3b8',
        colorSecondary: '#1e293b',
        colorAccent: '#f8fafc',
      },
      {
        itemId: 273,
        key: 'fish_pacific_sardine',
        name: 'Pacific Sardine',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 120,
        maxWeightGrams: 850,
        difficulty: 0.86,
        fishRunBias: 0.72,
        gemValue: 15,
        xpValue: 9,
        rarity: 'common',
        description: 'Compact blue-backed coastal runner with a row of dark flank spots.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#0c4a6e',
        colorAccent: '#bae6fd',
      },
      {
        itemId: 274,
        key: 'fish_blue_runner_jack',
        name: 'Blue Runner Jack',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 450,
        maxWeightGrams: 3200,
        difficulty: 0.96,
        fishRunBias: 0.84,
        gemValue: 20,
        xpValue: 11,
        rarity: 'common',
        description: 'Hard-fighting coastal jack with scute-armored tail keels and brassy flanks.',
        colorPrimary: '#2563eb',
        colorSecondary: '#1e3a8a',
        colorAccent: '#fde047',
      },
      {
        itemId: 275,
        key: 'fish_red_snapper',
        name: 'Red Snapper',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 1200,
        maxWeightGrams: 9500,
        difficulty: 1.14,
        fishRunBias: 0.96,
        gemValue: 38,
        xpValue: 16,
        rarity: 'uncommon',
        description: 'Vibrant scarlet reef snapper known for stubborn headshakes near rocky ledges.',
        colorPrimary: '#ef4444',
        colorSecondary: '#991b1b',
        colorAccent: '#fecaca',
      },
      {
        itemId: 276,
        key: 'fish_mahi_mahi',
        name: 'Mahi-Mahi',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 3000,
        maxWeightGrams: 18000,
        difficulty: 1.24,
        fishRunBias: 1.15,
        gemValue: 48,
        xpValue: 20,
        rarity: 'uncommon',
        description: 'Blazing emerald-and-gold open-water acrobat capable of sudden directional bursts.',
        colorPrimary: '#10b981',
        colorSecondary: '#047857',
        colorAccent: '#fde047',
      },
      {
        itemId: 277,
        key: 'fish_yellowfin_tuna',
        name: 'Yellowfin Tuna',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 8000,
        maxWeightGrams: 65000,
        difficulty: 1.44,
        fishRunBias: 1.35,
        gemValue: 82,
        xpValue: 28,
        rarity: 'rare',
        description: 'Torpedo-shaped pelagic powerhouse with bright sickle fins and relentless runs.',
        colorPrimary: '#2563eb',
        colorSecondary: '#0f172a',
        colorAccent: '#facc15',
      },
      {
        itemId: 278,
        key: 'fish_swordfish',
        name: 'Swordfish',
        depth: 2,
        biteChancePct: 3.5,
        minWeightGrams: 25000,
        maxWeightGrams: 180000,
        difficulty: 1.68,
        fishRunBias: 1.56,
        gemValue: 165,
        xpValue: 48,
        rarity: 'epic',
        description: 'Apex oceanic billfish that executes scorching cross-bar dashes.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#1e293b',
        colorAccent: '#e0f2fe',
      },
      {
        itemId: 279,
        key: 'fish_blue_marlin',
        name: 'Blue Marlin',
        depth: 2,
        biteChancePct: 1.5,
        minWeightGrams: 45000,
        maxWeightGrams: 380000,
        difficulty: 1.95,
        fishRunBias: 1.80,
        gemValue: 340,
        xpValue: 88,
        rarity: 'legendary',
        description: 'Sovereign cobalt billfish of the open ocean crowned with an electric-blue dorsal sail.',
        colorPrimary: '#1d4ed8',
        colorSecondary: '#172554',
        colorAccent: '#38bdf8',
      },
    ],
  },
  {
    depth: 3,
    label: 'Darkdepth Water',
    sizeChances: { tiny: 12, small: 22, medium: 30, large: 22, huge: 14 },
    // 7 Species: Common x2 (25% each = 50%), Uncommon x2 (15% each = 30%), Rare x1 (15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 280,
        key: 'fish_sablefish',
        name: 'Sablefish',
        depth: 3,
        biteChancePct: 25.0,
        minWeightGrams: 1500,
        maxWeightGrams: 12000,
        difficulty: 1.32,
        fishRunBias: 1.15,
        gemValue: 42,
        xpValue: 18,
        rarity: 'common',
        description: 'Silky charcoal-black trench dweller prized across midnight-zone fisheries.',
        colorPrimary: '#475569',
        colorSecondary: '#0f172a',
        colorAccent: '#94a3b8',
      },
      {
        itemId: 281,
        key: 'fish_fangtooth',
        name: 'Fangtooth',
        depth: 3,
        biteChancePct: 25.0,
        minWeightGrams: 180,
        maxWeightGrams: 950,
        difficulty: 1.38,
        fishRunBias: 1.22,
        gemValue: 46,
        xpValue: 20,
        rarity: 'common',
        description: 'Armored bathypelagic ambush predator sporting oversized needle-sharp fangs.',
        colorPrimary: '#52525b',
        colorSecondary: '#18181b',
        colorAccent: '#fef08a',
      },
      {
        itemId: 282,
        key: 'fish_black_swallower',
        name: 'Black Swallower',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 220,
        maxWeightGrams: 1400,
        difficulty: 1.56,
        fishRunBias: 1.42,
        gemValue: 78,
        xpValue: 30,
        rarity: 'uncommon',
        description: 'Eerie obsidian hunter of lightless depths with erratic midnight-zone darts.',
        colorPrimary: '#312e81',
        colorSecondary: '#09090b',
        colorAccent: '#a78bfa',
      },
      {
        itemId: 283,
        key: 'fish_blobfish',
        name: 'Blobfish',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 600,
        maxWeightGrams: 4200,
        difficulty: 1.52,
        fishRunBias: 1.35,
        gemValue: 82,
        xpValue: 32,
        rarity: 'uncommon',
        description: 'Gelatinous high-pressure deep-trench resident drifting just above the sea floor.',
        colorPrimary: '#f9a8d4',
        colorSecondary: '#9d174d',
        colorAccent: '#fdf2f8',
      },
      {
        itemId: 284,
        key: 'fish_deep_sea_anglerfish',
        name: 'Deep-Sea Anglerfish',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 1200,
        maxWeightGrams: 18000,
        difficulty: 1.76,
        fishRunBias: 1.62,
        gemValue: 140,
        xpValue: 48,
        rarity: 'rare',
        description: 'Bioluminescent abyssal stalker wielding a glowing esca lure in pitch-black water.',
        colorPrimary: '#4c1d95',
        colorSecondary: '#1e1b4b',
        colorAccent: '#38bdf8',
      },
      {
        itemId: 285,
        key: 'fish_vampire_squid',
        name: 'Vampire Squid',
        depth: 3,
        biteChancePct: 3.5,
        minWeightGrams: 800,
        maxWeightGrams: 4500,
        difficulty: 1.96,
        fishRunBias: 1.82,
        gemValue: 260,
        xpValue: 74,
        rarity: 'epic',
        description: 'Velvet-crimson phylogenetic relic flashing bioluminescent photophores during runs.',
        colorPrimary: '#be123c',
        colorSecondary: '#4c0519',
        colorAccent: '#67e8f9',
      },
      {
        itemId: 286,
        key: 'fish_coelacanth',
        name: 'Coelacanth',
        depth: 3,
        biteChancePct: 1.5,
        minWeightGrams: 28000,
        maxWeightGrams: 95000,
        difficulty: 2.22,
        fishRunBias: 2.05,
        gemValue: 520,
        xpValue: 130,
        rarity: 'legendary',
        description: 'Legendary living fossil plated in sapphire cosmoid scales from the deepest abyssal caves.',
        colorPrimary: '#1d4ed8',
        colorSecondary: '#172554',
        colorAccent: '#93c5fd',
      },
    ],
  },
];

export const DEFAULT_FISHING_SYSTEM_CONFIG: FishingSystemConfig = {
  rods: DEFAULT_FISHING_RODS,
  baits: DEFAULT_FISHING_BAITS,
  depths: DEFAULT_FISHING_DEPTHS,
  minigame: { ...FISHING_MINIGAME_CONFIG, handling_tier_zone_widths: { ...FISHING_MINIGAME_CONFIG.handling_tier_zone_widths } },
};

export function cloneFishingSystemConfig(cfg: FishingSystemConfig): FishingSystemConfig {
  return JSON.parse(JSON.stringify(cfg)) as FishingSystemConfig;
}

export function cloneDefaultFishingSystem(): FishingSystemConfig {
  return cloneFishingSystemConfig(DEFAULT_FISHING_SYSTEM_CONFIG);
}

export function sanitizeFishingSystemConfig(raw?: Partial<FishingSystemConfig> | null): FishingSystemConfig {
  const base = cloneDefaultFishingSystem();
  if (!raw || typeof raw !== 'object') return base;

  const rods = Array.isArray(raw.rods) && raw.rods.length >= 3
    ? base.rods.map((def, i) => {
        const src = raw.rods!.find((r) => r && r.itemId === def.itemId) ?? raw.rods![i];
        if (!src || typeof src !== 'object') return def;
        const handling: RodHandlingTier =
          src.handlingTier === 'poor' ||
          src.handlingTier === 'average' ||
          src.handlingTier === 'good' ||
          src.handlingTier === 'excellent' ||
          src.handlingTier === 'master'
            ? src.handlingTier
            : def.handlingTier;
        return {
          ...def,
          maxDepth: Math.max(1, Math.min(3, Math.round(Number(src.maxDepth) || def.maxDepth))) as 1 | 2 | 3,
          reelerReflex: Math.max(0.1, Math.min(3, Number(src.reelerReflex) || def.reelerReflex)),
          dragStrength: Math.max(0.2, Math.min(4, Number(src.dragStrength) || def.dragStrength)),
          handlingTier: handling,
        };
      })
    : base.rods;

  const baits = Array.isArray(raw.baits) && raw.baits.length === 12
    ? base.baits.map((def, i) => {
        const src = raw.baits!.find((b) => b && b.itemId === def.itemId) ?? raw.baits![i];
        if (!src || typeof src !== 'object') return def;
        return {
          ...def,
          intendedDepth: Math.max(1, Math.min(3, Math.round(Number(src.intendedDepth) || def.intendedDepth))) as 1 | 2 | 3,
          bigFishMagnet: Math.max(0, Math.min(2, Number(src.bigFishMagnet ?? def.bigFishMagnet))),
          exoticFilter: Math.max(0, Math.min(2, Number(src.exoticFilter ?? def.exoticFilter))),
          depthFalloffFactor: Math.max(0.1, Math.min(1, Number(src.depthFalloffFactor) || def.depthFalloffFactor)),
          gemPrice: Math.max(1, Math.round(Number(src.gemPrice) || def.gemPrice)),
        };
      })
    : base.baits;

  const depths = Array.isArray(raw.depths) && raw.depths.length === 3
    ? base.depths.map((defDepth) => {
        const srcDepth = raw.depths!.find((d) => d && d.depth === defDepth.depth);
        if (!srcDepth || typeof srcDepth !== 'object') return defDepth;
        const sc = srcDepth.sizeChances ?? defDepth.sizeChances;
        const mergedSpecies = defDepth.species.map((defSp) => {
          const srcSp = Array.isArray(srcDepth.species)
            ? srcDepth.species.find((s) => s && s.itemId === defSp.itemId)
            : undefined;
          if (!srcSp || typeof srcSp !== 'object') return defSp;
          const minW = Math.max(10, Math.round(Number(srcSp.minWeightGrams) || defSp.minWeightGrams));
          const maxW = Math.max(minW, Math.round(Number(srcSp.maxWeightGrams) || defSp.maxWeightGrams));
          return {
            ...defSp,
            biteChancePct: Math.max(0, Number(srcSp.biteChancePct ?? defSp.biteChancePct)),
            minWeightGrams: minW,
            maxWeightGrams: maxW,
            difficulty: Math.max(0.2, Math.min(3.5, Number(srcSp.difficulty) || defSp.difficulty)),
            fishRunBias: Math.max(0.1, Math.min(3.5, Number(srcSp.fishRunBias) || defSp.fishRunBias)),
            gemValue: Math.max(1, Math.round(Number(srcSp.gemValue) || defSp.gemValue)),
          };
        });
        return {
          ...defDepth,
          sizeChances: {
            tiny: Math.max(0, Number(sc.tiny ?? defDepth.sizeChances.tiny)),
            small: Math.max(0, Number(sc.small ?? defDepth.sizeChances.small)),
            medium: Math.max(0, Number(sc.medium ?? defDepth.sizeChances.medium)),
            large: Math.max(0, Number(sc.large ?? defDepth.sizeChances.large)),
            huge: Math.max(0, Number(sc.huge ?? defDepth.sizeChances.huge)),
          },
          species: normalizeSpeciesPercentages(mergedSpecies),
        };
      })
    : base.depths;

  const mg = raw.minigame && typeof raw.minigame === 'object' ? raw.minigame : base.minigame;
  const hw = mg.handling_tier_zone_widths ?? base.minigame.handling_tier_zone_widths;
  const hrs =
    mg.handling_tier_reticle_speed_multipliers ??
    base.minigame.handling_tier_reticle_speed_multipliers;
  const hrl =
    mg.handling_tier_reeling_speed_multipliers ??
    base.minigame.handling_tier_reeling_speed_multipliers;
  const rawDepthWaits = mg.depth_wait_limits_sec ?? base.minigame.depth_wait_limits_sec;
  const depthWaits = {} as DepthWaitLimitsByDepth;
  for (const d of [1, 2, 3, 4, 5, 6] as const) {
    const defLim = base.minigame.depth_wait_limits_sec[d];
    const srcLim = rawDepthWaits?.[d];
    const minSec = Math.max(1, Math.min(120, Number(srcLim?.minSec) || defLim.minSec));
    const maxSec = Math.max(minSec + 1, Math.min(180, Number(srcLim?.maxSec) || defLim.maxSec));
    depthWaits[d] = { minSec, maxSec };
  }

  return {
    rods,
    baits,
    depths,
    minigame: {
      ...base.minigame,
      ...mg,
      depth_wait_limits_sec: depthWaits,
      handling_tier_zone_widths: {
        poor: Math.max(0.08, Math.min(0.5, Number(hw.poor) || base.minigame.handling_tier_zone_widths.poor)),
        average: Math.max(0.08, Math.min(0.5, Number(hw.average) || base.minigame.handling_tier_zone_widths.average)),
        good: Math.max(0.08, Math.min(0.5, Number(hw.good) || base.minigame.handling_tier_zone_widths.good)),
        excellent: Math.max(0.08, Math.min(0.5, Number(hw.excellent) || base.minigame.handling_tier_zone_widths.excellent)),
        master: Math.max(0.08, Math.min(0.55, Number(hw.master) || base.minigame.handling_tier_zone_widths.master)),
      },
      handling_tier_reticle_speed_multipliers: {
        poor: Math.max(0.4, Math.min(2.5, Number(hrs.poor) || base.minigame.handling_tier_reticle_speed_multipliers.poor)),
        average: Math.max(0.4, Math.min(2.5, Number(hrs.average) || base.minigame.handling_tier_reticle_speed_multipliers.average)),
        good: Math.max(0.4, Math.min(2.5, Number(hrs.good) || base.minigame.handling_tier_reticle_speed_multipliers.good)),
        excellent: Math.max(0.4, Math.min(2.5, Number(hrs.excellent) || base.minigame.handling_tier_reticle_speed_multipliers.excellent)),
        master: Math.max(0.4, Math.min(2.5, Number(hrs.master) || base.minigame.handling_tier_reticle_speed_multipliers.master)),
      },
      handling_tier_reeling_speed_multipliers: {
        poor: Math.max(0.4, Math.min(2.5, Number(hrl.poor) || base.minigame.handling_tier_reeling_speed_multipliers.poor)),
        average: Math.max(0.4, Math.min(2.5, Number(hrl.average) || base.minigame.handling_tier_reeling_speed_multipliers.average)),
        good: Math.max(0.4, Math.min(2.5, Number(hrl.good) || base.minigame.handling_tier_reeling_speed_multipliers.good)),
        excellent: Math.max(0.4, Math.min(2.5, Number(hrl.excellent) || base.minigame.handling_tier_reeling_speed_multipliers.excellent)),
        master: Math.max(0.4, Math.min(2.5, Number(hrl.master) || base.minigame.handling_tier_reeling_speed_multipliers.master)),
      },
    },
  };
}

// ============================================================================
// 4. LOOKUP HELPERS & PURE ECOLOGY / WATER TYPE / WEIGHT MATH
// ============================================================================

export const ALL_FISHING_BAIT_IDS: ReadonlySet<number> = new Set(
  DEFAULT_FISHING_BAITS.map((b) => b.itemId)
);

export const ALL_FISHING_FISH_IDS: ReadonlySet<number> = new Set(
  DEFAULT_FISHING_DEPTHS.flatMap((d) => d.species.map((s) => s.itemId))
);

export const ALL_FISHING_ROD_IDS: ReadonlySet<number> = new Set([
  ...DEFAULT_FISHING_RODS.map((r) => r.itemId),
  ITEM_IDS.COMPETITIVE_FISHING_ROD,
  ITEM_IDS.REINFORCED_STRONGMAN_ROD,
  ITEM_IDS.UNIVERSAL_MASTER_ROD,
]);

export function isFishingBaitItem(itemId: number): boolean {
  return ALL_FISHING_BAIT_IDS.has(itemId);
}

export function isBaitItem(itemId: number): boolean {
  return ALL_FISHING_BAIT_IDS.has(itemId);
}

export function isFishingFishItem(itemId: number): boolean {
  return ALL_FISHING_FISH_IDS.has(itemId);
}

export function isFishItem(itemId: number): boolean {
  return ALL_FISHING_FISH_IDS.has(itemId);
}

export function isFishingRodItem(itemId: number): boolean {
  return ALL_FISHING_ROD_IDS.has(itemId);
}

export function getRodProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingRodProfile | null {
  const direct = config.rods.find((r) => r.itemId === itemId);
  if (direct) return direct;
  // Map legacy rod IDs (138..140) to the 3 water-tier rods (1..3)
  if (itemId === ITEM_IDS.COMPETITIVE_FISHING_ROD) return config.rods[0] ?? null;
  if (itemId === ITEM_IDS.REINFORCED_STRONGMAN_ROD) return config.rods[1] ?? null;
  if (itemId === ITEM_IDS.UNIVERSAL_MASTER_ROD) return config.rods[2] ?? null;
  return null;
}

export function getBaitProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingBaitProfile | null {
  return config.baits.find((b) => b.itemId === itemId) ?? null;
}

export function getFishSpeciesProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingFishSpecies | null {
  for (const d of config.depths) {
    const found = d.species.find((s) => s.itemId === itemId);
    if (found) return found;
  }
  return null;
}

export function getDepthConfig(
  depth: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingDepthConfig {
  const clamped = Math.max(1, Math.min(3, Math.round(depth || 1)));
  return config.depths.find((d) => d.depth === clamped) ?? config.depths[0];
}

export interface WaterColumnMeasurement {
  isWaterSurface: boolean;
  fluidType: 0 | 1 | 2;
  /** Water tier index (1 = Shallow Water, 2 = Ocean Water, 3 = Darkdepth Water) */
  waterColumnTiles: number;
  /** Water tier pool (1 = Shallow Water, 2 = Ocean Water, 3 = Darkdepth Water) */
  poolDepth: number;
  /** Connected water tile count for bite_wait_rate modulation */
  connectedArea: number;
}

/**
 * Checks whether (tx, ty) is a valid unoccupied liquid surface tile and resolves its Water Type Pool:
 * - Depth is meaningless; the Water Type Block determines the catch pool:
 *   - 1 = Shallow Water (ITEM_IDS.WATER_SOURCE / fluidType 1)
 *   - 2 = Ocean Water (ITEM_IDS.OCEAN_WATER / fluidType 3)
 *   - 3 = Darkdepth Water (ITEM_IDS.DARKDEPTH_WATER / fluidType 4)
 * - Acid (ITEM_IDS.ACID_SOURCE / fluidType 2) returns fluidType: 2 (non-fishable hazard).
 */
export function measureWaterColumnDepth(
  world: WorldState,
  tx: number,
  ty: number,
  maxScan = 320
): WaterColumnMeasurement {
  const w = world.width || 100;
  const h = world.height || 60;
  if (tx < 0 || tx >= w || ty < 0 || ty >= h) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0, connectedArea: 0 };
  }

  const { fluidType, fluidLevel } = ensureFluidArrays(world);
  const classifyTile = (x: number, y: number): { kind: 0 | 1 | 2; waterTier: 0 | 1 | 2 | 3 } => {
    if (x < 0 || x >= w || y < 0 || y >= h) return { kind: 0, waterTier: 0 };
    const idx = y * w + x;
    const fg = world.fg[idx];
    const ft = fluidType[idx];
    const fl = fluidLevel[idx];
    if (fg === ITEM_IDS.DARKDEPTH_WATER || (ft === 4 && fl > 0)) {
      return { kind: 1, waterTier: 3 };
    }
    if (fg === ITEM_IDS.OCEAN_WATER || (ft === 3 && fl > 0)) {
      return { kind: 1, waterTier: 2 };
    }
    if (fg === ITEM_IDS.WATER_SOURCE || (ft === 1 && fl > 0)) {
      return { kind: 1, waterTier: 1 };
    }
    if (fg === ITEM_IDS.ACID_SOURCE || (ft === 2 && fl > 0)) {
      return { kind: 2, waterTier: 0 };
    }
    return { kind: 0, waterTier: 0 };
  };

  const target = classifyTile(tx, ty);
  if (target.kind === 0) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0, connectedArea: 0 };
  }

  // Surface check: tile directly above must not be liquid and must not be a solid blocking tile
  const above = ty > 0 ? classifyTile(tx, ty - 1) : { kind: 0 as const, waterTier: 0 as const };
  const aboveFgId = ty > 0 ? world.fg[(ty - 1) * w + tx] : 0;
  const aboveSolid = aboveFgId !== 0 && getItemDef(aboveFgId)?.collision === 'solid';
  const isSurface = above.kind === 0 && !aboveSolid;

  // Bounded BFS for connected liquid area of the same water tier
  const startIdx = ty * w + tx;
  const visited = new Set<number>([startIdx]);
  const queue: Array<[number, number]> = [[tx, ty]];
  while (queue.length > 0 && visited.size < maxScan) {
    const [cx, cy] = queue.shift()!;
    const neighbors: Array<[number, number]> = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited.has(nIdx)) continue;
      const nCell = classifyTile(nx, ny);
      if (nCell.kind === target.kind && (target.kind === 2 || nCell.waterTier === target.waterTier)) {
        visited.add(nIdx);
        queue.push([nx, ny]);
      }
    }
  }

  const poolDepth = target.kind === 1 ? target.waterTier : 1;
  return {
    isWaterSurface: isSurface,
    fluidType: target.kind,
    waterColumnTiles: poolDepth,
    poolDepth,
    connectedArea: visited.size,
  };
}

/**
 * Resolves the active water tier for a cast.
 * Higher-tier rods can fish in lower-tier water (`rodMaxDepth >= waterTier`),
 * and the catch pool is always determined by the water block type (`waterTier`).
 */
export function computeAutoFloaterDepth(waterColumnTiles: number, rodMaxDepth: number): number {
  const waterTier = Math.max(1, Math.min(3, Math.floor(waterColumnTiles || 1)));
  const rodCap = Math.max(1, Math.min(3, Math.floor(rodMaxDepth || 1)));
  return Math.min(waterTier, rodCap);
}

/**
 * Bait depth attenuation: every depth step away from intendedDepth (both shallower and deeper)
 * reduces bait modifier effectiveness by a factor of falloffFactor (default 0.5 = half per step).
 */
export function computeBaitDepthFalloff(
  effectiveDepth: number,
  intendedDepth: number,
  falloffFactor = 0.5
): number {
  const dist = Math.abs(Math.round(effectiveDepth) - Math.round(intendedDepth));
  const clampedFalloff = Math.max(0.05, Math.min(1, falloffFactor));
  return Math.pow(clampedFalloff, dist);
}

/**
 * Normalizes an array of positive species bite percentages so they sum strictly to 100.0%.
 */
export function normalizeSpeciesPercentages(
  species: FishingFishSpecies[]
): FishingFishSpecies[] {
  if (species.length === 0) return [];
  const total = species.reduce((sum, s) => sum + Math.max(0, Number(s.biteChancePct) || 0), 0);
  if (total <= 0) {
    const even = Number((100 / species.length).toFixed(2));
    return species.map((s, idx) => ({
      ...s,
      biteChancePct: idx === species.length - 1 ? Number((100 - even * (species.length - 1)).toFixed(2)) : even,
    }));
  }
  let running = 0;
  return species.map((s, idx) => {
    if (idx === species.length - 1) {
      return { ...s, biteChancePct: Math.max(0, Number((100 - running).toFixed(2))) };
    }
    const pct = Number(((Math.max(0, Number(s.biteChancePct) || 0) / total) * 100).toFixed(2));
    running += pct;
    return { ...s, biteChancePct: pct };
  });
}

/**
 * Applies the bait's effective Exotic Filter modifier (already depth-attenuated) to a depth's
 * species list, boosting rarer (lower base-chance) species while keeping total strictly 100%.
 */
export function computeAdjustedSpeciesChances(
  species: FishingFishSpecies[],
  effectiveExoticFilter: number
): Array<{ species: FishingFishSpecies; chancePct: number }> {
  const normalized = normalizeSpeciesPercentages(species);
  if (normalized.length <= 1 || effectiveExoticFilter <= 0) {
    return normalized.map((s) => ({ species: s, chancePct: s.biteChancePct }));
  }

  const boost = Math.max(0, Math.min(1.5, effectiveExoticFilter));
  // Sort indices from most common (0) to rarest (n-1)
  const sorted = [...normalized].sort((a, b) => b.biteChancePct - a.biteChancePct);
  const maxPct = sorted[0].biteChancePct;
  const minPct = sorted[sorted.length - 1].biteChancePct;
  const span = Math.max(0.001, maxPct - minPct);

  // Rarer species (closer to minPct) receive higher relative weight multiplier; common species attenuate slightly
  const rawWeights = normalized.map((s) => {
    const rarityRank01 = (maxPct - s.biteChancePct) / span; // 0 for most common, 1 for rarest
    const multiplier = 1 + boost * (rarityRank01 * 1.45 - 0.35);
    return Math.max(0.5, s.biteChancePct * Math.max(0.25, multiplier));
  });

  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0);
  let accPct = 0;
  return normalized.map((s, idx) => {
    if (idx === normalized.length - 1) {
      return { species: s, chancePct: Math.max(0, Number((100 - accPct).toFixed(4))) };
    }
    const pct = Number(((rawWeights[idx] / weightSum) * 100).toFixed(4));
    accPct += pct;
    return { species: s, chancePct: pct };
  });
}

export function rollSpeciesForDepth(
  depthConfig: FishingDepthConfig,
  effectiveExoticFilter: number,
  rng: () => number = Math.random
): FishingFishSpecies {
  const adjusted = computeAdjustedSpeciesChances(depthConfig.species, effectiveExoticFilter);
  const roll = Math.max(0, Math.min(0.9999999, rng())) * 100;
  let cursor = 0;
  for (const entry of adjusted) {
    cursor += entry.chancePct;
    if (roll <= cursor) return entry.species;
  }
  return adjusted[adjusted.length - 1].species;
}

const SIZE_TIER_ORDER: FishSizeTier[] = ['tiny', 'small', 'medium', 'large', 'huge'];

export const FISH_SIZE_LABELS: Record<FishSizeTier, string> = {
  tiny: 'Tiny',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  huge: 'Huge',
};

/**
 * 5 visual scale states for fish textures (all fit cleanly inside slot & modal containers).
 */
export const FISH_VISUAL_SIZE_SCALES: Record<FishSizeTier, number> = {
  tiny: 0.56,
  small: 0.68,
  medium: 0.80,
  large: 0.92,
  huge: 1.00,
};

export function getFishVisualScale(sizeTier?: FishSizeTier | null): number {
  if (!sizeTier) return FISH_VISUAL_SIZE_SCALES.medium;
  return FISH_VISUAL_SIZE_SCALES[sizeTier] ?? FISH_VISUAL_SIZE_SCALES.medium;
}

export function getFishSizeLabel(sizeTier?: FishSizeTier | null): string {
  if (!sizeTier) return FISH_SIZE_LABELS.medium;
  return FISH_SIZE_LABELS[sizeTier] ?? FISH_SIZE_LABELS.medium;
}

/**
 * Formats the Successful Catch display title strictly as:
 *   `<Species Name> (<Size Label>) <0.00kg>`
 * e.g. `Bluegill (Large) 0.85kg`
 */
export function formatFishCatchTitle(
  name: string,
  sizeTier?: FishSizeTier | null,
  weightGrams?: number | null
): string {
  const label = getFishSizeLabel(sizeTier);
  const weight = formatFishWeight(weightGrams);
  return `${name} (${label}) ${weight}`;
}

export interface SpeciesWeightRange {
  tier: FishSizeTier;
  label: string;
  minGrams: number;
  maxGrams: number;
}

/**
 * Returns the 5 species-specific gram ranges (`tiny`, `small`, `medium`, `large`, `huge`)
 * partitioning a species' custom `[minWeightGrams, maxWeightGrams]` scale.
 * Heavier trophy species use a slightly steeper top-heavy curve than small panfish.
 */
export function getSpeciesWeightRanges(
  species: FishingFishSpecies
): Record<FishSizeTier, SpeciesWeightRange> {
  const minG = Math.max(1, Math.round(species.minWeightGrams));
  const maxG = Math.max(minG + 4, Math.round(species.maxWeightGrams));
  const span = maxG - minG;
  // Species-specific skew exponent based on weight ratio & depth (1.00 for small panfish -> ~1.22 for giant apex fish)
  const weightRatio = maxG / Math.max(1, minG);
  const skew = Math.max(0.95, Math.min(1.24, 0.94 + Math.log10(Math.max(2, weightRatio)) * 0.14 + (species.depth - 1) * 0.02));
  const cutFracs = [0, 0.20, 0.42, 0.68, 0.88, 1.0].map((f) => Math.pow(f, skew));

  const bounds = cutFracs.map((f, idx) => {
    if (idx === 0) return minG;
    if (idx === cutFracs.length - 1) return maxG;
    return Math.max(minG, Math.min(maxG, Math.round(minG + span * f)));
  });

  // Guarantee strictly monotonic non-overlapping ranges across all 5 tiers
  for (let i = 1; i < bounds.length - 1; i++) {
    if (bounds[i] <= bounds[i - 1]) {
      bounds[i] = Math.min(maxG - (bounds.length - 1 - i), bounds[i - 1] + 1);
    }
  }

  return {
    tiny: { tier: 'tiny', label: 'Tiny', minGrams: bounds[0], maxGrams: bounds[1] },
    small: { tier: 'small', label: 'Small', minGrams: bounds[1] + 1, maxGrams: bounds[2] },
    medium: { tier: 'medium', label: 'Medium', minGrams: bounds[2] + 1, maxGrams: bounds[3] },
    large: { tier: 'large', label: 'Large', minGrams: bounds[3] + 1, maxGrams: bounds[4] },
    huge: { tier: 'huge', label: 'Huge', minGrams: bounds[4] + 1, maxGrams: bounds[5] },
  };
}

/**
 * Classifies an exact gram weight into its species-specific size tier (`tiny` .. `huge`).
 */
export function getFishSizeTierForWeight(
  species: FishingFishSpecies,
  weightGrams: number
): FishSizeTier {
  const ranges = getSpeciesWeightRanges(species);
  const w = Math.round(weightGrams);
  if (w <= ranges.tiny.maxGrams) return 'tiny';
  if (w <= ranges.small.maxGrams) return 'small';
  if (w <= ranges.medium.maxGrams) return 'medium';
  if (w <= ranges.large.maxGrams) return 'large';
  return 'huge';
}

/**
 * Computes species-specific size difficulty multipliers for catching a fish.
 * Larger sizes are strictly harder to catch, and species with higher base difficulty,
 * deeper habitats, or heavier top-end weights escalate more steeply across Tiny -> Huge.
 */
export function computeSpeciesSizeDifficultyMultiplier(
  species: FishingFishSpecies | null | undefined,
  sizeTier?: FishSizeTier | null
): { moveSpeedMult: number; runProbMult: number; dampingPenalty: number } {
  const tierIdx = sizeTier ? SIZE_TIER_ORDER.indexOf(sizeTier) : 2;
  const centeredStep = (tierIdx >= 0 ? tierIdx : 2) - 2; // -2 (tiny), -1 (small), 0 (medium), +1 (large), +2 (huge)
  const spDifficulty = species?.difficulty ?? 1.0;
  const spDepth = species?.depth ?? 1;
  const weightSpanFactor = species
    ? Math.min(1.5, Math.log10(Math.max(10, species.maxWeightGrams)) / 3.2)
    : 0.7;

  // Species-specific sensitivity slope: gentle for small D1 panfish (~0.06/step), steep for D5-D6 apex fish (~0.17/step)
  const speciesSlope = 0.045 + spDifficulty * 0.036 + (spDepth - 1) * 0.011 + weightSpanFactor * 0.018;
  const moveSpeedMult = Math.max(0.72, Math.min(1.55, 1 + centeredStep * speciesSlope));
  const runProbMult = Math.max(0.65, Math.min(1.70, 1 + centeredStep * (speciesSlope * 1.25)));
  const dampingPenalty = Math.max(0.78, Math.min(1.18, 1 - centeredStep * (speciesSlope * 0.45)));

  return {
    moveSpeedMult: Number(moveSpeedMult.toFixed(3)),
    runProbMult: Number(runProbMult.toFixed(3)),
    dampingPenalty: Number(dampingPenalty.toFixed(3)),
  };
}

/**
 * Rolls a fish's size tier and exact gram weight within its species' custom 5-tier weight ranges.
 * effectiveBigFishMagnet shifts probability mass upward from tiny/small into large/huge.
 */
export function rollFishWeightAndTier(
  species: FishingFishSpecies,
  sizeChances: DepthSizeChances,
  effectiveBigFishMagnet: number,
  rng: () => number = Math.random
): { weightGrams: number; sizeTier: FishSizeTier } {
  const boost = Math.max(0, Math.min(1.5, effectiveBigFishMagnet));
  const raw: Record<FishSizeTier, number> = {
    tiny: Math.max(0.5, sizeChances.tiny * Math.max(0.25, 1 - boost * 0.55)),
    small: Math.max(0.5, sizeChances.small * Math.max(0.35, 1 - boost * 0.30)),
    medium: Math.max(0.5, sizeChances.medium * (1 + boost * 0.08)),
    large: Math.max(0.5, sizeChances.large * (1 + boost * 0.75)),
    huge: Math.max(0.5, sizeChances.huge * (1 + boost * 1.35)),
  };
  const total = SIZE_TIER_ORDER.reduce((sum, t) => sum + raw[t], 0);
  const r = Math.max(0, Math.min(0.9999999, rng())) * total;
  let cursor = 0;
  let chosenTier: FishSizeTier = 'medium';
  for (const tier of SIZE_TIER_ORDER) {
    cursor += raw[tier];
    if (r <= cursor) {
      chosenTier = tier;
      break;
    }
  }
  const range = getSpeciesWeightRanges(species)[chosenTier];
  const innerT = Math.max(0, Math.min(1, rng()));
  const weightGrams = Math.max(
    range.minGrams,
    Math.min(range.maxGrams, Math.round(range.minGrams + (range.maxGrams - range.minGrams) * innerT))
  );
  return { weightGrams, sizeTier: chosenTier };
}

/**
 * Validates that (tx, ty) is a surface water tile within <= 2 blocks (Chebyshev grid distance)
 * of the player's standing anchor tile. Shared identically by client targeting and server cast validation.
 */
export function isWithinFishingCastRange(
  player: { x: number; y: number; width?: number; height?: number },
  tx: number,
  ty: number,
  maxRangeTiles = FISHING_CAST_MAX_RANGE_TILES
): boolean {
  const pw = player.width ?? PLAYER_WIDTH;
  const ph = player.height ?? PLAYER_HEIGHT;
  const anchorTx = Math.floor((player.x + pw * 0.5) / TILE_SIZE);
  const anchorTy = Math.floor((player.y + ph - 1) / TILE_SIZE);
  return Math.abs(tx - anchorTx) <= maxRangeTiles && Math.abs(ty - anchorTy) <= maxRangeTiles;
}

export type FishSizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface FishSizeBadgeSpec {
  code: FishSizeCode;
  tier: FishSizeTier;
  rank: number;
  textColor: string;
  bgColor: string;
  borderColor: string;
  badgeClass: string;
}

const FISH_SIZE_BADGE_MAP: Record<FishSizeTier, FishSizeBadgeSpec> = {
  tiny: {
    code: 'XS',
    tier: 'tiny',
    rank: 1,
    textColor: '#cbd5e1',
    bgColor: '#1e293b',
    borderColor: '#64748b',
    badgeClass: 'bg-[#1e293b]/95 border-[#64748b]/80 text-[#cbd5e1]',
  },
  small: {
    code: 'S',
    tier: 'small',
    rank: 2,
    textColor: '#7dd3fc',
    bgColor: '#0c2748',
    borderColor: '#38bdf8',
    badgeClass: 'bg-[#0c2748]/95 border-[#38bdf8]/80 text-[#7dd3fc]',
  },
  medium: {
    code: 'M',
    tier: 'medium',
    rank: 3,
    textColor: '#6ee7b7',
    bgColor: '#062c22',
    borderColor: '#34d399',
    badgeClass: 'bg-[#062c22]/95 border-[#34d399]/80 text-[#6ee7b7]',
  },
  large: {
    code: 'L',
    tier: 'large',
    rank: 4,
    textColor: '#fde047',
    bgColor: '#3b2506',
    borderColor: '#f5b942',
    badgeClass: 'bg-[#3b2506]/95 border-[#f5b942]/85 text-[#fde047]',
  },
  huge: {
    code: 'XL',
    tier: 'huge',
    rank: 5,
    textColor: '#f9a8d4',
    bgColor: '#3b0724',
    borderColor: '#f472b6',
    badgeClass: 'bg-[#3b0724]/95 border-[#f472b6]/85 text-[#f9a8d4]',
  },
};

export function normalizeFishSizeTier(sizeTier?: FishSizeTier | null): FishSizeTier {
  if (sizeTier === 'tiny' || sizeTier === 'small' || sizeTier === 'medium' || sizeTier === 'large' || sizeTier === 'huge') {
    return sizeTier;
  }
  return 'medium';
}

export function getFishSizeCode(sizeTier?: FishSizeTier | null): FishSizeCode {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)].code;
}

export function getFishSizeRank(sizeTier?: FishSizeTier | null): number {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)].rank;
}

export function getFishSizeBadgeSpec(sizeTier?: FishSizeTier | null): FishSizeBadgeSpec {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)];
}

/**
 * Formats a fish weight strictly in kilograms with 2 decimal places (e.g., 0.42kg, 14.65kg).
 * Never displays grams directly.
 */
export function formatFishWeight(grams: number | undefined | null): string {
  const g = Math.max(1, Math.round(Number(grams) || 0));
  const kg = g / 1000;
  return `${kg.toFixed(2)}kg`;
}

/**
 * Formats a fish weight precisely in kilograms with 3 decimal places (X.xxxkg, e.g., 0.420kg, 14.650kg)
 * for high-precision Catch Card display.
 */
export function formatFishWeightPrecise(grams: number | undefined | null): string {
  const g = Math.max(1, Math.round(Number(grams) || 0));
  const kg = g / 1000;
  return `${kg.toFixed(3)}kg`;
}

/**
 * Appraises a caught fish's gem value based on its species base value and rolled weight percentile.
 */
export function appraiseFishGemValue(species: FishingFishSpecies, weightGrams: number): number {
  const span = Math.max(1, species.maxWeightGrams - species.minWeightGrams);
  const frac = Math.max(0, Math.min(1, (weightGrams - species.minWeightGrams) / span));
  return Math.max(1, Math.round(species.gemValue * (0.75 + frac * 1.15)));
}

/**
 * Resolves an individual caught fish slot's unique Gem catch value from its stored fishGemValue
 * or deterministically from its species and weightGrams.
 */
export function getIndividualFishGemValue(
  itemId: number,
  weightGrams?: number,
  storedGemValue?: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): number {
  if (typeof storedGemValue === 'number' && Number.isFinite(storedGemValue) && storedGemValue > 0) {
    return Math.round(storedGemValue);
  }
  const species = getFishSpeciesProfile(itemId, config);
  if (!species) return 10;
  const effectiveWeight =
    typeof weightGrams === 'number' && weightGrams > 0
      ? weightGrams
      : Math.round((species.minWeightGrams + species.maxWeightGrams) / 2);
  return appraiseFishGemValue(species, effectiveWeight);
}

/**
 * Computes the external FishingModifiers struct connecting Rods (including 5-level Handling Quality),
 * Baits, Pool Area, and Species + Species-Specific Size Difficulty cleanly into FishingMinigameController.
 */
export function buildFishingModifiers(params: {
  rod: FishingRodProfile;
  rodUpgradeLevel?: 1 | 2 | 3;
  /** Individual rod Handling Quality level (1..5); fresh rods start at 1. */
  rodHandlingQuality?: RodHandlingQualityLevel;
  bait: FishingBaitProfile;
  effectiveDepth: number;
  connectedArea: number;
  species?: FishingFishSpecies | null;
  sizeTier?: FishSizeTier;
  config?: FishingMinigameConfig;
  pullingMultiplierByUpgrade?: [number, number, number];
}): FishingModifiers {
  const cfg = params.config ?? FISHING_MINIGAME_CONFIG;
  const upgIdx = Math.max(0, Math.min(2, (params.rodUpgradeLevel ?? 1) - 1));
  const upgMult = params.pullingMultiplierByUpgrade?.[upgIdx] ?? (upgIdx === 0 ? 1 : upgIdx === 1 ? 1.18 : 1.36);

  const effectiveHandlingTier: RodHandlingTier =
    typeof params.rodHandlingQuality === 'number'
      ? handlingQualityLevelToTier(params.rodHandlingQuality)
      : params.rod.handlingTier;

  const falloff = computeBaitDepthFalloff(
    params.effectiveDepth,
    params.bait.intendedDepth,
    params.bait.depthFalloffFactor
  );
  const areaBonus = Math.min(0.45, Math.sqrt(Math.max(1, params.connectedArea)) * 0.04);
  const baitMatchBonus = falloff * (params.bait.pairRank === 2 ? 0.25 : 0.12);

  // Higher Reeler Reflex = smoother, less erratic fish movement without flattening depth progression
  const reflexDampen = Math.max(0.62, Math.min(1.25, 1.18 - params.rod.reelerReflex * 0.28));
  const speciesDiff = params.species?.difficulty ?? 1.0;
  const sizeDiff = computeSpeciesSizeDifficultyMultiplier(params.species, params.sizeTier);

  // Higher Drag Strength = faster catch progress fill & better resistance damping
  const effectiveDrag = params.rod.dragStrength * (1 + (upgMult - 1) * 0.35);

  // 5-Level Rod Handling Quality directly governs target zone width, sideways maneuvering speed, and reeling speed
  const baseZoneWidth = cfg.handling_tier_zone_widths[effectiveHandlingTier] ?? 0.27;
  const zoneWidth = Math.max(0.16, Math.min(0.54, baseZoneWidth + upgIdx * 0.015));

  const handlingReticleMult =
    cfg.handling_tier_reticle_speed_multipliers?.[effectiveHandlingTier] ?? 1.0;
  const handlingReelingMult =
    cfg.handling_tier_reeling_speed_multipliers?.[effectiveHandlingTier] ?? 1.0;

  // Rod tier also contributes a subtle baseline power lift while Handling Quality Lv 1..5 drives the main scaling
  const rodPowerFactor = 0.94 + (params.rod.rodType - 1) * 0.03;
  const reticleSpeedMult = Math.max(0.55, Math.min(2.2, handlingReticleMult * rodPowerFactor));
  const progressFillRate = Math.max(
    0.55,
    Math.min(3.2, (0.76 + effectiveDrag * 0.36) * handlingReelingMult)
  );

  const depthChallengeStep = Math.max(0, Math.min(5, Math.round(params.effectiveDepth || 1) - 1));
  const depthSpeedScale = 1 + depthChallengeStep * 0.11;
  const depthRunScale = 1 + depthChallengeStep * 0.14;
  const baseFishSpeed = Math.max(0.45, speciesDiff * reflexDampen * sizeDiff.moveSpeedMult);
  const baseRunProb = Math.max(
    0.4,
    (params.species?.fishRunBias ?? 1.0) * sizeDiff.runProbMult * (1.08 - params.rod.reelerReflex * 0.14)
  );

  return {
    target_zone_width: Number(zoneWidth.toFixed(4)),
    reticle_speed_multiplier: Number(reticleSpeedMult.toFixed(3)),
    fish_resistance_damping: Number(
      Math.max(0.55, Math.min(2.6, effectiveDrag * sizeDiff.dampingPenalty)).toFixed(3)
    ),
    progress_fill_rate: Number(progressFillRate.toFixed(3)),
    fish_move_speed: Number(Math.min(2.35, baseFishSpeed * depthSpeedScale).toFixed(3)),
    fish_run_probability: Number(Math.min(2.8, baseRunProb * depthRunScale).toFixed(3)),
    strike_window_duration: Number(
      Math.max(1.2, cfg.base_strike_window_sec + (params.rod.reelerReflex - 0.45) * 0.35).toFixed(2)
    ),
    bite_wait_rate: Number(Math.max(0.6, Math.min(3.0, 1 + areaBonus + baitMatchBonus)).toFixed(3)),
    small_bite_sensitivity: Number(Math.max(0.1, Math.min(1.0, 0.5 + params.rod.reelerReflex * 0.25)).toFixed(3)),
    prevent_lure_stolen: params.rod.rodType === 6 && upgIdx >= 2,
  };
}

export function getDepthWaitLimits(
  config: FishingMinigameConfig,
  effectiveDepth = 1
): DepthWaitLimit {
  const depthKey = Math.max(1, Math.min(6, Math.round(effectiveDepth || 1))) as 1 | 2 | 3 | 4 | 5 | 6;
  const preset =
    config.depth_wait_limits_sec?.[depthKey] ?? DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey];
  const minSec = Math.max(1, Number(preset?.minSec) || DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey].minSec);
  const maxSec = Math.max(minSec + 0.5, Number(preset?.maxSec) || DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey].maxSec);
  return { minSec, maxSec };
}

/**
 * Rolls a random bite waiting time strictly within the preset [minSec, maxSec] limits for the cast depth.
 * Deeper depths have strictly longer preset waiting ranges. Bait match & pool size gently bias the roll
 * inside the preset interval without ever breaking below minSec or above maxSec.
 */
export function rollBiteWaitSeconds(
  config: FishingMinigameConfig,
  modifiers: FishingModifiers,
  effectiveDepth = 1,
  rng: () => number = Math.random
): number {
  const { minSec, maxSec } = getDepthWaitLimits(config, effectiveDepth);
  const rate = Math.max(0.7, Math.min(2.2, modifiers.bite_wait_rate || 1));
  const sens = Math.max(0, Math.min(1, modifiers.small_bite_sensitivity || 0.5));
  // Exponent > 1 slightly favors the lower half of [minSec, maxSec] when bait/pool rate is strong, while remaining 100% random inside [minSec, maxSec]
  const skewExp = Math.max(0.8, Math.min(1.85, 0.92 + (rate - 1) * 0.45 + sens * 0.12));
  const rawU = Math.max(0, Math.min(0.999999, rng()));
  const biasedU = Math.pow(rawU, skewExp);
  const rolled = minSec + (maxSec - minSec) * biasedU;
  return Number(Math.max(minSec, Math.min(maxSec, rolled)).toFixed(2));
}

// ============================================================================
// 5. DECOUPLED 5-PHASE FISHING MINIGAME FINITE STATE MACHINE
//    Strict Pixel Worlds mobile-touch rules & anti-drift guardrails:
//    - Horizontal tracking bar [0..1] ONLY
//    - Momentum reticle physics (accel + drag + wall clamp)
//    - Manual Land gate at 100% (no auto-catch, reverts to REELING if < 1.0)
//    - Premature Land tap safety guardrail when catchProgress < 1.0
//    - Non-fish instant catches bypass REELING immediately on Hook tap
// ============================================================================

export type FishingPhase =
  | 'IDLE_READY'
  | 'WAITING'
  | 'STRIKE_WINDOW'
  | 'REELING'
  | 'LAND_READY';

export interface FishingMinigameSnapshot {
  phase: FishingPhase;
  bobberTx: number;
  bobberTy: number;
  effectiveDepth: number;
  facing: -1 | 1;
  /** Remaining wait timer seconds in WAITING */
  waitRemainingSec: number;
  /** Remaining reaction seconds in STRIKE_WINDOW */
  strikeRemainingSec: number;
  strikeTotalSec: number;
  /** Normalized fish position on Top Bar [0..1] */
  fishPos: number;
  /** Fish horizontal velocity (sign determines sprite facing flip) */
  fishVel: number;
  fishFacing: -1 | 1;
  /** Normalized green target zone center on Top Bar [0..1] */
  reticlePos: number;
  /** Reticle horizontal velocity */
  reticleVel: number;
  /** Normalized width of green target zone [0..1] */
  targetZoneWidth: number;
  /** True when Fish Icon is inside Green Target Zone */
  overlapping: boolean;
  /** Normalized catch progress on Bottom Bar [0..1] */
  catchProgress: number;
  /** Active Fish Run surge state */
  fishRunActive: boolean;
  fishRunRemainingSec: number;
  /** Continuous off-target stress timer during Fish Run */
  fishRunStressSec: number;
  /** Pending or hooked bite payload */
  bitePayload: FishingBitePayload | null;
  /** Most recent terminal outcome message for UI feedback */
  lastEvent:
    | null
    | 'cast_started'
    | 'early_cancel'
    | 'lure_stolen'
    | 'missed_strike'
    | 'instant_catch'
    | 'fish_lost'
    | 'line_snap'
    | 'catch_landed';
}

export interface FishingStepResult {
  snapshot: FishingMinigameSnapshot;
  /** Signals external inventory layer whether a lure should be consumed on this transition */
  consumeLure: boolean;
  /** Signals external system that an item/fish should be awarded */
  awardPayload?: FishingBitePayload;
}

export class FishingMinigameController {
  private config: FishingMinigameConfig;
  private modifiers: FishingModifiers;
  private hooks: FishingAudioHooks;
  private rng: () => number;

  private phase: FishingPhase = 'IDLE_READY';
  private bobberTx = 0;
  private bobberTy = 0;
  private effectiveDepth = 1;
  private facing: -1 | 1 = 1;

  private waitRemainingSec = 0;
  private strikeRemainingSec = 0;
  private strikeTotalSec = 0;

  private fishPos = 0.5;
  private fishVel = 0;
  private fishFacing: -1 | 1 = 1;
  private fishTargetPos = 0.5;
  private fishAiDecisionTimer = 0;
  private fishPauseTimer = 0;
  private fishThrashPhase = 0;
  private fishFeintTimer = 0;
  private fishBehaviorMode: 'cruise' | 'dash' | 'feint' | 'thrash' = 'cruise';
  private fishDesiredVel = 0;
  private fishAccel = 0;

  private reticlePos = 0.5;
  private reticleVel = 0;
  private reticleAccel = 0;
  private inputLeft = false;
  private inputRight = false;
  private analogAxis: number | null = null;

  private catchProgress = 0;
  private overlapping = true;
  private fishRunActive = false;
  private fishRunRemainingSec = 0;
  private fishRunCooldownSec = 2.0;
  private fishRunStressSec = 0;

  private bitePayload: FishingBitePayload | null = null;
  private lureConsumedThisCast = false;
  private lastEvent: FishingMinigameSnapshot['lastEvent'] = null;
  private frameListeners = new Set<(snap: FishingMinigameSnapshot) => void>();

  constructor(opts?: {
    config?: FishingMinigameConfig;
    modifiers?: FishingModifiers;
    hooks?: FishingAudioHooks;
    rng?: () => number;
  }) {
    this.config = opts?.config
      ? {
          ...opts.config,
          handling_tier_zone_widths: { ...opts.config.handling_tier_zone_widths },
          handling_tier_reticle_speed_multipliers: {
            ...FISHING_MINIGAME_CONFIG.handling_tier_reticle_speed_multipliers,
            ...(opts.config.handling_tier_reticle_speed_multipliers ?? {}),
          },
          handling_tier_reeling_speed_multipliers: {
            ...FISHING_MINIGAME_CONFIG.handling_tier_reeling_speed_multipliers,
            ...(opts.config.handling_tier_reeling_speed_multipliers ?? {}),
          },
        }
      : {
          ...FISHING_MINIGAME_CONFIG,
          handling_tier_zone_widths: { ...FISHING_MINIGAME_CONFIG.handling_tier_zone_widths },
          handling_tier_reticle_speed_multipliers: {
            ...FISHING_MINIGAME_CONFIG.handling_tier_reticle_speed_multipliers,
          },
          handling_tier_reeling_speed_multipliers: {
            ...FISHING_MINIGAME_CONFIG.handling_tier_reeling_speed_multipliers,
          },
        };
    this.modifiers = opts?.modifiers ?? {
      target_zone_width: this.config.handling_tier_zone_widths.average,
      reticle_speed_multiplier: 1.0,
      fish_resistance_damping: 1.0,
      progress_fill_rate: 1.0,
      fish_move_speed: 1.0,
      fish_run_probability: 1.0,
      strike_window_duration: this.config.base_strike_window_sec,
      bite_wait_rate: 1.0,
      small_bite_sensitivity: 0.7,
      prevent_lure_stolen: false,
    };
    this.hooks = opts?.hooks ?? {};
    this.rng = opts?.rng ?? Math.random;
  }

  public subscribeFrame(listener: (snap: FishingMinigameSnapshot) => void): () => void {
    this.frameListeners.add(listener);
    return () => {
      this.frameListeners.delete(listener);
    };
  }

  private notifyFrameListeners(snap: FishingMinigameSnapshot): void {
    for (const listener of this.frameListeners) {
      listener(snap);
    }
  }

  public updateConfig(config: FishingMinigameConfig): void {
    this.config = {
      ...config,
      handling_tier_zone_widths: { ...config.handling_tier_zone_widths },
      handling_tier_reticle_speed_multipliers: {
        ...FISHING_MINIGAME_CONFIG.handling_tier_reticle_speed_multipliers,
        ...(config.handling_tier_reticle_speed_multipliers ?? {}),
      },
      handling_tier_reeling_speed_multipliers: {
        ...FISHING_MINIGAME_CONFIG.handling_tier_reeling_speed_multipliers,
        ...(config.handling_tier_reeling_speed_multipliers ?? {}),
      },
    };
  }

  public updateModifiers(modifiers: FishingModifiers): void {
    this.modifiers = { ...modifiers };
  }

  public setHooks(hooks: FishingAudioHooks): void {
    this.hooks = hooks;
  }

  public getPhase(): FishingPhase {
    return this.phase;
  }

  public setTrackInput(left: boolean, right: boolean): void {
    this.inputLeft = left;
    this.inputRight = right;
  }

  public setAnalogInput(axis: number | null): void {
    if (axis === null || !Number.isFinite(axis)) {
      this.analogAxis = null;
      return;
    }
    this.analogAxis = Math.max(-1, Math.min(1, axis));
  }

  public getSnapshot(): FishingMinigameSnapshot {
    return {
      phase: this.phase,
      bobberTx: this.bobberTx,
      bobberTy: this.bobberTy,
      effectiveDepth: this.effectiveDepth,
      facing: this.facing,
      waitRemainingSec: this.waitRemainingSec,
      strikeRemainingSec: this.strikeRemainingSec,
      strikeTotalSec: this.strikeTotalSec,
      fishPos: this.fishPos,
      fishVel: this.fishVel,
      fishFacing: this.fishFacing,
      reticlePos: this.reticlePos,
      reticleVel: this.reticleVel,
      targetZoneWidth: this.modifiers.target_zone_width,
      overlapping: this.overlapping,
      catchProgress: this.catchProgress,
      fishRunActive: this.fishRunActive,
      fishRunRemainingSec: this.fishRunRemainingSec,
      fishRunStressSec: this.fishRunStressSec,
      bitePayload: this.bitePayload,
      lastEvent: this.lastEvent,
    };
  }

  /**
   * PHASE 1 -> PHASE 2: Start casting at a valid water surface tile.
   */
  public startCast(opts: {
    bobberTx: number;
    bobberTy: number;
    effectiveDepth: number;
    facing: -1 | 1;
    modifiers?: FishingModifiers;
    /** Optional server-provided wait duration override; otherwise rolls from config + bite_wait_rate */
    waitDurationSec?: number;
    /** Optional pre-rolled server bitePayload so client can enter STRIKE_WINDOW with zero network lag */
    bitePayload?: FishingBitePayload | null;
    /** True when server already consumed the lure upon cast_fishing */
    lureAlreadyConsumed?: boolean;
  }): FishingStepResult {
    if (opts.modifiers) {
      this.modifiers = { ...opts.modifiers };
    }
    this.bobberTx = opts.bobberTx;
    this.bobberTy = opts.bobberTy;
    this.effectiveDepth = opts.effectiveDepth;
    this.facing = opts.facing;
    this.bitePayload = opts.bitePayload ?? null;
    this.inputLeft = false;
    this.inputRight = false;
    this.analogAxis = null;
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunStressSec = 0;
    this.catchProgress = 0;

    this.waitRemainingSec =
      typeof opts.waitDurationSec === 'number' && opts.waitDurationSec >= 0
        ? opts.waitDurationSec
        : rollBiteWaitSeconds(this.config, this.modifiers, this.effectiveDepth, this.rng);

    this.phase = 'WAITING';
    this.lastEvent = 'cast_started';

    const shouldConsumeNow = !opts.lureAlreadyConsumed && this.config.consume_lure_on_cast_start;
    this.lureConsumedThisCast = Boolean(opts.lureAlreadyConsumed || shouldConsumeNow);

    this.hooks.onCastStart?.({
      bobberTx: this.bobberTx,
      bobberTy: this.bobberTy,
      depth: this.effectiveDepth,
    });
    this.hooks.onWaitLoopStart?.();

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: shouldConsumeNow };
  }

  /**
   * Early cancel while WAITING (e.g., player moves away with joystick/keyboard).
   */
  public cancelEarly(): FishingStepResult {
    if (this.phase !== 'WAITING') {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }
    this.hooks.onWaitLoopStop?.();
    const shouldConsume = !this.lureConsumedThisCast && this.config.consume_lure_on_early_cancel;
    if (shouldConsume) this.lureConsumedThisCast = true;
    this.resetToIdle('early_cancel');
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: shouldConsume };
  }

  /**
   * External trigger (e.g., authoritative server bite packet) OR local wait expiration
   * advancing PHASE 2 (WAITING) -> PHASE 3 (STRIKE_WINDOW).
   */
  public triggerBite(payload: FishingBitePayload): FishingStepResult {
    if (this.phase !== 'WAITING') {
      if (this.phase === 'STRIKE_WINDOW' || this.phase === 'REELING' || this.phase === 'LAND_READY') {
        this.bitePayload = payload;
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }
    this.hooks.onWaitLoopStop?.();
    this.bitePayload = payload;

    // Branch A (if trigger === "on_bite"): Lure Stolen check
    if (
      this.config.lure_stolen_trigger === 'on_bite' &&
      !this.modifiers.prevent_lure_stolen &&
      this.rng() < this.config.base_lure_stolen_chance
    ) {
      const consume = !this.lureConsumedThisCast;
      this.lureConsumedThisCast = true;
      this.hooks.onLureStolen?.();
      this.resetToIdle('lure_stolen');
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: consume };
    }

    const windowSec = Math.max(
      0.5,
      this.modifiers.strike_window_duration || this.config.base_strike_window_sec
    );
    this.strikeTotalSec = windowSec;
    this.strikeRemainingSec = windowSec;
    this.phase = 'STRIKE_WINDOW';
    this.hooks.onStrikeAppear?.(payload);
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  /**
   * Bottom-Right Contextual Action Button tap:
   * - In STRIKE_WINDOW: attempts to Hook (Branch A lure stolen, Branch C instant-catch, Branch D live fish reel)
   * - In REELING (catchProgress < 1.0): SAFETY GUARDRAIL — safely ignored!
   * - In LAND_READY (catchProgress >= 1.0): manual Land/Catch resolution!
   */
  public pressActionButton(): FishingStepResult {
    // PHASE 3: STRIKE_WINDOW -> Hook
    if (this.phase === 'STRIKE_WINDOW' && this.bitePayload) {
      const payload = this.bitePayload;

      // Branch A (if trigger === "on_hook"): Lure Stolen check
      if (
        this.config.lure_stolen_trigger === 'on_hook' &&
        !this.modifiers.prevent_lure_stolen &&
        this.rng() < this.config.base_lure_stolen_chance
      ) {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onLureStolen?.();
        this.resetToIdle('lure_stolen');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }

      // Branch C: Instant-Catch Non-Fish Item (bypasses dual-bar reeling completely!)
      if (payload.kind === 'instant_item') {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onHookSuccess?.(payload);
        this.resetToIdle('instant_catch');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return {
          snapshot: snap,
          consumeLure: consume,
          awardPayload: payload,
        };
      }

      // Branch D: Live Fish Hooked -> Enter PHASE 4 (REELING)
      this.hooks.onHookSuccess?.(payload);
      this.phase = 'REELING';
      this.catchProgress = Math.max(0.05, Math.min(0.95, this.config.initial_progress_ratio));
      this.fishPos = 0.5;
      const hookDepthStep = Math.max(0, Math.min(5, (this.effectiveDepth || 1) - 1));
      this.fishVel = (this.rng() < 0.5 ? -1 : 1) * (0.28 + hookDepthStep * 0.06);
      this.fishDesiredVel = this.fishVel;
      this.fishAccel = 0;
      this.fishFacing = this.fishVel >= 0 ? 1 : -1;
      this.fishTargetPos = Math.max(0.12, Math.min(0.88, this.fishPos + this.fishFacing * (0.24 + hookDepthStep * 0.04)));
      this.fishAiDecisionTimer = Math.max(0.28, 0.50 - hookDepthStep * 0.04);
      this.fishPauseTimer = 0;
      this.fishThrashPhase = this.rng() * Math.PI * 2;
      this.fishFeintTimer = 0;
      this.fishBehaviorMode = hookDepthStep >= 2 ? 'dash' : 'cruise';
      this.reticlePos = 0.5;
      this.reticleVel = 0;
      this.reticleAccel = 0;
      this.overlapping = true;
      this.fishRunActive = false;
      this.fishRunRemainingSec = 0;
      this.fishRunCooldownSec = Math.max(1.0, 2.2 - hookDepthStep * 0.22 + this.rng() * 1.1);
      this.fishRunStressSec = 0;
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // SAFETY GUARDRAIL: Ignore premature Land taps while catchProgress < 1.0
    if (this.phase === 'REELING' || this.catchProgress < 1.0) {
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // PHASE 5: LAND_READY manual Land gate
    if (this.phase === 'LAND_READY' && this.catchProgress >= 1.0 && this.bitePayload) {
      const landed = this.bitePayload;
      const consume = !this.lureConsumedThisCast;
      this.lureConsumedThisCast = true;
      this.hooks.onCatchLanded?.(landed);
      this.resetToIdle('catch_landed');
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return {
        snapshot: snap,
        consumeLure: consume,
        awardPayload: landed,
      };
    }

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  /**
   * Advances the fishing FSM by dt seconds.
   * When waitResolveBite is supplied, local WAITING expiry automatically calls triggerBite(waitResolveBite()).
   */
  public step(
    rawDt: number,
    waitResolveBite?: () => FishingBitePayload
  ): FishingStepResult {
    const dt = Math.max(0, Math.min(0.1, rawDt));
    if (dt === 0 || this.phase === 'IDLE_READY') {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }

    // PHASE 2: WAITING
    if (this.phase === 'WAITING') {
      this.waitRemainingSec = Math.max(0, this.waitRemainingSec - dt);
      if (this.waitRemainingSec <= 0) {
        const resolved = waitResolveBite ? waitResolveBite() : this.bitePayload;
        if (resolved) {
          return this.triggerBite(resolved);
        }
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // PHASE 3: STRIKE_WINDOW countdown
    if (this.phase === 'STRIKE_WINDOW') {
      this.strikeRemainingSec = Math.max(0, this.strikeRemainingSec - dt);
      if (this.strikeRemainingSec <= 0) {
        const consume = !this.lureConsumedThisCast && this.config.consume_lure_on_missed_strike;
        if (consume) this.lureConsumedThisCast = true;
        this.resetToIdle('missed_strike');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // PHASE 4 (REELING) & PHASE 5 (LAND_READY — fish AI & tracking stay live!)
    if (this.phase === 'REELING' || this.phase === 'LAND_READY') {
      const depthStep = Math.max(0, Math.min(5, (this.effectiveDepth || 1) - 1)); // 0 (D1) .. 5 (D6)
      // Gentle residual depth curve (buildFishingModifiers already applies depthSpeedScale — avoid harsh double multiplication)
      const depthSpeedMult = 1 + depthStep * 0.03; // 1.00x (D1) -> 1.15x (D6)
      const depthDecisionScale = Math.max(0.76, 1 - depthStep * 0.045);
      const depthDrainMult = 1 + depthStep * 0.12; // 1.0x (D1) -> 1.6x (D6)

      // 1. Update Fish Run surges (smooth sweeping runs with clear reaction time)
      if (this.fishRunActive) {
        this.fishRunRemainingSec -= dt;
        if (this.fishRunRemainingSec <= 0) {
          this.fishRunActive = false;
          this.fishRunRemainingSec = 0;
          this.fishRunStressSec = 0;
          this.fishRunCooldownSec = Math.max(1.35, 2.5 - depthStep * 0.18 + this.rng() * 1.35);
          this.hooks.onFishRunEnd?.();
        }
      } else {
        this.fishRunCooldownSec -= dt;
        if (this.fishRunCooldownSec <= 0) {
          const runChance = Math.min(
            0.84,
            (0.26 + depthStep * 0.055) * Math.max(0.25, this.modifiers.fish_run_probability)
          );
          if (this.rng() < runChance) {
            this.fishRunActive = true;
            this.fishRunRemainingSec = Math.max(
              0.95,
              this.config.fish_run_duration_sec * (1 + depthStep * 0.06)
            );
            this.fishRunStressSec = 0;
            this.fishBehaviorMode = 'dash';
            // Launch smooth cross-bar sweep away from player reticle
            const fleeRight = this.reticlePos <= 0.5 ? this.rng() < 0.72 : this.rng() < 0.28;
            this.fishTargetPos = fleeRight
              ? 0.76 + this.rng() * 0.16
              : 0.08 + this.rng() * 0.16;
            this.fishPauseTimer = 0;
            this.fishFeintTimer =
              depthStep >= 3 && this.rng() < 0.24 ? Math.max(0.58, this.fishRunRemainingSec * 0.58) : 0;
            this.fishAiDecisionTimer = Math.max(0.62, this.fishRunRemainingSec * 0.65);
            this.hooks.onFishRunStart?.();
          } else {
            this.fishRunCooldownSec = Math.max(1.0, 1.5 - depthStep * 0.09 + this.rng() * 0.85);
          }
        }
      }

      // 2. Choose smooth AI steering targets (readable sweeping paths without abrupt whiplash turns)
      if (this.fishPauseTimer > 0 && !this.fishRunActive) {
        this.fishPauseTimer -= dt;
      } else {
        if (this.fishFeintTimer > 0) {
          this.fishFeintTimer -= dt;
          if (this.fishFeintTimer <= 0) {
            const reverseSpan = 0.22 + depthStep * 0.03 + this.rng() * 0.18;
            const revDir = this.fishVel >= 0 ? -1 : 1;
            this.fishTargetPos = Math.max(
              0.08,
              Math.min(0.92, this.fishPos + revDir * reverseSpan)
            );
            this.fishBehaviorMode = 'dash';
          }
        }

        this.fishAiDecisionTimer -= dt;
        const distToTarget = this.fishTargetPos - this.fishPos;
        if (this.fishAiDecisionTimer <= 0 || Math.abs(distToTarget) < 0.045) {
          const roll = this.rng();
          const pauseChance = Math.max(0.08, 0.18 - depthStep * 0.015);
          const feintChance = 0.08 + depthStep * 0.025;
          const thrashChance = 0.14 + depthStep * 0.03;

          if (!this.fishRunActive && roll < pauseChance) {
            this.fishPauseTimer = (0.24 + this.rng() * 0.26) * depthDecisionScale;
            this.fishBehaviorMode = 'cruise';
            this.fishAiDecisionTimer = this.fishPauseTimer + 0.45 * depthDecisionScale;
          } else if (roll < pauseChance + feintChance) {
            this.fishBehaviorMode = 'feint';
            const goRight = this.fishPos < 0.5 ? this.rng() < 0.72 : this.rng() < 0.28;
            this.fishTargetPos = goRight ? 0.66 + this.rng() * 0.25 : 0.09 + this.rng() * 0.25;
            const dur = (0.76 + this.rng() * 0.42) * depthDecisionScale;
            this.fishFeintTimer = Math.max(0.45, dur * 0.54);
            this.fishAiDecisionTimer = dur;
          } else if (roll < pauseChance + feintChance + thrashChance) {
            this.fishBehaviorMode = 'thrash';
            const awayFromReticle = this.fishPos >= this.reticlePos ? 1 : -1;
            const span = 0.24 + this.rng() * 0.28;
            this.fishTargetPos = Math.max(
              0.08,
              Math.min(0.92, this.fishPos + awayFromReticle * span)
            );
            this.fishAiDecisionTimer = (0.68 + this.rng() * 0.48) * depthDecisionScale;
          } else {
            this.fishBehaviorMode = 'dash';
            this.fishTargetPos =
              this.fishPos < 0.5 ? 0.58 + this.rng() * 0.32 : 0.10 + this.rng() * 0.32;
            this.fishAiDecisionTimer = (0.72 + this.rng() * 0.50) * depthDecisionScale;
          }
        }
      }

      // 3. Sub-stepped Second-Order Inertia & Momentum Physics (smooth U-turns & reactable peak speed)
      const damping = Math.max(0.5, this.modifiers.fish_resistance_damping);
      const baseSpeed =
        (0.39 * Math.max(0.36, Math.min(2.35, this.modifiers.fish_move_speed)) * depthSpeedMult) /
        Math.pow(damping, 0.30);
      const runBoost = Math.max(1.12, Math.min(1.42, this.config.fish_run_speed_multiplier * 0.88 + depthStep * 0.025));
      const speedMult = this.fishRunActive
        ? runBoost
        : this.fishBehaviorMode === 'dash'
          ? 1.08
          : this.fishBehaviorMode === 'thrash'
            ? 1.04
            : 0.96;
      const maxFishSpeedCap = this.fishRunActive ? 0.96 : 0.78;
      const maxFishSpeed = Math.max(0.24, Math.min(maxFishSpeedCap, baseSpeed * speedMult));

      const reticleSpeedMult = Math.max(0.35, this.modifiers.reticle_speed_multiplier ?? 1.0);
      const effectiveAccel = this.config.reticle_accel * reticleSpeedMult;
      const maxR = Math.max(0.1, this.config.reticle_max_speed * reticleSpeedMult);
      const halfZone = Math.max(0.04, Math.min(0.45, this.modifiers.target_zone_width * 0.5));
      const dir =
        this.analogAxis !== null
          ? Math.max(-1, Math.min(1, this.analogAxis))
          : (this.inputRight ? 1 : 0) - (this.inputLeft ? 1 : 0);

      const subSteps = Math.max(1, Math.min(8, Math.ceil(dt / 0.0125)));
      const subDt = dt / subSteps;

      const fishInertiaMass = Math.max(1.05, (1.28 + depthStep * 0.05) * Math.pow(damping, 0.38));
      const fishSteeringStiffness = Math.min(
        4.2,
        ((this.fishRunActive ? 3.5 : 2.7) *
          (1 + depthStep * 0.05) *
          Math.min(1.75, Math.max(0.65, this.modifiers.fish_move_speed * 0.75))) /
          fishInertiaMass
      );
      const intentSlewRate = (this.fishRunActive ? 3.3 : 2.35) + depthStep * 0.16;
      const waveFreq = 1.65 + depthStep * 0.24;

      for (let s = 0; s < subSteps; s++) {
        // --- 3A. Fish fluid momentum integration ---
        this.fishThrashPhase += subDt * waveFreq;

        let targetDesiredVel = 0;
        if (this.fishPauseTimer > 0 && !this.fishRunActive) {
          targetDesiredVel = 0;
        } else {
          const steerError = this.fishTargetPos - this.fishPos;
          const smoothSteer = Math.tanh(steerError * (2.6 + depthStep * 0.22));
          targetDesiredVel = smoothSteer * maxFishSpeed;

          // Gentle low-frequency swim cadence (smooth fluid weaves, zero choppy zig-zags)
          const waveWeight =
            this.fishBehaviorMode === 'thrash'
              ? 0.12
              : this.fishRunActive && depthStep >= 2
                ? 0.09
                : 0.05;
          const swimWave =
            (Math.sin(this.fishThrashPhase) + 0.4 * Math.sin(this.fishThrashPhase * 1.618)) * 0.65;
          targetDesiredVel += swimWave * waveWeight * maxFishSpeed;

          // Soft natural boundary turn-away buffer near bar ends [0.03..0.15] and [0.85..0.97]
          if (this.fishPos < 0.15) {
            const wallProx = (0.15 - this.fishPos) / 0.12;
            targetDesiredVel += wallProx * wallProx * maxFishSpeed * 1.05;
            if (this.fishVel < 0) {
              this.fishVel *= Math.exp(-12.0 * wallProx * subDt);
            }
          } else if (this.fishPos > 0.85) {
            const wallProx = (this.fishPos - 0.85) / 0.12;
            targetDesiredVel -= wallProx * wallProx * maxFishSpeed * 1.05;
            if (this.fishVel > 0) {
              this.fishVel *= Math.exp(-12.0 * wallProx * subDt);
            }
          }

          const velCap = maxFishSpeed * 1.06;
          targetDesiredVel = Math.max(-velCap, Math.min(velCap, targetDesiredVel));
        }

        // Smooth C1 intent ramp -> second-order inertial acceleration -> velocity with water drag
        this.fishDesiredVel +=
          (targetDesiredVel - this.fishDesiredVel) * (1 - Math.exp(-intentSlewRate * subDt));
        const rawFishForce = (this.fishDesiredVel - this.fishVel) * fishSteeringStiffness;
        this.fishAccel += (rawFishForce - this.fishAccel) * (1 - Math.exp(-7.5 * subDt));
        this.fishVel += this.fishAccel * subDt;
        this.fishVel *= Math.exp(-0.55 * subDt);
        this.fishPos += this.fishVel * subDt;

        // Gentle cushioned boundary stop without harsh velocity reflection spikes
        if (this.fishPos <= 0.03) {
          this.fishPos = 0.03;
          if (this.fishVel < 0) {
            this.fishVel = 0;
            this.fishAccel = Math.max(0, this.fishAccel * 0.4);
          }
          if (this.fishTargetPos < 0.25) {
            this.fishTargetPos = 0.34 + this.rng() * 0.52;
          }
        } else if (this.fishPos >= 0.97) {
          this.fishPos = 0.97;
          if (this.fishVel > 0) {
            this.fishVel = 0;
            this.fishAccel = Math.min(0, this.fishAccel * 0.4);
          }
          if (this.fishTargetPos > 0.75) {
            this.fishTargetPos = 0.14 + this.rng() * 0.52;
          }
        }

        // --- 3B. Green tracking zone smooth torque & momentum integration ---
        const isSteering = Math.abs(dir) > 0.001;
        if (isSteering) {
          const opposing = dir * this.reticleVel < 0;
          const speedRatio = Math.min(1, Math.abs(this.reticleVel) / maxR);
          const counterTorque = opposing ? 1.48 + speedRatio * 0.44 : 1.0;
          const targetReticleAccel = dir * effectiveAccel * counterTorque;
          this.reticleAccel +=
            (targetReticleAccel - this.reticleAccel) * (1 - Math.exp(-24 * subDt));
          this.reticleVel += this.reticleAccel * subDt;
        } else {
          // Releasing controls cuts motor torque immediately so paddle coasts cleanly on fluid drag
          this.reticleAccel = 0;
        }

        const dragRate = isSteering
          ? this.config.reticle_drag * (0.22 + (1 - Math.abs(dir)) * 0.45)
          : this.config.reticle_drag;
        this.reticleVel *= Math.exp(-dragRate * subDt);
        if (!isSteering && Math.abs(this.reticleVel) < 0.0004) {
          this.reticleVel = 0;
        }
        this.reticleVel = Math.max(-maxR, Math.min(maxR, this.reticleVel));
        this.reticlePos += this.reticleVel * subDt;

        // Soft damped wall cushion at [halfZone, 1 - halfZone]
        if (this.reticlePos <= halfZone) {
          this.reticlePos = halfZone;
          if (this.reticleVel < 0) {
            this.reticleVel = -this.reticleVel * 0.14;
            this.reticleAccel = Math.max(0, this.reticleAccel);
          }
        } else if (this.reticlePos >= 1 - halfZone) {
          this.reticlePos = 1 - halfZone;
          if (this.reticleVel > 0) {
            this.reticleVel = -this.reticleVel * 0.14;
            this.reticleAccel = Math.min(0, this.reticleAccel);
          }
        }
      }

      if (Math.abs(this.fishVel) > 0.015) {
        this.fishFacing = this.fishVel >= 0 ? 1 : -1;
      }

      // 4. Overlap check & Catch Progress update (depth-scaled drain resistance when off-target)
      const dist = Math.abs(this.fishPos - this.reticlePos);
      this.overlapping = dist <= halfZone + 0.018;

      const prevPhase = this.phase;
      if (this.overlapping) {
        const fillRate = this.config.base_fill_rate_per_sec * Math.max(0.2, this.modifiers.progress_fill_rate);
        this.catchProgress = Math.min(1.0, this.catchProgress + fillRate * dt);
        this.fishRunStressSec = Math.max(0, this.fishRunStressSec - dt * 1.8);
      } else {
        const drainMult = (this.fishRunActive ? this.config.fish_run_drain_multiplier : 1.0) * depthDrainMult;
        const drainRate = this.config.base_drain_rate_per_sec * drainMult;
        this.catchProgress = Math.max(0.0, this.catchProgress - drainRate * dt);
        if (this.fishRunActive) {
          this.fishRunStressSec += dt;
        }
      }

      const stress = this.overlapping
        ? 0
        : Math.min(1, 0.35 + (this.fishRunActive ? 0.45 : 0) + (1 - this.catchProgress) * 0.25);
      this.hooks.onReelStateChange?.({
        overlapping: this.overlapping,
        stress,
        fishRunActive: this.fishRunActive,
        catchProgress: this.catchProgress,
      });

      // 5. Phase transitions & failure gates
      if (
        this.fishRunActive &&
        this.fishRunStressSec >= Math.max(0.8, this.config.fish_run_line_snap_stress_sec)
      ) {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onLineSnapOrEscape?.('line_snap');
        this.resetToIdle('line_snap');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }

      if (this.catchProgress <= 0.0) {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onLineSnapOrEscape?.('escaped');
        this.resetToIdle('fish_lost');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }

      if (this.catchProgress >= 1.0) {
        this.phase = 'LAND_READY';
        if (prevPhase !== 'LAND_READY') {
          this.hooks.onLandReady?.();
        }
      } else if (prevPhase === 'LAND_READY' && this.catchProgress < 1.0) {
        // Seamless fallback back to REELING if fish escaped zone before Land tap
        this.phase = 'REELING';
      }
    }

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  public forceReset(): void {
    if (this.phase === 'WAITING') {
      this.hooks.onWaitLoopStop?.();
    }
    this.resetToIdle(null);
    this.notifyFrameListeners(this.getSnapshot());
  }

  private resetToIdle(event: FishingMinigameSnapshot['lastEvent']): void {
    this.phase = 'IDLE_READY';
    this.waitRemainingSec = 0;
    this.strikeRemainingSec = 0;
    this.strikeTotalSec = 0;
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunStressSec = 0;
    this.inputLeft = false;
    this.inputRight = false;
    this.analogAxis = null;
    this.fishDesiredVel = 0;
    this.fishAccel = 0;
    this.reticleVel = 0;
    this.reticleAccel = 0;
    this.catchProgress = 0;
    this.bitePayload = null;
    this.lureConsumedThisCast = false;
    this.lastEvent = event;
  }
}

// ============================================================================
// 8. FISHER SCORE (Fp) LEADERBOARD ENGINE
//    Pure calculation: Rarity Base x Water Depth Modifier x Fish Size Modifier
// ============================================================================

export type FishingScoreRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type FishingWaterDepthTier = 1 | 2 | 3;

/** Baseline Fisher Score (Fp) per caught fish rarity at Depth 1 (Shallow) and default size */
export const FISHING_SCORE_RARITY_BASE_FP: Readonly<Record<FishingScoreRarity, number>> = {
  common: 0.2,
  uncommon: 0.35,
  rare: 0.6,
  epic: 0.85,
  legendary: 1.25,
};

/** Water Depth base modifiers: Depth 1 = 1.00x, Depth 2 = +10% (1.10x), Depth 3 = +25% (1.25x) */
export const FISHING_SCORE_DEPTH_MULTIPLIERS: Readonly<Record<FishingWaterDepthTier, number>> = {
  1: 1.0,
  2: 1.1,
  3: 1.25,
};

/** Caught Fish Size modifiers: Tiny/Small/Medium = 1.00x, Large = +10% (1.10x), Huge = +25% (1.25x) */
export const FISHING_SCORE_SIZE_MULTIPLIERS: Readonly<Record<FishSizeTier, number>> = {
  tiny: 1.0,
  small: 1.0,
  medium: 1.0,
  large: 1.1,
  huge: 1.25,
};

export interface FishingLeaderboardRecord {
  uid: string;
  playerName: string;
  fishingScore: number;
  fishCaught: number;
  updatedAt?: number;
}

export function normalizeFishingWaterDepthTier(depth?: number | null): FishingWaterDepthTier {
  const n = Math.round(Number(depth) || 1);
  if (n >= 3) return 3;
  if (n === 2) return 2;
  return 1;
}

export function roundFishingScoreFp(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 1000) / 1000;
}

/**
 * Calculates exact Fisher Score (Fp) earned for a single successfully caught fish.
 * Formula: rarityBase * depthMultiplier * sizeMultiplier, rounded cleanly to 3 decimals.
 */
export function calculateFishingScoreFp(
  rarity?: string | null,
  waterDepthTier?: number | null,
  sizeTier?: FishSizeTier | null
): number {
  const safeRarity: FishingScoreRarity =
    rarity === 'uncommon' || rarity === 'rare' || rarity === 'epic' || rarity === 'legendary'
      ? rarity
      : 'common';
  const safeDepth = normalizeFishingWaterDepthTier(waterDepthTier);
  const safeSize: FishSizeTier =
    sizeTier === 'tiny' ||
    sizeTier === 'small' ||
    sizeTier === 'medium' ||
    sizeTier === 'large' ||
    sizeTier === 'huge'
      ? sizeTier
      : 'medium';

  const base = FISHING_SCORE_RARITY_BASE_FP[safeRarity];
  const depthMult = FISHING_SCORE_DEPTH_MULTIPLIERS[safeDepth];
  const sizeMult = FISHING_SCORE_SIZE_MULTIPLIERS[safeSize];
  return roundFishingScoreFp(base * depthMult * sizeMult);
}

/** Safely accumulates Fisher Score (Fp) without floating-point drift. */
export function addFishingScoreFp(currentScore: number | undefined | null, deltaFp: number): number {
  const cur = Number.isFinite(Number(currentScore)) ? Math.max(0, Number(currentScore)) : 0;
  const delta = Number.isFinite(Number(deltaFp)) ? Math.max(0, Number(deltaFp)) : 0;
  return roundFishingScoreFp(cur + delta);
}

/** Formats a numeric Fisher Score cleanly for tabular alignment (2 to 3 decimal places). */
export function formatFishingScoreNumber(score: number | undefined | null): string {
  const safe = roundFishingScoreFp(Number(score) || 0);
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
}

/** Ranks leaderboard entries highest-to-lowest by Fishing Score, then fishCaught, then name. */
export function sortFishingLeaderboardEntries<T extends FishingLeaderboardRecord>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    const scoreDiff = roundFishingScoreFp(b.fishingScore) - roundFishingScoreFp(a.fishingScore);
    if (Math.abs(scoreDiff) > 0.0001) return scoreDiff;
    const countDiff = (b.fishCaught || 0) - (a.fishCaught || 0);
    if (countDiff !== 0) return countDiff;
    return a.playerName.localeCompare(b.playerName);
  });
}

