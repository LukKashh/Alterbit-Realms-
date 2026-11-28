export type ItemCategory =
  | 'tool'
  | 'foreground'
  | 'farmable'
  | 'background'
  | 'seed'
  | 'interactive'
  | 'lock'
  | 'wearable'
  | 'fluid'
  | 'material'
  | 'consumable'
  | 'misc';

export type CollisionType = 'none' | 'solid' | 'platform';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type WearableSlot = 'head' | 'face' | 'back' | 'torso' | 'hair' | 'hand' | 'legs' | 'feet' | 'bait';

export type ToolKind = 'fist' | 'wrench' | 'pickaxe' | 'rod' | 'hoe';

export type BiomeBranch = 'starter' | 'desert' | 'arctic' | 'cave' | 'tech';

export type BuffType = 'move_speed' | 'break_speed' | 'luck';

export type WorldSceneryTheme =
  | 'baseline'
  | 'deep_space_station'
  | 'apocalyptic_asteroid_rain'
  | 'event_horizon';

export interface SceneryThemeSpec {
  theme: WorldSceneryTheme;
  orbItemId: number;
  name: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
}

export interface BuffEffect {
  buffType: BuffType;
  label: string;
  bonusPct: number;
  durationMs: number;
}

export interface DropEntry {
  itemId: number;
  chance: number; // 0..1
  minQty: number;
  maxQty: number;
}

export interface ItemDefinition {
  id: number;
  key: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  stackLimit: number;
  collision: CollisionType;
  breakable: boolean;
  hardness: number;
  placeable: boolean;
  tradeable: boolean;
  gemValue: number;
  xpValue: number;
  storePrice?: number;
  producesTileId?: number;
  growthTimeMs?: number;
  seedId?: number;
  wearableSlot?: WearableSlot;
  lockRadius?: number;
  drops?: DropEntry[];
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
  transparent?: boolean;
  growPixelRarity?: number;
  hardnessVerified?: boolean;
  seedDropChance?: number | null;
  seedDropChanceVerified?: boolean;
  gemValueVerified?: boolean;
  treeHarvestYield?: { minBlocks: number; maxBlocks: number; seedChance: number };
  treeHarvestYieldVerified?: boolean;
  bonusHarvestDrops?: DropEntry[];
  bonusHarvestDropsVerified?: boolean;
  referenceNote?: string;
  economyValue?: number | null;
  spliceIngredients?: [number, number];
  biomeBranch?: BiomeBranch;
  fluidKind?: 'water' | 'acid';
  surfaceEffect?: 'ice' | 'bounce' | 'hazard';
  toolKind?: ToolKind;
  toolPower?: number;
  rodType?: 1 | 2 | 3 | 4 | 5 | 6;
  rodUpgradeLevels?: readonly [1, 2, 3];
  fishDepthProfile?: { minDepthLevel: number; maxDepthLevel: number; preferredDepthLevel: number };
  maxDurability?: number;
  repairMaterialId?: number;
  repairQty?: number;
  buffEffect?: BuffEffect;
  farmableTier?: 1 | 2 | 3 | 4 | 5;
  fuelCellVolume?: 1 | 2 | 3 | 4 | 5;
  baitIntendedDepth?: 1 | 2 | 3 | 4 | 5 | 6;
  fishDepth?: 1 | 2 | 3 | 4 | 5 | 6;
  seedMedium?: 'pot' | 'plowed_soil';
  worldXpValue?: number;
  cropSellAlterbits?: number;
  cropGemPrice?: number;
  cropAlterbitPrice?: number;
  undroppable?: boolean;
}

// Stable numeric item & tile IDs (Unified GrowPixel + Core Primitives + Locks + Vending + Wearables)
export const ITEM_IDS = {
  AIR: 0,
  FIST: 1,
  WRENCH: 2,
  BG_SKY: 3,

  // Abyssal Bedrock (10) & Entrance Portal (100) & World Core & Vending
  BEDROCK: 10,
  ENTRANCE_PORTAL: 100,
  WORLD_CORE: 153,
  LANDLORD_NPC: 154,
  WORLD_BLAST: 155,
  GREENS_VENDOR_NPC: 156,
  STARTER_LOOTBOX: 157,
  PIXOBYTE_DIGICHANGE: 158,
  VENDING_MACHINE: 103,

  // Fluids & Parkour (110..119)
  WATER_SOURCE: 110,
  ACID_SOURCE: 111,
  BOUNCE_PAD: 112,

  // Machines (120)
  STONE_FURNACE: 120,

  // 7 Tiered Pickaxes, Farming Hoe & 6 Tiered Fishing Rods (130..143)
  WOODEN_BRANCHAXE: 130,
  STONETIP_PICKAXE: 131,
  COOPER_PICKAXE: 132,
  FARMING_HOE: 133,
  IRON_PICKAXE: 134,
  TOY_OF_A_ROD: 135,
  RUSTY_DUSTY_ROD: 136,
  HOBBYIST_FISHING_ROD: 137,
  COMPETITIVE_FISHING_ROD: 138,
  REINFORCED_STRONGMAN_ROD: 139,
  UNIVERSAL_MASTER_ROD: 140,
  TITANIUM_PICKAXE: 141,
  CRSTALIC_PICKAXE: 142,
  UNIVERSIUM_PICKAXE: 143,

  // Exclusive Mining Materials & Ingots (200..219)
  COAL_FUEL: 200,
  COPPER_FRAGMENT: 201,
  IRON_FRAGMENT: 202,
  CRYSTAL_FRAGMENT: 203,
  OBSIDIAN_FRAGMENT: 204,
  COPPER_INGOT: 210,
  IRON_INGOT: 211,
  CRYSTAL_INGOT: 212,
  OBSIDIAN_INGOT: 213,

  // 12 Depth-Tiered Fishing Baits & Lures (240..251 — 2 per Depth D1..D6)
  BAIT_D1_EARTHWORM: 240,
  BAIT_D1_GOLDEN_CRICKET: 241,
  BAIT_D2_MINNOW_JIG: 242,
  BAIT_D2_SHIMMER_SPINNER: 243,
  BAIT_D3_SAND_SHRIMP: 244,
  BAIT_D3_EMERALD_SPOON: 245,
  BAIT_D4_SQUID_STRIP: 246,
  BAIT_D4_LUMINOUS_PLUG: 247,
  BAIT_D5_LANTERN_GRUB: 248,
  BAIT_D5_ABYSSAL_CRANK: 249,
  BAIT_D6_VIPERFISH_CHUNK: 250,
  BAIT_D6_CELESTIAL_LURE: 251,

  // 20 Real-World Depth-Based Fish Species (260..279 — D1:3, D2:2, D3:2, D4:5, D5:4, D6:4)
  FISH_BLUEGILL: 260,
  FISH_YELLOW_PERCH: 261,
  FISH_RAINBOW_TROUT: 262,
  FISH_ATLANTIC_MACKEREL: 263,
  FISH_RED_SNAPPER: 264,
  FISH_MAHI_MAHI: 265,
  FISH_YELLOWFIN_TUNA: 266,
  FISH_ATLANTIC_COD: 267,
  FISH_PACIFIC_HALIBUT: 268,
  FISH_SWORDFISH: 269,
  FISH_OPAH: 270,
  FISH_GIANT_OARFISH: 271,
  FISH_SABLEFISH: 272,
  FISH_FANGTOOTH: 273,
  FISH_BLACK_SWALLOWER: 274,
  FISH_DEEP_SEA_ANGLERFISH: 275,
  FISH_BLOBFISH: 276,
  FISH_VAMPIRE_SQUID: 277,
  FISH_FRILLED_SHARK: 278,
  FISH_COELACANTH: 279,

  // Wearables & Cosmetics (401..413)
  WEAR_GOLD_CROWN: 401,
  WEAR_EXPLORER_HAT: 402,
  WEAR_CYBER_VISOR: 403,
  WEAR_SKY_WINGS: 404,
  WEAR_SPACE_HELMET: 405,
  WEAR_ASTRO_SUIT: 406,
  WEAR_ASTRO_PANTS: 407,
  WEAR_ASTRO_BOOTS: 408,
  WEAR_LIFESUP_BACKPACK: 409,
  WEAR_DRAGON_BONE_WINGS: 410,
  WEAR_ANGEL_WINGS: 411,
  WEAR_DEMONIC_WINGS: 412,
  WEAR_LEGENDARY_STELLAR_WINGS: 413,

  // GrowPixel collection blocks (500..541) and matching seeds (600..641)
  GP_DIRT: 500,
  GP_ROCK: 501,
  GP_LAVA: 502,
  GP_CAVE_BACKGROUND: 503,
  GP_SAND: 504,
  GP_DOOR: 505,
  GP_GLASS_PANE: 506,
  GP_GRASS: 507,
  GP_LAVA_ROCK: 508,
  GP_SIGN: 509,
  WOODEN_SIGN: 509,
  GP_WOOD_BLOCK: 510,
  GP_BRICKS: 511,
  GP_CRAPPY_SIGN: 512,
  GP_DAISY: 513,
  GP_MUSHROOM: 514,
  GP_ROSE: 515,
  GP_WHEAT: 516,
  GP_WOODEN_PLATFORM: 517,
  GP_BLACK_BLOCK: 518,
  GP_BROWN_BLOCK: 519,
  GP_GREY_BLOCK: 520,
  GP_RED_BLOCK: 521,
  GP_AQUA_BLOCK: 522,
  GP_GREEN_BLOCK: 523,
  GP_WHITE_BLOCK: 524,
  GP_WINDOW: 525,
  GP_YELLOW_BLOCK: 526,
  GP_GLASS_BLOCK: 527,
  GP_TOILET: 528,
  GP_RED_BRICKS: 529,
  GP_DEATH_SPIKES: 530,
  GP_DUNGEON_DOOR: 531,
  GP_BUSH: 532,
  GP_HEDGE: 533,
  GP_ORANGE_BLOCK: 534,
  GP_BLUE_BLOCK: 535,
  GP_POPPY: 536,
  GP_WOODEN_BACKGROUND: 537,
  GP_ROCK_BACKGROUND: 538,
  GP_POINTY_SIGN: 539,
  GP_DANGER_SIGN: 540,
  GP_BLUEBERRY: 541,

  GP_SEED_DIRT: 600,
  GP_SEED_ROCK: 601,
  GP_SEED_LAVA: 602,
  GP_SEED_CAVE_BACKGROUND: 603,
  GP_SEED_SAND: 604,
  GP_SEED_DOOR: 605,
  GP_SEED_GLASS_PANE: 606,
  GP_SEED_GRASS: 607,
  GP_SEED_LAVA_ROCK: 608,
  GP_SEED_SIGN: 609,
  GP_SEED_WOOD_BLOCK: 610,
  GP_SEED_BRICKS: 611,
  GP_SEED_CRAPPY_SIGN: 612,
  GP_SEED_DAISY: 613,
  GP_SEED_MUSHROOM: 614,
  GP_SEED_ROSE: 615,
  GP_SEED_WHEAT: 616,
  GP_SEED_WOODEN_PLATFORM: 617,
  GP_SEED_BLACK_BLOCK: 618,
  GP_SEED_BROWN_BLOCK: 619,
  GP_SEED_GREY_BLOCK: 620,
  GP_SEED_RED_BLOCK: 621,
  GP_SEED_AQUA_BLOCK: 622,
  GP_SEED_GREEN_BLOCK: 623,
  GP_SEED_WHITE_BLOCK: 624,
  GP_SEED_WINDOW: 625,
  GP_SEED_YELLOW_BLOCK: 626,
  GP_SEED_GLASS_BLOCK: 627,
  GP_SEED_TOILET: 628,
  GP_SEED_RED_BRICKS: 629,
  GP_SEED_DEATH_SPIKES: 630,
  GP_SEED_DUNGEON_DOOR: 631,
  GP_SEED_BUSH: 632,
  GP_SEED_HEDGE: 633,
  GP_SEED_ORANGE_BLOCK: 634,
  GP_SEED_BLUE_BLOCK: 635,
  GP_SEED_POPPY: 636,
  GP_SEED_WOODEN_BACKGROUND: 637,
  GP_SEED_ROCK_BACKGROUND: 638,
  GP_SEED_POINTY_SIGN: 639,
  GP_SEED_DANGER_SIGN: 640,
  GP_SEED_BLUEBERRY: 641,

  // World-specific natural blocks (700..748)
  DESERT_SAND: 700,
  RED_SANDSTONE: 701,
  DESERT_HARDPAN: 702,
  SALT_CRUST: 703,
  DUNE_GRASS: 704,
  CACTUS: 705,
  DRY_ROOT: 706,
  DESERT_GRAVEL: 707,
  FROST_SNOW: 720,
  PACKED_SNOW: 721,
  GLACIER_ICE: 722,
  PERMAFROST: 723,
  FROZEN_DIRT: 724,
  BLUE_ICE: 725,
  FROST_ROCK: 726,
  ICICLE: 727,
  CAVE_LIMESTONE: 740,
  CAVE_SHALE: 741,
  CAVE_GRAVEL: 742,
  GRANITE: 743,
  STALACTITE: 744,
  STALAGMITE: 745,
  CRYSTAL_ORE: 746,
  UNDERGROUND_CLAY: 747,
  CAVE_BACKGROUND_WALL: 748,

  // Biome Tech Tree Seeds (750..774) & Tech Splices (780..782)
  SEED_DESERT_SAND: 750,
  SEED_RED_SANDSTONE: 751,
  SEED_DESERT_HARDPAN: 752,
  SEED_SALT_CRUST: 753,
  SEED_DUNE_GRASS: 754,
  SEED_CACTUS: 755,
  SEED_DRY_ROOT: 756,
  SEED_DESERT_GRAVEL: 757,
  SEED_FROST_SNOW: 758,
  SEED_PACKED_SNOW: 759,
  SEED_GLACIER_ICE: 760,
  SEED_PERMAFROST: 761,
  SEED_FROZEN_DIRT: 762,
  SEED_BLUE_ICE: 763,
  SEED_FROST_ROCK: 764,
  SEED_ICICLE: 765,
  SEED_CAVE_LIMESTONE: 766,
  SEED_CAVE_SHALE: 767,
  SEED_CAVE_GRAVEL: 768,
  SEED_GRANITE: 769,
  SEED_STALACTITE: 770,
  SEED_STALAGMITE: 771,
  SEED_CRYSTAL_ORE: 772,
  SEED_UNDERGROUND_CLAY: 773,
  SEED_CAVE_BACKGROUND_WALL: 774,
  SEED_WATER_SOURCE: 780,
  SEED_ACID_SOURCE: 781,
  SEED_BOUNCE_PAD: 782,

  // Mine Shaft Ore Veins (790..793)
  COAL_VEIN: 790,
  COPPER_VEIN: 791,
  IRON_VEIN: 792,
  OBSIDIAN_VEIN: 793,

  // Station Gate Keys (810..814)
  GATE_KEY_I: 810,
  GATE_KEY_II: 811,
  GATE_KEY_III: 812,
  GATE_KEY_IV: 813,
  GATE_KEY_V: 814,

  // Raw expedition ore rewards (830..841)
  RAW_COAL_ORE: 830,
  RAW_COPPER_ORE: 831,
  RAW_IRON_ORE: 832,
  RAW_SILVER_ORE: 833,
  RAW_GOLD_ORE: 834,
  RAW_DIAMOND_ORE: 835,
  RAW_RUBIDRITE_ORE: 836,
  RAW_EMERALDAZYTE_ORE: 837,
  RAW_OBSIDIUM_ORE: 838,
  RAW_DIVINIUM_ORE: 839,
  RAW_MYTHRILYTE_ORE: 840,
  RAW_OMEGAZYTE_ORE: 841,

    // Agricultural Overhaul & Machinery
  SEED_POT: 550,
  MATTERAGEN_BOTANICAL: 551,
  MATTERAGEN_GEOMINERAL: 552,
  MATTERAGEN_LUMINESCENT: 553,
  MATTERAGEN_ARCANE: 554,
  MATTERAGEN_COSMIC: 555,
  ATM_MACHINE: 556,
  VAULTBOX: 557,
  PLOWED_DIRT_SOIL: 558,
  SCENIC_MODULATOR: 560,
  SHIFTER_ORB_BASELINE: 561,
  SHIFTER_ORB_DEEP_SPACE: 562,
  SHIFTER_ORB_ASTEROID_RAIN: 563,
  SHIFTER_ORB_EVENT_HORIZON: 564,
  DISPLAY_BLOCK: 565,
  GUESTBOOK: 566,
  FISH_ARCHIVE: 567,

  // 25 Generator-Themed Framed Stasis Field Farmablocks (1200..1224): 5 Matteragen Tiers × 5 Volume States
  FUELCELL_T1_V1: 1200,
  FUELCELL_T1_V2: 1201,
  FUELCELL_T1_V3: 1202,
  FUELCELL_T1_V4: 1203,
  FUELCELL_T1_V5: 1204,
  FUELCELL_T2_V1: 1205,
  FUELCELL_T2_V2: 1206,
  FUELCELL_T2_V3: 1207,
  FUELCELL_T2_V4: 1208,
  FUELCELL_T2_V5: 1209,
  FUELCELL_T3_V1: 1210,
  FUELCELL_T3_V2: 1211,
  FUELCELL_T3_V3: 1212,
  FUELCELL_T3_V4: 1213,
  FUELCELL_T3_V5: 1214,
  FUELCELL_T4_V1: 1215,
  FUELCELL_T4_V2: 1216,
  FUELCELL_T4_V3: 1217,
  FUELCELL_T4_V4: 1218,
  FUELCELL_T4_V5: 1219,
  FUELCELL_T5_V1: 1220,
  FUELCELL_T5_V2: 1221,
  FUELCELL_T5_V3: 1222,
  FUELCELL_T5_V4: 1223,
  FUELCELL_T5_V5: 1224,

  // Fresh Greens Vendor Crop Seeds (1000..1005), Crop Blocks (1010..1015), and Harvested Crops (1020..1025)
  CROP_SEED_RADISH: 1000,
  CROP_SEED_CARROT: 1001,
  CROP_SEED_CABBAGE: 1002,
  CROP_SEED_TOMATO: 1003,
  CROP_SEED_CORN: 1004,
  CROP_SEED_MELON: 1005,

  CROP_BLOCK_RADISH: 1010,
  CROP_BLOCK_CARROT: 1011,
  CROP_BLOCK_CABBAGE: 1012,
  CROP_BLOCK_TOMATO: 1013,
  CROP_BLOCK_CORN: 1014,
  CROP_BLOCK_MELON: 1015,

  CROP_RADISH: 1020,
  CROP_CARROT: 1021,
  CROP_CABBAGE: 1022,
  CROP_TOMATO: 1023,
  CROP_CORN: 1024,
  CROP_MELON: 1025,

  // Sci-fi Infusion Space Station Pack (1100..1114: Core Pack + 1115..1135: 21-Item Orbital Expansion)
  SCIFI_ORBITAL_HULL: 1100,
  SCIFI_AIRLOCK_FRAME: 1101,
  SCIFI_CRYO_PANEL: 1102,
  SCIFI_SOLAR_LATTICE: 1103,
  SCIFI_VIEWGLASS: 1104,
  SCIFI_ION_CONDUIT: 1105,
  SCIFI_BULKHEAD_BG: 1106,
  SCIFI_TELEMETRY_BG: 1107,
  SCIFI_STARFIELD_BG: 1108,
  SCIFI_POWER_SPINE_BG: 1109,
  SCIFI_QUARANTINE_BG: 1110,
  SCIFI_HEX_REACTOR_BG: 1111,
  SCIFI_AIRLOCK_DOOR: 1112,
  SCIFI_HOVER_PLATFORM: 1113,
  SCIFI_HOLO_CATWALK: 1114,
  // 4 Mergable Solid Blocks
  SCIFI_AEGIS_ARMOR: 1115,
  SCIFI_PULSE_CONDUIT: 1116,
  SCIFI_AMBER_PLATING: 1117,
  SCIFI_CARBON_LATTICE: 1118,
  // 2 Single-Chunk Solid Blocks (distinct individual borders)
  SCIFI_REACTOR_CUBE: 1119,
  SCIFI_SUPPLY_CRATE: 1120,
  // 5 Recessed Background Walls
  SCIFI_RIBBING_BG: 1121,
  SCIFI_CIRCUIT_BG: 1122,
  SCIFI_AMBER_BAY_BG: 1123,
  SCIFI_GRATE_BG: 1124,
  SCIFI_COOLANT_BG: 1125,
  // 5 Walkthrough Decorative Props
  SCIFI_HOLO_PROJECTOR: 1126,
  SCIFI_RELAY_CONSOLE: 1127,
  SCIFI_STASIS_POD: 1128,
  SCIFI_BEACON_LAMP: 1129,
  SCIFI_COMM_ANTENNA: 1130,
  // 2 Horizontally Mergable Platforms
  SCIFI_GRATE_DECK: 1131,
  SCIFI_MAGRAIL_BRIDGE: 1132,
  // 3 Wrench-Editable Sci-Fi Signs
  SCIFI_HOLO_SIGN: 1133,
  SCIFI_HAZARD_SIGN: 1134,
  SCIFI_WAYFINDER_SIGN: 1135,
} as const;

