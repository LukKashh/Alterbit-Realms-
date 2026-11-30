export const WORLD_WIDTH = 100;
export const WORLD_HEIGHT = 60;
export const BEDROCK_ROWS = 6;
export const PLAYABLE_ROWS = WORLD_HEIGHT - BEDROCK_ROWS; // 54 rows above bedrock
export const WORLD_TILE_COUNT = WORLD_WIDTH * WORLD_HEIGHT; // 6,000 tiles

export const TILE_SIZE = 60; // World tile size increased 25% larger (48px -> 60px)
export const DEFAULT_VIEW_SCALE = 1.5; // Crisps upscaled pixel view
export const MIN_PLAYER_ZOOM = 0.75;
export const MAX_PLAYER_ZOOM = 2.25;
export const MAX_WORLD_PLAYERS = 20;
export const MAX_REACH_TILES = 3.05; // 3-block interaction radius

// Full player model visual scale (+15%) and matching upscaled collision box (fits 2-tile 120px doorways cleanly)
export const PLAYER_MODEL_SCALE = 1.15;
export const PLAYER_WIDTH_TILES = 0.92;
export const PLAYER_HEIGHT_TILES = 1.98;
export const PLAYER_WIDTH = 55; // Math.round(48 * 1.15)
export const PLAYER_HEIGHT = 119; // Upscaled (~13.3%, strictly < 120px 2-tile doorway clearance)

export const MOVE_ACCEL = 1280;
export const MOVE_DECEL = 1480;
export const MAX_RUN_SPEED = 228;
export const GRAVITY = 1480;
export const MAX_FALL_SPEED = 820;
export const JUMP_VELOCITY = -769;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;

export const PUNCH_COOLDOWN_MS = 310;
export const PLANT_DEFAULT_GROWTH_MS = 20_000;
export const DROP_MAGNET_RADIUS = 0;
export const DROP_PICKUP_RADIUS = 16;
export const DROP_TOUCH_HALF_EXTENT = 14;
export const MAX_INVENTORY_SLOTS = 20;
export const MAX_WARDROBE_SLOTS = 50;
export const MAX_INVENTORY_STACK = 500;

export const INVENTORY_UPGRADE_STEP = 5;
export const MAX_UPGRADED_INVENTORY_SLOTS = 50;
export const INVENTORY_UPGRADE_COSTS: readonly number[] = [
  150,  // 20 -> 25 slots
  300,  // 25 -> 30 slots
  500,  // 30 -> 35 slots
  800,  // 35 -> 40 slots
  1200, // 40 -> 45 slots
  1800, // 45 -> 50 slots
];

export function clampMaxInventorySlots(rawSlots?: number | null): number {
  if (typeof rawSlots !== 'number' || !Number.isFinite(rawSlots)) {
    return MAX_INVENTORY_SLOTS;
  }
  const rounded = Math.round((rawSlots - MAX_INVENTORY_SLOTS) / INVENTORY_UPGRADE_STEP) * INVENTORY_UPGRADE_STEP + MAX_INVENTORY_SLOTS;
  return Math.max(MAX_INVENTORY_SLOTS, Math.min(MAX_UPGRADED_INVENTORY_SLOTS, rounded));
}

export function getNextInventoryUpgradeCost(currentMaxSlots?: number | null): number | null {
  const cur = clampMaxInventorySlots(currentMaxSlots);
  if (cur >= MAX_UPGRADED_INVENTORY_SLOTS) return null;
  const tierIdx = Math.max(0, Math.round((cur - MAX_INVENTORY_SLOTS) / INVENTORY_UPGRADE_STEP));
  return INVENTORY_UPGRADE_COSTS[tierIdx] ?? INVENTORY_UPGRADE_COSTS[INVENTORY_UPGRADE_COSTS.length - 1];
}

export const FISH_ARCHIVE_UPGRADE_MIN_LEVEL = 10;
export const FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST = 25;
export const FISH_ARCHIVE_PLACEMENT_RADIUS = 5;

export const GUESTBOOK_MAX_TITLE_LEN = 48;
export const GUESTBOOK_MAX_MESSAGE_LEN = 160;
export const GUESTBOOK_MAX_ENTRIES = 30;