export const CATALOG: Record<number, ItemDefinition> = {
  // World-specific natural blocks: Desert Blast, Arctic Tundra, and Cave Blast
  [ITEM_IDS.DESERT_SAND]: {
    id: ITEM_IDS.DESERT_SAND, key: 'desert_sand', name: 'Desert Sand',
    description: 'Fine wind-shaped sand forming the surface and dunes of arid desert worlds.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_DESERT_SAND, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.DESERT_SAND, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_DESERT_SAND, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#e6c477', colorSecondary: '#ad8745', colorAccent: '#f7e5a9',
  },
  [ITEM_IDS.RED_SANDSTONE]: {
    id: ITEM_IDS.RED_SANDSTONE, key: 'red_sandstone', name: 'Red Sandstone',
    description: 'Iron-rich sandstone exposed in desert cliffs and beneath the dunes.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_RED_SANDSTONE, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.RED_SANDSTONE, chance: 0.76, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_RED_SANDSTONE, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b96d45', colorSecondary: '#79442f', colorAccent: '#e6a078',
  },
  [ITEM_IDS.DESERT_HARDPAN]: {
    id: ITEM_IDS.DESERT_HARDPAN, key: 'desert_hardpan', name: 'Desert Hardpan',
    description: 'Compacted mineral crust found below loose desert sand.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_DESERT_HARDPAN, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.DESERT_HARDPAN, chance: 0.76, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_DESERT_HARDPAN, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b69a63', colorSecondary: '#75613f', colorAccent: '#ddc58e',
  },
  [ITEM_IDS.SALT_CRUST]: {
    id: ITEM_IDS.SALT_CRUST, key: 'salt_crust', name: 'Salt Crust',
    description: 'Bright evaporite deposits left behind by ancient dried lakes.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_SALT_CRUST, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.SALT_CRUST, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_SALT_CRUST, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#e7e2cf', colorSecondary: '#aaa38e', colorAccent: '#fffbed',
  },
  [ITEM_IDS.DUNE_GRASS]: {
    id: ITEM_IDS.DUNE_GRASS, key: 'dune_grass', name: 'Dune Grass',
    description: 'Tough clumps of dry grass adapted to shifting desert dunes.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_DUNE_GRASS, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.DUNE_GRASS, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_DUNE_GRASS, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#a9a04f', colorSecondary: '#656532', colorAccent: '#d3c978',
  },
  [ITEM_IDS.CACTUS]: {
    id: ITEM_IDS.CACTUS, key: 'cactus', name: 'Desert Cactus',
    description: 'A hardy cactus growing in sun-baked desert soils.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_CACTUS, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.CACTUS, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CACTUS, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#4f9b55', colorSecondary: '#28613b', colorAccent: '#9cdb79',
  },
  [ITEM_IDS.DRY_ROOT]: {
    id: ITEM_IDS.DRY_ROOT, key: 'dry_root', name: 'Dry Root',
    description: 'A branching woody root from scarce desert vegetation.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_DRY_ROOT, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.DRY_ROOT, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_DRY_ROOT, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#987044', colorSecondary: '#5b422e', colorAccent: '#c79c63',
  },
  [ITEM_IDS.DESERT_GRAVEL]: {
    id: ITEM_IDS.DESERT_GRAVEL, key: 'desert_gravel', name: 'Desert Gravel',
    description: 'Loose pebbles and coarse gravel in stony desert patches.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_DESERT_GRAVEL, biomeBranch: 'desert',
    drops: [{ itemId: ITEM_IDS.DESERT_GRAVEL, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_DESERT_GRAVEL, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#aa987a', colorSecondary: '#6d6252', colorAccent: '#d5c3a0',
  },
  [ITEM_IDS.FROST_SNOW]: {
    id: ITEM_IDS.FROST_SNOW, key: 'frost_snow', name: 'Powder Snow',
    description: 'Loose powder snow blanketing exposed arctic ground with mild slip.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_FROST_SNOW, biomeBranch: 'arctic', surfaceEffect: 'ice',
    drops: [{ itemId: ITEM_IDS.FROST_SNOW, chance: 0.80, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_FROST_SNOW, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#e9f5ff', colorSecondary: '#b5d2e5', colorAccent: '#ffffff',
  },
  [ITEM_IDS.PACKED_SNOW]: {
    id: ITEM_IDS.PACKED_SNOW, key: 'packed_snow', name: 'Packed Snow',
    description: 'Wind-compacted snow forming firm icy layers.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_PACKED_SNOW, biomeBranch: 'arctic',
    drops: [{ itemId: ITEM_IDS.PACKED_SNOW, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_PACKED_SNOW, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#c8e3f2', colorSecondary: '#88b5cc', colorAccent: '#f0fbff',
  },
  [ITEM_IDS.GLACIER_ICE]: {
    id: ITEM_IDS.GLACIER_ICE, key: 'glacier_ice', name: 'Glacier Ice',
    description: 'Low-friction ancient ice prized by parkour builders for momentum slides.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_GLACIER_ICE, biomeBranch: 'arctic', surfaceEffect: 'ice',
    drops: [{ itemId: ITEM_IDS.GLACIER_ICE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_GLACIER_ICE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#86c7de', colorSecondary: '#477f9d', colorAccent: '#d5f8ff',
  },
  [ITEM_IDS.PERMAFROST]: {
    id: ITEM_IDS.PERMAFROST, key: 'permafrost', name: 'Permafrost',
    description: 'Permanently frozen soil with embedded stones and ice.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_PERMAFROST, biomeBranch: 'arctic',
    drops: [{ itemId: ITEM_IDS.PERMAFROST, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_PERMAFROST, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#879c9c', colorSecondary: '#53686c', colorAccent: '#c2d4d0',
  },
  [ITEM_IDS.FROZEN_DIRT]: {
    id: ITEM_IDS.FROZEN_DIRT, key: 'frozen_dirt', name: 'Frozen Tundra Soil',
    description: 'Dark mineral-rich tundra soil locked beneath seasonal frost.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_FROZEN_DIRT, biomeBranch: 'arctic',
    drops: [{ itemId: ITEM_IDS.FROZEN_DIRT, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_FROZEN_DIRT, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#786d60', colorSecondary: '#4a4744', colorAccent: '#aaa08f',
  },
  [ITEM_IDS.BLUE_ICE]: {
    id: ITEM_IDS.BLUE_ICE, key: 'blue_ice', name: 'Blue Ice',
    description: 'Ultra-slick compressed glacial ice for high-speed parkour runs.',
    category: 'foreground', rarity: 'rare', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 3, xpValue: 4,
    seedId: ITEM_IDS.SEED_BLUE_ICE, biomeBranch: 'arctic', surfaceEffect: 'ice',
    drops: [{ itemId: ITEM_IDS.BLUE_ICE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_BLUE_ICE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#4b9fc9', colorSecondary: '#245c88', colorAccent: '#a4e7ff',
  },
  [ITEM_IDS.FROST_ROCK]: {
    id: ITEM_IDS.FROST_ROCK, key: 'frost_rock', name: 'Frost Rock',
    description: 'Weathered stone exposed through snow and frozen ground.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_FROST_ROCK, biomeBranch: 'arctic',
    drops: [{ itemId: ITEM_IDS.FROST_ROCK, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_FROST_ROCK, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#788995', colorSecondary: '#46545e', colorAccent: '#b9cad2',
  },
  [ITEM_IDS.ICICLE]: {
    id: ITEM_IDS.ICICLE, key: 'icicle', name: 'Icicle',
    description: 'A hanging shard of clear ice formed by repeated freezing and dripping.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_ICICLE, biomeBranch: 'arctic', transparent: true,
    drops: [{ itemId: ITEM_IDS.ICICLE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_ICICLE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b9e7f4', colorSecondary: '#6fa8bd', colorAccent: '#efffff',
  },
  [ITEM_IDS.CAVE_LIMESTONE]: {
    id: ITEM_IDS.CAVE_LIMESTONE, key: 'cave_limestone', name: 'Cave Limestone',
    description: 'Pale sedimentary rock forming broad cave walls and ceilings.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 5,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_CAVE_LIMESTONE, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.CAVE_LIMESTONE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CAVE_LIMESTONE, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b6ad91', colorSecondary: '#746d5a', colorAccent: '#e3dcc1',
  },
  [ITEM_IDS.CAVE_SHALE]: {
    id: ITEM_IDS.CAVE_SHALE, key: 'cave_shale', name: 'Cave Shale',
    description: 'Thin-layered dark sedimentary rock found in deep cave strata.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 5,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_CAVE_SHALE, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.CAVE_SHALE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CAVE_SHALE, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#657078', colorSecondary: '#3d454c', colorAccent: '#9aa8ad',
  },
  [ITEM_IDS.CAVE_GRAVEL]: {
    id: ITEM_IDS.CAVE_GRAVEL, key: 'cave_gravel', name: 'Cave Gravel',
    description: 'Loose angular fragments accumulated on underground floors.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_CAVE_GRAVEL, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.CAVE_GRAVEL, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CAVE_GRAVEL, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#8e8173', colorSecondary: '#554d47', colorAccent: '#c2b4a2',
  },
  [ITEM_IDS.GRANITE]: {
    id: ITEM_IDS.GRANITE, key: 'granite', name: 'Granite',
    description: 'Hard speckled igneous stone exposed in deep underground formations.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 7,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_GRANITE, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.GRANITE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_GRANITE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#9a8580', colorSecondary: '#5f5353', colorAccent: '#c8b6ae',
  },
  [ITEM_IDS.STALACTITE]: {
    id: ITEM_IDS.STALACTITE, key: 'stalactite', name: 'Stalactite',
    description: 'A mineral formation hanging from cave ceilings, built by dripping mineral water.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_STALACTITE, biomeBranch: 'cave', transparent: true,
    drops: [{ itemId: ITEM_IDS.STALACTITE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_STALACTITE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b7aa8b', colorSecondary: '#786e58', colorAccent: '#e6d8b8',
  },
  [ITEM_IDS.STALAGMITE]: {
    id: ITEM_IDS.STALAGMITE, key: 'stalagmite', name: 'Stalagmite',
    description: 'A mineral formation rising from cave floors beneath dripping ceilings.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.SEED_STALAGMITE, biomeBranch: 'cave', transparent: true,
    drops: [{ itemId: ITEM_IDS.STALAGMITE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_STALAGMITE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#aa9b7a', colorSecondary: '#6a5f49', colorAccent: '#dfcca3',
  },
  [ITEM_IDS.CRYSTAL_ORE]: {
    id: ITEM_IDS.CRYSTAL_ORE, key: 'crystal_ore', name: 'Crystal Ore',
    description: 'A rare crystal-bearing vein embedded in deep cave stone.',
    category: 'foreground', rarity: 'rare', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 9,
    placeable: true, tradeable: true, gemValue: 3, xpValue: 4,
    seedId: ITEM_IDS.SEED_CRYSTAL_ORE, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.CRYSTAL_ORE, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CRYSTAL_ORE, chance: 0.24, minQty: 1, maxQty: 1 }],
    colorPrimary: '#8d79ce', colorSecondary: '#51427f', colorAccent: '#d7c8ff',
  },
  [ITEM_IDS.UNDERGROUND_CLAY]: {
    id: ITEM_IDS.UNDERGROUND_CLAY, key: 'underground_clay', name: 'Cave Clay',
    description: 'Moist fine-grained clay deposited in underground water channels.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_UNDERGROUND_CLAY, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.UNDERGROUND_CLAY, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_UNDERGROUND_CLAY, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#a56f5d', colorSecondary: '#69473f', colorAccent: '#d7a18b',
  },
  [ITEM_IDS.CAVE_BACKGROUND_WALL]: {
    id: ITEM_IDS.CAVE_BACKGROUND_WALL, key: 'cave_background_wall', name: 'Rugged Cave Wall',
    description: 'A rough natural wall lining underground chambers.',
    category: 'background', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.SEED_CAVE_BACKGROUND_WALL, biomeBranch: 'cave',
    drops: [{ itemId: ITEM_IDS.CAVE_BACKGROUND_WALL, chance: 0.78, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.SEED_CAVE_BACKGROUND_WALL, chance: 0.22, minQty: 1, maxQty: 1 }],
    colorPrimary: '#554e4b', colorSecondary: '#302d2c', colorAccent: '#82756b',
  },

  // --- Fluids, Parkour, Machines, Scrolls, Pickaxes, Rods, Ores, Fish & Buffs ---
  [ITEM_IDS.WATER_SOURCE]: {
    id: ITEM_IDS.WATER_SOURCE, key: 'water_source', name: 'Water Source',
    description: 'Pour dynamic cellular-automata water that flows downhill, fills pools for fishing, and allows swimming.',
    category: 'fluid', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2,
    fluidKind: 'water', seedId: ITEM_IDS.SEED_WATER_SOURCE, biomeBranch: 'tech', transparent: true,
    colorPrimary: '#38a8eb', colorSecondary: '#1d69a8', colorAccent: '#b8f3ff',
  },
  [ITEM_IDS.ACID_SOURCE]: {
    id: ITEM_IDS.ACID_SOURCE, key: 'acid_source', name: 'Acid Vat',
    description: 'Pour corrosive glowing acid for parkour hazards and catching rare Slimefins.',
    category: 'fluid', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3,
    fluidKind: 'acid', seedId: ITEM_IDS.SEED_ACID_SOURCE, biomeBranch: 'tech', transparent: true,
    colorPrimary: '#63d93b', colorSecondary: '#2d7a1d', colorAccent: '#d2ff8c',
  },
  [ITEM_IDS.BOUNCE_PAD]: {
    id: ITEM_IDS.BOUNCE_PAD, key: 'bounce_pad', name: 'Bounce Pad',
    description: 'Spring-loaded parkour launch pad that catapults players high into the air.',
    category: 'interactive', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 3,
    surfaceEffect: 'bounce', transparent: true, biomeBranch: 'tech',
    drops: [{ itemId: ITEM_IDS.BOUNCE_PAD, chance: 1, minQty: 1, maxQty: 1 }],
    colorPrimary: '#e67e32', colorSecondary: '#6b3e24', colorAccent: '#ffe38c',
  },
  [ITEM_IDS.STONE_FURNACE]: {
    id: ITEM_IDS.STONE_FURNACE, key: 'stone_furnace', name: 'Furnace',
    description: 'Interactive WorldCore background smeltery. Smelt mined Coal and Ores into ingots.',
    category: 'interactive', rarity: 'epic', stackLimit: 1,
    collision: 'none', transparent: true, breakable: false, hardness: 10,
    placeable: false, tradeable: false, gemValue: 0, xpValue: 0,
    drops: [],
    colorPrimary: '#727b88', colorSecondary: '#3b424d', colorAccent: '#ff963b',
  },
  [ITEM_IDS.WOODEN_BRANCHAXE]: {
    id: ITEM_IDS.WOODEN_BRANCHAXE, key: 'wooden_branchaxe', name: 'Wooden Branchaxe',
    description: 'Tier 1 improvised timber branchaxe bound with natural twine (1× Mining Power, 60 Durability).',
    category: 'tool', rarity: 'common', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 2,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 1, maxDurability: 60,
    repairMaterialId: ITEM_IDS.GP_WOOD_BLOCK, repairQty: 2,
    colorPrimary: '#9c6b3b', colorSecondary: '#5c3c1e', colorAccent: '#cfa36e',
  },
  [ITEM_IDS.STONETIP_PICKAXE]: {
    id: ITEM_IDS.STONETIP_PICKAXE, key: 'stonetip_pickaxe', name: 'Stonetip Pickaxe',
    description: 'Tier 2 chipped flint & quarry stone pickaxe lashed to an ash handle (2× Mining Power, 90 Durability).',
    category: 'tool', rarity: 'common', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 4,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 2, maxDurability: 90,
    repairMaterialId: ITEM_IDS.GP_ROCK, repairQty: 3,
    colorPrimary: '#94a3b8', colorSecondary: '#6b4222', colorAccent: '#e2e8f0',
  },
  [ITEM_IDS.COOPER_PICKAXE]: {
    id: ITEM_IDS.COOPER_PICKAXE, key: 'cooper_pickaxe', name: 'Cooper Pickaxe',
    description: 'Tier 3 hammered burnished copper pickaxe with reinforced collar (3× Mining Power, 130 Durability).',
    category: 'tool', rarity: 'uncommon', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 6,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 3, maxDurability: 130,
    repairMaterialId: ITEM_IDS.COPPER_INGOT, repairQty: 1,
    colorPrimary: '#e07a3c', colorSecondary: '#7c3818', colorAccent: '#fdba74',
  },
  [ITEM_IDS.IRON_PICKAXE]: {
    id: ITEM_IDS.IRON_PICKAXE, key: 'iron_pickaxe', name: 'Iron Pickaxe',
    description: 'Tier 4 tempered forged-iron pickaxe with +15% ore fragment bonus (4× Mining Power, 180 Durability).',
    category: 'tool', rarity: 'uncommon', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 8,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 4, maxDurability: 180,
    repairMaterialId: ITEM_IDS.IRON_INGOT, repairQty: 1,
    colorPrimary: '#cbd5e1', colorSecondary: '#475569', colorAccent: '#f8fafc',
  },
  [ITEM_IDS.TITANIUM_PICKAXE]: {
    id: ITEM_IDS.TITANIUM_PICKAXE, key: 'titanium_pickaxe', name: 'Titanium Pickaxe',
    description: 'Tier 5 orbital aerospace titanium pickaxe with precision diamond-beveled tips (5× Mining Power, 240 Durability).',
    category: 'tool', rarity: 'rare', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 12,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 5, maxDurability: 240,
    repairMaterialId: ITEM_IDS.IRON_INGOT, repairQty: 2,
    colorPrimary: '#7dd3fc', colorSecondary: '#334155', colorAccent: '#f0f9ff',
  },
  [ITEM_IDS.CRSTALIC_PICKAXE]: {
    id: ITEM_IDS.CRSTALIC_PICKAXE, key: 'crstalic_pickaxe', name: 'Crstalic Pickaxe',
    description: 'Tier 6 resonant prism-crystal pickaxe pulsing with arcane lattice energy (6× Mining Power, 320 Durability).',
    category: 'tool', rarity: 'epic', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 16,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 6, maxDurability: 320,
    repairMaterialId: ITEM_IDS.CRYSTAL_INGOT, repairQty: 1,
    colorPrimary: '#c084fc', colorSecondary: '#4c1d95', colorAccent: '#38bdf8',
  },
  [ITEM_IDS.UNIVERSIUM_PICKAXE]: {
    id: ITEM_IDS.UNIVERSIUM_PICKAXE, key: 'universium_pickaxe', name: 'Universium Pickaxe',
    description: 'Tier 7 cosmic singularity pickaxe forged from stellar gold and dark-matter alloy (8× Mining Power, 450 Durability).',
    category: 'tool', rarity: 'epic', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 24,
    wearableSlot: 'hand', toolKind: 'pickaxe', toolPower: 8, maxDurability: 450,
    repairMaterialId: ITEM_IDS.OBSIDIAN_INGOT, repairQty: 1,
    colorPrimary: '#fbbf24', colorSecondary: '#581c87', colorAccent: '#fef08a',
  },
  [ITEM_IDS.TOY_OF_A_ROD]: {
    id: ITEM_IDS.TOY_OF_A_ROD, key: 'toy_of_a_rod', name: 'Toy of a Rod',
    description: 'Tier 1 playful plastic novelty rod with a clicky crank reel and bright bobber (80 Durability).',
    category: 'tool', rarity: 'common', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 3,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 1, rodType: 1, rodUpgradeLevels: [1, 2, 3], maxDurability: 80,
    repairMaterialId: ITEM_IDS.GP_WOOD_BLOCK, repairQty: 2,
    colorPrimary: '#ef4444', colorSecondary: '#1d4ed8', colorAccent: '#fde047',
  },
  [ITEM_IDS.RUSTY_DUSTY_ROD]: {
    id: ITEM_IDS.RUSTY_DUSTY_ROD, key: 'rusty_dusty_rod', name: 'Rusty&Dusty Rod',
    description: 'Tier 2 weathered scrap-iron fishing rod salvaged from an old dock locker (140 Durability).',
    category: 'tool', rarity: 'common', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 6,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 2, rodType: 2, rodUpgradeLevels: [1, 2, 3], maxDurability: 140,
    repairMaterialId: ITEM_IDS.COPPER_INGOT, repairQty: 1,
    colorPrimary: '#b45309', colorSecondary: '#57534e', colorAccent: '#d6d3d1',
  },
  [ITEM_IDS.HOBBYIST_FISHING_ROD]: {
    id: ITEM_IDS.HOBBYIST_FISHING_ROD, key: 'hobbyist_fishing_rod', name: 'Hobbyist Fishing Rod',
    description: 'Tier 3 balanced fiberglass rod with cork grip and smooth brass spinning reel (220 Durability).',
    category: 'tool', rarity: 'uncommon', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 10,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 3, rodType: 3, rodUpgradeLevels: [1, 2, 3], maxDurability: 220,
    repairMaterialId: ITEM_IDS.IRON_INGOT, repairQty: 1,
    colorPrimary: '#10b981', colorSecondary: '#065f46', colorAccent: '#fcd34d',
  },
  [ITEM_IDS.COMPETITIVE_FISHING_ROD]: {
    id: ITEM_IDS.COMPETITIVE_FISHING_ROD, key: 'competitive_fishing_rod', name: 'Competitive Fishing Rod',
    description: 'Tier 4 tournament-grade carbon-weave rod with precision drag control (310 Durability).',
    category: 'tool', rarity: 'rare', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 14,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 4, rodType: 4, rodUpgradeLevels: [1, 2, 3], maxDurability: 310,
    repairMaterialId: ITEM_IDS.CRYSTAL_INGOT, repairQty: 1,
    colorPrimary: '#38bdf8', colorSecondary: '#1e3a8a', colorAccent: '#f0f9ff',
  },
  [ITEM_IDS.REINFORCED_STRONGMAN_ROD]: {
    id: ITEM_IDS.REINFORCED_STRONGMAN_ROD, key: 'reinforced_strongman_rod', name: 'Reinforced Strongman Rod',
    description: 'Tier 5 heavy-duty titanium-braced deep-water winch rod built for massive pulls (420 Durability).',
    category: 'tool', rarity: 'epic', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 18,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 5, rodType: 5, rodUpgradeLevels: [1, 2, 3], maxDurability: 420,
    repairMaterialId: ITEM_IDS.OBSIDIAN_INGOT, repairQty: 1,
    colorPrimary: '#f59e0b', colorSecondary: '#334155', colorAccent: '#fef08a',
  },
  [ITEM_IDS.UNIVERSAL_MASTER_ROD]: {
    id: ITEM_IDS.UNIVERSAL_MASTER_ROD, key: 'universal_master_rod', name: 'Universal Master Rod',
    description: 'Tier 6 apex celestial angler rod spun with starlight filament and quantum reel bearings (560 Durability).',
    category: 'tool', rarity: 'epic', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 25,
    wearableSlot: 'hand', toolKind: 'rod', toolPower: 6, rodType: 6, rodUpgradeLevels: [1, 2, 3], maxDurability: 560,
    repairMaterialId: ITEM_IDS.OBSIDIAN_INGOT, repairQty: 2,
    colorPrimary: '#e879f9', colorSecondary: '#311042', colorAccent: '#38bdf8',
  },
  [ITEM_IDS.COAL_FUEL]: {
    id: ITEM_IDS.COAL_FUEL, key: 'coal_fuel', name: 'Coal Fuel',
    description: 'Combustible mineral fuel required to power Stone Furnaces.',
    category: 'material', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 1,
    colorPrimary: '#303642', colorSecondary: '#161921', colorAccent: '#69748a',
  },
  [ITEM_IDS.COPPER_FRAGMENT]: {
    id: ITEM_IDS.COPPER_FRAGMENT, key: 'copper_fragment', name: 'Copper Fragment',
    description: 'Raw copper ore shard mined from upper Mining Shaft strata.',
    category: 'material', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 2,
    fishDepthProfile: { minDepthLevel: 1, maxDepthLevel: 2, preferredDepthLevel: 1 },
    colorPrimary: '#d97c43', colorSecondary: '#7d3d1d', colorAccent: '#ffbf8c',
  },
  [ITEM_IDS.IRON_FRAGMENT]: {
    id: ITEM_IDS.IRON_FRAGMENT, key: 'iron_fragment', name: 'Iron Fragment',
    description: 'Dense iron ore shard mined from mid-level Mining Shaft slate.',
    category: 'material', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 3,
    colorPrimary: '#aebbc9', colorSecondary: '#586473', colorAccent: '#eff7ff',
  },
  [ITEM_IDS.CRYSTAL_FRAGMENT]: {
    id: ITEM_IDS.CRYSTAL_FRAGMENT, key: 'crystal_fragment', name: 'Crystal Fragment',
    description: 'Luminous crystal shard mined deep inside subterranean caverns.',
    category: 'material', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 5,
    colorPrimary: '#8c6ef5', colorSecondary: '#483494', colorAccent: '#e4d6ff',
  },
  [ITEM_IDS.OBSIDIAN_FRAGMENT]: {
    id: ITEM_IDS.OBSIDIAN_FRAGMENT, key: 'obsidian_fragment', name: 'Obsidian Fragment',
    description: 'Volcanic glass shard harvested from the deepest magma pockets.',
    category: 'material', rarity: 'epic', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 7,
    colorPrimary: '#4d3b63', colorSecondary: '#1c1526', colorAccent: '#b98cff',
  },
  [ITEM_IDS.COPPER_INGOT]: {
    id: ITEM_IDS.COPPER_INGOT, key: 'copper_ingot', name: 'Copper Ingot',
    description: 'Smelted copper bar used for Bounce Pads, Rods, and Scrolls.',
    category: 'material', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 5,
    colorPrimary: '#e38749', colorSecondary: '#8c441c', colorAccent: '#ffd1a3',
  },
  [ITEM_IDS.IRON_INGOT]: {
    id: ITEM_IDS.IRON_INGOT, key: 'iron_ingot', name: 'Refined Iron Ingot',
    description: 'Smelted structural iron used for Furnaces, Pickaxes, and BFG Collectors.',
    category: 'material', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 7,
    colorPrimary: '#d5e2f0', colorSecondary: '#6b7b8c', colorAccent: '#ffffff',
  },
  [ITEM_IDS.CRYSTAL_INGOT]: {
    id: ITEM_IDS.CRYSTAL_INGOT, key: 'crystal_ingot', name: 'Crystal Ingot',
    description: 'Arcane crystalline alloy used in high-tier automation and crystal gear.',
    category: 'material', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 12,
    colorPrimary: '#9d82ff', colorSecondary: '#4d399c', colorAccent: '#f2ebff',
  },
  [ITEM_IDS.OBSIDIAN_INGOT]: {
    id: ITEM_IDS.OBSIDIAN_INGOT, key: 'obsidian_ingot', name: 'Obsidian Ingot',
    description: 'Tempered abyssal bar forged for endgame tools and parkour mastery.',
    category: 'material', rarity: 'epic', stackLimit: 200,
    collision: 'none', breakable: false, hardness: 0,
    placeable: false, tradeable: true, gemValue: 0, xpValue: 16,
    colorPrimary: '#5f497a', colorSecondary: '#20182b', colorAccent: '#cfabff',
  },
  [ITEM_IDS.COAL_VEIN]: {
    id: ITEM_IDS.COAL_VEIN, key: 'coal_vein', name: 'Coal Ore Vein',
    description: 'Rich coal seam generating inside Mining Shafts. Drops Coal Fuel.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 5,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3,
    drops: [{ itemId: ITEM_IDS.COAL_FUEL, chance: 1, minQty: 1, maxQty: 2 }],
    colorPrimary: '#4d5361', colorSecondary: '#1c1f26', colorAccent: '#8690a3',
  },
  [ITEM_IDS.COPPER_VEIN]: {
    id: ITEM_IDS.COPPER_VEIN, key: 'copper_vein', name: 'Copper Ore Vein',
    description: 'Metallic copper seam inside upper Mining Shafts. Drops Copper Fragments.',
    category: 'foreground', rarity: 'common', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 4,
    drops: [{ itemId: ITEM_IDS.COPPER_FRAGMENT, chance: 1, minQty: 1, maxQty: 2 }],
    colorPrimary: '#d97c43', colorSecondary: '#586270', colorAccent: '#ffbf8c',
  },
  [ITEM_IDS.IRON_VEIN]: {
    id: ITEM_IDS.IRON_VEIN, key: 'iron_vein', name: 'Iron Ore Vein',
    description: 'Dense iron seam in mid-depth Mining Shafts. Drops Iron Fragments.',
    category: 'foreground', rarity: 'uncommon', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 6,
    drops: [{ itemId: ITEM_IDS.IRON_FRAGMENT, chance: 1, minQty: 1, maxQty: 2 }],
    colorPrimary: '#c2d1e0', colorSecondary: '#47505c', colorAccent: '#ffffff',
  },
  [ITEM_IDS.OBSIDIAN_VEIN]: {
    id: ITEM_IDS.OBSIDIAN_VEIN, key: 'obsidian_vein', name: 'Obsidian Core Vein',
    description: 'Volcanic seam in deep Mining Shafts. Drops Obsidian Fragments.',
    category: 'foreground', rarity: 'epic', stackLimit: 200,
    collision: 'solid', breakable: true, hardness: 12,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 10,
    drops: [{ itemId: ITEM_IDS.OBSIDIAN_FRAGMENT, chance: 1, minQty: 1, maxQty: 2 }],
    colorPrimary: '#583f73', colorSecondary: '#1d1626', colorAccent: '#c496ff',
  },

  

  [ITEM_IDS.AIR]: {
    id: ITEM_IDS.AIR,
    key: 'air',
    name: 'Empty Air',
    description: 'Open sky space.',
    category: 'foreground',
    rarity: 'common',
    stackLimit: 0,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    transparent: true,
    colorPrimary: '#7ec8f2',
    colorSecondary: '#bce6ff',
    colorAccent: '#ffffff',
  },
  [ITEM_IDS.FIST]: {
    id: ITEM_IDS.FIST,
    key: 'fist',
    name: 'Builder Fist',
    description: 'Punch blocks to mine resources, harvest mature trees, and gather gems.',
    category: 'tool',
    rarity: 'common',
    stackLimit: 1,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    colorPrimary: '#f2b880',
    colorSecondary: '#c9824f',
    colorAccent: '#ffe2c2',
  },
  [ITEM_IDS.WRENCH]: {
    id: ITEM_IDS.WRENCH,
    key: 'wrench',
    name: 'Tinker Wrench',
    description: 'Configure Share Locks, Vending Machines, and Signs.',
    category: 'tool',
    rarity: 'uncommon',
    stackLimit: 1,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    colorPrimary: '#9bb4c9',
    colorSecondary: '#586d80',
    colorAccent: '#e2eef7',
  },
  [ITEM_IDS.BEDROCK]: {
    id: ITEM_IDS.BEDROCK,
    key: 'bedrock',
    name: 'Abyssal Bedrock',
    description: 'Indestructible foundation layer forming the bottom six rows of every world.',
    category: 'foreground',
    rarity: 'epic',
    stackLimit: 200,
    collision: 'solid',
    breakable: false,
    hardness: 999,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    colorPrimary: '#2a2e38',
    colorSecondary: '#171a21',
    colorAccent: '#464d5e',
  },
  [ITEM_IDS.ENTRANCE_PORTAL]: {
    id: ITEM_IDS.ENTRANCE_PORTAL,
    key: 'entrance_portal',
    name: 'World Gate',
    description: '1×2 Arrival & Exit archway marking this world’s spawn portal.',
    category: 'interactive',
    rarity: 'epic',
    stackLimit: 1,
    collision: 'none',
    breakable: false,
    hardness: 999,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    transparent: true,
    colorPrimary: '#d9d0b8',
    colorSecondary: '#665b4c',
    colorAccent: '#78e3ff',
  },
  [ITEM_IDS.WORLD_CORE]: {
    id: ITEM_IDS.WORLD_CORE, key: 'world_core', name: 'WorldCore',
    description: 'The permanent ownership anchor of a private realm. Only its owner can open the Manager Panel.',
    category: 'interactive', rarity: 'epic', stackLimit: 1, collision: 'solid',
    breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0,
    colorPrimary: '#f4c45f', colorSecondary: '#805324', colorAccent: '#fff1a8',
  },
  [ITEM_IDS.LANDLORD_NPC]: {
    id: ITEM_IDS.LANDLORD_NPC, key: 'landlord_npc', name: 'Landlord',
    description: 'Nexus realm steward. Manage your existing realms or conjure a fresh one.',
    category: 'interactive', rarity: 'epic', stackLimit: 1, collision: 'none',
    breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0,
    colorPrimary: '#8fc8e8', colorSecondary: '#315b83', colorAccent: '#f5e4b2',
  },
  [ITEM_IDS.WORLD_BLAST]: {
    id: ITEM_IDS.WORLD_BLAST, key: 'world_blast', name: 'World Blast',
    description: 'A one-use Terra Blast catalyst consumed when creating a specially themed realm.',
    category: 'consumable', rarity: 'epic', stackLimit: 10, collision: 'none',
    breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0,
    colorPrimary: '#d58aff', colorSecondary: '#623d88', colorAccent: '#f4d8ff',
  },
  [ITEM_IDS.GREENS_VENDOR_NPC]: {
    id: ITEM_IDS.GREENS_VENDOR_NPC, key: 'greens_vendor_npc', name: 'Fresh Greens Vendor',
    description: 'Nexus Marketplace Vendor. Buy Crop Seeds or sell harvested Crops for Digibits.',
    category: 'interactive', rarity: 'epic', stackLimit: 1, collision: 'none',
    breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, transparent: true,
    colorPrimary: '#4ade80', colorSecondary: '#166534', colorAccent: '#fef08a',
  },
  [ITEM_IDS.STARTER_LOOTBOX]: {
    id: ITEM_IDS.STARTER_LOOTBOX, key: 'starter_lootbox', name: 'Starter Supply Lootbox',
    description: 'One-time starter supply crate on your personal realm platform. Break to claim 1× Farming Hoe, 25× Dirt Soil, and 3× Crisp Radish Seeds!',
    category: 'interactive', rarity: 'epic', stackLimit: 1, collision: 'none',
    transparent: true, breakable: true, hardness: 3, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 5, worldXpValue: 10,
    colorPrimary: '#f59e0b', colorSecondary: '#78350f', colorAccent: '#38bdf8',
  },
  [ITEM_IDS.FARMING_HOE]: {
    id: ITEM_IDS.FARMING_HOE, key: 'farming_hoe', name: 'Farming Hoe',
    description: 'Essential cultivation tool claimed from your Starter Supply Lootbox. Use on Dirt Soil to plow fertile furrows ready for sowing Crop Seeds.',
    category: 'tool', wearableSlot: 'hand', toolKind: 'hoe', rarity: 'uncommon', stackLimit: 1, collision: 'none',
    breakable: false, hardness: 0, placeable: false, tradeable: false, undroppable: true,
    gemValue: 0, xpValue: 0,
    colorPrimary: '#94a3b8', colorSecondary: '#78350f', colorAccent: '#e2e8f0',
  },
  [ITEM_IDS.PLOWED_DIRT_SOIL]: {
    id: ITEM_IDS.PLOWED_DIRT_SOIL, key: 'plowed_dirt_soil', name: 'Plowed Dirt Soil',
    description: 'Tilled Dirt Soil furrowed with a Farming Hoe. Sow Crop Seeds directly into the tile above it.',
    category: 'foreground', rarity: 'common', stackLimit: 200, collision: 'solid',
    breakable: true, hardness: 3, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 1, worldXpValue: 1,
    drops: [{ itemId: ITEM_IDS.GP_DIRT, chance: 0.125, minQty: 1, maxQty: 1 }],
    colorPrimary: '#6b4226', colorSecondary: '#432818', colorAccent: '#9c6644',
  },
  [ITEM_IDS.VENDING_MACHINE]: {
    id: ITEM_IDS.VENDING_MACHINE,
    key: 'vending_machine',
    name: 'Personal Vending Machine',
    description: 'Place in your world and wrench to list items for sale in exchange for locks or crystals.',
    category: 'interactive',
    rarity: 'rare',
    stackLimit: 50,
    collision: 'solid',
    breakable: true,
    hardness: 4,
    placeable: true,
    tradeable: true,
    gemValue: 0,
    xpValue: 12,
    storePrice: 80,
    drops: [{ itemId: ITEM_IDS.VENDING_MACHINE, chance: 1, minQty: 1, maxQty: 1 }],
    colorPrimary: '#3b82c4',
    colorSecondary: '#1c4166',
    colorAccent: '#8ce3ff',
  },
  [ITEM_IDS.WEAR_GOLD_CROWN]: {
    id: ITEM_IDS.WEAR_GOLD_CROWN,
    key: 'wear_gold_crown',
    name: 'Sunforged Monarch Crown',
    description: 'Regal golden pixel crown worn atop your head.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'head',
    storePrice: 120,
    colorPrimary: '#f2b738',
    colorSecondary: '#99620c',
    colorAccent: '#ff4f5e',
  },
  [ITEM_IDS.WEAR_EXPLORER_HAT]: {
    id: ITEM_IDS.WEAR_EXPLORER_HAT,
    key: 'wear_explorer_hat',
    name: 'Frontier Ranger Hat',
    description: 'Wide-brimmed leather expedition hat.',
    category: 'wearable',
    rarity: 'uncommon',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'head',
    storePrice: 45,
    colorPrimary: '#8c5630',
    colorSecondary: '#523018',
    colorAccent: '#e6b85c',
  },
  [ITEM_IDS.WEAR_CYBER_VISOR]: {
    id: ITEM_IDS.WEAR_CYBER_VISOR,
    key: 'wear_cyber_visor',
    name: 'Crystal Sight Visor',
    description: 'Luminous cyan crystal lens worn across the eyes.',
    category: 'wearable',
    rarity: 'rare',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'face',
    storePrice: 75,
    colorPrimary: '#38e8d8',
    colorSecondary: '#164e63',
    colorAccent: '#d6ffff',
  },
  [ITEM_IDS.WEAR_SKY_WINGS]: {
    id: ITEM_IDS.WEAR_SKY_WINGS,
    key: 'wear_sky_wings',
    name: 'Aether Feather Wings',
    description: 'Light-woven back wings prized by master world builders.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 160,
    colorPrimary: '#9ce5ff',
    colorSecondary: '#3b82c4',
    colorAccent: '#ffffff',
  },
  [ITEM_IDS.WEAR_SPACE_HELMET]: {
    id: ITEM_IDS.WEAR_SPACE_HELMET,
    key: 'wear_space_helmet',
    name: 'Space Helmet',
    description: 'Pressurized EVA helmet enclosing the full head module with a lightly tinted see-through visor.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'head',
    storePrice: 110,
    colorPrimary: '#e2e8f0',
    colorSecondary: '#334155',
    colorAccent: '#22d3ee',
  },
  [ITEM_IDS.WEAR_ASTRO_SUIT]: {
    id: ITEM_IDS.WEAR_ASTRO_SUIT,
    key: 'wear_astro_suit',
    name: 'Astro Suit',
    description: 'Orbital torso cuirass with chest telemetry panel and linked gauntlet sleeves & EVA gloves.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'torso',
    storePrice: 120,
    colorPrimary: '#f1f5f9',
    colorSecondary: '#475569',
    colorAccent: '#22d3ee',
  },
  [ITEM_IDS.WEAR_ASTRO_PANTS]: {
    id: ITEM_IDS.WEAR_ASTRO_PANTS,
    key: 'wear_astro_pants',
    name: 'Astro Pants',
    description: 'Padded spacesuit trousers spanning from waist utility belt down to armored knee joints.',
    category: 'wearable',
    rarity: 'rare',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'legs',
    storePrice: 85,
    colorPrimary: '#cbd5e1',
    colorSecondary: '#334155',
    colorAccent: '#22d3ee',
  },
  [ITEM_IDS.WEAR_ASTRO_BOOTS]: {
    id: ITEM_IDS.WEAR_ASTRO_BOOTS,
    key: 'wear_astro_boots',
    name: 'Astro Boots',
    description: 'Heavy lunar EVA boots with cushioned ankle collars and glowing cyan thruster soles.',
    category: 'wearable',
    rarity: 'rare',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'feet',
    storePrice: 75,
    colorPrimary: '#e2e8f0',
    colorSecondary: '#1e293b',
    colorAccent: '#22d3ee',
  },
  [ITEM_IDS.WEAR_LIFESUP_BACKPACK]: {
    id: ITEM_IDS.WEAR_LIFESUP_BACKPACK,
    key: 'wear_lifesup_backpack',
    name: 'Lifesup Backpack',
    description: 'Twin-hose portable life-support oxygen pack worn mounted behind the torso.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 105,
    colorPrimary: '#f8fafc',
    colorSecondary: '#475569',
    colorAccent: '#22d3ee',
  },
  [ITEM_IDS.WEAR_DRAGON_BONE_WINGS]: {
    id: ITEM_IDS.WEAR_DRAGON_BONE_WINGS,
    key: 'wear_dragon_bone_wings',
    name: 'Dragon Bone Wings',
    description: 'Articulated skeletal drake wings with clawed phalanges and tattered umber membrane.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 210,
    colorPrimary: '#f3dec0',
    colorSecondary: '#70584e',
    colorAccent: '#fff7ea',
  },
  [ITEM_IDS.WEAR_ANGEL_WINGS]: {
    id: ITEM_IDS.WEAR_ANGEL_WINGS,
    key: 'wear_angel_wings',
    name: 'Angel Wings',
    description: 'Radiant seraphim plumage with layered alabaster feathers and gilded halo shoulder crests.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 220,
    colorPrimary: '#ffffff',
    colorSecondary: '#bae6fd',
    colorAccent: '#fef08a',
  },
  [ITEM_IDS.WEAR_DEMONIC_WINGS]: {
    id: ITEM_IDS.WEAR_DEMONIC_WINGS,
    key: 'wear_demonic_wings',
    name: 'Devil Wings',
    description: 'Abyssal devil wings with crimson membrane bays and dark demonic ridges that unfold across 5 wingspan stages.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 230,
    colorPrimary: '#b91c1c',
    colorSecondary: '#272030',
    colorAccent: '#f97316',
  },
  [ITEM_IDS.WEAR_LEGENDARY_STELLAR_WINGS]: {
    id: ITEM_IDS.WEAR_LEGENDARY_STELLAR_WINGS,
    key: 'wear_legendary_stellar_wings',
    name: 'Legendary Stellar Wings',
    description: 'Cosmic constellation wings forged from deep nebula plasma, astral gold filigree, and starlight prisms.',
    category: 'wearable',
    rarity: 'epic',
    stackLimit: 5,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    wearableSlot: 'back',
    storePrice: 320,
    colorPrimary: '#a855f7',
    colorSecondary: '#1e1b4b',
    colorAccent: '#67e8f9',
  },

  // --- GrowPixel Collection Blocks (500..541) ---
  [ITEM_IDS.GP_DIRT]: {
    id: ITEM_IDS.GP_DIRT, key: 'gp_dirt', name: "Dirt",
    description: "Dirt — GrowPixel collection item. Natural world-generation material.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_DIRT, drops: [{ itemId: ITEM_IDS.GP_DIRT, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DIRT, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 1, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#8b5a35', colorSecondary: '#5b3925', colorAccent: '#bd895c',
  },
  [ITEM_IDS.GP_ROCK]: {
    id: ITEM_IDS.GP_ROCK, key: 'gp_rock', name: "Rock",
    description: "Rock — GrowPixel collection item. Natural world-generation material.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 10,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_ROCK, drops: [{ itemId: ITEM_IDS.GP_ROCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_ROCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 1, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#737b86', colorSecondary: '#454b55', colorAccent: '#aab3bf',
  },
  [ITEM_IDS.GP_LAVA]: {
    id: ITEM_IDS.GP_LAVA, key: 'gp_lava', name: "Lava",
    description: "Lava — GrowPixel collection item. Natural world-generation material.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_LAVA, drops: [{ itemId: ITEM_IDS.GP_LAVA, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_LAVA, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 1, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#d64a24', colorSecondary: '#782b1b', colorAccent: '#ff9a42',
  },
  [ITEM_IDS.GP_CAVE_BACKGROUND]: {
    id: ITEM_IDS.GP_CAVE_BACKGROUND, key: 'gp_cave_background', name: "Cave Background",
    description: "Cave Background — GrowPixel collection item. Natural world-generation material.",
    category: 'background', rarity: 'common',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_CAVE_BACKGROUND, drops: [{ itemId: ITEM_IDS.GP_CAVE_BACKGROUND, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_CAVE_BACKGROUND, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 1, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#49372f', colorSecondary: '#2e241f', colorAccent: '#765846',
  },
  [ITEM_IDS.GP_SAND]: {
    id: ITEM_IDS.GP_SAND, key: 'gp_sand', name: "Sand",
    description: "Sand — GrowPixel collection item. Natural world-generation material.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_SAND, drops: [{ itemId: ITEM_IDS.GP_SAND, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_SAND, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 1, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#d9c17b', colorSecondary: '#a88d4d', colorAccent: '#f3e1a5',
  },
  [ITEM_IDS.GP_DOOR]: {
    id: ITEM_IDS.GP_DOOR, key: 'gp_door', name: "Door",
    description: "Door — Pass-through background doorway with gateway linking capability. Wrench to link coordinates or punch to travel.",
    category: 'background', rarity: 'common',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 5,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_DOOR, drops: [{ itemId: ITEM_IDS.GP_DOOR, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DOOR, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_DIRT, ITEM_IDS.GP_SEED_CAVE_BACKGROUND],
    colorPrimary: '#a76b3e', colorSecondary: '#694126', colorAccent: '#d99a62',
  },
  [ITEM_IDS.GP_GLASS_PANE]: {
    id: ITEM_IDS.GP_GLASS_PANE, key: 'gp_glass_pane', name: "Glass Pane",
    description: "Glass Pane — GrowPixel collection item. Splice Rock Seed + Lava Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_GLASS_PANE, drops: [{ itemId: ITEM_IDS.GP_GLASS_PANE, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_GLASS_PANE, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_ROCK, ITEM_IDS.GP_SEED_LAVA],
    colorPrimary: '#a5e7f4', colorSecondary: '#5599b1', colorAccent: '#e8ffff',
  },
  [ITEM_IDS.GP_GRASS]: {
    id: ITEM_IDS.GP_GRASS, key: 'gp_grass', name: "Grass",
    description: "Grass — GrowPixel collection item. Splice Dirt Seed + Rock Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_GRASS, drops: [{ itemId: ITEM_IDS.GP_GRASS, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_GRASS, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_DIRT, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#4caa45', colorSecondary: '#2f7434', colorAccent: '#8add64',
  },
  [ITEM_IDS.GP_LAVA_ROCK]: {
    id: ITEM_IDS.GP_LAVA_ROCK, key: 'gp_lava_rock', name: "Lava Rock",
    description: "Lava Rock — GrowPixel collection item. Splice Lava Seed + Cave Background Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_LAVA_ROCK, drops: [{ itemId: ITEM_IDS.GP_LAVA_ROCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_LAVA_ROCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_LAVA, ITEM_IDS.GP_SEED_CAVE_BACKGROUND],
    colorPrimary: '#8e3927', colorSecondary: '#4e241f', colorAccent: '#e66a3e',
  },
  [ITEM_IDS.GP_SIGN]: {
    id: ITEM_IDS.GP_SIGN, key: 'gp_sign', name: "Sign",
    description: "Sign — GrowPixel collection item. Walkthrough editable message signboard.",
    category: 'interactive', rarity: 'common',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_SIGN, drops: [{ itemId: ITEM_IDS.GP_SIGN, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_SIGN, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_ROCK, ITEM_IDS.GP_SEED_CAVE_BACKGROUND],
    colorPrimary: '#b47c45', colorSecondary: '#6d4829', colorAccent: '#e1b67a',
  },
  [ITEM_IDS.GP_WOOD_BLOCK]: {
    id: ITEM_IDS.GP_WOOD_BLOCK, key: 'gp_wood_block', name: "Wood Block",
    description: "Wood Block — GrowPixel collection item. Splice Dirt Seed + Lava Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_WOOD_BLOCK, drops: [{ itemId: ITEM_IDS.GP_WOOD_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WOOD_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 2, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_DIRT, ITEM_IDS.GP_SEED_LAVA],
    colorPrimary: '#9c6538', colorSecondary: '#624025', colorAccent: '#d39a60',
  },
  [ITEM_IDS.GP_BRICKS]: {
    id: ITEM_IDS.GP_BRICKS, key: 'gp_bricks', name: "Bricks",
    description: "Bricks — GrowPixel collection item. Splice Rock Seed + Grass Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_BRICKS, drops: [{ itemId: ITEM_IDS.GP_BRICKS, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BRICKS, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_ROCK, ITEM_IDS.GP_SEED_GRASS],
    colorPrimary: '#a65c4c', colorSecondary: '#683a35', colorAccent: '#d58c79',
  },
  [ITEM_IDS.GP_CRAPPY_SIGN]: {
    id: ITEM_IDS.GP_CRAPPY_SIGN, key: 'gp_crappy_sign', name: "Crappy Sign",
    description: "Crappy Sign — GrowPixel collection item. Walkthrough editable message signboard.",
    category: 'interactive', rarity: 'common',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_CRAPPY_SIGN, drops: [{ itemId: ITEM_IDS.GP_CRAPPY_SIGN, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_CRAPPY_SIGN, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_DOOR, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#8d653d', colorSecondary: '#5c432b', colorAccent: '#c79b61',
  },
  [ITEM_IDS.GP_DAISY]: {
    id: ITEM_IDS.GP_DAISY, key: 'gp_daisy', name: "Daisy",
    description: "Daisy — GrowPixel collection item. Splice Grass Seed + Dirt Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_DAISY, drops: [{ itemId: ITEM_IDS.GP_DAISY, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DAISY, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_GRASS, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#f2df56', colorSecondary: '#b89a2d', colorAccent: '#fff6a3',
  },
  [ITEM_IDS.GP_MUSHROOM]: {
    id: ITEM_IDS.GP_MUSHROOM, key: 'gp_mushroom', name: "Mushroom",
    description: "Mushroom — GrowPixel collection item. Splice Cave Background Seed + Grass Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_MUSHROOM, drops: [{ itemId: ITEM_IDS.GP_MUSHROOM, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_MUSHROOM, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_CAVE_BACKGROUND, ITEM_IDS.GP_SEED_GRASS],
    colorPrimary: '#c35c4c', colorSecondary: '#713d39', colorAccent: '#f2b5a4',
  },
  [ITEM_IDS.GP_ROSE]: {
    id: ITEM_IDS.GP_ROSE, key: 'gp_rose', name: "Rose",
    description: "Rose — GrowPixel collection item. Splice Grass Seed + Lava Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_ROSE, drops: [{ itemId: ITEM_IDS.GP_ROSE, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_ROSE, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_GRASS, ITEM_IDS.GP_SEED_LAVA],
    colorPrimary: '#c83d62', colorSecondary: '#76253f', colorAccent: '#ff9bb3',
  },
  [ITEM_IDS.GP_WHEAT]: {
    id: ITEM_IDS.GP_WHEAT, key: 'gp_wheat', name: "Wheat",
    description: "Wheat — GrowPixel collection item. Splice Grass Seed + Sand Seed.",
    category: 'foreground', rarity: 'common',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_WHEAT, drops: [{ itemId: ITEM_IDS.GP_WHEAT, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WHEAT, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_GRASS, ITEM_IDS.GP_SEED_SAND],
    colorPrimary: '#d9b84c', colorSecondary: '#8d7130', colorAccent: '#f5e29a',
  },
  [ITEM_IDS.GP_WOODEN_PLATFORM]: {
    id: ITEM_IDS.GP_WOODEN_PLATFORM, key: 'gp_wooden_platform', name: "Wooden Platform",
    description: "Wooden Platform — GrowPixel collection item. Splice Wood Block Seed + Grass Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'platform', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_WOODEN_PLATFORM, drops: [{ itemId: ITEM_IDS.GP_WOODEN_PLATFORM, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WOODEN_PLATFORM, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_WOOD_BLOCK, ITEM_IDS.GP_SEED_GRASS],
    colorPrimary: '#b77b45', colorSecondary: '#704723', colorAccent: '#e0ad70',
  },
  [ITEM_IDS.GP_BLACK_BLOCK]: {
    id: ITEM_IDS.GP_BLACK_BLOCK, key: 'gp_black_block', name: "Black Block",
    description: "Black Block — GrowPixel collection item. Splice Bricks Seed + Cave Background Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_BLACK_BLOCK, drops: [{ itemId: ITEM_IDS.GP_BLACK_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BLACK_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_CAVE_BACKGROUND],
    colorPrimary: '#34343c', colorSecondary: '#17171d', colorAccent: '#666675',
  },
  [ITEM_IDS.GP_BROWN_BLOCK]: {
    id: ITEM_IDS.GP_BROWN_BLOCK, key: 'gp_brown_block', name: "Brown Block",
    description: "Brown Block — GrowPixel collection item. Splice Bricks Seed + Dirt Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_BROWN_BLOCK, drops: [{ itemId: ITEM_IDS.GP_BROWN_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BROWN_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#815239', colorSecondary: '#4f3024', colorAccent: '#bd8964',
  },
  [ITEM_IDS.GP_GREY_BLOCK]: {
    id: ITEM_IDS.GP_GREY_BLOCK, key: 'gp_grey_block', name: "Grey Block",
    description: "Grey Block — GrowPixel collection item. Splice Bricks Seed + Rock Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_GREY_BLOCK, drops: [{ itemId: ITEM_IDS.GP_GREY_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_GREY_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#89909a', colorSecondary: '#535b65', colorAccent: '#c1c7ce',
  },
  [ITEM_IDS.GP_RED_BLOCK]: {
    id: ITEM_IDS.GP_RED_BLOCK, key: 'gp_red_block', name: "Red Block",
    description: "Red Block — GrowPixel collection item. Splice Bricks Seed + Lava Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_RED_BLOCK, drops: [{ itemId: ITEM_IDS.GP_RED_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_RED_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_LAVA],
    colorPrimary: '#c43e43', colorSecondary: '#76252b', colorAccent: '#ff8588',
  },
  [ITEM_IDS.GP_AQUA_BLOCK]: {
    id: ITEM_IDS.GP_AQUA_BLOCK, key: 'gp_aqua_block', name: "Aqua Block",
    description: "Aqua Block — GrowPixel collection item. Splice Bricks Seed + Glass Pane Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_AQUA_BLOCK, drops: [{ itemId: ITEM_IDS.GP_AQUA_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_AQUA_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 5, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_GLASS_PANE],
    colorPrimary: '#42c9c5', colorSecondary: '#237a83', colorAccent: '#a1fff2',
  },
  [ITEM_IDS.GP_GREEN_BLOCK]: {
    id: ITEM_IDS.GP_GREEN_BLOCK, key: 'gp_green_block', name: "Green Block",
    description: "Green Block — GrowPixel collection item. Splice Bricks Seed + Grass Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_GREEN_BLOCK, drops: [{ itemId: ITEM_IDS.GP_GREEN_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_GREEN_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 5, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_GRASS],
    colorPrimary: '#4eaa50', colorSecondary: '#286b35', colorAccent: '#a1e878',
  },
  [ITEM_IDS.GP_WHITE_BLOCK]: {
    id: ITEM_IDS.GP_WHITE_BLOCK, key: 'gp_white_block', name: "White Block",
    description: "White Block — GrowPixel collection item. Splice Bricks Seed + Mushroom Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_WHITE_BLOCK, drops: [{ itemId: ITEM_IDS.GP_WHITE_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WHITE_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 6, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_MUSHROOM],
    colorPrimary: '#e8e8e0', colorSecondary: '#a6a69d', colorAccent: '#ffffff',
  },
  [ITEM_IDS.GP_WINDOW]: {
    id: ITEM_IDS.GP_WINDOW, key: 'gp_window', name: "Window",
    description: "Window — GrowPixel collection item. Splice Glass Pane Seed + Wooden Background Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_WINDOW, drops: [{ itemId: ITEM_IDS.GP_WINDOW, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WINDOW, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_GLASS_PANE, ITEM_IDS.GP_SEED_WOODEN_BACKGROUND],
    colorPrimary: '#a5e7f4', colorSecondary: '#5599b1', colorAccent: '#e8ffff',
  },
  [ITEM_IDS.GP_YELLOW_BLOCK]: {
    id: ITEM_IDS.GP_YELLOW_BLOCK, key: 'gp_yellow_block', name: "Yellow Block",
    description: "Yellow Block — GrowPixel collection item. Splice Bricks Seed + Daisy Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_YELLOW_BLOCK, drops: [{ itemId: ITEM_IDS.GP_YELLOW_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_YELLOW_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: false, referenceNote: 'Rarity index lists R4.',
    seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_DAISY],
    colorPrimary: '#e5c747', colorSecondary: '#a58626', colorAccent: '#fff19a',
  },
  [ITEM_IDS.GP_GLASS_BLOCK]: {
    id: ITEM_IDS.GP_GLASS_BLOCK, key: 'gp_glass_block', name: "Glass Block",
    description: "Glass Block — GrowPixel collection item. Splice Aqua Block Seed + Glass Pane Seed.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_GLASS_BLOCK, drops: [{ itemId: ITEM_IDS.GP_GLASS_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_GLASS_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 7, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_AQUA_BLOCK, ITEM_IDS.GP_SEED_GLASS_PANE],
    colorPrimary: '#8bd8e9', colorSecondary: '#3e879c', colorAccent: '#e4ffff',
  },
  [ITEM_IDS.GP_TOILET]: {
    id: ITEM_IDS.GP_TOILET, key: 'gp_toilet', name: "Toilet",
    description: "Toilet — GrowPixel collection item. Splice Crappy Sign Seed + Brown Block Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 5,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_TOILET, drops: [{ itemId: ITEM_IDS.GP_TOILET, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_TOILET, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 6, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_CRAPPY_SIGN, ITEM_IDS.GP_SEED_BROWN_BLOCK],
    colorPrimary: '#e8e9e7', colorSecondary: '#9fa4a7', colorAccent: '#ffffff',
  },
  [ITEM_IDS.GP_RED_BRICKS]: {
    id: ITEM_IDS.GP_RED_BRICKS, key: 'gp_red_bricks', name: "Red Bricks",
    description: "Red Bricks — GrowPixel collection item. Splice Red Block Seed + Bricks Seed.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_RED_BRICKS, drops: [{ itemId: ITEM_IDS.GP_RED_BRICKS, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_RED_BRICKS, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 7, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_RED_BLOCK, ITEM_IDS.GP_SEED_BRICKS],
    colorPrimary: '#a94740', colorSecondary: '#682b2a', colorAccent: '#e17c6f',
  },
  [ITEM_IDS.GP_DEATH_SPIKES]: {
    id: ITEM_IDS.GP_DEATH_SPIKES, key: 'gp_death_spikes', name: "Death Spikes",
    description: "Death Spikes — GrowPixel collection item. Hazard spikes.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 2, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_DEATH_SPIKES, drops: [{ itemId: ITEM_IDS.GP_DEATH_SPIKES, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DEATH_SPIKES, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 8, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_DANGER_SIGN, ITEM_IDS.GP_SEED_ROCK_BACKGROUND],
    colorPrimary: '#55515c', colorSecondary: '#25232b', colorAccent: '#ff6464',
  },
  [ITEM_IDS.GP_DUNGEON_DOOR]: {
    id: ITEM_IDS.GP_DUNGEON_DOOR, key: 'gp_dungeon_door', name: "Dungeon Door",
    description: "Dungeon Door — Pass-through background iron archway with gateway linking capability. Wrench to link coordinates or punch to travel.",
    category: 'background', rarity: 'rare',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 7,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_DUNGEON_DOOR, drops: [{ itemId: ITEM_IDS.GP_DUNGEON_DOOR, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DUNGEON_DOOR, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 8, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_DOOR, ITEM_IDS.GP_SEED_WINDOW],
    colorPrimary: '#665247', colorSecondary: '#342a27', colorAccent: '#b48c6e',
  },
  [ITEM_IDS.GP_BUSH]: {
    id: ITEM_IDS.GP_BUSH, key: 'gp_bush', name: "Bush",
    description: "Bush — GrowPixel collection item. Splice Poppy Seed + Rose Seed.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_BUSH, drops: [{ itemId: ITEM_IDS.GP_BUSH, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BUSH, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 9, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_POPPY, ITEM_IDS.GP_SEED_ROSE],
    colorPrimary: '#3e9148', colorSecondary: '#235a32', colorAccent: '#8bd66c',
  },
  [ITEM_IDS.GP_HEDGE]: {
    id: ITEM_IDS.GP_HEDGE, key: 'gp_hedge', name: "Hedge",
    description: "Hedge — GrowPixel collection item. Harvest drop from Bush tree.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_HEDGE, drops: [{ itemId: ITEM_IDS.GP_HEDGE, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_HEDGE, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 9, hardnessVerified: true, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    colorPrimary: '#347c3e', colorSecondary: '#1d4e2b', colorAccent: '#74bd5c',
  },
  [ITEM_IDS.GP_ORANGE_BLOCK]: {
    id: ITEM_IDS.GP_ORANGE_BLOCK, key: 'gp_orange_block', name: "Orange Block",
    description: "Orange Block — GrowPixel collection item. Splice Bricks Seed + Poppy Seed.",
    category: 'foreground', rarity: 'rare',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_ORANGE_BLOCK, drops: [{ itemId: ITEM_IDS.GP_ORANGE_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_ORANGE_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 9, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_POPPY],
    colorPrimary: '#e68a32', colorSecondary: '#985020', colorAccent: '#ffc16c',
  },
  [ITEM_IDS.GP_BLUE_BLOCK]: {
    id: ITEM_IDS.GP_BLUE_BLOCK, key: 'gp_blue_block', name: "Blue Block",
    description: "Blue Block — GrowPixel collection item. Splice Bricks Seed + Blueberry Seed.",
    category: 'foreground', rarity: 'epic',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 4,
    seedId: ITEM_IDS.GP_SEED_BLUE_BLOCK, drops: [{ itemId: ITEM_IDS.GP_BLUE_BLOCK, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BLUE_BLOCK, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 15, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_BRICKS, ITEM_IDS.GP_SEED_BLUEBERRY],
    colorPrimary: '#438ad5', colorSecondary: '#254b8b', colorAccent: '#a6d8ff',
  },
  [ITEM_IDS.GP_POPPY]: {
    id: ITEM_IDS.GP_POPPY, key: 'gp_poppy', name: "Poppy",
    description: "Poppy — GrowPixel collection item. Splice Rose Seed + Daisy Seed.",
    category: 'foreground', rarity: 'uncommon',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_POPPY, drops: [{ itemId: ITEM_IDS.GP_POPPY, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_POPPY, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 6, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_ROSE, ITEM_IDS.GP_SEED_DAISY],
    colorPrimary: '#e34b63', colorSecondary: '#87283f', colorAccent: '#ff9cab',
  },
  [ITEM_IDS.GP_WOODEN_BACKGROUND]: {
    id: ITEM_IDS.GP_WOODEN_BACKGROUND, key: 'gp_wooden_background', name: "Wooden Background",
    description: "Wooden Background — GrowPixel collection item. Splice Grass Seed + Door Seed.",
    category: 'background', rarity: 'uncommon',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 2,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_WOODEN_BACKGROUND, drops: [{ itemId: ITEM_IDS.GP_WOODEN_BACKGROUND, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_WOODEN_BACKGROUND, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_GRASS, ITEM_IDS.GP_SEED_DOOR],
    colorPrimary: '#795332', colorSecondary: '#4b321f', colorAccent: '#bd8b59',
  },
  [ITEM_IDS.GP_ROCK_BACKGROUND]: {
    id: ITEM_IDS.GP_ROCK_BACKGROUND, key: 'gp_rock_background', name: "Rock Background",
    description: "Rock Background — GrowPixel collection item. Splice Rock Seed + Door Seed.",
    category: 'background', rarity: 'common',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_ROCK_BACKGROUND, drops: [{ itemId: ITEM_IDS.GP_ROCK_BACKGROUND, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_ROCK_BACKGROUND, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 3, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    spliceIngredients: [ITEM_IDS.GP_SEED_ROCK, ITEM_IDS.GP_SEED_DOOR],
    colorPrimary: '#555d68', colorSecondary: '#303640', colorAccent: '#8994a4',
  },
  [ITEM_IDS.GP_POINTY_SIGN]: {
    id: ITEM_IDS.GP_POINTY_SIGN, key: 'gp_pointy_sign', name: "Pointy Sign",
    description: "Pointy Sign — GrowPixel collection item. Walkthrough directional message sign.",
    category: 'interactive', rarity: 'uncommon',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 1,
    seedId: ITEM_IDS.GP_SEED_POINTY_SIGN, drops: [{ itemId: ITEM_IDS.GP_POINTY_SIGN, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_POINTY_SIGN, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 4, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_DOOR, ITEM_IDS.GP_SEED_SIGN],
    colorPrimary: '#b47c45', colorSecondary: '#6d4829', colorAccent: '#e1b67a',
  },
  [ITEM_IDS.GP_DANGER_SIGN]: {
    id: ITEM_IDS.GP_DANGER_SIGN, key: 'gp_danger_sign', name: "Danger Sign",
    description: "Danger Sign — GrowPixel collection item. Walkthrough warning message sign.",
    category: 'interactive', rarity: 'uncommon',
    stackLimit: 200, collision: 'none', breakable: true, hardness: 4,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 2,
    seedId: ITEM_IDS.GP_SEED_DANGER_SIGN, drops: [{ itemId: ITEM_IDS.GP_DANGER_SIGN, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_DANGER_SIGN, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 5, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_LAVA, ITEM_IDS.GP_SEED_POINTY_SIGN],
    colorPrimary: '#d45a37', colorSecondary: '#7d3025', colorAccent: '#ffb15f',
  },
  [ITEM_IDS.GP_BLUEBERRY]: {
    id: ITEM_IDS.GP_BLUEBERRY, key: 'gp_blueberry', name: "Blueberry",
    description: "Blueberry — GrowPixel collection item. Splice Bush Seed + Mushroom Seed.",
    category: 'foreground', rarity: 'epic',
    stackLimit: 200, collision: 'solid', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 1, xpValue: 3,
    seedId: ITEM_IDS.GP_SEED_BLUEBERRY, drops: [{ itemId: ITEM_IDS.GP_BLUEBERRY, chance: 1, minQty: 1, maxQty: 1 }, { itemId: ITEM_IDS.GP_SEED_BLUEBERRY, chance: 0.2, minQty: 1, maxQty: 1 }],
    growPixelRarity: 12, hardnessVerified: false, seedDropChance: 0.2, seedDropChanceVerified: false, gemValueVerified: false, economyValue: null,
    transparent: true,
    spliceIngredients: [ITEM_IDS.GP_SEED_BUSH, ITEM_IDS.GP_SEED_MUSHROOM],
    colorPrimary: '#3d68b8', colorSecondary: '#263c75', colorAccent: '#91b6ff',
  },

  // --- GrowPixel Collection Seeds (600..641) ---
  [ITEM_IDS.GP_SEED_DIRT]: {
    id: ITEM_IDS.GP_SEED_DIRT, key: 'gp_seed_dirt', name: "Dirt Seed",
    description: "Plant to grow a Dirt tree. Growth time 31s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_DIRT,
    growthTimeMs: 31000, growPixelRarity: 1, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#8b5a35', colorSecondary: '#5b3925', colorAccent: '#bd895c',
  },
  [ITEM_IDS.GP_SEED_ROCK]: {
    id: ITEM_IDS.GP_SEED_ROCK, key: 'gp_seed_rock', name: "Rock Seed",
    description: "Plant to grow a Rock tree. Growth time 31s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_ROCK,
    growthTimeMs: 31000, growPixelRarity: 1, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#737b86', colorSecondary: '#454b55', colorAccent: '#aab3bf',
  },
  [ITEM_IDS.GP_SEED_LAVA]: {
    id: ITEM_IDS.GP_SEED_LAVA, key: 'gp_seed_lava', name: "Lava Seed",
    description: "Plant to grow a Lava tree. Growth time 31s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_LAVA,
    growthTimeMs: 31000, growPixelRarity: 1, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#d64a24', colorSecondary: '#782b1b', colorAccent: '#ff9a42',
  },
  [ITEM_IDS.GP_SEED_CAVE_BACKGROUND]: {
    id: ITEM_IDS.GP_SEED_CAVE_BACKGROUND, key: 'gp_seed_cave_background', name: "Cave Background Seed",
    description: "Plant to grow a Cave Background tree. Growth time 31s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_CAVE_BACKGROUND,
    growthTimeMs: 31000, growPixelRarity: 1, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#49372f', colorSecondary: '#2e241f', colorAccent: '#765846',
  },
  [ITEM_IDS.GP_SEED_SAND]: {
    id: ITEM_IDS.GP_SEED_SAND, key: 'gp_seed_sand', name: "Sand Seed",
    description: "Plant to grow a Sand tree. Growth time 31s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_SAND,
    growthTimeMs: 31000, growPixelRarity: 1, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#d9c17b', colorSecondary: '#a88d4d', colorAccent: '#f3e1a5',
  },
  [ITEM_IDS.GP_SEED_DOOR]: {
    id: ITEM_IDS.GP_SEED_DOOR, key: 'gp_seed_door', name: "Door Seed",
    description: "Plant to grow a Door tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_DOOR,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#a76b3e', colorSecondary: '#694126', colorAccent: '#d99a62',
  },
  [ITEM_IDS.GP_SEED_GLASS_PANE]: {
    id: ITEM_IDS.GP_SEED_GLASS_PANE, key: 'gp_seed_glass_pane', name: "Glass Pane Seed",
    description: "Plant to grow a Glass Pane tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_GLASS_PANE,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#a5e7f4', colorSecondary: '#5599b1', colorAccent: '#e8ffff',
  },
  [ITEM_IDS.GP_SEED_GRASS]: {
    id: ITEM_IDS.GP_SEED_GRASS, key: 'gp_seed_grass', name: "Grass Seed",
    description: "Plant to grow a Grass tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_GRASS,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#4caa45', colorSecondary: '#2f7434', colorAccent: '#8add64',
  },
  [ITEM_IDS.GP_SEED_LAVA_ROCK]: {
    id: ITEM_IDS.GP_SEED_LAVA_ROCK, key: 'gp_seed_lava_rock', name: "Lava Rock Seed",
    description: "Plant to grow a Lava Rock tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_LAVA_ROCK,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#8e3927', colorSecondary: '#4e241f', colorAccent: '#e66a3e',
  },
  [ITEM_IDS.GP_SEED_SIGN]: {
    id: ITEM_IDS.GP_SEED_SIGN, key: 'gp_seed_sign', name: "Sign Seed",
    description: "Plant to grow a Sign tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_SIGN,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#b47c45', colorSecondary: '#6d4829', colorAccent: '#e1b67a',
  },
  [ITEM_IDS.GP_SEED_WOOD_BLOCK]: {
    id: ITEM_IDS.GP_SEED_WOOD_BLOCK, key: 'gp_seed_wood_block', name: "Wood Block Seed",
    description: "Plant to grow a Wood Block tree. Growth time 1m 8s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_WOOD_BLOCK,
    growthTimeMs: 68000, growPixelRarity: 2, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#9c6538', colorSecondary: '#624025', colorAccent: '#d39a60',
  },
  [ITEM_IDS.GP_SEED_BRICKS]: {
    id: ITEM_IDS.GP_SEED_BRICKS, key: 'gp_seed_bricks', name: "Bricks Seed",
    description: "Plant to grow a Bricks tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_BRICKS,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#a65c4c', colorSecondary: '#683a35', colorAccent: '#d58c79',
  },
  [ITEM_IDS.GP_SEED_CRAPPY_SIGN]: {
    id: ITEM_IDS.GP_SEED_CRAPPY_SIGN, key: 'gp_seed_crappy_sign', name: "Crappy Sign Seed",
    description: "Plant to grow a Crappy Sign tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_CRAPPY_SIGN,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#8d653d', colorSecondary: '#5c432b', colorAccent: '#c79b61',
  },
  [ITEM_IDS.GP_SEED_DAISY]: {
    id: ITEM_IDS.GP_SEED_DAISY, key: 'gp_seed_daisy', name: "Daisy Seed",
    description: "Plant to grow a Daisy tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_DAISY,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#f2df56', colorSecondary: '#b89a2d', colorAccent: '#fff6a3',
  },
  [ITEM_IDS.GP_SEED_MUSHROOM]: {
    id: ITEM_IDS.GP_SEED_MUSHROOM, key: 'gp_seed_mushroom', name: "Mushroom Seed",
    description: "Plant to grow a Mushroom tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_MUSHROOM,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#c35c4c', colorSecondary: '#713d39', colorAccent: '#f2b5a4',
  },
  [ITEM_IDS.GP_SEED_ROSE]: {
    id: ITEM_IDS.GP_SEED_ROSE, key: 'gp_seed_rose', name: "Rose Seed",
    description: "Plant to grow a Rose tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_ROSE,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#c83d62', colorSecondary: '#76253f', colorAccent: '#ff9bb3',
  },
  [ITEM_IDS.GP_SEED_WHEAT]: {
    id: ITEM_IDS.GP_SEED_WHEAT, key: 'gp_seed_wheat', name: "Wheat Seed",
    description: "Plant to grow a Wheat tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_WHEAT,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#d9b84c', colorSecondary: '#8d7130', colorAccent: '#f5e29a',
  },
  [ITEM_IDS.GP_SEED_WOODEN_PLATFORM]: {
    id: ITEM_IDS.GP_SEED_WOODEN_PLATFORM, key: 'gp_seed_wooden_platform', name: "Wooden Platform Seed",
    description: "Plant to grow a Wooden Platform tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_WOODEN_PLATFORM,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#b77b45', colorSecondary: '#704723', colorAccent: '#e0ad70',
  },
  [ITEM_IDS.GP_SEED_BLACK_BLOCK]: {
    id: ITEM_IDS.GP_SEED_BLACK_BLOCK, key: 'gp_seed_black_block', name: "Black Block Seed",
    description: "Plant to grow a Black Block tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_BLACK_BLOCK,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#34343c', colorSecondary: '#17171d', colorAccent: '#666675',
  },
  [ITEM_IDS.GP_SEED_BROWN_BLOCK]: {
    id: ITEM_IDS.GP_SEED_BROWN_BLOCK, key: 'gp_seed_brown_block', name: "Brown Block Seed",
    description: "Plant to grow a Brown Block tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_BROWN_BLOCK,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#815239', colorSecondary: '#4f3024', colorAccent: '#bd8964',
  },
  [ITEM_IDS.GP_SEED_GREY_BLOCK]: {
    id: ITEM_IDS.GP_SEED_GREY_BLOCK, key: 'gp_seed_grey_block', name: "Grey Block Seed",
    description: "Plant to grow a Grey Block tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_GREY_BLOCK,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#89909a', colorSecondary: '#535b65', colorAccent: '#c1c7ce',
  },
  [ITEM_IDS.GP_SEED_RED_BLOCK]: {
    id: ITEM_IDS.GP_SEED_RED_BLOCK, key: 'gp_seed_red_block', name: "Red Block Seed",
    description: "Plant to grow a Red Block tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_RED_BLOCK,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#c43e43', colorSecondary: '#76252b', colorAccent: '#ff8588',
  },
  [ITEM_IDS.GP_SEED_AQUA_BLOCK]: {
    id: ITEM_IDS.GP_SEED_AQUA_BLOCK, key: 'gp_seed_aqua_block', name: "Aqua Block Seed",
    description: "Plant to grow an Aqua Block tree. Growth time 4m 35s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_AQUA_BLOCK,
    growthTimeMs: 275000, growPixelRarity: 5, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#42c9c5', colorSecondary: '#237a83', colorAccent: '#a1fff2',
  },
  [ITEM_IDS.GP_SEED_GREEN_BLOCK]: {
    id: ITEM_IDS.GP_SEED_GREEN_BLOCK, key: 'gp_seed_green_block', name: "Green Block Seed",
    description: "Plant to grow a Green Block tree. Growth time 4m 35s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_GREEN_BLOCK,
    growthTimeMs: 275000, growPixelRarity: 5, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#4eaa50', colorSecondary: '#286b35', colorAccent: '#a1e878',
  },
  [ITEM_IDS.GP_SEED_WHITE_BLOCK]: {
    id: ITEM_IDS.GP_SEED_WHITE_BLOCK, key: 'gp_seed_white_block', name: "White Block Seed",
    description: "Plant to grow a White Block tree. Growth time 6m 36s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_WHITE_BLOCK,
    growthTimeMs: 396000, growPixelRarity: 6, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#e8e8e0', colorSecondary: '#a6a69d', colorAccent: '#ffffff',
  },
  [ITEM_IDS.GP_SEED_WINDOW]: {
    id: ITEM_IDS.GP_SEED_WINDOW, key: 'gp_seed_window', name: "Window Seed",
    description: "Plant to grow a Window tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_WINDOW,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#a5e7f4', colorSecondary: '#5599b1', colorAccent: '#e8ffff',
  },
  [ITEM_IDS.GP_SEED_YELLOW_BLOCK]: {
    id: ITEM_IDS.GP_SEED_YELLOW_BLOCK, key: 'gp_seed_yellow_block', name: "Yellow Block Seed",
    description: "Plant to grow a Yellow Block tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_YELLOW_BLOCK,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#e5c747', colorSecondary: '#a58626', colorAccent: '#fff19a',
  },
  [ITEM_IDS.GP_SEED_GLASS_BLOCK]: {
    id: ITEM_IDS.GP_SEED_GLASS_BLOCK, key: 'gp_seed_glass_block', name: "Glass Block Seed",
    description: "Plant to grow a Glass Block tree. Growth time 9m 13s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_GLASS_BLOCK,
    growthTimeMs: 553000, growPixelRarity: 7, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#8bd8e9', colorSecondary: '#3e879c', colorAccent: '#e4ffff',
  },
  [ITEM_IDS.GP_SEED_TOILET]: {
    id: ITEM_IDS.GP_SEED_TOILET, key: 'gp_seed_toilet', name: "Toilet Seed",
    description: "Plant to grow a Toilet tree. Growth time 6m 36s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_TOILET,
    growthTimeMs: 396000, growPixelRarity: 6, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#e8e9e7', colorSecondary: '#9fa4a7', colorAccent: '#ffffff',
  },
  [ITEM_IDS.GP_SEED_RED_BRICKS]: {
    id: ITEM_IDS.GP_SEED_RED_BRICKS, key: 'gp_seed_red_bricks', name: "Red Bricks Seed",
    description: "Plant to grow a Red Bricks tree. Growth time 9m 13s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_RED_BRICKS,
    growthTimeMs: 553000, growPixelRarity: 7, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#a94740', colorSecondary: '#682b2a', colorAccent: '#e17c6f',
  },
  [ITEM_IDS.GP_SEED_DEATH_SPIKES]: {
    id: ITEM_IDS.GP_SEED_DEATH_SPIKES, key: 'gp_seed_death_spikes', name: "Death Spikes Seed",
    description: "Plant to grow a Death Spikes tree. Growth time 12m 32s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_DEATH_SPIKES,
    growthTimeMs: 752000, growPixelRarity: 8, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#55515c', colorSecondary: '#25232b', colorAccent: '#ff6464',
  },
  [ITEM_IDS.GP_SEED_DUNGEON_DOOR]: {
    id: ITEM_IDS.GP_SEED_DUNGEON_DOOR, key: 'gp_seed_dungeon_door', name: "Dungeon Door Seed",
    description: "Plant to grow a Dungeon Door tree. Growth time 12m 32s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_DUNGEON_DOOR,
    growthTimeMs: 752000, growPixelRarity: 8, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#665247', colorSecondary: '#342a27', colorAccent: '#b48c6e',
  },
  [ITEM_IDS.GP_SEED_BUSH]: {
    id: ITEM_IDS.GP_SEED_BUSH, key: 'gp_seed_bush', name: "Bush Seed",
    description: "Plant to grow a Bush tree. Growth time 16m 39s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_BUSH,
    growthTimeMs: 999000, growPixelRarity: 9, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, bonusHarvestDrops: [{ itemId: ITEM_IDS.GP_HEDGE, chance: 0.2, minQty: 1, maxQty: 1 }], bonusHarvestDropsVerified: false, colorPrimary: '#3e9148', colorSecondary: '#235a32', colorAccent: '#8bd66c',
  },
  [ITEM_IDS.GP_SEED_HEDGE]: {
    id: ITEM_IDS.GP_SEED_HEDGE, key: 'gp_seed_hedge', name: "Hedge Seed",
    description: "Plant to grow a Hedge tree. Growth time 16m 39s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_HEDGE,
    growthTimeMs: 999000, growPixelRarity: 9, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#347c3e', colorSecondary: '#1d4e2b', colorAccent: '#74bd5c',
  },
  [ITEM_IDS.GP_SEED_ORANGE_BLOCK]: {
    id: ITEM_IDS.GP_SEED_ORANGE_BLOCK, key: 'gp_seed_orange_block', name: "Orange Block Seed",
    description: "Plant to grow an Orange Block tree. Growth time 16m 39s.",
    category: 'seed', rarity: 'rare', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_ORANGE_BLOCK,
    growthTimeMs: 999000, growPixelRarity: 9, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#e68a32', colorSecondary: '#985020', colorAccent: '#ffc16c',
  },
  [ITEM_IDS.GP_SEED_BLUE_BLOCK]: {
    id: ITEM_IDS.GP_SEED_BLUE_BLOCK, key: 'gp_seed_blue_block', name: "Blue Block Seed",
    description: "Plant to grow a Blue Block tree. Growth time 63m 45s.",
    category: 'seed', rarity: 'epic', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 4, producesTileId: ITEM_IDS.GP_BLUE_BLOCK,
    growthTimeMs: 3825000, growPixelRarity: 15, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#438ad5', colorSecondary: '#254b8b', colorAccent: '#a6d8ff',
  },
  [ITEM_IDS.GP_SEED_POPPY]: {
    id: ITEM_IDS.GP_SEED_POPPY, key: 'gp_seed_poppy', name: "Poppy Seed",
    description: "Plant to grow a Poppy tree. Growth time 6m 36s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_POPPY,
    growthTimeMs: 396000, growPixelRarity: 6, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#e34b63', colorSecondary: '#87283f', colorAccent: '#ff9cab',
  },
  [ITEM_IDS.GP_SEED_WOODEN_BACKGROUND]: {
    id: ITEM_IDS.GP_SEED_WOODEN_BACKGROUND, key: 'gp_seed_wooden_background', name: "Wooden Background Seed",
    description: "Plant to grow a Wooden Background tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_WOODEN_BACKGROUND,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#795332', colorSecondary: '#4b321f', colorAccent: '#bd8b59',
  },
  [ITEM_IDS.GP_SEED_ROCK_BACKGROUND]: {
    id: ITEM_IDS.GP_SEED_ROCK_BACKGROUND, key: 'gp_seed_rock_background', name: "Rock Background Seed",
    description: "Plant to grow a Rock Background tree. Growth time 1m 57s.",
    category: 'seed', rarity: 'common', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_ROCK_BACKGROUND,
    growthTimeMs: 117000, growPixelRarity: 3, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#555d68', colorSecondary: '#303640', colorAccent: '#8994a4',
  },
  [ITEM_IDS.GP_SEED_POINTY_SIGN]: {
    id: ITEM_IDS.GP_SEED_POINTY_SIGN, key: 'gp_seed_pointy_sign', name: "Pointy Sign Seed",
    description: "Plant to grow a Pointy Sign tree. Growth time 3m 4s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.GP_POINTY_SIGN,
    growthTimeMs: 184000, growPixelRarity: 4, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#b47c45', colorSecondary: '#6d4829', colorAccent: '#e1b67a',
  },
  [ITEM_IDS.GP_SEED_DANGER_SIGN]: {
    id: ITEM_IDS.GP_SEED_DANGER_SIGN, key: 'gp_seed_danger_sign', name: "Danger Sign Seed",
    description: "Plant to grow a Danger Sign tree. Growth time 4m 35s.",
    category: 'seed', rarity: 'uncommon', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.GP_DANGER_SIGN,
    growthTimeMs: 275000, growPixelRarity: 5, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#d45a37', colorSecondary: '#7d3025', colorAccent: '#ffb15f',
  },
  [ITEM_IDS.GP_SEED_BLUEBERRY]: {
    id: ITEM_IDS.GP_SEED_BLUEBERRY, key: 'gp_seed_blueberry', name: "Blueberry Seed",
    description: "Plant to grow a Blueberry tree. Growth time 34m 48s.",
    category: 'seed', rarity: 'epic', stackLimit: 200,
    collision: 'none', breakable: true, hardness: 1, placeable: true, tradeable: true,
    gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.GP_BLUEBERRY,
    growthTimeMs: 2088000, growPixelRarity: 12, seedDropChance: null,
    economyValue: null, treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 }, treeHarvestYieldVerified: false, colorPrimary: '#3d68b8', colorSecondary: '#263c75', colorAccent: '#91b6ff',
  },

  // --- Biome Tech Tree Seeds (750..774) & Fluid/Parkour Seeds (780..782) ---
  [ITEM_IDS.SEED_DESERT_SAND]: {
    id: ITEM_IDS.SEED_DESERT_SAND, key: 'seed_desert_sand', name: 'Desert Sand Seed',
    description: 'Plant to grow Desert Sand. Spliced from Sand + Dirt.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 1, producesTileId: ITEM_IDS.DESERT_SAND,
    growthTimeMs: 36000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.GP_SEED_SAND, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#e6c477', colorSecondary: '#ad8745', colorAccent: '#f7e5a9',
  },
  [ITEM_IDS.SEED_RED_SANDSTONE]: {
    id: ITEM_IDS.SEED_RED_SANDSTONE, key: 'seed_red_sandstone', name: 'Red Sandstone Seed',
    description: 'Plant to grow Red Sandstone. Spliced from Desert Sand + Rock.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.RED_SANDSTONE,
    growthTimeMs: 65000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DESERT_SAND, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#b96d45', colorSecondary: '#79442f', colorAccent: '#e6a078',
  },
  [ITEM_IDS.SEED_DESERT_HARDPAN]: {
    id: ITEM_IDS.SEED_DESERT_HARDPAN, key: 'seed_desert_hardpan', name: 'Desert Hardpan Seed',
    description: 'Plant to grow Desert Hardpan. Spliced from Desert Sand + Cave Background.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.DESERT_HARDPAN,
    growthTimeMs: 65000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DESERT_SAND, ITEM_IDS.GP_SEED_CAVE_BACKGROUND],
    colorPrimary: '#b69a63', colorSecondary: '#75613f', colorAccent: '#ddc58e',
  },
  [ITEM_IDS.SEED_SALT_CRUST]: {
    id: ITEM_IDS.SEED_SALT_CRUST, key: 'seed_salt_crust', name: 'Salt Crust Seed',
    description: 'Plant to grow Salt Crust. Spliced from Desert Hardpan + White Block.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.SALT_CRUST,
    growthTimeMs: 98000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DESERT_HARDPAN, ITEM_IDS.GP_SEED_WHITE_BLOCK],
    colorPrimary: '#e7e2cf', colorSecondary: '#aaa38e', colorAccent: '#fffbed',
  },
  [ITEM_IDS.SEED_DUNE_GRASS]: {
    id: ITEM_IDS.SEED_DUNE_GRASS, key: 'seed_dune_grass', name: 'Dune Grass Seed',
    description: 'Plant to grow Dune Grass. Spliced from Desert Sand + Grass.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.DUNE_GRASS,
    growthTimeMs: 65000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DESERT_SAND, ITEM_IDS.GP_SEED_GRASS],
    colorPrimary: '#a9a04f', colorSecondary: '#656532', colorAccent: '#d3c978',
  },
  [ITEM_IDS.SEED_CACTUS]: {
    id: ITEM_IDS.SEED_CACTUS, key: 'seed_cactus', name: 'Desert Cactus Seed',
    description: 'Plant to grow Desert Cactus. Spliced from Dune Grass + Green Block.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.CACTUS,
    growthTimeMs: 98000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DUNE_GRASS, ITEM_IDS.GP_SEED_GREEN_BLOCK],
    colorPrimary: '#4f9b55', colorSecondary: '#28613b', colorAccent: '#9cdb79',
  },
  [ITEM_IDS.SEED_DRY_ROOT]: {
    id: ITEM_IDS.SEED_DRY_ROOT, key: 'seed_dry_root', name: 'Dry Root Seed',
    description: 'Plant to grow Dry Root. Spliced from Desert Sand + Wood Block.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.DRY_ROOT,
    growthTimeMs: 65000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_DESERT_SAND, ITEM_IDS.GP_SEED_WOOD_BLOCK],
    colorPrimary: '#987044', colorSecondary: '#5b422e', colorAccent: '#c79c63',
  },
  [ITEM_IDS.SEED_DESERT_GRAVEL]: {
    id: ITEM_IDS.SEED_DESERT_GRAVEL, key: 'seed_desert_gravel', name: 'Desert Gravel Seed',
    description: 'Plant to grow Desert Gravel. Spliced from Red Sandstone + Sand.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.DESERT_GRAVEL,
    growthTimeMs: 65000, biomeBranch: 'desert', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_RED_SANDSTONE, ITEM_IDS.GP_SEED_SAND],
    colorPrimary: '#aa987a', colorSecondary: '#6d6252', colorAccent: '#d5c3a0',
  },
  [ITEM_IDS.SEED_FROST_SNOW]: {
    id: ITEM_IDS.SEED_FROST_SNOW, key: 'seed_frost_snow', name: 'Powder Snow Seed',
    description: 'Plant to grow Powder Snow. Spliced from Glass Pane + Sand.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.FROST_SNOW,
    growthTimeMs: 42000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.GP_SEED_GLASS_PANE, ITEM_IDS.GP_SEED_SAND],
    colorPrimary: '#e9f5ff', colorSecondary: '#b5d2e5', colorAccent: '#ffffff',
  },
  [ITEM_IDS.SEED_PACKED_SNOW]: {
    id: ITEM_IDS.SEED_PACKED_SNOW, key: 'seed_packed_snow', name: 'Packed Snow Seed',
    description: 'Plant to grow Packed Snow. Spliced from Powder Snow + Dirt.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.PACKED_SNOW,
    growthTimeMs: 68000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_FROST_SNOW, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#c8e3f2', colorSecondary: '#88b5cc', colorAccent: '#f0fbff',
  },
  [ITEM_IDS.SEED_GLACIER_ICE]: {
    id: ITEM_IDS.SEED_GLACIER_ICE, key: 'seed_glacier_ice', name: 'Glacier Ice Seed',
    description: 'Plant to grow slick Glacier Ice. Spliced from Packed Snow + Glass Block.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.GLACIER_ICE,
    growthTimeMs: 110000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_PACKED_SNOW, ITEM_IDS.GP_SEED_GLASS_BLOCK],
    colorPrimary: '#86c7de', colorSecondary: '#477f9d', colorAccent: '#d5f8ff',
  },
  [ITEM_IDS.SEED_PERMAFROST]: {
    id: ITEM_IDS.SEED_PERMAFROST, key: 'seed_permafrost', name: 'Permafrost Seed',
    description: 'Plant to grow Permafrost. Spliced from Powder Snow + Rock.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.PERMAFROST,
    growthTimeMs: 74000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_FROST_SNOW, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#879c9c', colorSecondary: '#53686c', colorAccent: '#c2d4d0',
  },
  [ITEM_IDS.SEED_FROZEN_DIRT]: {
    id: ITEM_IDS.SEED_FROZEN_DIRT, key: 'seed_frozen_dirt', name: 'Frozen Tundra Seed',
    description: 'Plant to grow Frozen Tundra Soil. Spliced from Permafrost + Dirt.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.FROZEN_DIRT,
    growthTimeMs: 74000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_PERMAFROST, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#786d60', colorSecondary: '#4a4744', colorAccent: '#aaa08f',
  },
  [ITEM_IDS.SEED_BLUE_ICE]: {
    id: ITEM_IDS.SEED_BLUE_ICE, key: 'seed_blue_ice', name: 'Blue Ice Seed',
    description: 'Plant to grow ultra-slick Blue Ice. Spliced from Glacier Ice + Aqua Block.',
    category: 'seed', rarity: 'rare', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 5, producesTileId: ITEM_IDS.BLUE_ICE,
    growthTimeMs: 185000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_GLACIER_ICE, ITEM_IDS.GP_SEED_AQUA_BLOCK],
    colorPrimary: '#4b9fc9', colorSecondary: '#245c88', colorAccent: '#a4e7ff',
  },
  [ITEM_IDS.SEED_FROST_ROCK]: {
    id: ITEM_IDS.SEED_FROST_ROCK, key: 'seed_frost_rock', name: 'Frost Rock Seed',
    description: 'Plant to grow Frost Rock. Spliced from Glacier Ice + Rock.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.FROST_ROCK,
    growthTimeMs: 85000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_GLACIER_ICE, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#788995', colorSecondary: '#46545e', colorAccent: '#b9cad2',
  },
  [ITEM_IDS.SEED_ICICLE]: {
    id: ITEM_IDS.SEED_ICICLE, key: 'seed_icicle', name: 'Icicle Seed',
    description: 'Plant to grow Icicles. Spliced from Glacier Ice + Window.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.ICICLE,
    growthTimeMs: 110000, biomeBranch: 'arctic', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_GLACIER_ICE, ITEM_IDS.GP_SEED_WINDOW],
    colorPrimary: '#b9e7f4', colorSecondary: '#6fa8bd', colorAccent: '#efffff',
  },
  [ITEM_IDS.SEED_CAVE_LIMESTONE]: {
    id: ITEM_IDS.SEED_CAVE_LIMESTONE, key: 'seed_cave_limestone', name: 'Cave Limestone Seed',
    description: 'Plant to grow Cave Limestone. Spliced from Cave Background + Rock.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.CAVE_LIMESTONE,
    growthTimeMs: 50000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.GP_SEED_CAVE_BACKGROUND, ITEM_IDS.GP_SEED_ROCK],
    colorPrimary: '#b6ad91', colorSecondary: '#746d5a', colorAccent: '#e3dcc1',
  },
  [ITEM_IDS.SEED_CAVE_SHALE]: {
    id: ITEM_IDS.SEED_CAVE_SHALE, key: 'seed_cave_shale', name: 'Cave Shale Seed',
    description: 'Plant to grow Cave Shale. Spliced from Cave Limestone + Rock Background.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.CAVE_SHALE,
    growthTimeMs: 68000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_LIMESTONE, ITEM_IDS.GP_SEED_ROCK_BACKGROUND],
    colorPrimary: '#657078', colorSecondary: '#3d454c', colorAccent: '#9aa8ad',
  },
  [ITEM_IDS.SEED_CAVE_GRAVEL]: {
    id: ITEM_IDS.SEED_CAVE_GRAVEL, key: 'seed_cave_gravel', name: 'Cave Gravel Seed',
    description: 'Plant to grow Cave Gravel. Spliced from Cave Limestone + Sand.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.CAVE_GRAVEL,
    growthTimeMs: 62000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_LIMESTONE, ITEM_IDS.GP_SEED_SAND],
    colorPrimary: '#8e8173', colorSecondary: '#554d47', colorAccent: '#c2b4a2',
  },
  [ITEM_IDS.SEED_GRANITE]: {
    id: ITEM_IDS.SEED_GRANITE, key: 'seed_granite', name: 'Granite Seed',
    description: 'Plant to grow Granite. Spliced from Cave Shale + Lava Rock.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.GRANITE,
    growthTimeMs: 112000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_SHALE, ITEM_IDS.GP_SEED_LAVA_ROCK],
    colorPrimary: '#9a8580', colorSecondary: '#5f5353', colorAccent: '#c8b6ae',
  },
  [ITEM_IDS.SEED_STALACTITE]: {
    id: ITEM_IDS.SEED_STALACTITE, key: 'seed_stalactite', name: 'Stalactite Seed',
    description: 'Plant to grow Stalactites. Spliced from Cave Limestone + Pointy Sign.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.STALACTITE,
    growthTimeMs: 112000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_LIMESTONE, ITEM_IDS.GP_SEED_POINTY_SIGN],
    colorPrimary: '#b7aa8b', colorSecondary: '#786e58', colorAccent: '#e6d8b8',
  },
  [ITEM_IDS.SEED_STALAGMITE]: {
    id: ITEM_IDS.SEED_STALAGMITE, key: 'seed_stalagmite', name: 'Stalagmite Seed',
    description: 'Plant to grow Stalagmites. Spliced from Cave Shale + Pointy Sign.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 3, producesTileId: ITEM_IDS.STALAGMITE,
    growthTimeMs: 112000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_SHALE, ITEM_IDS.GP_SEED_POINTY_SIGN],
    colorPrimary: '#aa9b7a', colorSecondary: '#6a5f49', colorAccent: '#dfcca3',
  },
  [ITEM_IDS.SEED_CRYSTAL_ORE]: {
    id: ITEM_IDS.SEED_CRYSTAL_ORE, key: 'seed_crystal_ore', name: 'Crystal Ore Seed',
    description: 'Plant to grow Crystal Ore. Spliced from Granite + Aqua Block.',
    category: 'seed', rarity: 'rare', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 5, producesTileId: ITEM_IDS.CRYSTAL_ORE,
    growthTimeMs: 190000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_GRANITE, ITEM_IDS.GP_SEED_AQUA_BLOCK],
    colorPrimary: '#8d79ce', colorSecondary: '#51427f', colorAccent: '#d7c8ff',
  },
  [ITEM_IDS.SEED_UNDERGROUND_CLAY]: {
    id: ITEM_IDS.SEED_UNDERGROUND_CLAY, key: 'seed_underground_clay', name: 'Cave Clay Seed',
    description: 'Plant to grow Cave Clay. Spliced from Cave Gravel + Dirt.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.UNDERGROUND_CLAY,
    growthTimeMs: 68000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_CAVE_GRAVEL, ITEM_IDS.GP_SEED_DIRT],
    colorPrimary: '#a56f5d', colorSecondary: '#69473f', colorAccent: '#d7a18b',
  },
  [ITEM_IDS.SEED_CAVE_BACKGROUND_WALL]: {
    id: ITEM_IDS.SEED_CAVE_BACKGROUND_WALL, key: 'seed_cave_background_wall', name: 'Rugged Cave Wall Seed',
    description: 'Plant to grow Rugged Cave Walls. Spliced from Cave Background + Wood Block.',
    category: 'seed', rarity: 'common', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 2, producesTileId: ITEM_IDS.CAVE_BACKGROUND_WALL,
    growthTimeMs: 68000, biomeBranch: 'cave', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.GP_SEED_CAVE_BACKGROUND, ITEM_IDS.GP_SEED_WOOD_BLOCK],
    colorPrimary: '#554e4b', colorSecondary: '#302d2c', colorAccent: '#82756b',
  },
  [ITEM_IDS.SEED_WATER_SOURCE]: {
    id: ITEM_IDS.SEED_WATER_SOURCE, key: 'seed_water_source', name: 'Water Essence Seed',
    description: 'Plant to harvest Water Sources. Spliced from Glacier Ice + Glass Pane.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 4, producesTileId: ITEM_IDS.WATER_SOURCE,
    growthTimeMs: 95000, biomeBranch: 'tech', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_GLACIER_ICE, ITEM_IDS.GP_SEED_GLASS_PANE],
    colorPrimary: '#38a8eb', colorSecondary: '#1d69a8', colorAccent: '#b8f3ff',
  },
  [ITEM_IDS.SEED_ACID_SOURCE]: {
    id: ITEM_IDS.SEED_ACID_SOURCE, key: 'seed_acid_source', name: 'Acid Essence Seed',
    description: 'Plant to harvest Acid Vats. Spliced from Water Essence + Danger Sign.',
    category: 'seed', rarity: 'rare', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 5, producesTileId: ITEM_IDS.ACID_SOURCE,
    growthTimeMs: 135000, biomeBranch: 'tech', treeHarvestYield: { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.SEED_WATER_SOURCE, ITEM_IDS.GP_SEED_DANGER_SIGN],
    colorPrimary: '#63d93b', colorSecondary: '#2d7a1d', colorAccent: '#d2ff8c',
  },
  [ITEM_IDS.SEED_BOUNCE_PAD]: {
    id: ITEM_IDS.SEED_BOUNCE_PAD, key: 'seed_bounce_pad', name: 'Bounce Pad Seed',
    description: 'Plant to harvest Bounce Pads. Spliced from Wooden Platform + Mushroom.',
    category: 'seed', rarity: 'uncommon', stackLimit: 200, collision: 'none', breakable: true, hardness: 1,
    placeable: true, tradeable: true, gemValue: 0, xpValue: 4, producesTileId: ITEM_IDS.BOUNCE_PAD,
    growthTimeMs: 110000, biomeBranch: 'tech', treeHarvestYield: { minBlocks: 1, maxBlocks: 2, seedChance: 0.65 },
    spliceIngredients: [ITEM_IDS.GP_SEED_WOODEN_PLATFORM, ITEM_IDS.GP_SEED_MUSHROOM],
    colorPrimary: '#e67e32', colorSecondary: '#6b3e24', colorAccent: '#ffe38c',
  },
  [ITEM_IDS.GATE_KEY_I]: {
    id: ITEM_IDS.GATE_KEY_I, key: 'station_gate_key_i', name: 'Station Gate Key I',
    description: 'Opens a Tier I Station dungeon expedition. Consumed when the expedition is created.',
    category: 'material', rarity: 'common', stackLimit: 20,
    collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, colorPrimary: '#b9a16a', colorSecondary: '#6b5633', colorAccent: '#f4d98b',
  },
  [ITEM_IDS.GATE_KEY_II]: {
    id: ITEM_IDS.GATE_KEY_II, key: 'station_gate_key_ii', name: 'Station Gate Key II',
    description: 'Opens a Tier II Station dungeon expedition. Consumed when the expedition is created.',
    category: 'material', rarity: 'uncommon', stackLimit: 20,
    collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, colorPrimary: '#8c9eaa', colorSecondary: '#425866', colorAccent: '#d7efff',
  },
  [ITEM_IDS.GATE_KEY_III]: {
    id: ITEM_IDS.GATE_KEY_III, key: 'station_gate_key_iii', name: 'Station Gate Key III',
    description: 'Opens a Tier III Station dungeon expedition. Consumed when the expedition is created.',
    category: 'material', rarity: 'rare', stackLimit: 20,
    collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, colorPrimary: '#4e9a78', colorSecondary: '#245944', colorAccent: '#9bf2c1',
  },
  [ITEM_IDS.GATE_KEY_IV]: {
    id: ITEM_IDS.GATE_KEY_IV, key: 'station_gate_key_iv', name: 'Station Gate Key IV',
    description: 'Opens a Tier IV Station dungeon expedition. Consumed when the expedition is created.',
    category: 'material', rarity: 'epic', stackLimit: 20,
    collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, colorPrimary: '#8361bb', colorSecondary: '#49326e', colorAccent: '#d2b8ff',
  },
  [ITEM_IDS.GATE_KEY_V]: {
    id: ITEM_IDS.GATE_KEY_V, key: 'station_gate_key_v', name: 'Station Gate Key V',
    description: 'Opens a Tier V Station dungeon expedition. Consumed when the expedition is created.',
    category: 'material', rarity: 'epic', stackLimit: 20,
    collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: false,
    gemValue: 0, xpValue: 0, colorPrimary: '#d28c3b', colorSecondary: '#75451e', colorAccent: '#ffe0a0',
  },

  [ITEM_IDS.RAW_COAL_ORE]: {
    id: ITEM_IDS.RAW_COAL_ORE, key: 'raw_coal_ore', name: 'Raw Coal Ore', description: 'Unrefined Coal recovered from dungeon deposits.',
    category: 'material', rarity: 'common', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#555b63', colorSecondary: '#292e35', colorAccent: '#9aa3ad',
  },
  [ITEM_IDS.RAW_COPPER_ORE]: {
    id: ITEM_IDS.RAW_COPPER_ORE, key: 'raw_copper_ore', name: 'Raw Copper Ore', description: 'Unrefined Copper recovered from dungeon deposits.',
    category: 'material', rarity: 'common', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#b87545', colorSecondary: '#75452f', colorAccent: '#e8b17a',
  },
  [ITEM_IDS.RAW_IRON_ORE]: {
    id: ITEM_IDS.RAW_IRON_ORE, key: 'raw_iron_ore', name: 'Raw Iron Ore', description: 'Unrefined Iron recovered from dungeon deposits.',
    category: 'material', rarity: 'common', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#8c949b', colorSecondary: '#4d555e', colorAccent: '#d2d9df',
  },
  [ITEM_IDS.RAW_SILVER_ORE]: {
    id: ITEM_IDS.RAW_SILVER_ORE, key: 'raw_silver_ore', name: 'Raw Silver Ore', description: 'Unrefined Silver recovered from dungeon deposits.',
    category: 'material', rarity: 'uncommon', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#a9bac5', colorSecondary: '#647987', colorAccent: '#eef7ff',
  },
  [ITEM_IDS.RAW_GOLD_ORE]: {
    id: ITEM_IDS.RAW_GOLD_ORE, key: 'raw_gold_ore', name: 'Raw Gold Ore', description: 'Unrefined Gold recovered from dungeon deposits.',
    category: 'material', rarity: 'uncommon', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#d2a33d', colorSecondary: '#806020', colorAccent: '#ffe89a',
  },
  [ITEM_IDS.RAW_DIAMOND_ORE]: {
    id: ITEM_IDS.RAW_DIAMOND_ORE, key: 'raw_diamond_ore', name: 'Raw Diamond Ore', description: 'Unrefined Diamond recovered from dungeon deposits.',
    category: 'material', rarity: 'rare', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#5ec9d7', colorSecondary: '#276e85', colorAccent: '#c4fbff',
  },
  [ITEM_IDS.RAW_RUBIDRITE_ORE]: {
    id: ITEM_IDS.RAW_RUBIDRITE_ORE, key: 'raw_rubidrite_ore', name: 'Raw Rubidrite Ore', description: 'Unrefined Rubidrite recovered from dungeon deposits.',
    category: 'material', rarity: 'rare', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#bd4e6a', colorSecondary: '#70283d', colorAccent: '#ffb1c6',
  },
  [ITEM_IDS.RAW_EMERALDAZYTE_ORE]: {
    id: ITEM_IDS.RAW_EMERALDAZYTE_ORE, key: 'raw_emeraldazyte_ore', name: 'Raw Emeraldazyte Ore', description: 'Unrefined Emeraldazyte recovered from dungeon deposits.',
    category: 'material', rarity: 'rare', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#36a978', colorSecondary: '#1e6147', colorAccent: '#9affc7',
  },
  [ITEM_IDS.RAW_OBSIDIUM_ORE]: {
    id: ITEM_IDS.RAW_OBSIDIUM_ORE, key: 'raw_obsidium_ore', name: 'Raw Obsidium Ore', description: 'Unrefined Obsidium recovered from dungeon deposits.',
    category: 'material', rarity: 'epic', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#665a88', colorSecondary: '#30283f', colorAccent: '#c7b4ff',
  },
  [ITEM_IDS.RAW_DIVINIUM_ORE]: {
    id: ITEM_IDS.RAW_DIVINIUM_ORE, key: 'raw_divinium_ore', name: 'Raw Divinium Ore', description: 'Unrefined Divinium recovered from dungeon deposits.',
    category: 'material', rarity: 'epic', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#4d8fc0', colorSecondary: '#294d78', colorAccent: '#b1e1ff',
  },
  [ITEM_IDS.RAW_MYTHRILYTE_ORE]: {
    id: ITEM_IDS.RAW_MYTHRILYTE_ORE, key: 'raw_mythrilyte_ore', name: 'Raw Mythrilyte Ore', description: 'Unrefined Mythrilyte recovered from dungeon deposits.',
    category: 'material', rarity: 'epic', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#9b74c9', colorSecondary: '#51366e', colorAccent: '#e2c9ff',
  },
  [ITEM_IDS.RAW_OMEGAZYTE_ORE]: {
    id: ITEM_IDS.RAW_OMEGAZYTE_ORE, key: 'raw_omegazyte_ore', name: 'Raw Omegazyte Ore', description: 'Unrefined Omegazyte recovered from dungeon deposits.',
    category: 'material', rarity: 'epic', stackLimit: 999, collision: 'none', breakable: false, hardness: 0, placeable: false, tradeable: true, gemValue: 0, xpValue: 0,
    colorPrimary: '#d17c39', colorSecondary: '#79411d', colorAccent: '#ffe0a5',
  },

  // ============================================================================
  // AGRICULTURAL MACHINERY & GROWBOX CONTAINERS (550..555)
  // ============================================================================
  [ITEM_IDS.SEED_POT]: {
    id: ITEM_IDS.SEED_POT, key: 'seed_pot', name: 'Seed Pot / Growbox',
    description: 'Specialized terracotta agricultural planter. Strictly required to plant any farmable seed (1 seed per pot).',
    category: 'interactive', rarity: 'uncommon', stackLimit: 200,
    collision: 'platform', breakable: true, hardness: 3,
    placeable: true, tradeable: true, gemValue: 100, xpValue: 5,
    storePrice: 500,
    drops: [{ itemId: ITEM_IDS.SEED_POT, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b45309', colorSecondary: '#78350f', colorAccent: '#f59e0b',
  },
  [ITEM_IDS.MATTERAGEN_BOTANICAL]: {
    id: ITEM_IDS.MATTERAGEN_BOTANICAL, key: 'matteragen_botanical', name: 'Botanical Matteragen Engine',
    description: 'Tier 1 Organic Synthesizer. Automatically generates Botanical farmables every 10 minutes. Stand on it to view progress and punch when ready to drop yield.',
    category: 'interactive', rarity: 'rare', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 250, xpValue: 15,
    drops: [{ itemId: ITEM_IDS.MATTERAGEN_BOTANICAL, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#15803d', colorSecondary: '#166534', colorAccent: '#4ade80',
  },
  [ITEM_IDS.MATTERAGEN_GEOMINERAL]: {
    id: ITEM_IDS.MATTERAGEN_GEOMINERAL, key: 'matteragen_geomineral', name: 'Geomineral Matteragen Engine',
    description: 'Tier 2 Subterranean Synthesizer. Automatically generates Geomineral farmables every 30 minutes. Stand on it to view progress and punch when ready to drop yield.',
    category: 'interactive', rarity: 'rare', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 350, xpValue: 20,
    drops: [{ itemId: ITEM_IDS.MATTERAGEN_GEOMINERAL, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b45309', colorSecondary: '#78350f', colorAccent: '#fde047',
  },
  [ITEM_IDS.MATTERAGEN_LUMINESCENT]: {
    id: ITEM_IDS.MATTERAGEN_LUMINESCENT, key: 'matteragen_luminescent', name: 'Luminescent Matteragen Engine',
    description: 'Tier 3 Radiant Synthesizer. Automatically generates Luminescent farmables every 1 hour. Stand on it to view progress and punch when ready to drop yield.',
    category: 'interactive', rarity: 'rare', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 7,
    placeable: true, tradeable: true, gemValue: 500, xpValue: 25,
    drops: [{ itemId: ITEM_IDS.MATTERAGEN_LUMINESCENT, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#0284c7', colorSecondary: '#0369a1', colorAccent: '#38bdf8',
  },
  [ITEM_IDS.MATTERAGEN_ARCANE]: {
    id: ITEM_IDS.MATTERAGEN_ARCANE, key: 'matteragen_arcane', name: 'Arcane Matteragen Engine',
    description: 'Tier 4 Etheric Synthesizer. Automatically generates Arcane farmables every 2 hours. Stand on it to view progress and punch when ready to drop yield.',
    category: 'interactive', rarity: 'epic', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 7,
    placeable: true, tradeable: true, gemValue: 750, xpValue: 35,
    drops: [{ itemId: ITEM_IDS.MATTERAGEN_ARCANE, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#7e22ce', colorSecondary: '#581c87', colorAccent: '#d8b4fe',
  },
  [ITEM_IDS.MATTERAGEN_COSMIC]: {
    id: ITEM_IDS.MATTERAGEN_COSMIC, key: 'matteragen_cosmic', name: 'Cosmic Matteragen Engine',
    description: 'Tier 5 Stellar Synthesizer. Automatically generates Apex Cosmic farmables every 5 hours. Stand on it to view progress and punch when ready to drop yield.',
    category: 'interactive', rarity: 'epic', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 8,
    placeable: true, tradeable: true, gemValue: 1200, xpValue: 50,
    drops: [{ itemId: ITEM_IDS.MATTERAGEN_COSMIC, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#f59e0b', colorSecondary: '#92400e', colorAccent: '#fde047',
  },
  [ITEM_IDS.ATM_MACHINE]: {
    id: ITEM_IDS.ATM_MACHINE, key: 'atm_machine', name: 'ATM Machine',
    description: 'Automated Gem Synthesizer. Generates 5–125 Gems directly every 30m–1.5h. Stand on it to view progress and punch when ready to collect Gems.',
    category: 'interactive', rarity: 'epic', stackLimit: 20,
    collision: 'none', transparent: true, breakable: true, hardness: 6,
    placeable: true, tradeable: true, gemValue: 2000, xpValue: 35,
    storePrice: 10000,
    drops: [{ itemId: ITEM_IDS.ATM_MACHINE, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#0ea5e9', colorSecondary: '#0c4a6e', colorAccent: '#fde047',
  },
  [ITEM_IDS.VAULTBOX]: {
    id: ITEM_IDS.VAULTBOX, key: 'vaultbox', name: 'Vaultbox',
    description: 'WorldCore-linked indestructible background vault with 6 item storage tiles. Unlocked at World Level 7; use Tinker Wrench to open.',
    category: 'background', rarity: 'epic', stackLimit: 1,
    collision: 'none', breakable: false, hardness: 999,
    placeable: false, tradeable: false, gemValue: 0, xpValue: 0,
    colorPrimary: '#64748b', colorSecondary: '#1e293b', colorAccent: '#fbbf24',
  },
  [ITEM_IDS.SCENIC_MODULATOR]: {
    id: ITEM_IDS.SCENIC_MODULATOR,
    key: 'scenic_modulator',
    name: 'Scenic Modulator',
    description: 'Personal owned world array (max 1 placed at a time). Feed it a consumable Shifter Orb to transform the world background scenery for everyone inside.',
    category: 'interactive',
    rarity: 'epic',
    stackLimit: 20,
    collision: 'none',
    transparent: true,
    breakable: true,
    hardness: 5,
    placeable: true,
    tradeable: true,
    gemValue: 850,
    xpValue: 40,
    storePrice: 3500,
    drops: [{ itemId: ITEM_IDS.SCENIC_MODULATOR, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#38bdf8',
    colorSecondary: '#0f172a',
    colorAccent: '#a855f7',
  },
  [ITEM_IDS.SHIFTER_ORB_BASELINE]: {
    id: ITEM_IDS.SHIFTER_ORB_BASELINE,
    key: 'shifter_orb_baseline',
    name: 'Shifter Orb: Baseline',
    description: 'Consumable Shifter Orb for a Scenic Modulator. Restores the world sky & horizon scenery to its natural Baseline biome view.',
    category: 'consumable',
    rarity: 'uncommon',
    stackLimit: 99,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 60,
    xpValue: 15,
    storePrice: 250,
    colorPrimary: '#38bdf8',
    colorSecondary: '#1e3a8a',
    colorAccent: '#bae6fd',
  },
  [ITEM_IDS.SHIFTER_ORB_DEEP_SPACE]: {
    id: ITEM_IDS.SHIFTER_ORB_DEEP_SPACE,
    key: 'shifter_orb_deep_space',
    name: 'Shifter Orb: Deep Space Station',
    description: 'Consumable Shifter Orb for a Scenic Modulator. Places the world inside a glass-domed Mega Space Station overlooking starfields and glowing galaxies.',
    category: 'consumable',
    rarity: 'rare',
    stackLimit: 99,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 180,
    xpValue: 25,
    storePrice: 750,
    colorPrimary: '#818cf8',
    colorSecondary: '#1e1b4b',
    colorAccent: '#67e8f9',
  },
  [ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN]: {
    id: ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN,
    key: 'shifter_orb_asteroid_rain',
    name: 'Shifter Orb: Apocalyptic Asteroid Rain',
    description: 'Consumable Shifter Orb for a Scenic Modulator. Ignites the sky in apocalyptic flames with blazing meteors raining down across the horizon.',
    category: 'consumable',
    rarity: 'epic',
    stackLimit: 99,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 220,
    xpValue: 30,
    storePrice: 900,
    colorPrimary: '#f97316',
    colorSecondary: '#450a0a',
    colorAccent: '#fde047',
  },
  [ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON]: {
    id: ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON,
    key: 'shifter_orb_event_horizon',
    name: 'Shifter Orb: Event Horizon',
    description: 'Consumable Shifter Orb for a Scenic Modulator. Locks the world into a close orbit around a gargantuan Supermassive Black Hole and its warped accretion disk.',
    category: 'consumable',
    rarity: 'epic',
    stackLimit: 99,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 320,
    xpValue: 40,
    storePrice: 1250,
    colorPrimary: '#c084fc',
    colorSecondary: '#09020f',
    colorAccent: '#fb923c',
  },
  [ITEM_IDS.DISPLAY_BLOCK]: {
    id: ITEM_IDS.DISPLAY_BLOCK,
    key: 'display_block',
    name: 'Display Block',
    description: 'Solid crystalline glass showcase cube. Store any single item unit inside so everyone visiting the world can view it suspended in glass.',
    category: 'interactive',
    rarity: 'uncommon',
    stackLimit: 50,
    collision: 'solid',
    transparent: true,
    breakable: true,
    hardness: 4,
    placeable: true,
    tradeable: true,
    gemValue: 180,
    xpValue: 15,
    storePrice: 750,
    drops: [{ itemId: ITEM_IDS.DISPLAY_BLOCK, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#7dd3fc',
    colorSecondary: '#1e293b',
    colorAccent: '#e0f2fe',
  },
  [ITEM_IDS.GUESTBOOK]: {
    id: ITEM_IDS.GUESTBOOK,
    key: 'guestbook',
    name: 'Guestbook',
    description: 'Walkable background message board. Anyone can leave a personal note, while only the board owner can rename or wipe messages.',
    category: 'background',
    rarity: 'uncommon',
    stackLimit: 50,
    collision: 'none',
    transparent: true,
    breakable: true,
    hardness: 3,
    placeable: true,
    tradeable: true,
    gemValue: 140,
    xpValue: 12,
    storePrice: 600,
    drops: [{ itemId: ITEM_IDS.GUESTBOOK, chance: 1.0, minQty: 1, maxQty: 1 }],
    colorPrimary: '#b45309',
    colorSecondary: '#78350f',
    colorAccent: '#fde68a',
  },
  [ITEM_IDS.FISH_ARCHIVE]: {
    id: ITEM_IDS.FISH_ARCHIVE,
    key: 'fish_archive',
    name: 'WorldCore Fish Archive',
    description: 'Fused Lv.10 WorldCore aquatic stasis archive (cost: 25 Pixobytes). Endless capacity strictly for Caught Fishes with species toggles and XS–XL size sorting.',
    category: 'background',
    rarity: 'epic',
    stackLimit: 1,
    collision: 'none',
    transparent: true,
    breakable: false,
    hardness: 999,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: 0,
    colorPrimary: '#06b6d4',
    colorSecondary: '#0f172a',
    colorAccent: '#67e8f9',
  },

  // 25 Generator-Themed Framed Stasis Field Farmablocks (1200..1224) are hydrated below from FARMABLE_SPECS.
  [ITEM_IDS.PIXOBYTE_DIGICHANGE]: {
    id: ITEM_IDS.PIXOBYTE_DIGICHANGE,
    key: 'pixobyte_digichange',
    name: 'Pixobyte Digichange',
    description: '1×2 Interactive Cryptographic Background Terminal. Interact with a Tinker Wrench to open the Centralised Bytomerge Terminal and monitor Current Pixostatic Rates.',
    category: 'background',
    rarity: 'epic',
    stackLimit: 500,
    collision: 'none',
    transparent: true,
    breakable: true,
    hardness: 4,
    placeable: true,
    tradeable: true,
    gemValue: 0,
    xpValue: 1,
    colorPrimary: '#06b6d4',
    colorSecondary: '#0f172a',
    colorAccent: '#a855f7',
  },
};

export type FarmableBranch = 'botanical' | 'geomineral' | 'luminescent' | 'arcane' | 'cosmic';

export interface FarmableSpec {
  id: number;
  seedId: number;
  key: string;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5;
  volume: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  growthTimeSec: number;
  gemValue: number;
  minGemDrop: number;
  maxGemDrop: number;
  xpValue: number;
  hardness: number;
  minBlocks: number;
  maxBlocks: number;
  seedDropRate: number;
  blockDropRate: number;
  /** Preset determination filter weight percentage within this Tier's 5 volumes (sum = 100%) */
  filterWeightPct: number;
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export interface MatteragenTierFilterConfig {
  tier: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  engineItemId: number;
  minUnits: number;
  maxUnits: number;
  /** Weights for Volume 1..5 summing to 100% */
  volumeWeightsPct: [number, number, number, number, number];
}

export const MATTERAGEN_TIER_FILTER_DEFAULTS: Record<1 | 2 | 3 | 4 | 5, MatteragenTierFilterConfig> = {
  1: { tier: 1, branch: 'botanical', engineItemId: ITEM_IDS.MATTERAGEN_BOTANICAL, minUnits: 1, maxUnits: 4, volumeWeightsPct: [40, 28, 17, 10, 5] },
  2: { tier: 2, branch: 'geomineral', engineItemId: ITEM_IDS.MATTERAGEN_GEOMINERAL, minUnits: 1, maxUnits: 4, volumeWeightsPct: [36, 28, 19, 11, 6] },
  3: { tier: 3, branch: 'luminescent', engineItemId: ITEM_IDS.MATTERAGEN_LUMINESCENT, minUnits: 1, maxUnits: 4, volumeWeightsPct: [32, 27, 21, 13, 7] },
  4: { tier: 4, branch: 'arcane', engineItemId: ITEM_IDS.MATTERAGEN_ARCANE, minUnits: 1, maxUnits: 4, volumeWeightsPct: [28, 26, 22, 15, 9] },
  5: { tier: 5, branch: 'cosmic', engineItemId: ITEM_IDS.MATTERAGEN_COSMIC, minUnits: 1, maxUnits: 4, volumeWeightsPct: [24, 25, 23, 17, 11] },
};

const FUEL_CELL_VOLUME_META: ReadonlyArray<{
  volume: 1 | 2 | 3 | 4 | 5;
  label: string;
  fillPct: number;
  keySuffix: string;
}> = [
  { volume: 1, label: 'Stasis Field I (Sparse Dust)', fillPct: 20, keySuffix: 'v1' },
  { volume: 2, label: 'Stasis Field II (Drifting Clump)', fillPct: 40, keySuffix: 'v2' },
  { volume: 3, label: 'Stasis Field III (Core Cluster)', fillPct: 60, keySuffix: 'v3' },
  { volume: 4, label: 'Stasis Field IV (Dense Vortex)', fillPct: 80, keySuffix: 'v4' },
  { volume: 5, label: 'Stasis Field V (Singularity)', fillPct: 100, keySuffix: 'v5' },
];

const FUEL_CELL_TIER_META: ReadonlyArray<{
  tier: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  prefix: string;
  baseId: number;
  hardness: number;
  rarity: ItemRarity;
  gemTiers: [number, number, number, number, number];
  xpBase: number;
  blockDropRate: number;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}> = [
  {
    tier: 1,
    branch: 'botanical',
    prefix: 'Botanical',
    baseId: ITEM_IDS.FUELCELL_T1_V1,
    hardness: 3,
    rarity: 'common',
    gemTiers: [2, 4, 6, 9, 13],
    xpBase: 3,
    blockDropRate: 0.14,
    colorPrimary: '#22c55e',
    colorSecondary: '#14532d',
    colorAccent: '#84cc16',
  },
  {
    tier: 2,
    branch: 'geomineral',
    prefix: 'Geomineral',
    baseId: ITEM_IDS.FUELCELL_T2_V1,
    hardness: 5,
    rarity: 'uncommon',
    gemTiers: [6, 10, 15, 21, 28],
    xpBase: 6,
    blockDropRate: 0.16,
    colorPrimary: '#f59e0b',
    colorSecondary: '#78350f',
    colorAccent: '#fb923c',
  },
  {
    tier: 3,
    branch: 'luminescent',
    prefix: 'Luminescent',
    baseId: ITEM_IDS.FUELCELL_T3_V1,
    hardness: 7,
    rarity: 'rare',
    gemTiers: [14, 22, 32, 44, 58],
    xpBase: 11,
    blockDropRate: 0.18,
    colorPrimary: '#06b6d4',
    colorSecondary: '#0c4a6e',
    colorAccent: '#38bdf8',
  },
  {
    tier: 4,
    branch: 'arcane',
    prefix: 'Arcane',
    baseId: ITEM_IDS.FUELCELL_T4_V1,
    hardness: 9,
    rarity: 'epic',
    gemTiers: [28, 42, 60, 82, 108],
    xpBase: 18,
    blockDropRate: 0.20,
    colorPrimary: '#d946ef',
    colorSecondary: '#581c87',
    colorAccent: '#e879f9',
  },
  {
    tier: 5,
    branch: 'cosmic',
    prefix: 'Cosmic',
    baseId: ITEM_IDS.FUELCELL_T5_V1,
    hardness: 12,
    rarity: 'epic',
    gemTiers: [56, 82, 116, 158, 210],
    xpBase: 28,
    blockDropRate: 0.22,
    colorPrimary: '#fbbf24',
    colorSecondary: '#713f12',
    colorAccent: '#fef08a',
  },
];

export const FARMABLE_SPECS: FarmableSpec[] = FUEL_CELL_TIER_META.flatMap((tm) => {
  const filterWeights = MATTERAGEN_TIER_FILTER_DEFAULTS[tm.tier].volumeWeightsPct;
  return FUEL_CELL_VOLUME_META.map((vm, vIdx) => {
    const id = tm.baseId + vIdx;
    const maxGem = tm.gemTiers[vIdx];
    const minGem = Math.max(1, Math.round(maxGem * 0.65));
    return {
      id,
      seedId: 0,
      key: `fuelcell_t${tm.tier}_${vm.keySuffix}`,
      name: `${tm.prefix} ${vm.label}`,
      tier: tm.tier,
      volume: vm.volume,
      branch: tm.branch,
      growthTimeSec: 0,
      gemValue: maxGem,
      minGemDrop: minGem,
      maxGemDrop: maxGem,
      xpValue: tm.xpBase + vIdx * tm.tier,
      hardness: tm.hardness,
      minBlocks: 1,
      maxBlocks: 4,
      seedDropRate: 0,
      blockDropRate: Number((tm.blockDropRate + vIdx * 0.015).toFixed(4)),
      filterWeightPct: filterWeights[vIdx],
      description: `Tier ${tm.tier} ${tm.prefix} Framed Stasis Field suspending a ${vm.fillPct}% density dust particle clump in containment. Yields ${minGem}–${maxGem} Gems when harvested.`,
      colorPrimary: tm.colorPrimary,
      colorSecondary: tm.colorSecondary,
      colorAccent: tm.colorAccent,
    };
  });
});

export function getFarmableSpec(idOrSeedId: number): FarmableSpec | undefined {
  return FARMABLE_SPECS.find((s) => s.id === idOrSeedId);
}

export function getFarmablesByBranch(branch: FarmableBranch): FarmableSpec[] {
  return FARMABLE_SPECS.filter((s) => s.branch === branch);
}

export function getFarmablesByTier(tier: 1 | 2 | 3 | 4 | 5): FarmableSpec[] {
  return FARMABLE_SPECS.filter((s) => s.tier === tier);
}

export function isFuelCellFarmablock(itemId: number): boolean {
  return itemId >= ITEM_IDS.FUELCELL_T1_V1 && itemId <= ITEM_IDS.FUELCELL_T5_V5;
}

export function isFarmableMiscItem(_itemId: number): boolean {
  return false;
}

export function isFarmableSeed(_seedId: number): boolean {
  return false;
}

export interface CropSpec {
  seedId: number;
  blockId: number;
  cropItemId: number;
  keyBase: string;
  name: string;
  rarity: ItemRarity;
  growthTimeSec: number;
  seedAlterbitPrice: number;
  seedGemPrice?: number;
  minYield: number;
  maxYield: number;
  sellAlterbits: number;
  xpValue: number;
  worldXpValue: number;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export const CROP_SPECS: CropSpec[] = [
  {
    seedId: ITEM_IDS.CROP_SEED_RADISH,
    blockId: ITEM_IDS.CROP_BLOCK_RADISH,
    cropItemId: ITEM_IDS.CROP_RADISH,
    keyBase: 'radish',
    name: 'Crisp Radish',
    rarity: 'common',
    growthTimeSec: 30,
    seedAlterbitPrice: 35,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 16,
    xpValue: 4,
    worldXpValue: 6,
    colorPrimary: '#f43f5e',
    colorSecondary: '#9f1239',
    colorAccent: '#fecdd3',
  },
  {
    seedId: ITEM_IDS.CROP_SEED_CARROT,
    blockId: ITEM_IDS.CROP_BLOCK_CARROT,
    cropItemId: ITEM_IDS.CROP_CARROT,
    keyBase: 'carrot',
    name: 'Sunroot Carrot',
    rarity: 'common',
    growthTimeSec: 50,
    seedAlterbitPrice: 90,
    minYield: 2,
    maxYield: 5,
    sellAlterbits: 36,
    xpValue: 7,
    worldXpValue: 10,
    colorPrimary: '#f97316',
    colorSecondary: '#9a3412',
    colorAccent: '#fed7aa',
  },
  {
    seedId: ITEM_IDS.CROP_SEED_CABBAGE,
    blockId: ITEM_IDS.CROP_BLOCK_CABBAGE,
    cropItemId: ITEM_IDS.CROP_CABBAGE,
    keyBase: 'cabbage',
    name: 'Verdant Cabbage',
    rarity: 'uncommon',
    growthTimeSec: 75,
    seedAlterbitPrice: 225,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 80,
    xpValue: 11,
    worldXpValue: 16,
    colorPrimary: '#4ade80',
    colorSecondary: '#166534',
    colorAccent: '#bbf7d0',
  },
  {
    seedId: ITEM_IDS.CROP_SEED_TOMATO,
    blockId: ITEM_IDS.CROP_BLOCK_TOMATO,
    cropItemId: ITEM_IDS.CROP_TOMATO,
    keyBase: 'tomato',
    name: 'Ruby Vine Tomato',
    rarity: 'uncommon',
    growthTimeSec: 105,
    seedAlterbitPrice: 540,
    minYield: 3,
    maxYield: 6,
    sellAlterbits: 172,
    xpValue: 16,
    worldXpValue: 24,
    colorPrimary: '#ef4444',
    colorSecondary: '#991b1b',
    colorAccent: '#fca5a5',
  },
  {
    seedId: ITEM_IDS.CROP_SEED_CORN,
    blockId: ITEM_IDS.CROP_BLOCK_CORN,
    cropItemId: ITEM_IDS.CROP_CORN,
    keyBase: 'corn',
    name: 'Golden Sweetcorn',
    rarity: 'rare',
    growthTimeSec: 145,
    seedAlterbitPrice: 1250,
    minYield: 3,
    maxYield: 6,
    sellAlterbits: 400,
    xpValue: 24,
    worldXpValue: 35,
    colorPrimary: '#facc15',
    colorSecondary: '#a16207',
    colorAccent: '#fef9c3',
  },
  {
    seedId: ITEM_IDS.CROP_SEED_MELON,
    blockId: ITEM_IDS.CROP_BLOCK_MELON,
    cropItemId: ITEM_IDS.CROP_MELON,
    keyBase: 'melon',
    name: 'Starlight Dew Melon',
    rarity: 'epic',
    growthTimeSec: 195,
    seedAlterbitPrice: 2800,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 1015,
    xpValue: 36,
    worldXpValue: 52,
    colorPrimary: '#22c55e',
    colorSecondary: '#14532d',
    colorAccent: '#fda4af',
  },
];

export function isCropSeed(itemId: number): boolean {
  return itemId >= ITEM_IDS.CROP_SEED_RADISH && itemId <= ITEM_IDS.CROP_SEED_MELON;
}

export function isCropBlock(itemId: number): boolean {
  return itemId >= ITEM_IDS.CROP_BLOCK_RADISH && itemId <= ITEM_IDS.CROP_BLOCK_MELON;
}

export function isCropItem(itemId: number): boolean {
  return itemId >= ITEM_IDS.CROP_RADISH && itemId <= ITEM_IDS.CROP_MELON;
}

export function getCropSpec(itemId: number): CropSpec | undefined {
  return CROP_SPECS.find(
    (c) => c.seedId === itemId || c.blockId === itemId || c.cropItemId === itemId
  );
}

for (const c of CROP_SPECS) {
  CATALOG[c.seedId] = {
    id: c.seedId,
    key: `crop_seed_${c.keyBase}`,
    name: `${c.name} Seed`,
    description: `Crop Seed from Fresh Greens Vendor. Sow above Plowed Dirt Soil (tilled with Farming Hoe). Harvests into a ${c.name} Crop Block.`,
    category: 'seed',
    rarity: c.rarity,
    stackLimit: 200,
    collision: 'none',
    breakable: true,
    hardness: 1,
    placeable: true,
    tradeable: true,
    gemValue: 0,
    xpValue: c.xpValue,
    worldXpValue: c.worldXpValue,
    seedMedium: 'plowed_soil',
    producesTileId: c.blockId,
    growthTimeMs: c.growthTimeSec * 1000,
    cropAlterbitPrice: c.seedAlterbitPrice,
    cropGemPrice: c.seedGemPrice,
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };

  CATALOG[c.blockId] = {
    id: c.blockId,
    key: `crop_block_${c.keyBase}`,
    name: `${c.name} Crop Block`,
    description: `Ripe ${c.name} Crop Block spawned on harvest. Mine it to gather ${c.minYield}–${c.maxYield}× ${c.name} produce!`,
    category: 'foreground',
    rarity: c.rarity,
    stackLimit: 200,
    collision: 'none',
    transparent: true,
    breakable: true,
    hardness: 2,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: c.xpValue,
    worldXpValue: c.worldXpValue,
    drops: [{ itemId: c.cropItemId, chance: 1, minQty: c.minYield, maxQty: c.maxYield }],
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };

  CATALOG[c.cropItemId] = {
    id: c.cropItemId,
    key: `crop_${c.keyBase}`,
    name: c.name,
    description: `Freshly harvested ${c.name}. Sell at the Fresh Greens Vendor in NEXUS for ${c.sellAlterbits} Digibits each.`,
    category: 'material',
    rarity: c.rarity,
    stackLimit: 500,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    cropSellAlterbits: c.sellAlterbits,
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };
}

// Sci-fi Infusion Space Station Catalogue Pack (15 decorative building items: 6 FG, 6 BG, 1 Door, 2 Platforms)
const SCIFI_INFUSION_SPECS: Array<{
  id: number;
  key: string;
  name: string;
  description: string;
  category: 'foreground' | 'background' | 'interactive';
  rarity: 'common' | 'uncommon' | 'rare';
  collision: 'solid' | 'platform' | 'none';
  hardness: number;
  transparent?: boolean;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}> = [
  {
    id: ITEM_IDS.SCIFI_ORBITAL_HULL,
    key: 'scifi_orbital_hull',
    name: 'Orbital Hull Plating',
    description: 'Reinforced titanium spacecraft hull block with chamfered seam plating.',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#64748b',
    colorSecondary: '#334155',
    colorAccent: '#cbd5e1',
  },
  {
    id: ITEM_IDS.SCIFI_AIRLOCK_FRAME,
    key: 'scifi_airlock_frame',
    name: 'Titanium Airlock Frame',
    description: 'Structural space-station pillar frame marked with cyan docking chevrons.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#475569',
    colorSecondary: '#1e293b',
    colorAccent: '#38e8d8',
  },
  {
    id: ITEM_IDS.SCIFI_CRYO_PANEL,
    key: 'scifi_cryo_panel',
    name: 'Cryo-Core Panel',
    description: 'Pressurized stasis coolant block emitting a cool orbital cyan glow.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#38bdf8',
    colorSecondary: '#0369a1',
    colorAccent: '#e0f2fe',
  },
  {
    id: ITEM_IDS.SCIFI_SOLAR_LATTICE,
    key: 'scifi_solar_lattice',
    name: 'Solar Relay Lattice',
    description: 'High-density cobalt photovoltaic station array block.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'solid',
    hardness: 3,
    colorPrimary: '#1d4ed8',
    colorSecondary: '#0f172a',
    colorAccent: '#60a5fa',
  },
  {
    id: ITEM_IDS.SCIFI_VIEWGLASS,
    key: 'scifi_viewglass',
    name: 'Reinforced Viewglass',
    description: 'Clear pressurized aerospace viewport block with alloy corner struts.',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 3,
    transparent: true,
    colorPrimary: '#7dd3fc',
    colorSecondary: '#1e3a5f',
    colorAccent: '#ffffff',
  },
  {
    id: ITEM_IDS.SCIFI_ION_CONDUIT,
    key: 'scifi_ion_conduit',
    name: 'Ion Conduit Trim',
    description: 'Obsidian station deck block housing a luminous ion plasma rail.',
    category: 'foreground',
    rarity: 'rare',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#334155',
    colorSecondary: '#0f172a',
    colorAccent: '#22d3ee',
  },
  {
    id: ITEM_IDS.SCIFI_BULKHEAD_BG,
    key: 'scifi_bulkhead_bg',
    name: 'Starship Bulkhead Wall',
    description: 'Ribbed matte-steel corridor bulkhead wall panel.',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#3b4b5e',
    colorSecondary: '#1e293b',
    colorAccent: '#64748b',
  },
  {
    id: ITEM_IDS.SCIFI_TELEMETRY_BG,
    key: 'scifi_telemetry_bg',
    name: 'Telemetry Array Backdrop',
    description: 'Orbital command wall lined with quiet diagnostic display bars.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#1e3a5f',
    colorSecondary: '#0f172a',
    colorAccent: '#38e8d8',
  },
  {
    id: ITEM_IDS.SCIFI_STARFIELD_BG,
    key: 'scifi_starfield_bg',
    name: 'Starfield Viewport Wall',
    description: 'Observatory bulkhead opening onto a crisp deep-space starfield.',
    category: 'background',
    rarity: 'rare',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#172554',
    colorSecondary: '#090d16',
    colorAccent: '#bae6fd',
  },
  {
    id: ITEM_IDS.SCIFI_POWER_SPINE_BG,
    key: 'scifi_power_spine_bg',
    name: 'Power Spine Wall',
    description: 'Vertical illuminated coolant and energy transfer conduit wall.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#0e7490',
    colorSecondary: '#0f172a',
    colorAccent: '#67e8f9',
  },
  {
    id: ITEM_IDS.SCIFI_QUARANTINE_BG,
    key: 'scifi_quarantine_bg',
    name: 'Quarantine Bay Lining',
    description: 'Clean ceramic-slate hydroponics and laboratory interior wall.',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#cbd5e1',
    colorSecondary: '#64748b',
    colorAccent: '#f8fafc',
  },
  {
    id: ITEM_IDS.SCIFI_HEX_REACTOR_BG,
    key: 'scifi_hex_reactor_bg',
    name: 'Hex-Vent Reactor Wall',
    description: 'Slotted thermal louver backdrop with subtle cyan exhaust glow.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#334155',
    colorSecondary: '#090e17',
    colorAccent: '#38bdf8',
  },
  {
    id: ITEM_IDS.SCIFI_AIRLOCK_DOOR,
    key: 'scifi_airlock_door',
    name: 'Airlock Bulkhead Door',
    description: 'Futuristic blast-door gateway linking destinations within a world.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 4,
    transparent: true,
    colorPrimary: '#475569',
    colorSecondary: '#0f172a',
    colorAccent: '#38e8d8',
  },
  {
    id: ITEM_IDS.SCIFI_HOVER_PLATFORM,
    key: 'scifi_hover_platform',
    name: 'Hover-Grate Platform',
    description: 'Jump-through alloy deck grate buoyed by underside repulsor vents.',
    category: 'foreground',
    rarity: 'common',
    collision: 'platform',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#38bdf8',
  },
  {
    id: ITEM_IDS.SCIFI_HOLO_CATWALK,
    key: 'scifi_holo_catwalk',
    name: 'Holo-Beam Catwalk',
    description: 'Jump-through hard-light cyan bridge suspended between projector nodes.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'platform',
    hardness: 3,
    transparent: true,
    colorPrimary: '#22d3ee',
    colorSecondary: '#0e7490',
    colorAccent: '#ecfeff',
  },
  // --- Orbital Space Station Expansion: 4 Mergable Solid Blocks (1115..1118) ---
  {
    id: ITEM_IDS.SCIFI_AEGIS_ARMOR,
    key: 'scifi_aegis_armor',
    name: 'Aegis Deck Armor',
    description: 'Brushed orbital steel armor plating that merges seamlessly across hull sections.',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#64748b',
    colorSecondary: '#334155',
    colorAccent: '#94a3b8',
  },
  {
    id: ITEM_IDS.SCIFI_PULSE_CONDUIT,
    key: 'scifi_pulse_conduit',
    name: 'Pulse Conduit Steel',
    description: 'Seamless alloy casing threaded with luminous cyan orbital energy veins.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#475569',
    colorSecondary: '#1e293b',
    colorAccent: '#22d3ee',
  },
  {
    id: ITEM_IDS.SCIFI_AMBER_PLATING,
    key: 'scifi_amber_plating',
    name: 'Amber Caution Plating',
    description: 'Continuous docking-bay deck plating finished with high-visibility amber trim.',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#475569',
    colorSecondary: '#1e293b',
    colorAccent: '#f59e0b',
  },
  {
    id: ITEM_IDS.SCIFI_CARBON_LATTICE,
    key: 'scifi_carbon_lattice',
    name: 'Carbon Hull Lattice',
    description: 'Dark composite orbital frame block that joins seamlessly into sleek hulls.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#334155',
    colorSecondary: '#0f172a',
    colorAccent: '#38bdf8',
  },
  // --- Orbital Space Station Expansion: 2 Single-Chunk Solid Blocks (1119..1120) ---
  {
    id: ITEM_IDS.SCIFI_REACTOR_CUBE,
    key: 'scifi_reactor_cube',
    name: 'Reactor Containment Cube',
    description: 'Standalone armored power cell with bolted corner guards and a glowing cyan core.',
    category: 'foreground',
    rarity: 'rare',
    collision: 'solid',
    hardness: 4,
    colorPrimary: '#475569',
    colorSecondary: '#0f172a',
    colorAccent: '#38bdf8',
  },
  {
    id: ITEM_IDS.SCIFI_SUPPLY_CRATE,
    key: 'scifi_supply_crate',
    name: 'Orbital Supply Crate',
    description: 'Individual reinforced station cargo block secured with amber docking clasps.',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 3,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#f59e0b',
  },
  // --- Orbital Space Station Expansion: 5 Recessed Background Walls (1121..1125) ---
  {
    id: ITEM_IDS.SCIFI_RIBBING_BG,
    key: 'scifi_ribbing_bg',
    name: 'Orbital Ribbing Wall',
    description: 'Recessed horizontal matte-steel corridor wall with structural shadow ribs.',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#475569',
    colorSecondary: '#1e293b',
    colorAccent: '#94a3b8',
  },
  {
    id: ITEM_IDS.SCIFI_CIRCUIT_BG,
    key: 'scifi_circuit_bg',
    name: 'Cyan Circuit Backing',
    description: 'Recessed slate sub-hull wall traced with quiet cyan data bus pathways.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#1e293b',
    colorSecondary: '#0f172a',
    colorAccent: '#22d3ee',
  },
  {
    id: ITEM_IDS.SCIFI_AMBER_BAY_BG,
    key: 'scifi_amber_bay_bg',
    name: 'Amber Bay Warning Wall',
    description: 'Recessed hangar bulkhead wall banded with muted amber safety stripes.',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#334155',
    colorSecondary: '#0f172a',
    colorAccent: '#f59e0b',
  },
  {
    id: ITEM_IDS.SCIFI_GRATE_BG,
    key: 'scifi_grate_bg',
    name: 'Reinforced Grate Wall',
    description: 'Recessed titanium ventilation mesh wall revealing dark sub-hull framing.',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#475569',
    colorSecondary: '#090e17',
    colorAccent: '#94a3b8',
  },
  {
    id: ITEM_IDS.SCIFI_COOLANT_BG,
    key: 'scifi_coolant_bg',
    name: 'Cryo Coolant Conduit Wall',
    description: 'Recessed station lab wall carrying vertical frosted cyan coolant tubes.',
    category: 'background',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    colorPrimary: '#1e3a5f',
    colorSecondary: '#0f172a',
    colorAccent: '#38bdf8',
  },
  // --- Orbital Space Station Expansion: 5 Walkthrough Decorative Props (1126..1130) ---
  {
    id: ITEM_IDS.SCIFI_HOLO_PROJECTOR,
    key: 'scifi_holo_projector',
    name: 'Holo-Globe Projector',
    description: 'Walkthrough steel pedestal projecting a luminous cyan orbital planetoid.',
    category: 'foreground',
    rarity: 'rare',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#22d3ee',
  },
  {
    id: ITEM_IDS.SCIFI_RELAY_CONSOLE,
    key: 'scifi_relay_console',
    name: 'Diagnostic Relay Console',
    description: 'Walkthrough orbital telemetry terminal with glowing cyan screens and amber LEDs.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#475569',
    colorSecondary: '#0f172a',
    colorAccent: '#38bdf8',
  },
  {
    id: ITEM_IDS.SCIFI_STASIS_POD,
    key: 'scifi_stasis_pod',
    name: 'Stasis Specimen Pod',
    description: 'Walkthrough cylindrical titanium-and-glass orbital cryo containment pod.',
    category: 'foreground',
    rarity: 'rare',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#0f172a',
    colorAccent: '#67e8f9',
  },
  {
    id: ITEM_IDS.SCIFI_BEACON_LAMP,
    key: 'scifi_beacon_lamp',
    name: 'Orbital Beacon Lamp',
    description: 'Walkthrough alloy stanchion topped with a dual amber-and-cyan docking lantern.',
    category: 'foreground',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#fbbf24',
  },
  {
    id: ITEM_IDS.SCIFI_COMM_ANTENNA,
    key: 'scifi_comm_antenna',
    name: 'Comm-Dish Antenna',
    description: 'Walkthrough compact orbital telemetry transceiver mast with pulsing cyan tip.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#94a3b8',
    colorSecondary: '#334155',
    colorAccent: '#38bdf8',
  },
  // --- Orbital Space Station Expansion: 2 Horizontally Mergable Platforms (1131..1132) ---
  {
    id: ITEM_IDS.SCIFI_GRATE_DECK,
    key: 'scifi_grate_deck',
    name: 'Titanium Grate Decking',
    description: 'Jump-through steel catwalk with amber guide rails that fuse seamlessly side-to-side.',
    category: 'foreground',
    rarity: 'common',
    collision: 'platform',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#f59e0b',
  },
  {
    id: ITEM_IDS.SCIFI_MAGRAIL_BRIDGE,
    key: 'scifi_magrail_bridge',
    name: 'Mag-Rail Bridge',
    description: 'Jump-through alloy levitation bridge with cyan plasma tracks that merge horizontally.',
    category: 'foreground',
    rarity: 'uncommon',
    collision: 'platform',
    hardness: 3,
    transparent: true,
    colorPrimary: '#334155',
    colorSecondary: '#0f172a',
    colorAccent: '#22d3ee',
  },
  // --- Orbital Space Station Expansion: 3 Wrench-Editable Sci-Fi Signs (1133..1135) ---
  {
    id: ITEM_IDS.SCIFI_HOLO_SIGN,
    key: 'scifi_holo_sign',
    name: 'Holo-Text Display Sign',
    description: 'Walkthrough Wrench-editable emitter projecting a crisp cyan holographic message.',
    category: 'interactive',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#475569',
    colorSecondary: '#0f172a',
    colorAccent: '#22d3ee',
  },
  {
    id: ITEM_IDS.SCIFI_HAZARD_SIGN,
    key: 'scifi_hazard_sign',
    name: 'Orbital Hazard Sign',
    description: 'Walkthrough Wrench-editable steel warning signboard framed with amber chevrons.',
    category: 'interactive',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#475569',
    colorSecondary: '#1e293b',
    colorAccent: '#f59e0b',
  },
  {
    id: ITEM_IDS.SCIFI_WAYFINDER_SIGN,
    key: 'scifi_wayfinder_sign',
    name: 'Wayfinder Arrow Sign',
    description: 'Walkthrough Wrench-editable directional corridor signpost with cyan guide arrows.',
    category: 'interactive',
    rarity: 'common',
    collision: 'none',
    hardness: 3,
    transparent: true,
    colorPrimary: '#64748b',
    colorSecondary: '#1e293b',
    colorAccent: '#38bdf8',
  },
];

for (const sf of SCIFI_INFUSION_SPECS) {
  CATALOG[sf.id] = {
    id: sf.id,
    key: sf.key,
    name: sf.name,
    description: sf.description,
    category: sf.category,
    rarity: sf.rarity,
    stackLimit: 500,
    collision: sf.collision,
    transparent: sf.transparent,
    breakable: true,
    hardness: sf.hardness,
    placeable: true,
    tradeable: true,
    gemValue: 0,
    xpValue: 1,
    drops: [{ itemId: sf.id, chance: 0.125, minQty: 1, maxQty: 1 }],
    colorPrimary: sf.colorPrimary,
    colorSecondary: sf.colorSecondary,
    colorAccent: sf.colorAccent,
  };
}

export function isStandardBaselineBlock(def: ItemDefinition): boolean {
  if (!def || !def.breakable) return false;
  if (def.category === 'farmable' || (def.id >= 900 && def.id <= 939)) return false;
  if (isCropBlock(def.id) || isCropSeed(def.id) || isFarmableMiscItem(def.id)) return false;
  if (def.id === ITEM_IDS.PLOWED_DIRT_SOIL) return false;
  if (
    def.id === ITEM_IDS.COAL_VEIN ||
    def.id === ITEM_IDS.COPPER_VEIN ||
    def.id === ITEM_IDS.IRON_VEIN ||
    def.id === ITEM_IDS.OBSIDIAN_VEIN
  ) {
    return false;
  }
  return (
    def.category === 'foreground' ||
    def.category === 'background' ||
    def.id === ITEM_IDS.GP_SIGN ||
    def.id === ITEM_IDS.GP_CRAPPY_SIGN ||
    def.id === ITEM_IDS.GP_POINTY_SIGN ||
    def.id === ITEM_IDS.GP_DANGER_SIGN ||
    def.id === ITEM_IDS.SCIFI_HOLO_SIGN ||
    def.id === ITEM_IDS.SCIFI_HAZARD_SIGN ||
    def.id === ITEM_IDS.SCIFI_WAYFINDER_SIGN
  );
}

// Register the 25 Generator-Themed Fuel Cell Farmablocks (5 Tiers × 5 Volumes, 1200..1224)
for (const spec of FARMABLE_SPECS) {
  const rarity: ItemRarity =
    spec.tier === 1
      ? 'common'
      : spec.tier === 2
        ? 'uncommon'
        : spec.tier === 3
          ? 'rare'
          : 'epic';
  CATALOG[spec.id] = {
    id: spec.id,
    key: spec.key,
    name: spec.name,
    description: spec.description,
    category: 'farmable',
    farmableTier: spec.tier,
    fuelCellVolume: spec.volume,
    rarity,
    stackLimit: 500,
    collision: 'solid',
    breakable: true,
    hardness: spec.hardness,
    placeable: true,
    tradeable: true,
    gemValue: spec.gemValue,
    xpValue: spec.xpValue,
    drops: [{ itemId: spec.id, chance: spec.blockDropRate, minQty: 1, maxQty: 1 }],
    colorPrimary: spec.colorPrimary,
    colorSecondary: spec.colorSecondary,
    colorAccent: spec.colorAccent,
  };
}

// Register the 12 Depth-Tiered Fishing Baits & Lures (240..251)
const BAIT_CATALOG_SEEDS: ReadonlyArray<{
  id: number;
  key: string;
  name: string;
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  pairRank: 1 | 2;
  rarity: ItemRarity;
  gemPrice: number;
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}> = [
  { id: ITEM_IDS.BAIT_D1_EARTHWORM, key: 'bait_d1_earthworm', name: 'Earthworm Bait', depth: 1, pairRank: 1, rarity: 'common', gemPrice: 15, description: 'Depth 1 standard bait. Modest Big Fish Magnet & Exotic Filter; effects halve per depth away.', colorPrimary: '#e17055', colorSecondary: '#7f3d2c', colorAccent: '#fab1a0' },
  { id: ITEM_IDS.BAIT_D1_GOLDEN_CRICKET, key: 'bait_d1_golden_cricket', name: 'Golden Cricket Lure', depth: 1, pairRank: 2, rarity: 'uncommon', gemPrice: 40, description: 'Depth 1 upgraded lure. Stronger Big Fish Magnet & Exotic Filter for sunlit shallows.', colorPrimary: '#facc15', colorSecondary: '#854d0e', colorAccent: '#fef08a' },
  { id: ITEM_IDS.BAIT_D2_MINNOW_JIG, key: 'bait_d2_minnow_jig', name: 'Minnow Jig', depth: 2, pairRank: 1, rarity: 'common', gemPrice: 30, description: 'Depth 2 standard jig tuned for coastal shoal waters; effects halve per depth away.', colorPrimary: '#38bdf8', colorSecondary: '#0c4a6e', colorAccent: '#e0f2fe' },
  { id: ITEM_IDS.BAIT_D2_SHIMMER_SPINNER, key: 'bait_d2_shimmer_spinner', name: 'Shimmer Spinner Lure', depth: 2, pairRank: 2, rarity: 'uncommon', gemPrice: 75, description: 'Depth 2 upgraded spinner with polished flash blade for trophy shoal catches.', colorPrimary: '#fb7185', colorSecondary: '#881337', colorAccent: '#fef08a' },
  { id: ITEM_IDS.BAIT_D3_SAND_SHRIMP, key: 'bait_d3_sand_shrimp', name: 'Sand Shrimp Bait', depth: 3, pairRank: 1, rarity: 'uncommon', gemPrice: 55, description: 'Depth 3 standard bait scented for mid-water kelp & drop-off predators.', colorPrimary: '#fb923c', colorSecondary: '#7c2d12', colorAccent: '#fed7aa' },
  { id: ITEM_IDS.BAIT_D3_EMERALD_SPOON, key: 'bait_d3_emerald_spoon', name: 'Emerald Spoon Lure', depth: 3, pairRank: 2, rarity: 'rare', gemPrice: 130, description: 'Depth 3 upgraded emerald wobbler boosting mid-water exotic & heavy bites.', colorPrimary: '#10b981', colorSecondary: '#064e3b', colorAccent: '#6ee7b7' },
  { id: ITEM_IDS.BAIT_D4_SQUID_STRIP, key: 'bait_d4_squid_strip', name: 'Squid Strip Bait', depth: 4, pairRank: 1, rarity: 'rare', gemPrice: 95, description: 'Depth 4 standard twilight-shelf bait built for deep pelagic hunters.', colorPrimary: '#e2e8f0', colorSecondary: '#475569', colorAccent: '#f472b6' },
  { id: ITEM_IDS.BAIT_D4_LUMINOUS_PLUG, key: 'bait_d4_luminous_plug', name: 'Luminous Plug Lure', depth: 4, pairRank: 2, rarity: 'rare', gemPrice: 210, description: 'Depth 4 upgraded glow-bodied plug attracting rare twilight giants.', colorPrimary: '#22d3ee', colorSecondary: '#164e63', colorAccent: '#cffafe' },
  { id: ITEM_IDS.BAIT_D5_LANTERN_GRUB, key: 'bait_d5_lantern_grub', name: 'Lantern Grub Bait', depth: 5, pairRank: 1, rarity: 'rare', gemPrice: 160, description: 'Depth 5 standard bioluminescent bait engineered for midnight-zone waters.', colorPrimary: '#a855f7', colorSecondary: '#3b0764', colorAccent: '#e9d5ff' },
  { id: ITEM_IDS.BAIT_D5_ABYSSAL_CRANK, key: 'bait_d5_abyssal_crank', name: 'Abyssal Crank Lure', depth: 5, pairRank: 2, rarity: 'epic', gemPrice: 340, description: 'Depth 5 upgraded deep-diver crankbait tuned for midnight-zone apex species.', colorPrimary: '#d946ef', colorSecondary: '#4a044e', colorAccent: '#67e8f9' },
  { id: ITEM_IDS.BAIT_D6_VIPERFISH_CHUNK, key: 'bait_d6_viperfish_chunk', name: 'Viperfish Chunk Bait', depth: 6, pairRank: 1, rarity: 'epic', gemPrice: 260, description: 'Depth 6 standard abyssal trench bait tailored for hadal giants.', colorPrimary: '#ef4444', colorSecondary: '#450a0a', colorAccent: '#fca5a5' },
  { id: ITEM_IDS.BAIT_D6_CELESTIAL_LURE, key: 'bait_d6_celestial_lure', name: 'Celestial Deep-Sea Lure', depth: 6, pairRank: 2, rarity: 'epic', gemPrice: 520, description: 'Depth 6 apex starlight lure maximizing Big Fish Magnet & Exotic Filter in the hadal abyss.', colorPrimary: '#fbbf24', colorSecondary: '#311042', colorAccent: '#38bdf8' },
];

for (const b of BAIT_CATALOG_SEEDS) {
  CATALOG[b.id] = {
    id: b.id,
    key: b.key,
    name: b.name,
    description: b.description,
    category: 'consumable',
    rarity: b.rarity,
    stackLimit: 500,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: Math.max(1, Math.round(b.gemPrice * 0.2)),
    xpValue: b.depth * 2,
    storePrice: b.gemPrice,
    baitIntendedDepth: b.depth,
    colorPrimary: b.colorPrimary,
    colorSecondary: b.colorSecondary,
    colorAccent: b.colorAccent,
  };
}

// Register the 20 Real-World Depth-Based Unstackable Fish Species (260..279)
const FISH_CATALOG_SEEDS: ReadonlyArray<{
  id: number;
  key: string;
  name: string;
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  rarity: ItemRarity;
  gemValue: number;
  xpValue: number;
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}> = [
  { id: ITEM_IDS.FISH_BLUEGILL, key: 'fish_bluegill', name: 'Bluegill Sunfish', depth: 1, rarity: 'common', gemValue: 6, xpValue: 5, description: 'Depth 1 sunlit freshwater panfish (100 g – 900 g). Unstackable trophy specimen.', colorPrimary: '#3b82f6', colorSecondary: '#1e3a8a', colorAccent: '#f97316' },
  { id: ITEM_IDS.FISH_YELLOW_PERCH, key: 'fish_yellow_perch', name: 'Yellow Perch', depth: 1, rarity: 'common', gemValue: 10, xpValue: 7, description: 'Depth 1 golden-olive banded perch (150 g – 1.40 kg). Unstackable trophy specimen.', colorPrimary: '#eab308', colorSecondary: '#365314', colorAccent: '#ef4444' },
  { id: ITEM_IDS.FISH_RAINBOW_TROUT, key: 'fish_rainbow_trout', name: 'Rainbow Trout', depth: 1, rarity: 'uncommon', gemValue: 20, xpValue: 11, description: 'Depth 1 sleek crimson-striped trout (400 g – 4.50 kg). Unstackable trophy specimen.', colorPrimary: '#94a3b8', colorSecondary: '#334155', colorAccent: '#f472b6' },
  { id: ITEM_IDS.FISH_ATLANTIC_MACKEREL, key: 'fish_atlantic_mackerel', name: 'Atlantic Mackerel', depth: 2, rarity: 'common', gemValue: 18, xpValue: 10, description: 'Depth 2 fast pelagic shoal swimmer (250 g – 1.80 kg). Unstackable trophy specimen.', colorPrimary: '#0ea5e9', colorSecondary: '#1e3a5f', colorAccent: '#e2e8f0' },
  { id: ITEM_IDS.FISH_RED_SNAPPER, key: 'fish_red_snapper', name: 'Red Snapper', depth: 2, rarity: 'uncommon', gemValue: 34, xpValue: 15, description: 'Depth 2 scarlet coastal reef snapper (1.20 kg – 9.50 kg). Unstackable trophy specimen.', colorPrimary: '#ef4444', colorSecondary: '#991b1b', colorAccent: '#fecaca' },
  { id: ITEM_IDS.FISH_MAHI_MAHI, key: 'fish_mahi_mahi', name: 'Mahi-Mahi', depth: 3, rarity: 'uncommon', gemValue: 48, xpValue: 20, description: 'Depth 3 emerald-gold open-water acrobat (3.00 kg – 18.00 kg). Unstackable trophy specimen.', colorPrimary: '#10b981', colorSecondary: '#047857', colorAccent: '#fde047' },
  { id: ITEM_IDS.FISH_YELLOWFIN_TUNA, key: 'fish_yellowfin_tuna', name: 'Yellowfin Tuna', depth: 3, rarity: 'rare', gemValue: 78, xpValue: 28, description: 'Depth 3 torpedo-shaped pelagic powerhouse (8.00 kg – 65.00 kg). Unstackable trophy specimen.', colorPrimary: '#2563eb', colorSecondary: '#0f172a', colorAccent: '#facc15' },
  { id: ITEM_IDS.FISH_ATLANTIC_COD, key: 'fish_atlantic_cod', name: 'Atlantic Cod', depth: 4, rarity: 'uncommon', gemValue: 64, xpValue: 24, description: 'Depth 4 cold-water continental shelf cod (2.50 kg – 22.00 kg). Unstackable trophy specimen.', colorPrimary: '#78716c', colorSecondary: '#292524', colorAccent: '#e7e5e4' },
  { id: ITEM_IDS.FISH_PACIFIC_HALIBUT, key: 'fish_pacific_halibut', name: 'Pacific Halibut', depth: 4, rarity: 'rare', gemValue: 92, xpValue: 32, description: 'Depth 4 massive deep-shelf flatfish (6.00 kg – 85.00 kg). Unstackable trophy specimen.', colorPrimary: '#a16207', colorSecondary: '#451a03', colorAccent: '#fef3c7' },
  { id: ITEM_IDS.FISH_SWORDFISH, key: 'fish_swordfish', name: 'Swordfish', depth: 4, rarity: 'rare', gemValue: 135, xpValue: 42, description: 'Depth 4 apex twilight billfish (25.00 kg – 180.0 kg). Unstackable trophy specimen.', colorPrimary: '#38bdf8', colorSecondary: '#1e293b', colorAccent: '#e0f2fe' },
  { id: ITEM_IDS.FISH_OPAH, key: 'fish_opah', name: 'Opah (Moonfish)', depth: 4, rarity: 'epic', gemValue: 165, xpValue: 48, description: 'Depth 4 warm-blooded deep-pelagic moonfish (15.00 kg – 90.00 kg). Unstackable trophy specimen.', colorPrimary: '#fb7185', colorSecondary: '#881337', colorAccent: '#f8fafc' },
  { id: ITEM_IDS.FISH_GIANT_OARFISH, key: 'fish_giant_oarfish', name: 'Giant Oarfish', depth: 4, rarity: 'epic', gemValue: 220, xpValue: 60, description: 'Depth 4 elusive crimson-crested mesopelagic ribbonfish (30.00 kg – 250.0 kg). Unstackable trophy specimen.', colorPrimary: '#cbd5e1', colorSecondary: '#475569', colorAccent: '#dc2626' },
  { id: ITEM_IDS.FISH_SABLEFISH, key: 'fish_sablefish', name: 'Sablefish', depth: 5, rarity: 'rare', gemValue: 115, xpValue: 38, description: 'Depth 5 midnight-zone sablefish (1.50 kg – 12.00 kg). Unstackable trophy specimen.', colorPrimary: '#475569', colorSecondary: '#0f172a', colorAccent: '#94a3b8' },
  { id: ITEM_IDS.FISH_FANGTOOTH, key: 'fish_fangtooth', name: 'Fangtooth', depth: 5, rarity: 'rare', gemValue: 145, xpValue: 45, description: 'Depth 5 armored bathypelagic ambush predator (120 g – 450 g). Unstackable trophy specimen.', colorPrimary: '#52525b', colorSecondary: '#18181b', colorAccent: '#fef08a' },
  { id: ITEM_IDS.FISH_BLACK_SWALLOWER, key: 'fish_black_swallower', name: 'Black Swallower', depth: 5, rarity: 'epic', gemValue: 185, xpValue: 55, description: 'Depth 5 obsidian lightless-zone hunter (80 g – 380 g). Unstackable trophy specimen.', colorPrimary: '#312e81', colorSecondary: '#09090b', colorAccent: '#a78bfa' },
  { id: ITEM_IDS.FISH_DEEP_SEA_ANGLERFISH, key: 'fish_deep_sea_anglerfish', name: 'Deep-Sea Anglerfish', depth: 5, rarity: 'epic', gemValue: 255, xpValue: 70, description: 'Depth 5 bioluminescent midnight stalker (500 g – 14.00 kg). Unstackable trophy specimen.', colorPrimary: '#4c1d95', colorSecondary: '#1e1b4b', colorAccent: '#38bdf8' },
  { id: ITEM_IDS.FISH_BLOBFISH, key: 'fish_blobfish', name: 'Blobfish', depth: 6, rarity: 'rare', gemValue: 190, xpValue: 58, description: 'Depth 6 high-pressure hadal trench resident (400 g – 3.50 kg). Unstackable trophy specimen.', colorPrimary: '#f9a8d4', colorSecondary: '#9d174d', colorAccent: '#fdf2f8' },
  { id: ITEM_IDS.FISH_VAMPIRE_SQUID, key: 'fish_vampire_squid', name: 'Vampire Squid', depth: 6, rarity: 'epic', gemValue: 260, xpValue: 74, description: 'Depth 6 bioluminescent crimson phylogenetic relic (300 g – 1.80 kg). Unstackable trophy specimen.', colorPrimary: '#be123c', colorSecondary: '#4c0519', colorAccent: '#67e8f9' },
  { id: ITEM_IDS.FISH_FRILLED_SHARK, key: 'fish_frilled_shark', name: 'Frilled Shark', depth: 6, rarity: 'epic', gemValue: 350, xpValue: 92, description: 'Depth 6 prehistoric serpentine trench shark (12.00 kg – 60.00 kg). Unstackable trophy specimen.', colorPrimary: '#6b7280', colorSecondary: '#1f2937', colorAccent: '#f87171' },
  { id: ITEM_IDS.FISH_COELACANTH, key: 'fish_coelacanth', name: 'Coelacanth', depth: 6, rarity: 'epic', gemValue: 480, xpValue: 120, description: 'Depth 6 legendary sapphire living fossil (28.00 kg – 95.00 kg). Unstackable trophy specimen.', colorPrimary: '#1d4ed8', colorSecondary: '#172554', colorAccent: '#93c5fd' },
];

for (const f of FISH_CATALOG_SEEDS) {
  CATALOG[f.id] = {
    id: f.id,
    key: f.key,
    name: f.name,
    description: f.description,
    category: 'material',
    rarity: f.rarity,
    stackLimit: 1, // Unstackable: every individual fish occupies 1 slot with its unique rolled weight
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: f.gemValue,
    xpValue: f.xpValue,
    fishDepth: f.depth,
    fishDepthProfile: { minDepthLevel: f.depth, maxDepthLevel: f.depth, preferredDepthLevel: f.depth },
    colorPrimary: f.colorPrimary,
    colorSecondary: f.colorSecondary,
    colorAccent: f.colorAccent,
  };
}

for (const def of Object.values(CATALOG)) {
  delete def.spliceIngredients;
  if (def.stackLimit > 1) {
    def.stackLimit = 500;
  }
  if (def.category === 'seed' && !isCropSeed(def.id)) {
    delete CATALOG[def.id];
    continue;
  }
  if (def.seedId && !isCropSeed(def.seedId)) {
    delete def.seedId;
  }
  if (isStandardBaselineBlock(def)) {
    delete def.seedId;
    def.gemValue = 0;
    def.xpValue = 1;
    def.drops = [{ itemId: def.id, chance: 0.125, minQty: 1, maxQty: 1 }];
  }
}

export function getMatteragenIntervalMs(typeId: number): number {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 10 * 60 * 1000; // 10 min
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 30 * 60 * 1000; // 30 min
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 60 * 60 * 1000; // 1 hr
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 120 * 60 * 1000; // 2 hr
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 300 * 60 * 1000; // 5 hr
    default:
      return 10 * 60 * 1000;
  }
}

/**
 * Matteragen upgrades reduce production cycle duration by 5% per upgrade level (Lv.2: -5% -> Lv.5: -20%).
 */
export function getEffectiveMatteragenIntervalMs(typeId: number, level = 1): number {
  const baseMs = getMatteragenIntervalMs(typeId);
  const upgradesApplied = Math.max(0, Math.min(4, Math.floor(level) - 1));
  return Math.max(60_000, Math.round(baseMs * (1 - upgradesApplied * 0.05)));
}

export function getMatteragenTier(typeId: number): 1 | 2 | 3 | 4 | 5 {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 1;
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 2;
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 3;
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 4;
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 5;
    default:
      return 1;
  }
}

/**
 * Each Matteragen Engine is strictly locked to its own Tier (1..5), returning its 5 Fuel Cell volume blocks.
 */
export function getMatteragenGenerationPool(typeId: number): FarmableSpec[] {
  const tier = getMatteragenTier(typeId);
  return getFarmablesByTier(tier);
}

export function getMatteragenBranch(typeId: number): FarmableBranch {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 'botanical';
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 'geomineral';
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 'luminescent';
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 'arcane';
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 'cosmic';
    default:
      return 'botanical';
  }
}

/**
 * Rolls 1–4 total Fuel Cell units (default system range for all tiers), then passes
 * EVERY SINGLE UNIT independently through that Tier's preset 5-volume determination filter
 * before aggregating identical rolled volumes into stack counts.
 */
export function rollMatteragenYield(
  typeId: number,
  _level = 1,
  customFilter?: Partial<MatteragenTierFilterConfig>,
  rng: () => number = Math.random
): { itemId: number; count: number }[] {
  const tier = getMatteragenTier(typeId);
  const pool = getFarmablesByTier(tier);
  if (pool.length === 0) return [];

  const baseFilter = MATTERAGEN_TIER_FILTER_DEFAULTS[tier];
  const minUnits = Math.max(1, Math.round(customFilter?.minUnits ?? baseFilter.minUnits));
  const maxUnits = Math.max(minUnits, Math.round(customFilter?.maxUnits ?? baseFilter.maxUnits));
  const weights = customFilter?.volumeWeightsPct ?? baseFilter.volumeWeightsPct;
  const totalWeight = weights.reduce((sum, w) => sum + Math.max(0, Number(w) || 0), 0);

  const span = maxUnits - minUnits + 1;
  const totalUnits = minUnits + Math.min(span - 1, Math.floor(Math.max(0, Math.min(0.9999999, rng())) * span));

  const countsByItemId = new Map<number, number>();
  for (let u = 0; u < totalUnits; u++) {
    let chosenIdx = 0;
    if (totalWeight > 0) {
      let cursor = Math.max(0, Math.min(0.9999999, rng())) * totalWeight;
      chosenIdx = pool.length - 1;
      for (let i = 0; i < pool.length; i++) {
        cursor -= Math.max(0, Number(weights[i]) || 0);
        if (cursor <= 0) {
          chosenIdx = i;
          break;
        }
      }
    } else {
      chosenIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    }
    const picked = pool[chosenIdx];
    countsByItemId.set(picked.id, (countsByItemId.get(picked.id) ?? 0) + 1);
  }

  return Array.from(countsByItemId.entries()).map(([itemId, count]) => ({ itemId, count }));
}

// World-relative Core Token upgrade costs for Matteragen Engines (Levels 1->5)
export const MATTERAGEN_UPGRADE_COSTS: Record<number, number> = {
  1: 3,  // Lv.1 -> Lv.2 (3 Core Tokens)
  2: 6,  // Lv.2 -> Lv.3 (6 Core Tokens)
  3: 10, // Lv.3 -> Lv.4 (10 Core Tokens)
  4: 15, // Lv.4 -> Lv.5 (15 Core Tokens)
};

export type CoreTokenSource =
  | { kind: 'block_break' }
  | { kind: 'plow_soil' }
  | { kind: 'soil_crop'; tier: 1 | 2 | 3 | 4 | 5 | 6 }
  | { kind: 'farmable_harvest'; tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 }
  | { kind: 'matteragen_harvest'; branchTier: 1 | 2 | 3 | 4 | 5; level: number }
  | { kind: 'atm_harvest' }
  | { kind: 'furnace_smelt' };

export const CORE_TOKEN_MIN_CHANCE = 0.0085; // 0.85% floor
export const CORE_TOKEN_MAX_CHANCE = 0.10;   // 10.0% ceiling

/**
 * Returns the exact Core Token spawn probability in [0.0085, 0.10] for a world-owner action.
 * Whenever triggered, exactly 1 Core Token is awarded to the World's WorldCore storage.
 */
export function getCoreTokenSpawnChance(source: CoreTokenSource): number {
  let raw = CORE_TOKEN_MIN_CHANCE;
  switch (source.kind) {
    case 'block_break':
    case 'plow_soil':
      raw = 0.0085; // 0.85%
      break;
    case 'soil_crop': {
      // Tier 1 (Radish): 1.25% -> Tier 6 (Melon): 3.75% (+0.50% per tier)
      const t = Math.max(1, Math.min(6, source.tier));
      raw = 0.0125 + (t - 1) * 0.005;
      break;
    }
    case 'farmable_harvest': {
      // Tier 1: 1.40% -> Tier 8: 8.00%
      const t = Math.max(1, Math.min(8, source.tier));
      raw = 0.014 + ((t - 1) / 7) * 0.066;
      break;
    }
    case 'matteragen_harvest': {
      // Branch Tier 1 Lv.1: 4.00% -> Branch Tier 5 Lv.5: 10.00%
      const bt = Math.max(1, Math.min(5, source.branchTier));
      const lv = Math.max(1, Math.min(5, source.level));
      raw = 0.04 + (bt - 1) * 0.01 + (lv - 1) * 0.005;
      break;
    }
    case 'atm_harvest':
    case 'furnace_smelt':
      raw = 0.025; // 2.50%
      break;
  }
  return Number(Math.max(CORE_TOKEN_MIN_CHANCE, Math.min(CORE_TOKEN_MAX_CHANCE, raw)).toFixed(4));
}

export const ATM_MIN_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
export const ATM_MAX_INTERVAL_MS = 90 * 60 * 1000; // 1.5 hours
export const ATM_MIN_GEMS = 5;
export const ATM_MAX_GEMS = 125;

export function rollAtmIntervalMs(rng: () => number = Math.random): number {
  const span = ATM_MAX_INTERVAL_MS - ATM_MIN_INTERVAL_MS;
  return ATM_MIN_INTERVAL_MS + Math.round(rng() * span);
}

export function rollAtmGems(rng: () => number = Math.random): number {
  const span = ATM_MAX_GEMS - ATM_MIN_GEMS + 1;
  return ATM_MIN_GEMS + Math.floor(rng() * span);
}


export const GROWPIXEL_COLLECTION_IDS = {
  blocks: [ITEM_IDS.GP_DIRT, ITEM_IDS.GP_ROCK, ITEM_IDS.GP_LAVA, ITEM_IDS.GP_CAVE_BACKGROUND, ITEM_IDS.GP_SAND, ITEM_IDS.GP_DOOR, ITEM_IDS.GP_GLASS_PANE, ITEM_IDS.GP_GRASS, ITEM_IDS.GP_LAVA_ROCK, ITEM_IDS.GP_SIGN, ITEM_IDS.GP_WOOD_BLOCK, ITEM_IDS.GP_BRICKS, ITEM_IDS.GP_CRAPPY_SIGN, ITEM_IDS.GP_DAISY, ITEM_IDS.GP_MUSHROOM, ITEM_IDS.GP_ROSE, ITEM_IDS.GP_WHEAT, ITEM_IDS.GP_WOODEN_PLATFORM, ITEM_IDS.GP_BLACK_BLOCK, ITEM_IDS.GP_BROWN_BLOCK, ITEM_IDS.GP_GREY_BLOCK, ITEM_IDS.GP_RED_BLOCK, ITEM_IDS.GP_AQUA_BLOCK, ITEM_IDS.GP_GREEN_BLOCK, ITEM_IDS.GP_WHITE_BLOCK, ITEM_IDS.GP_WINDOW, ITEM_IDS.GP_YELLOW_BLOCK, ITEM_IDS.GP_GLASS_BLOCK, ITEM_IDS.GP_TOILET, ITEM_IDS.GP_RED_BRICKS, ITEM_IDS.GP_DEATH_SPIKES, ITEM_IDS.GP_DUNGEON_DOOR, ITEM_IDS.GP_BUSH, ITEM_IDS.GP_HEDGE, ITEM_IDS.GP_ORANGE_BLOCK, ITEM_IDS.GP_BLUE_BLOCK, ITEM_IDS.GP_POPPY, ITEM_IDS.GP_WOODEN_BACKGROUND, ITEM_IDS.GP_ROCK_BACKGROUND, ITEM_IDS.GP_POINTY_SIGN, ITEM_IDS.GP_DANGER_SIGN, ITEM_IDS.GP_BLUEBERRY],
  seeds: [] as readonly number[],
} as const;

export interface SpliceRecipe {
  seedA: number;
  seedB: number;
  resultSeedId: number;
  branch?: BiomeBranch;
}

// Splicing system removed: only Crop Seeds and Farmable Seeds exist, with no splice recipes.
export const SPLICE_RECIPES: SpliceRecipe[] = [];

export type FurnaceCategory = 'smelting' | 'gear' | 'culinary';

export interface FurnaceRecipe {
  id: string;
  category: FurnaceCategory;
  name: string;
  description: string;
  inputs: { itemId: number; qty: number }[];
  fuelQty: number; // Coal Fuel required
  outputItemId: number;
  outputQty: number;
  durationMs: number;
}

export const FURNACE_RECIPES: FurnaceRecipe[] = [
  {
    id: 'smelt_copper',
    category: 'smelting',
    name: 'Smelt Copper Ingot',
    description: 'Refine Copper Fragments into a Copper Ingot.',
    inputs: [{ itemId: ITEM_IDS.COPPER_FRAGMENT, qty: 3 }],
    fuelQty: 1,
    outputItemId: ITEM_IDS.COPPER_INGOT,
    outputQty: 1,
    durationMs: 4000,
  },
  {
    id: 'smelt_iron',
    category: 'smelting',
    name: 'Smelt Refined Iron Ingot',
    description: 'Refine Iron Fragments into a structural Iron Ingot.',
    inputs: [{ itemId: ITEM_IDS.IRON_FRAGMENT, qty: 3 }],
    fuelQty: 1,
    outputItemId: ITEM_IDS.IRON_INGOT,
    outputQty: 1,
    durationMs: 5000,
  },
  {
    id: 'smelt_crystal',
    category: 'smelting',
    name: 'Smelt Crystal Ingot',
    description: 'Fuse luminous Crystal Fragments into a Crystal Ingot.',
    inputs: [{ itemId: ITEM_IDS.CRYSTAL_FRAGMENT, qty: 3 }],
    fuelQty: 2,
    outputItemId: ITEM_IDS.CRYSTAL_INGOT,
    outputQty: 1,
    durationMs: 7000,
  },
  {
    id: 'smelt_obsidian',
    category: 'smelting',
    name: 'Forge Obsidian Ingot',
    description: 'Temper volcanic Obsidian Fragments into an Obsidian Ingot.',
    inputs: [{ itemId: ITEM_IDS.OBSIDIAN_FRAGMENT, qty: 3 }],
    fuelQty: 2,
    outputItemId: ITEM_IDS.OBSIDIAN_INGOT,
    outputQty: 1,
    durationMs: 9000,
  },
  {
    id: 'craft_bounce_pad',
    category: 'gear',
    name: 'Assemble Bounce Pad (×2)',
    description: 'High-impulse spring pad for parkour worlds.',
    inputs: [
      { itemId: ITEM_IDS.COPPER_INGOT, qty: 2 },
      { itemId: ITEM_IDS.GP_WOOD_BLOCK, qty: 2 },
    ],
    fuelQty: 1,
    outputItemId: ITEM_IDS.BOUNCE_PAD,
    outputQty: 2,
    durationMs: 4000,
  },
];

export const RETIRED_ITEM_IDS: ReadonlySet<number> = new Set<number>([
  101, // WORLD_LOCK
  102, // SMALL_LOCK (Builder Area Lock)
  121, // BFG_COLLECTOR
  122, // EXCHANGE_TERMINAL
  123, // MINING_SCROLL
  150, // MICRO_SHARE_LOCK
  151, // SMALL_SHARE_LOCK
  152, // COVER_SHARE_LOCK
  220, // FISH_MINNOW (legacy)
  221, // FISH_CARP (legacy)
  222, // FISH_GLACIER_TROUT (legacy)
  223, // FISH_SLIMEFIN (legacy)
  224, // STARTER_BAIT (legacy)
  230, // BUFF_GLACIER_FILLET
  231, // BUFF_MINER_CHOWDER
  232, // BUFF_LUCK_BROTH
  // All 40 retired legacy Farmablocks (900..939) & 40 legacy Seeds (950..989)
  ...Array.from({ length: 40 }, (_, i) => 900 + i),
  ...Array.from({ length: 40 }, (_, i) => 950 + i),
]);

export type StoreSection = 'locks' | 'blocks' | 'seeds' | 'wearables' | 'tools';

export interface GemStoreRandomPoolEntry {
  itemId: number;
  minQty: number;
  maxQty: number;
  weight?: number;
}

export interface GemStoreRandomPool {
  rolls: number;
  entries: GemStoreRandomPoolEntry[];
}

export interface GemStoreListing {
  id: string;
  section: StoreSection;
  name: string;
  description: string;
  iconItemId: number;
  gemPrice: number;
  grants: { itemId: number; qty: number }[];
  randomPool?: GemStoreRandomPool;
}

/**
 * Performs weighted sampling without replacement from a GemStoreRandomPool so each
 * pack purchase awards distinct variety items with rolled integer quantities.
 */
export function rollStoreRandomPool(
  pool: GemStoreRandomPool | undefined,
  rng: () => number = Math.random
): { itemId: number; qty: number }[] {
  if (!pool || !Array.isArray(pool.entries) || pool.entries.length === 0) return [];
  const validEntries = pool.entries.filter((e) => Boolean(CATALOG[e.itemId]));
  if (validEntries.length === 0) return [];

  const targetRolls = Math.max(1, Math.min(validEntries.length, Math.round(pool.rolls || 1)));
  const remaining = validEntries.map((e) => ({
    ...e,
    weight: Math.max(0.01, Number(e.weight ?? 1)),
  }));
  const picked: { itemId: number; qty: number }[] = [];

  for (let r = 0; r < targetRolls && remaining.length > 0; r++) {
    let totalWeight = 0;
    for (const item of remaining) totalWeight += item.weight;
    let cursor = Math.max(0, Math.min(0.9999999, rng())) * totalWeight;
    let chosenIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      cursor -= remaining[i].weight;
      if (cursor <= 0) {
        chosenIdx = i;
        break;
      }
    }
    const [chosen] = remaining.splice(chosenIdx, 1);
    const minQ = Math.max(1, Math.round(chosen.minQty || 1));
    const maxQ = Math.max(minQ, Math.round(chosen.maxQty || minQ));
    const span = maxQ - minQ + 1;
    const qty = minQ + Math.min(span - 1, Math.floor(Math.max(0, Math.min(0.9999999, rng())) * span));
    picked.push({ itemId: chosen.itemId, qty });
  }

  return picked;
}

export const GEM_STORE_LISTINGS: GemStoreListing[] = [
  {
    id: 'store_seed_pot',
    section: 'seeds',
    name: 'Seed Pot / Growbox',
    description: 'Specialized terracotta planter required to plant any farmable seed. Holds 1 seed at a time.',
    iconItemId: ITEM_IDS.SEED_POT,
    gemPrice: 500,
    grants: [
      { itemId: ITEM_IDS.SEED_POT, qty: 1 },
    ],
  },
  {
    id: 'store_seed_pot_bundle',
    section: 'seeds',
    name: 'Seed Pot 5-Pack Bundle',
    description: 'Bulk bundle of 5 Seed Pots for expanding your personal farm groves.',
    iconItemId: ITEM_IDS.SEED_POT,
    gemPrice: 2500,
    grants: [
      { itemId: ITEM_IDS.SEED_POT, qty: 5 },
    ],
  },
  {
    id: 'store_matteragen_botanical',
    section: 'blocks',
    name: 'Botanical Matteragen Engine',
    description: 'Tier 1 generator yielding Botanical farmables every 10 min. Upgradeable Lv.1-5. (World cap: 20 engines total)',
    iconItemId: ITEM_IDS.MATTERAGEN_BOTANICAL,
    gemPrice: 1000,
    grants: [
      { itemId: ITEM_IDS.MATTERAGEN_BOTANICAL, qty: 1 },
    ],
  },
  {
    id: 'store_matteragen_geomineral',
    section: 'blocks',
    name: 'Geomineral Matteragen Engine',
    description: 'Tier 2 generator yielding Geomineral farmables every 30 min. Upgradeable Lv.1-5. (World cap: 20 engines total)',
    iconItemId: ITEM_IDS.MATTERAGEN_GEOMINERAL,
    gemPrice: 2500,
    grants: [
      { itemId: ITEM_IDS.MATTERAGEN_GEOMINERAL, qty: 1 },
    ],
  },
  {
    id: 'store_matteragen_luminescent',
    section: 'blocks',
    name: 'Luminescent Matteragen Engine',
    description: 'Tier 3 generator yielding Luminescent farmables every 1h. Upgradeable Lv.1-5. (World cap: 20 engines total)',
    iconItemId: ITEM_IDS.MATTERAGEN_LUMINESCENT,
    gemPrice: 5000,
    grants: [
      { itemId: ITEM_IDS.MATTERAGEN_LUMINESCENT, qty: 1 },
    ],
  },
  {
    id: 'store_matteragen_arcane',
    section: 'blocks',
    name: 'Arcane Matteragen Engine',
    description: 'Tier 4 generator yielding Arcane farmables every 2h. Upgradeable Lv.1-5. (World cap: 20 engines total)',
    iconItemId: ITEM_IDS.MATTERAGEN_ARCANE,
    gemPrice: 10000,
    grants: [
      { itemId: ITEM_IDS.MATTERAGEN_ARCANE, qty: 1 },
    ],
  },
  {
    id: 'store_matteragen_cosmic',
    section: 'blocks',
    name: 'Cosmic Matteragen Engine',
    description: 'Tier 5 generator yielding Cosmic farmables every 5h. Upgradeable Lv.1-5. (World cap: 20 engines total)',
    iconItemId: ITEM_IDS.MATTERAGEN_COSMIC,
    gemPrice: 20000,
    grants: [
      { itemId: ITEM_IDS.MATTERAGEN_COSMIC, qty: 1 },
    ],
  },
  {
    id: 'store_atm_machine',
    section: 'blocks',
    name: 'ATM Machine',
    description: 'Generates 5–125 Gems directly at random 30m–1.5h intervals. Punch when ready to collect.',
    iconItemId: ITEM_IDS.ATM_MACHINE,
    gemPrice: 10000,
    grants: [
      { itemId: ITEM_IDS.ATM_MACHINE, qty: 1 },
    ],
  },
  {
    id: 'store_display_block',
    section: 'blocks',
    name: 'Display Block',
    description: 'Crystalline glass showcase cube. Owner stores 1 item inside for everyone in the world to view.',
    iconItemId: ITEM_IDS.DISPLAY_BLOCK,
    gemPrice: 750,
    grants: [
      { itemId: ITEM_IDS.DISPLAY_BLOCK, qty: 1 },
    ],
  },
  {
    id: 'store_guestbook',
    section: 'blocks',
    name: 'Guestbook',
    description: 'Walkable background message board where visitors can leave notes and owners can edit or wipe.',
    iconItemId: ITEM_IDS.GUESTBOOK,
    gemPrice: 600,
    grants: [
      { itemId: ITEM_IDS.GUESTBOOK, qty: 1 },
    ],
  },
  {
    id: 'store_scenic_modulator',
    section: 'blocks',
    name: 'Scenic Modulator',
    description: 'Unique owned-world scenery array (max 1 per world). Consumes Shifter Orbs to transform world backdrop visuals.',
    iconItemId: ITEM_IDS.SCENIC_MODULATOR,
    gemPrice: 3500,
    grants: [
      { itemId: ITEM_IDS.SCENIC_MODULATOR, qty: 1 },
    ],
  },
  {
    id: 'store_shifter_orb_baseline',
    section: 'blocks',
    name: 'Shifter Orb: Baseline',
    description: 'Consumable Scenic Modulator orb. Restores the world background to the default Baseline sky & biome view.',
    iconItemId: ITEM_IDS.SHIFTER_ORB_BASELINE,
    gemPrice: 250,
    grants: [
      { itemId: ITEM_IDS.SHIFTER_ORB_BASELINE, qty: 1 },
    ],
  },
  {
    id: 'store_shifter_orb_deep_space',
    section: 'blocks',
    name: 'Shifter Orb: Deep Space Station',
    description: 'Consumable Scenic Modulator orb. Frames the sky from inside a glass dome Mega Space Station with galaxies beyond.',
    iconItemId: ITEM_IDS.SHIFTER_ORB_DEEP_SPACE,
    gemPrice: 750,
    grants: [
      { itemId: ITEM_IDS.SHIFTER_ORB_DEEP_SPACE, qty: 1 },
    ],
  },
  {
    id: 'store_shifter_orb_asteroid_rain',
    section: 'blocks',
    name: 'Shifter Orb: Apocalyptic Asteroid Rain',
    description: 'Consumable Scenic Modulator orb. Ignites the sky in flames with animated meteors raining across the atmosphere.',
    iconItemId: ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN,
    gemPrice: 900,
    grants: [
      { itemId: ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN, qty: 1 },
    ],
  },
  {
    id: 'store_shifter_orb_event_horizon',
    section: 'blocks',
    name: 'Shifter Orb: Event Horizon',
    description: 'Consumable Scenic Modulator orb. Locks the world in tight orbit around a gargantuan Supermassive Black Hole.',
    iconItemId: ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON,
    gemPrice: 1250,
    grants: [
      { itemId: ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON, qty: 1 },
    ],
  },
  {
    id: 'store_builders_mix',
    section: 'blocks',
    name: 'Builders Mix Pack',
    description: '10 Wooden Platforms (pass-through from underneath), 10 Bricks, 10 Wood Blocks, and 10 Glass Panes.',
    iconItemId: ITEM_IDS.GP_WOODEN_PLATFORM,
    gemPrice: 120,
    grants: [
      { itemId: ITEM_IDS.GP_WOODEN_PLATFORM, qty: 10 },
      { itemId: ITEM_IDS.GP_BRICKS, qty: 10 },
      { itemId: ITEM_IDS.GP_WOOD_BLOCK, qty: 10 },
      { itemId: ITEM_IDS.GP_GLASS_PANE, qty: 10 },
    ],
  },
  {
    id: 'store_colour_splatter',
    section: 'blocks',
    name: 'Colour Splatter Paint Pack',
    description: '5 Black, 5 Brown, 5 Grey, 5 Red, and 5 Aqua blocks (total 25 colored blocks).',
    iconItemId: ITEM_IDS.GP_RED_BLOCK,
    gemPrice: 60,
    grants: [
      { itemId: ITEM_IDS.GP_BLACK_BLOCK, qty: 5 },
      { itemId: ITEM_IDS.GP_BROWN_BLOCK, qty: 5 },
      { itemId: ITEM_IDS.GP_GREY_BLOCK, qty: 5 },
      { itemId: ITEM_IDS.GP_RED_BLOCK, qty: 5 },
      { itemId: ITEM_IDS.GP_AQUA_BLOCK, qty: 5 },
    ],
  },
  {
    id: 'store_architect_support',
    section: 'blocks',
    name: 'Architect Support Bundle',
    description: '30 design blocks: 10 Bricks, 10 Glass Panes, 5 Windows, and 5 Wood Blocks.',
    iconItemId: ITEM_IDS.GP_BRICKS,
    gemPrice: 45,
    grants: [
      { itemId: ITEM_IDS.GP_BRICKS, qty: 10 },
      { itemId: ITEM_IDS.GP_GLASS_PANE, qty: 10 },
      { itemId: ITEM_IDS.GP_WINDOW, qty: 5 },
      { itemId: ITEM_IDS.GP_WOOD_BLOCK, qty: 5 },
    ],
  },
  {
    id: 'store_natural_resources',
    section: 'blocks',
    name: 'World Default Natural Resources',
    description: '15 of each world default block: Desert Sand, Red Sandstone, Frost Snow, and Cave Limestone.',
    iconItemId: ITEM_IDS.DESERT_SAND,
    gemPrice: 55,
    grants: [
      { itemId: ITEM_IDS.DESERT_SAND, qty: 15 },
      { itemId: ITEM_IDS.RED_SANDSTONE, qty: 15 },
      { itemId: ITEM_IDS.FROST_SNOW, qty: 15 },
      { itemId: ITEM_IDS.CAVE_LIMESTONE, qty: 15 },
    ],
  },
  {
    id: 'store_scifi_infusion_hull',
    section: 'blocks',
    name: 'Sci-fi Infusion Station Hull Pack',
    description: 'Core: 5 Orbital Hull, 5 Bulkhead Wall, 2 Airlock Doors + 4 random orbital hull, wall, decking, prop & hazard drops.',
    iconItemId: ITEM_IDS.SCIFI_ORBITAL_HULL,
    gemPrice: 85,
    grants: [
      { itemId: ITEM_IDS.SCIFI_ORBITAL_HULL, qty: 5 },
      { itemId: ITEM_IDS.SCIFI_BULKHEAD_BG, qty: 5 },
      { itemId: ITEM_IDS.SCIFI_AIRLOCK_DOOR, qty: 2 },
    ],
    randomPool: {
      rolls: 4,
      entries: [
        { itemId: ITEM_IDS.SCIFI_AEGIS_ARMOR, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_AMBER_PLATING, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_CARBON_LATTICE, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_SUPPLY_CRATE, minQty: 3, maxQty: 6, weight: 10 },
        { itemId: ITEM_IDS.SCIFI_RIBBING_BG, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_AMBER_BAY_BG, minQty: 5, maxQty: 10, weight: 11 },
        { itemId: ITEM_IDS.SCIFI_GRATE_BG, minQty: 5, maxQty: 10, weight: 11 },
        { itemId: ITEM_IDS.SCIFI_GRATE_DECK, minQty: 3, maxQty: 5, weight: 10 },
        { itemId: ITEM_IDS.SCIFI_BEACON_LAMP, minQty: 1, maxQty: 2, weight: 8 },
        { itemId: ITEM_IDS.SCIFI_COMM_ANTENNA, minQty: 1, maxQty: 2, weight: 8 },
        { itemId: ITEM_IDS.SCIFI_HAZARD_SIGN, minQty: 1, maxQty: 2, weight: 8 },
      ],
    },
  },
  {
    id: 'store_scifi_infusion_command',
    section: 'blocks',
    name: 'Sci-fi Infusion Command Pack',
    description: 'Core: 5 Cryo-Core Panels, 5 Starfield Walls, 3 Holo-Catwalks + 4 random conduit, reactor, lab prop, mag-rail & sign drops.',
    iconItemId: ITEM_IDS.SCIFI_CRYO_PANEL,
    gemPrice: 110,
    grants: [
      { itemId: ITEM_IDS.SCIFI_CRYO_PANEL, qty: 5 },
      { itemId: ITEM_IDS.SCIFI_STARFIELD_BG, qty: 5 },
      { itemId: ITEM_IDS.SCIFI_HOLO_CATWALK, qty: 3 },
    ],
    randomPool: {
      rolls: 4,
      entries: [
        { itemId: ITEM_IDS.SCIFI_PULSE_CONDUIT, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_REACTOR_CUBE, minQty: 3, maxQty: 6, weight: 10 },
        { itemId: ITEM_IDS.SCIFI_CIRCUIT_BG, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_COOLANT_BG, minQty: 5, maxQty: 10, weight: 12 },
        { itemId: ITEM_IDS.SCIFI_HOLO_PROJECTOR, minQty: 1, maxQty: 2, weight: 9 },
        { itemId: ITEM_IDS.SCIFI_RELAY_CONSOLE, minQty: 1, maxQty: 2, weight: 9 },
        { itemId: ITEM_IDS.SCIFI_STASIS_POD, minQty: 1, maxQty: 2, weight: 9 },
        { itemId: ITEM_IDS.SCIFI_MAGRAIL_BRIDGE, minQty: 3, maxQty: 5, weight: 10 },
        { itemId: ITEM_IDS.SCIFI_HOLO_SIGN, minQty: 1, maxQty: 2, weight: 8 },
        { itemId: ITEM_IDS.SCIFI_WAYFINDER_SIGN, minQty: 1, maxQty: 2, weight: 8 },
      ],
    },
  },
  {
    id: 'store_explorer_set',
    section: 'wearables',
    name: 'Explorer Ranger Hat & Visor',
    description: 'Equip this expedition hat and crystal sight visor in your profile wardrobe.',
    iconItemId: ITEM_IDS.WEAR_EXPLORER_HAT,
    gemPrice: 90,
    grants: [
      { itemId: ITEM_IDS.WEAR_EXPLORER_HAT, qty: 1 },
      { itemId: ITEM_IDS.WEAR_CYBER_VISOR, qty: 1 },
    ],
  },
  {
    id: 'store_monarch_set',
    section: 'wearables',
    name: 'Sunforged Monarch Crown & Wings',
    description: 'Prestigious royal crown and aether feather wings.',
    iconItemId: ITEM_IDS.WEAR_SKY_WINGS,
    gemPrice: 220,
    grants: [
      { itemId: ITEM_IDS.WEAR_GOLD_CROWN, qty: 1 },
      { itemId: ITEM_IDS.WEAR_SKY_WINGS, qty: 1 },
    ],
  },
  {
    id: 'store_astro_set',
    section: 'wearables',
    name: 'Full Astronaut EVA Suit Set',
    description: 'Complete 5-piece Spacesuit wardrobe: Space Helmet, Astro Suit, Astro Pants, Astro Boots & Lifesup Backpack.',
    iconItemId: ITEM_IDS.WEAR_SPACE_HELMET,
    gemPrice: 380,
    grants: [
      { itemId: ITEM_IDS.WEAR_SPACE_HELMET, qty: 1 },
      { itemId: ITEM_IDS.WEAR_ASTRO_SUIT, qty: 1 },
      { itemId: ITEM_IDS.WEAR_ASTRO_PANTS, qty: 1 },
      { itemId: ITEM_IDS.WEAR_ASTRO_BOOTS, qty: 1 },
      { itemId: ITEM_IDS.WEAR_LIFESUP_BACKPACK, qty: 1 },
    ],
  },
  {
    id: 'store_dragon_bone_wings',
    section: 'wearables',
    name: 'Dragon Bone Wings',
    description: 'Skeletal drake back wings that flap rhythmically behind your torso in flight and rest.',
    iconItemId: ITEM_IDS.WEAR_DRAGON_BONE_WINGS,
    gemPrice: 210,
    grants: [
      { itemId: ITEM_IDS.WEAR_DRAGON_BONE_WINGS, qty: 1 },
    ],
  },
  {
    id: 'store_angel_wings',
    section: 'wearables',
    name: 'Angel Wings',
    description: 'Celestial seraphim back wings with alabaster feather tiers and golden halo shoulder mounts.',
    iconItemId: ITEM_IDS.WEAR_ANGEL_WINGS,
    gemPrice: 220,
    grants: [
      { itemId: ITEM_IDS.WEAR_ANGEL_WINGS, qty: 1 },
    ],
  },
  {
    id: 'store_demonic_wings',
    section: 'wearables',
    name: 'Devil Wings',
    description: 'Crimson and dark obsidian devil bat wings that spread wide across 5 animated wingspan stages.',
    iconItemId: ITEM_IDS.WEAR_DEMONIC_WINGS,
    gemPrice: 230,
    grants: [
      { itemId: ITEM_IDS.WEAR_DEMONIC_WINGS, qty: 1 },
    ],
  },
  {
    id: 'store_legendary_stellar_wings',
    section: 'wearables',
    name: 'Legendary Stellar Wings',
    description: 'Mythic astral nebula wings inlaid with golden constellation nodes and starlight pinions.',
    iconItemId: ITEM_IDS.WEAR_LEGENDARY_STELLAR_WINGS,
    gemPrice: 320,
    grants: [
      { itemId: ITEM_IDS.WEAR_LEGENDARY_STELLAR_WINGS, qty: 1 },
    ],
  },
  // 12 Depth-Tiered Fishing Baits & Lures (5-Packs in Tools / Tackle)
  ...BAIT_CATALOG_SEEDS.map((b) => ({
    id: `store_${b.key}`,
    section: 'tools' as StoreSection,
    name: `${b.name} (5×)`,
    description: `Depth ${b.depth} ${b.pairRank === 2 ? 'Upgraded Lure' : 'Standard Bait'} pack (5 uses). ${b.description}`,
    iconItemId: b.id,
    gemPrice: b.gemPrice * 5,
    grants: [{ itemId: b.id, qty: 5 }],
  })),
];

export type PlayerStatKey =
  | 'blocksBroken'
  | 'blocksPlaced'
  | 'treesHarvested'
  | 'seedsSpliced'
  | 'storePurchases'
  | 'vendingTrades'
  | 'locksPlaced'
  | 'friendsAdded'
  | 'oresMined'
  | 'fishCaught'
  | 'itemsSmelted'
  | 'exchangeTrades';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  statKey: PlayerStatKey;
  target: number;
  gemReward: number;
  xpReward: number;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_first_break',
    name: 'Groundbreaker',
    description: 'Break 5 blocks across any world.',
    category: 'Mining',
    statKey: 'blocksBroken',
    target: 5,
    gemReward: 25,
    xpReward: 20,
  },
  {
    id: 'ach_deep_miner',
    name: 'Deep Delver',
    description: 'Break 40 blocks while mining resources.',
    category: 'Mining',
    statKey: 'blocksBroken',
    target: 40,
    gemReward: 80,
    xpReward: 60,
  },
  {
    id: 'ach_builder',
    name: 'World Architect',
    description: 'Place 10 blocks or background walls.',
    category: 'Building',
    statKey: 'blocksPlaced',
    target: 10,
    gemReward: 30,
    xpReward: 25,
  },
  {
    id: 'ach_harvester',
    name: 'Grove Harvester',
    description: 'Harvest 3 mature trees grown from seeds.',
    category: 'Farming',
    statKey: 'treesHarvested',
    target: 3,
    gemReward: 45,
    xpReward: 35,
  },
  {
    id: 'ach_splicer',
    name: 'Botanical Alchemist',
    description: 'Splice 1 hybrid seed combination.',
    category: 'Discovery',
    statKey: 'seedsSpliced',
    target: 1,
    gemReward: 50,
    xpReward: 40,
  },
  {
    id: 'ach_landlord',
    name: 'Sovereign Claim',
    description: 'Place a Share Lock in a world you own.',
    category: 'Ownership',
    statKey: 'locksPlaced',
    target: 1,
    gemReward: 60,
    xpReward: 50,
  },
  {
    id: 'ach_patron',
    name: 'Gem Store Patron',
    description: 'Complete 1 purchase in the Gem Store.',
    category: 'Economy',
    statKey: 'storePurchases',
    target: 1,
    gemReward: 35,
    xpReward: 30,
  },
  {
    id: 'ach_merchant',
    name: 'Vending Merchant',
    description: 'Complete 1 trade at a Personal Vending Machine.',
    category: 'Economy',
    statKey: 'vendingTrades',
    target: 1,
    gemReward: 60,
    xpReward: 50,
  },
  {
    id: 'ach_social',
    name: 'Friendly Neighbor',
    description: 'Add 1 player to your Friend List.',
    category: 'Social',
    statKey: 'friendsAdded',
    target: 1,
    gemReward: 40,
    xpReward: 30,
  },
  {
    id: 'ach_shaft_miner',
    name: 'Shaft Prospector',
    description: 'Mine 10 ore veins inside a Mining Shaft.',
    category: 'Mining',
    statKey: 'oresMined',
    target: 10,
    gemReward: 50,
    xpReward: 45,
  },
  {
    id: 'ach_angler',
    name: 'Depth Angler',
    description: 'Catch 3 fish from dynamic Water or Acid pools.',
    category: 'Fishing',
    statKey: 'fishCaught',
    target: 3,
    gemReward: 45,
    xpReward: 40,
  },
  {
    id: 'ach_smelter',
    name: 'Master Smelter',
    description: 'Smelt or cook 3 recipes in a Stone Furnace.',
    category: 'Crafting',
    statKey: 'itemsSmelted',
    target: 3,
    gemReward: 50,
    xpReward: 45,
  },
  {
    id: 'ach_exchanger',
    name: 'Global Broker',
    description: 'Complete 1 trade on the World-Lock Global Exchange.',
    category: 'Economy',
    statKey: 'exchangeTrades',
    target: 1,
    gemReward: 65,
    xpReward: 55,
  },
];

export function getItemDef(id: number): ItemDefinition | undefined {
  return CATALOG[id];
}

export function isForegroundSolid(id: number): boolean {
  const def = CATALOG[id];
  return def ? def.collision === 'solid' : false;
}

export function isForegroundPlatform(id: number): boolean {
  const def = CATALOG[id];
  return def ? def.collision === 'platform' : false;
}

export const SCENERY_THEME_SPECS: SceneryThemeSpec[] = [
  {
    theme: 'baseline',
    orbItemId: ITEM_IDS.SHIFTER_ORB_BASELINE,
    name: 'Baseline',
    shortLabel: 'Baseline',
    description: 'Default system-generated biome sky and mountain horizon.',
    accentHex: '#38bdf8',
    secondaryHex: '#7dd3fc',
  },
  {
    theme: 'deep_space_station',
    orbItemId: ITEM_IDS.SHIFTER_ORB_DEEP_SPACE,
    name: 'Deep Space Observational Station',
    shortLabel: 'Space Dome',
    description: 'View from inside a glass-dome Mega Space Station overlooking starfields and glowing galaxies.',
    accentHex: '#67e8f9',
    secondaryHex: '#818cf8',
  },
  {
    theme: 'apocalyptic_asteroid_rain',
    orbItemId: ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN,
    name: 'Apocalyptic Asteroid Rain',
    shortLabel: 'Asteroid Rain',
    description: 'Scorched sky in flames with animated meteors streaking downward like burning rain.',
    accentHex: '#f97316',
    secondaryHex: '#fde047',
  },
  {
    theme: 'event_horizon',
    orbItemId: ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON,
    name: 'Event Horizon',
    shortLabel: 'Black Hole',
    description: 'Close orbital lock around a gargantuan Supermassive Black Hole and its lensed accretion disk.',
    accentHex: '#c084fc',
    secondaryHex: '#fb923c',
  },
];

export const SHIFTER_ORB_THEME_MAP: Record<number, WorldSceneryTheme> = {
  [ITEM_IDS.SHIFTER_ORB_BASELINE]: 'baseline',
  [ITEM_IDS.SHIFTER_ORB_DEEP_SPACE]: 'deep_space_station',
  [ITEM_IDS.SHIFTER_ORB_ASTEROID_RAIN]: 'apocalyptic_asteroid_rain',
  [ITEM_IDS.SHIFTER_ORB_EVENT_HORIZON]: 'event_horizon',
};

export function isShifterOrbItem(itemId: number): boolean {
  return Object.prototype.hasOwnProperty.call(SHIFTER_ORB_THEME_MAP, itemId);
}

export function getSceneryThemeForOrb(itemId: number): WorldSceneryTheme | null {
  return SHIFTER_ORB_THEME_MAP[itemId] ?? null;
}

export function getSceneryThemeSpec(theme?: WorldSceneryTheme | null): SceneryThemeSpec {
  const normalized = theme && SCENERY_THEME_SPECS.some((s) => s.theme === theme) ? theme : 'baseline';
  return SCENERY_THEME_SPECS.find((s) => s.theme === normalized) ?? SCENERY_THEME_SPECS[0];
}

export function validateCatalogReferences(): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];

  // 1. Validate Block Drops & seedId references
  for (const def of Object.values(CATALOG)) {
    if (def.seedId !== undefined && !CATALOG[def.seedId]) {
      warnings.push(`Item ${def.name} (#${def.id}) had dangling seedId #${def.seedId}; removed.`);
      delete def.seedId;
    }
    if (def.producesTileId !== undefined && !CATALOG[def.producesTileId]) {
      warnings.push(`Seed ${def.name} (#${def.id}) had dangling producesTileId #${def.producesTileId}; removed.`);
      delete def.producesTileId;
    }
    if (Array.isArray(def.drops)) {
      const validDrops = def.drops.filter((d) => {
        if (!CATALOG[d.itemId]) {
          warnings.push(`Item ${def.name} (#${def.id}) had dangling drop itemId #${d.itemId}; stripped.`);
          return false;
        }
        return true;
      });
      if (validDrops.length !== def.drops.length) {
        def.drops =
          validDrops.length > 0
            ? validDrops
            : isStandardBaselineBlock(def)
              ? [{ itemId: def.id, chance: 0.125, minQty: 1, maxQty: 1 }]
              : [];
      }
    }
  }

  // 2. Validate Furnace Recipes (remove entire recipe if any input or output is missing)
  for (let i = FURNACE_RECIPES.length - 1; i >= 0; i--) {
    const rec = FURNACE_RECIPES[i];
    const hasMissingInput = rec.inputs.some((inp) => !CATALOG[inp.itemId]);
    const hasMissingOutput = !CATALOG[rec.outputItemId];
    if (hasMissingInput || hasMissingOutput) {
      warnings.push(`Furnace recipe "${rec.id}" referenced missing itemId; disabled recipe.`);
      FURNACE_RECIPES.splice(i, 1);
    }
  }

  // 3. Validate Gem Store Listings (remove entire listing if icon or any grant is missing)
  for (let i = GEM_STORE_LISTINGS.length - 1; i >= 0; i--) {
    const listing = GEM_STORE_LISTINGS[i];
    const hasMissingGrant = listing.grants.some((g) => !CATALOG[g.itemId]);
    const hasMissingIcon = !CATALOG[listing.iconItemId];
    if (hasMissingGrant || hasMissingIcon) {
      warnings.push(`Gem Store listing "${listing.id}" referenced missing itemId; disabled listing.`);
      GEM_STORE_LISTINGS.splice(i, 1);
    }
  }

  // 4. Validate Crop & Farmable Specs
  for (const crop of CROP_SPECS) {
    if (!CATALOG[crop.seedId] || !CATALOG[crop.blockId] || !CATALOG[crop.cropItemId]) {
      warnings.push(`CropSpec "${crop.keyBase}" has missing catalog entry.`);
    }
  }
  for (const farm of FARMABLE_SPECS) {
    if (!CATALOG[farm.id]) {
      warnings.push(`FarmableSpec "${farm.key}" has missing catalog entry.`);
    }
  }

  for (const w of warnings) {
    console.warn(`[CatalogValidator] ${w}`);
  }

  return { valid: warnings.length === 0, warnings };
}

/**
 * Immutable hardcoded baseline snapshot of every item in CATALOG so server restarts
 * or missing database overrides always fall back cleanly to verified default values.
 */
export const BASELINE_CATALOG_SNAPSHOT: Record<number, ItemDefinition> = JSON.parse(
  JSON.stringify(CATALOG)
) as Record<number, ItemDefinition>;

/**
 * Merges an external JSON Item Catalogue dataset into CATALOG while preserving
 * hardcoded default baselines for any unspecified attributes and normalizing stackLimit <= 500.
 */
export function mergeBaselineCatalogDataset(
  dataset: Array<Partial<ItemDefinition> & { id: number }> | Record<string, Partial<ItemDefinition>>
): { added: number; updated: number } {
  const entries = Array.isArray(dataset)
    ? dataset
    : Object.entries(dataset).map(([k, v]) => ({ ...v, id: Number(v.id ?? k) }));
  let added = 0;
  let updated = 0;
  for (const raw of entries) {
    const id = Number(raw?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    const existing = CATALOG[id];
    if (existing) {
      Object.assign(existing, raw);
      if (existing.stackLimit > 1) existing.stackLimit = 500;
      updated += 1;
    } else {
      const created: ItemDefinition = {
        ...raw,
        id,
        key: String(raw.key || `item_${id}`),
        name: String(raw.name || `Item #${id}`),
        description: String(raw.description || ''),
        category: raw.category || 'foreground',
        rarity: raw.rarity || 'common',
        stackLimit: raw.stackLimit === 1 ? 1 : 500,
        collision: raw.collision || 'solid',
        breakable: raw.breakable ?? true,
        hardness: raw.hardness ?? 3,
        placeable: raw.placeable ?? true,
        tradeable: raw.tradeable ?? true,
        gemValue: raw.gemValue ?? 0,
        xpValue: raw.xpValue ?? 1,
        colorPrimary: raw.colorPrimary || '#94a3b8',
        colorSecondary: raw.colorSecondary || '#475569',
        colorAccent: raw.colorAccent || '#e2e8f0',
      };
      if (created.stackLimit > 1) created.stackLimit = 500;
      CATALOG[id] = created;
      added += 1;
    }
  }
  return { added, updated };
}


