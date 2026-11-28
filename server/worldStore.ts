import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { CoalescedSaveScheduler } from './persistence.ts';
import {
  evictIdleWorldsFromMemory,
  readWorldSummaryFromDisk,
  WorldsSummaryCache,
} from './cache.ts';
import {
  ACHIEVEMENTS,
  FURNACE_RECIPES,
  GEM_STORE_LISTINGS,
  rollStoreRandomPool,
  getItemDef,
  getFarmableSpec,
  getFarmablesByBranch,
  isFarmableSeed,
  getMatteragenBranch,
  getMatteragenTier,
  getEffectiveMatteragenIntervalMs,
  rollMatteragenYield,
  MATTERAGEN_UPGRADE_COSTS,
  getCoreTokenSpawnChance,
  type CoreTokenSource,
  FARMABLE_SPECS,
  CROP_SPECS,
  getCropSpec,
  isCropBlock,
  isCropItem,
  isCropSeed,
  ITEM_IDS,
  RETIRED_ITEM_IDS,
  ATM_MIN_INTERVAL_MS,
  rollAtmIntervalMs,
  rollAtmGems,
  validateCatalogReferences,
  getSceneryThemeForOrb,
  getSceneryThemeSpec,
  isShifterOrbItem,
  type ItemDefinition,
  type BuffType,
  type PlayerStatKey,
  type WorldSceneryTheme,
} from '../src/game/catalog.ts';
import {
  clampMaxInventorySlots,
  DEFAULT_VIEW_SCALE,
  FISH_ARCHIVE_UPGRADE_MIN_LEVEL,
  FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST,
  getNextInventoryUpgradeCost,
  GUESTBOOK_MAX_ENTRIES,
  GUESTBOOK_MAX_MESSAGE_LEN,
  GUESTBOOK_MAX_TITLE_LEN,
  INVENTORY_UPGRADE_STEP,
  MAX_INVENTORY_SLOTS,
  MAX_INVENTORY_STACK,
  MAX_UPGRADED_INVENTORY_SLOTS,
  MAX_WARDROBE_SLOTS,
  MAX_WORLD_PLAYERS,
  PLANT_DEFAULT_GROWTH_MS,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  TILE_SIZE,
} from '../src/game/constants.ts';
import {
  cloneGameConfig,
  DEFAULT_GAME_CONFIG,
  getEffectiveItemDef,
  sanitizeGameConfig,
  type GameConfig,
} from '../src/game/config.ts';
import {
  ensureFluidArrays,
  floodFillLiquidDepth,
  stepFluidFrontier,
  type FluidDelta,
  type LiquidPoolInfo,
} from '../src/game/fluids.ts';
import {
  addMasteryXp,
  addWorldXp,
  addXp,
  canBreakTile,
  canEnterWorld,
  canPlaceTile,
  canPlaceWorldCoreFishArchive,
  canPlaceWorldCoreVaultbox,
  canPlowTile,
  countStandardBackpackSlots,
  countWardrobeSlots,
  getCropMasteryRequiredLevel,
  getFarmableMasteryRequiredLevel,
  getPlantGrowthState,
  getWardrobeSlotForItem,
  hasEditPermission,
  inBoundsWorld,
  isBaitOrLureItem,
  isDoorBlock,
  isFishingRodItem,
  isPlayerTouchingDrop,
  isWardrobeItem,
  isWithinReach,
  resolveSplice,
  sortInventorySlots,
  tileIndexIn,
  VAULTBOX_UPGRADE_DIGIBITS_COST,
  VAULTBOX_UPGRADE_MIN_LEVEL,
  validateWorldName,
  worldHeight,
  worldWidth,
} from '../src/game/rules.ts';
import {
  generateMineShaft,
  generateWorld,
  NEXUS_LAYOUT_VERSION,
  VAULTBOX_SLOT_COUNT,
  type ArchivedFishEntry,
  type BfgCollectorRecord,
  type DisplayBlockRecord,
  type FishArchiveRecord,
  type FurnaceRecord,
  type GuestbookEntry,
  type GuestbookRecord,
  type VaultboxRecord,
  type VaultboxSlot,
  type VendingMachineRecord,
  type WorldState,
} from '../src/game/worldGen.ts';
import type {
  ActiveBuff,
  AuthUserProfile,
  ChatMessage,
  ExchangeListing,
  ExchangePriceStat,
  ExchangeSnapshot,
  FishingCastState,
  FriendEntry,
  FriendRequestEntry,
  InventorySlot,
  PublicPlayerProfile,
  AdminPlayerProfile,
  RemotePlayerState,
  ResumePosition,
  UserRole,
  WorldDrop,
  WorldEntityDescriptor,
  WorldSummary,
} from '../src/game/network.ts';
import { isCloudSqlConfigured } from '../src/db/index.ts';
import { adminDb } from '../src/lib/firebase-admin.ts';
import {
  loadAllSnapshotsFromSql,
  syncAppStateToSql,
  syncPlayerSnapshotToSql,
  syncWorldSnapshotToSql,
} from '../src/db/users.ts';
import type { EquippedWearables } from '../src/game/pixelArt.ts';
import { DEFAULT_SHARE_LOCK_PERMISSIONS, getShareLockSpec } from '../src/game/shareLocks.ts';
import type { ShareLockPermissions } from '../src/game/shareLocks.ts';
import { getRodUpgradeGemCost, getFishingPullStrength, isSystemWorld } from '../src/game/expansion.ts';
import { decomposeGemValue, rollGemDropPositionInTile } from '../src/game/gems.ts';
import { getPixostaticMarketSnapshot } from '../src/game/pixobyteMarket.ts';
import {
  appraiseFishGemValue,
  buildFishingModifiers,
  clampRodHandlingQuality,
  handlingQualityLevelToTier,
  handlingTierToQualityLevel,
  ROD_HANDLING_TIER_LABELS,
  type RodHandlingQualityLevel,
  computeAutoFloaterDepth,
  computeBaitDepthFalloff,
  FISHING_CAST_MAX_RANGE_TILES,
  formatFishWeight,
  getBaitProfile,
  getDepthConfig,
  getIndividualFishGemValue,
  getRodProfile,
  isBaitItem,
  isFishItem,
  isWithinFishingCastRange,
  measureWaterColumnDepth,
  rollBiteWaitSeconds,
  rollFishWeightAndTier,
  rollSpeciesForDepth,
  type FishSizeTier,
  type FishingBitePayload,
  type FishingModifiers,
} from '../src/game/fishing.ts';
import {
  canManageAnnouncements,
  DEFAULT_ANNOUNCEMENTS,
  sanitizeAnnouncementInput,
  sortAnnouncements,
  type AnnouncementMutationInput,
  type GameAnnouncement,
} from '../src/game/announcements.ts';


/** Shared server-side tree reward roll used by player harvesting and BFG collectors. */
function rollTreeHarvestRewards(seedId: number, seedDef: ItemDefinition | undefined, luckPct = 0) {
  if (!seedDef?.producesTileId) return [] as Array<{ itemId: number; qty: number }>;
  const yieldCfg = seedDef.treeHarvestYield ?? { minBlocks: 2, maxBlocks: 3, seedChance: 0.65 };
  const minBlocks = Math.max(1, Math.round(yieldCfg.minBlocks));
  const maxBlocks = Math.max(minBlocks, Math.round(yieldCfg.maxBlocks));
  const rewards = [{ itemId: seedDef.producesTileId, qty: minBlocks + Math.floor(Math.random() * (maxBlocks - minBlocks + 1)) }];
  const luckMultiplier = 1 + Math.max(0, luckPct) / 100;
  if (isFarmableSeed(seedId) && Math.random() < Math.min(1, yieldCfg.seedChance * luckMultiplier)) {
    rewards.push({ itemId: seedId, qty: 1 });
  }
  for (const bonus of seedDef.bonusHarvestDrops ?? []) {
    const bonusDef = getItemDef(bonus.itemId);
    if (bonusDef?.category === 'seed' && !isFarmableSeed(bonus.itemId)) continue;
    if (Math.random() <= Math.min(1, bonus.chance * luckMultiplier)) {
      const minQty = Math.max(1, Math.round(bonus.minQty));
      const maxQty = Math.max(minQty, Math.round(bonus.maxQty));
      rewards.push({ itemId: bonus.itemId, qty: minQty + Math.floor(Math.random() * (maxQty - minQty + 1)) });
    }
  }
  return rewards;
}

export interface PlayerAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  gems: number;
  alterbits: number;
  pixobytes?: number;
  xp: number;
  level: number;
  cropMasteryXp: number;
  cropMasteryLevel: number;
  farmablockMasteryXp: number;
  farmablockMasteryLevel: number;
  shirtColor: string;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  stats: Record<PlayerStatKey, number>;
  claimedAchievements: string[];
  friends: string[];
  incomingRequests: FriendRequestEntry[];
  favoriteWorlds: string[];
  recentWorlds: string[];
  processedTxIds: string[];
  activeBuffs: ActiveBuff[];
  unclaimedWl: number;
  ownedWorldName?: string;
  hasClaimedStarterLootbox?: boolean;
  maxInventorySlots?: number;
}

export interface CredentialRecord {
  accountId: string;
  email: string; // normalized lowercase
  username: string; // display username
  usernameLower: string;
  passwordHash: string; // salt:hash
  role: UserRole;
  createdAt: number;
}

export interface SessionRecord {
  token: string;
  accountId: string;
  createdAt: number;
}

interface TileDamageState {
  hits: number;
  lastHitAt: number;
  layer: 'fg' | 'bg' | 'plant' | 'fluid';
}

export interface ServerFishingCast extends FishingCastState {
  worldName: string;
  rodItemId: number;
  rodInstanceId: string;
  rodUpgradeLevel: 1 | 2 | 3;
  baitItemId: number;
  waterColumnDepth: number;
  effectiveDepth: 1 | 2 | 3 | 4 | 5 | 6;
  modifiers: FishingModifiers;
  waitDurationSec: number;
  bitePayload: FishingBitePayload;
  hooked: boolean;
  pullingStrength: number;
  fishItemId?: number;
  fishResistance?: number;
  pullProgress: number;
  lineTension: number;
  bobberOffset: number;
  fightPattern?: 'darting' | 'surging' | 'deep_run' | 'erratic';
  fightStartedAt: number;
  lastFightUpdateAt: number;
  biteAt: number;
  expiresAt: number;
  lastReelAt?: number;
  zoneId?: string;
}

export interface LiveWorld {
  state: WorldState;
  players: Map<string, RemotePlayerState>;
  drops: Map<string, WorldDrop>;
  damage: Map<string, TileDamageState>;
  fluidFrontier: Set<string>;
  activeCasts: Map<string, ServerFishingCast>;
  chatHistory: ChatMessage[];
  dirty: boolean;
  lastActiveAt?: number;
}

const DATA_DIR =
  process.env.VITEST || process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === 'test'
    ? path.join(os.tmpdir(), 'blockgrove-vitest-data')
    : path.resolve(process.cwd(), 'data');
const WORLDS_DIR = path.join(DATA_DIR, 'worlds');
const PLAYERS_DIR = path.join(DATA_DIR, 'players');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const CONFIG_FILE = path.join(DATA_DIR, 'game-config.json');
const EXCHANGE_FILE = path.join(DATA_DIR, 'exchange.json');
const ANNOUNCEMENTS_FILE = path.join(DATA_DIR, 'announcements.json');

/** Matches ephemeral unit-test world names so stale test files never pollute the Admin Worlds Browser */
const EPHEMERAL_TEST_WORLD_RE =
  /^(FARM|LOCK|VOWNER|ATMUSER|XPW|CT|MGEN|CAP|REALM1|DRS|DRP|CRAFT|BFGTEST|WLD|TEST|GEMTEST|ATMWORLD|VAULT|PLAT|CROP|WS)_[A-Z0-9]{4,12}$/;

export function isEphemeralTestWorldName(name: string): boolean {
  return EPHEMERAL_TEST_WORLD_RE.test(String(name ?? '').trim().toUpperCase());
}

const SHIRT_PALETTE = ['#3f8fd9', '#d95b43', '#49a863', '#c99334', '#8e63c9', '#38a3a5'];
const MAX_OWNED_WORLD_PLAYERS = 10;

const PRIVILEGED_ADMIN_EMAILS = new Set<string>(['puncisters@gmail.com']);
const PRIVILEGED_ADMIN_USERNAMES = new Set<string>(['gamedev', 'god']);

export function resolvePrivilegedRole(
  currentRole: UserRole | undefined,
  identity: { email?: string; username?: string }
): UserRole {
  if (currentRole === 'admin') return 'admin';
  const normalizedEmail = (identity.email ?? '').trim().toLowerCase();
  const normalizedUsername = (identity.username ?? '').trim().toLowerCase();
  if (normalizedEmail && PRIVILEGED_ADMIN_EMAILS.has(normalizedEmail)) return 'admin';
  if (normalizedUsername && PRIVILEGED_ADMIN_USERNAMES.has(normalizedUsername)) return 'admin';
  return 'player';
}

const DEFAULT_STATS: Record<PlayerStatKey, number> = {
  blocksBroken: 0,
  blocksPlaced: 0,
  treesHarvested: 0,
  seedsSpliced: 0,
  storePurchases: 0,
  vendingTrades: 0,
  locksPlaced: 0,
  friendsAdded: 0,
  oresMined: 0,
  fishCaught: 0,
  itemsSmelted: 0,
  exchangeTrades: 0,
};

export class AuthoritativeWorldStore {
  private worlds = new Map<string, LiveWorld>();
  private players = new Map<string, PlayerAccount>();
  private credentials: CredentialRecord[] = [];
  private sessions = new Map<string, SessionRecord>();
  private gameConfig: GameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
  private exchangeState: ExchangeSnapshot = {
    listings: [],
    priceStats: {},
    totalWlBurned: 0,
    totalGemsCleared: 0,
  };
  private announcements: GameAnnouncement[] = DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a }));
  private lastPunchAt = new Map<string, number>();
  private lastChatAt = new Map<string, number>();
  private lastKnownPositions = new Map<string, { pose: ResumePosition; savedAt: number }>();
  private worldSaveScheduler = new CoalescedSaveScheduler(1500);
  private worldsSummaryCache = new WorldsSummaryCache(30_000);

  constructor() {
    fs.mkdirSync(WORLDS_DIR, { recursive: true });
    fs.mkdirSync(PLAYERS_DIR, { recursive: true });

    const catalogCheck = validateCatalogReferences();
    if (!catalogCheck.valid) {
      console.warn('[CatalogValidator] Reference issues found:', catalogCheck.warnings);
    }

    // Never wipe persisted user data or worlds on startup; hydrate from local disk + DB instead.
    this.loadCredentials();
    this.loadSessions();
    this.loadGameConfig();
    this.loadExchange();
    this.loadAnnouncements();
    this.seedDefaultAccounts();
    this.getOrCreateWorld('START');
    this.getOrCreateWorld('NEXUS');
    this.getOrCreateWorld('DWELLER');
    this.getOrCreateWorld('FISHING');
    this.getOrCreateWorld('STATION');
    this.getOrCreateWorld('TRADE');
    this.getOrCreateWorld('FARM');
  }

  /**
   * Hydrates credentials, sessions, config, exchange, players, and worlds from Cloud SQL
   * so ephemeral container restarts never lose saved user progress or personal worlds.
   */
  async hydrateFromDatabase(): Promise<{ usersHydrated: number; worldsHydrated: number }> {
    if (!isCloudSqlConfigured()) {
      return { usersHydrated: 0, worldsHydrated: 0 };
    }
    const { userProfiles, worldStates, appStates } = await loadAllSnapshotsFromSql();

    // 1. Credentials
    const sqlCreds = appStates.credentials?.items;
    if (Array.isArray(sqlCreds)) {
      let credChanged = false;
      for (const rawCred of sqlCreds as CredentialRecord[]) {
        if (!rawCred?.accountId || !rawCred?.usernameLower) continue;
        const exists = this.credentials.some(
          (c) => c.accountId === rawCred.accountId || c.usernameLower === rawCred.usernameLower
        );
        if (!exists) {
          this.credentials.push(rawCred);
          credChanged = true;
        }
      }
      if (credChanged) {
        fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(this.credentials, null, 2), 'utf8');
      }
    }

    // 2. Sessions
    const sqlSessions = appStates.sessions?.items;
    if (Array.isArray(sqlSessions)) {
      let sessChanged = false;
      for (const s of sqlSessions as SessionRecord[]) {
        if (s?.token && s?.accountId && !this.sessions.has(s.token)) {
          this.sessions.set(s.token, s);
          sessChanged = true;
        }
      }
      if (sessChanged) {
        const arr = Array.from(this.sessions.values()).slice(-500);
        fs.writeFileSync(SESSIONS_FILE, JSON.stringify(arr), 'utf8');
      }
    }

    // 3. Game Config & Exchange
    if (appStates.game_config && !fs.existsSync(CONFIG_FILE)) {
      this.gameConfig = sanitizeGameConfig(appStates.game_config as Partial<GameConfig>);
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.gameConfig, null, 2), 'utf8');
    }
    if (appStates.exchange && !fs.existsSync(EXCHANGE_FILE)) {
      const rawEx = appStates.exchange as Partial<ExchangeSnapshot>;
      this.exchangeState = {
        listings: Array.isArray(rawEx.listings) ? rawEx.listings : [],
        priceStats: rawEx.priceStats && typeof rawEx.priceStats === 'object' ? rawEx.priceStats : {},
        totalWlBurned: Number(rawEx.totalWlBurned ?? 0),
        totalGemsCleared: Number(rawEx.totalGemsCleared ?? 0),
      };
      fs.writeFileSync(EXCHANGE_FILE, JSON.stringify(this.exchangeState, null, 2), 'utf8');
    }
    const sqlAnn = appStates.announcements?.items;
    if (Array.isArray(sqlAnn) && !fs.existsSync(ANNOUNCEMENTS_FILE)) {
      this.announcements = sortAnnouncements(sqlAnn as GameAnnouncement[]);
      fs.writeFileSync(ANNOUNCEMENTS_FILE, JSON.stringify(this.announcements, null, 2), 'utf8');
    }

    // 4. User Profiles
    let usersHydrated = 0;
    for (const row of userProfiles) {
      const parsed = this.hydrateAccountDefaults(row.profileData as unknown as PlayerAccount);
      if (!parsed.id) parsed.id = row.uid;
      const diskPath = path.join(PLAYERS_DIR, `${this.safeFileId(parsed.id)}.json`);
      const existingDisk = fs.existsSync(diskPath) ? this.loadPlayerById(parsed.id) : null;
      const score = (a: PlayerAccount | null) =>
        a ? a.level * 100000 + a.xp + a.gems + a.inventory.length * 100 + (a.hasClaimedStarterLootbox ? 500 : 0) : -1;
      if (!existingDisk || score(parsed) > score(existingDisk)) {
        this.players.set(parsed.id, parsed);
        fs.writeFileSync(diskPath, JSON.stringify(parsed), 'utf8');
        usersHydrated += 1;
      }
    }

    // 5. Worlds
    let worldsHydrated = 0;
    for (const rawWorld of worldStates) {
      if (!rawWorld?.name || rawWorld.worldKind === 'mine_shaft') continue;
      if (rawWorld.name === 'NEXUS' && (rawWorld.nexusLayoutVersion ?? 0) !== NEXUS_LAYOUT_VERSION) {
        continue;
      }
      const hydrated = this.hydrateWorldDefaults(rawWorld);
      const diskPath = path.join(WORLDS_DIR, `${hydrated.name}.json`);
      let existingRev = -1;
      if (fs.existsSync(diskPath)) {
        try {
          const diskParsed = JSON.parse(fs.readFileSync(diskPath, 'utf8')) as WorldState;
          existingRev = diskParsed.revision ?? 0;
        } catch {
          existingRev = -1;
        }
      }
      if (!fs.existsSync(diskPath) || (hydrated.revision ?? 0) > existingRev) {
        fs.writeFileSync(diskPath, JSON.stringify(hydrated), 'utf8');
        const liveExisting = this.worlds.get(hydrated.name);
        if (liveExisting) {
          liveExisting.state = hydrated;
          liveExisting.fluidFrontier = this.seedInitialFluidFrontier(hydrated);
        }
        worldsHydrated += 1;
      }
    }

    this.seedDefaultAccounts();
    return { usersHydrated, worldsHydrated };
  }

  private hashPassword(password: string, salt?: string): string {
    const s = salt ?? crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, s, 64).toString('hex');
    return `${s}:${derived}`;
  }

  private verifyPassword(password: string, stored: string): boolean {
    const [salt, hashHex] = stored.split(':');
    if (!salt || !hashHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  private loadCredentials() {
    if (!fs.existsSync(ACCOUNTS_FILE)) {
      this.credentials = [];
      return;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
      this.credentials = Array.isArray(parsed) ? (parsed as CredentialRecord[]) : [];
    } catch {
      this.credentials = [];
    }
  }

  private saveCredentials() {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(this.credentials, null, 2), 'utf8');
    if (isCloudSqlConfigured()) {
      void syncAppStateToSql('credentials', { items: this.credentials });
    }
  }

  private loadSessions() {
    if (!fs.existsSync(SESSIONS_FILE)) return;
    try {
      const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        for (const s of parsed as SessionRecord[]) {
          if (s?.token && s?.accountId) this.sessions.set(s.token, s);
        }
      }
    } catch {
      // ignore corrupted sessions
    }
  }

  private saveSessions() {
    const arr = Array.from(this.sessions.values()).slice(-500);
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(arr), 'utf8');
    if (isCloudSqlConfigured()) {
      void syncAppStateToSql('sessions', { items: arr });
    }
  }

  private loadGameConfig() {
    if (!fs.existsSync(CONFIG_FILE)) {
      this.gameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
      this.gameConfig.mechanics.viewScale = DEFAULT_VIEW_SCALE;
      return;
    }
    try {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) as Partial<GameConfig>;
      this.gameConfig = sanitizeGameConfig(raw);
    } catch {
      this.gameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
    }
  }

  private saveGameConfig() {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.gameConfig, null, 2), 'utf8');
    if (isCloudSqlConfigured()) {
      void syncAppStateToSql('game_config', this.gameConfig as unknown as Record<string, unknown>);
    }
  }

  private seedDefaultAccounts() {
    const adminEmail = 'puncisters@gmail.com';
    const adminUser = 'GameDev';
    const existing = this.credentials.find(
      (c) => c.email === adminEmail || c.usernameLower === adminUser.toLowerCase()
    );
    if (!existing) {
      const accountId = 'admin_gamedev';
      const cred: CredentialRecord = {
        accountId,
        email: adminEmail,
        username: adminUser,
        usernameLower: adminUser.toLowerCase(),
        passwordHash: this.hashPassword('123456'),
        role: 'admin',
        createdAt: Date.now(),
      };
      this.credentials.push(cred);
      this.saveCredentials();
      const acc = this.createEmptyPlayerAccount(accountId, adminUser, adminEmail, 'admin');
      this.players.set(accountId, acc);
      this.savePlayer(acc);
    } else {
      let changed = false;
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        changed = true;
      }
      if (existing.email !== adminEmail) {
        existing.email = adminEmail;
        changed = true;
      }
      if (changed) this.saveCredentials();
      const acc = this.loadPlayerById(existing.accountId);
      if (acc) {
        acc.role = 'admin';
        acc.email = adminEmail;
        this.savePlayer(acc);
      } else {
        const created = this.createEmptyPlayerAccount(
          existing.accountId,
          existing.username,
          adminEmail,
          'admin'
        );
        this.players.set(existing.accountId, created);
        this.savePlayer(created);
      }
    }

    this.enforcePrivilegedAdminRoles();
  }

  /**
   * Ensures every existing credential and persisted player profile whose username or email
   * is in the privileged Administrator list (e.g. GameDev, GOD) has role = 'admin' synced
   * across local disk, Cloud SQL, and Firestore without altering passwords or player data.
   */
  private enforcePrivilegedAdminRoles() {
    let credsChanged = false;
    for (const cred of this.credentials) {
      const targetRole = resolvePrivilegedRole(cred.role, {
        email: cred.email,
        username: cred.username,
      });
      if (targetRole === 'admin') {
        if (cred.role !== 'admin') {
          cred.role = 'admin';
          credsChanged = true;
        }
        const acc = this.loadPlayerById(cred.accountId);
        if (acc && acc.role !== 'admin') {
          acc.role = 'admin';
          this.savePlayer(acc);
        }
      }
    }
    if (credsChanged) {
      this.saveCredentials();
    }

    // Also upgrade any persisted player JSON whose username is in the privileged admin set
    // (covers accounts hydrated before credentials or created via legacy/OAuth paths).
    try {
      const files = fs.readdirSync(PLAYERS_DIR);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        const filePath = path.join(PLAYERS_DIR, file);
        try {
          const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PlayerAccount;
          if (!raw?.id) continue;
          const targetRole = resolvePrivilegedRole(raw.role, {
            email: raw.email,
            username: raw.name,
          });
          if (targetRole === 'admin' && raw.role !== 'admin') {
            raw.role = 'admin';
            const hydrated = this.hydrateAccountDefaults(raw);
            this.players.set(hydrated.id, hydrated);
            this.savePlayer(hydrated);
          }
        } catch {
          // ignore unreadable player files
        }
      }
    } catch {
      // ignore if directory cannot be enumerated
    }
  }

  private safeFileId(id: string): string {
    return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  }

  private pickShirtColor(id: string): string {
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return SHIRT_PALETTE[sum % SHIRT_PALETTE.length];
  }

  private loadExchange() {
    if (!fs.existsSync(EXCHANGE_FILE)) return;
    try {
      const raw = JSON.parse(fs.readFileSync(EXCHANGE_FILE, 'utf8')) as Partial<ExchangeSnapshot>;
      this.exchangeState = {
        listings: Array.isArray(raw.listings) ? raw.listings : [],
        priceStats: raw.priceStats && typeof raw.priceStats === 'object' ? raw.priceStats : {},
        totalWlBurned: Number(raw.totalWlBurned ?? 0),
        totalGemsCleared: Number(raw.totalGemsCleared ?? 0),
      };
    } catch {
      // ignore corrupted exchange state
    }
  }

  private saveExchange() {
    fs.writeFileSync(EXCHANGE_FILE, JSON.stringify(this.exchangeState, null, 2), 'utf8');
    if (isCloudSqlConfigured()) {
      void syncAppStateToSql('exchange', this.exchangeState as unknown as Record<string, unknown>);
    }
  }

  getExchangeSnapshot(): ExchangeSnapshot {
    return {
      listings: this.exchangeState.listings.map((l) => ({ ...l })),
      priceStats: { ...this.exchangeState.priceStats },
      totalWlBurned: this.exchangeState.totalWlBurned,
      totalGemsCleared: this.exchangeState.totalGemsCleared,
    };
  }

  private loadAnnouncements() {
    if (!fs.existsSync(ANNOUNCEMENTS_FILE)) {
      this.announcements = sortAnnouncements(DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })));
      this.saveAnnouncements();
      return;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(ANNOUNCEMENTS_FILE, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        this.announcements = sortAnnouncements(parsed as GameAnnouncement[]);
      } else {
        this.announcements = sortAnnouncements(DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })));
        this.saveAnnouncements();
      }
    } catch {
      this.announcements = sortAnnouncements(DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })));
    }
  }

  private saveAnnouncements() {
    this.announcements = sortAnnouncements(this.announcements).slice(0, 40);
    const serialized = JSON.stringify(this.announcements, null, 2);
    fs.writeFileSync(ANNOUNCEMENTS_FILE, serialized, 'utf8');
    if (isCloudSqlConfigured()) {
      void syncAppStateToSql('announcements', { items: this.announcements });
    }
    if (adminDb) {
      try {
        const cleanItems = JSON.parse(serialized) as GameAnnouncement[];
        adminDb
          .collection('app_state')
          .doc('announcements')
          .set({ items: cleanItems, updatedAt: Date.now() }, { merge: true })
          .catch(() => {});
      } catch {
        // ignore Firestore serialization errors in non-provisioned environments
      }
    }
  }

  getAnnouncements(): GameAnnouncement[] {
    return sortAnnouncements(this.announcements.map((a) => ({ ...a })));
  }

  manageAnnouncement(
    actor: Pick<PlayerAccount, 'id' | 'name' | 'role'> | null | undefined,
    opts: {
      action: 'create' | 'update' | 'delete' | 'toggle_pin';
      id?: string;
      announcement?: Partial<AnnouncementMutationInput>;
    }
  ): { ok: true; announcements: GameAnnouncement[]; notice: string } | { ok: false; message: string } {
    if (!actor || !canManageAnnouncements(actor.role)) {
      return { ok: false, message: 'Forbidden: Only Admins can add, edit, or delete game announcements.' };
    }

    const nowMs = Date.now();
    if (opts.action === 'create') {
      const check = sanitizeAnnouncementInput(opts.announcement ?? {}, actor.name, nowMs);
      if (!check.ok) return check;
      this.announcements.unshift(check.announcement);
      this.saveAnnouncements();
      return {
        ok: true,
        announcements: this.getAnnouncements(),
        notice: `Published announcement: "${check.announcement.title}"`,
      };
    }

    const targetId = String(opts.id ?? opts.announcement?.id ?? '').trim();
    const idx = this.announcements.findIndex((a) => a.id === targetId);
    if (idx === -1) {
      return { ok: false, message: 'Announcement not found.' };
    }

    if (opts.action === 'delete') {
      const [removed] = this.announcements.splice(idx, 1);
      this.saveAnnouncements();
      return {
        ok: true,
        announcements: this.getAnnouncements(),
        notice: `Deleted announcement: "${removed.title}"`,
      };
    }

    if (opts.action === 'toggle_pin') {
      const existing = this.announcements[idx];
      existing.pinned = !existing.pinned;
      existing.updatedAt = nowMs;
      this.saveAnnouncements();
      return {
        ok: true,
        announcements: this.getAnnouncements(),
        notice: existing.pinned
          ? `Pinned "${existing.title}" to top of News Feed.`
          : `Unpinned "${existing.title}".`,
      };
    }

    if (opts.action === 'update') {
      const existing = this.announcements[idx];
      const check = sanitizeAnnouncementInput(opts.announcement ?? {}, actor.name, nowMs, existing);
      if (!check.ok) return check;
      this.announcements[idx] = check.announcement;
      this.saveAnnouncements();
      return {
        ok: true,
        announcements: this.getAnnouncements(),
        notice: `Updated announcement: "${check.announcement.title}"`,
      };
    }

    return { ok: false, message: 'Unknown announcement action.' };
  }

  private hydrateAccountDefaults(acc: PlayerAccount): PlayerAccount {
    acc.email = acc.email ?? '';
    acc.role = resolvePrivilegedRole(acc.role, { email: acc.email, username: acc.name });
    acc.equipped = acc.equipped ?? {};
    acc.stats = { ...DEFAULT_STATS, ...(acc.stats ?? {}) };
    acc.claimedAchievements = acc.claimedAchievements ?? [];
    acc.friends = acc.friends ?? [];
    acc.incomingRequests = acc.incomingRequests ?? [];
    acc.favoriteWorlds = acc.favoriteWorlds ?? ['NEXUS'];
    acc.recentWorlds = acc.recentWorlds ?? ['NEXUS'];
    acc.processedTxIds = acc.processedTxIds ?? [];
    acc.activeBuffs = (acc.activeBuffs ?? []).filter((b) => b.expiresAt > Date.now());
    acc.unclaimedWl = Math.max(0, Math.floor(Number(acc.unclaimedWl ?? 0)));
    acc.alterbits = Math.max(0, Math.floor(Number(acc.alterbits ?? 0)));
    acc.pixobytes = Math.max(0, Math.floor(Number(acc.pixobytes ?? 0)));
    acc.cropMasteryXp = Math.max(0, Math.floor(Number(acc.cropMasteryXp ?? 0)));
    acc.cropMasteryLevel = Math.max(1, Math.floor(Number(acc.cropMasteryLevel ?? 1)));
    acc.farmablockMasteryXp = Math.max(0, Math.floor(Number(acc.farmablockMasteryXp ?? 0)));
    acc.farmablockMasteryLevel = Math.max(1, Math.floor(Number(acc.farmablockMasteryLevel ?? 1)));
    acc.hasClaimedStarterLootbox = Boolean(acc.hasClaimedStarterLootbox);
    if (!acc.inventory.some((s) => s.itemId === ITEM_IDS.FIST)) {
      acc.inventory.unshift({ itemId: ITEM_IDS.FIST, qty: 1 });
    }
    if (!acc.inventory.some((s) => s.itemId === ITEM_IDS.WRENCH)) {
      acc.inventory.splice(1, 0, { itemId: ITEM_IDS.WRENCH, qty: 1 });
    }
    // Purge deleted items and non-farmable legacy seeds while enforcing 500 stack cap
    acc.inventory = acc.inventory.filter((slot) => {
      const def = getItemDef(slot.itemId);
      if (!def) return false;
      if (def.category === 'seed') {
        return isFarmableSeed(slot.itemId) || isCropSeed(slot.itemId);
      }
      return true;
    });
    const normalizedInventory: InventorySlot[] = [];
    for (const slot of acc.inventory) {
      const def = getItemDef(slot.itemId);
      if (isFishItem(slot.itemId)) {
        const count = Math.max(1, Math.min(MAX_INVENTORY_SLOTS, Math.floor(slot.qty || 1)));
        const speciesDef = this.gameConfig.fishing.system.depths
          .flatMap((d) => d.species)
          .find((s) => s.itemId === slot.itemId);
        const defaultWeight = speciesDef
          ? Math.round((speciesDef.minWeightGrams + speciesDef.maxWeightGrams) / 2)
          : 500;
        for (let i = 0; i < count; i++) {
          const wt = Math.max(1, Math.round(slot.fishWeightGrams ?? defaultWeight));
          normalizedInventory.push({
            itemId: slot.itemId,
            qty: 1,
            fishInstanceId: i === 0 && slot.fishInstanceId ? slot.fishInstanceId : crypto.randomUUID(),
            fishWeightGrams: wt,
            fishSizeTier: slot.fishSizeTier ?? 'medium',
            caughtDepth: slot.caughtDepth ?? speciesDef?.depth ?? def?.fishDepth ?? 1,
            fishGemValue: getIndividualFishGemValue(
              slot.itemId,
              wt,
              slot.fishGemValue,
              this.gameConfig.fishing.system
            ),
          });
        }
        continue;
      }
      if (def?.toolKind === 'rod') {
        slot.rodInstanceId = slot.rodInstanceId || crypto.randomUUID();
        const level = Number(slot.rodUpgradeLevel ?? 1);
        slot.rodUpgradeLevel = (Number.isInteger(level) && level >= 1 && level <= 3 ? level : 1) as 1 | 2 | 3;
        slot.rodHandlingQuality = clampRodHandlingQuality(slot.rodHandlingQuality ?? 1);
      }
      if (def?.maxDurability && (slot.maxDurability === undefined || slot.maxDurability !== def.maxDurability)) {
        slot.maxDurability = def.maxDurability;
        slot.durability = Math.min(slot.durability ?? def.maxDurability, def.maxDurability);
      }
      if (!def?.maxDurability && def?.toolKind !== 'rod' && slot.itemId !== ITEM_IDS.FIST && slot.itemId !== ITEM_IDS.WRENCH) {
        slot.qty = Math.min(MAX_INVENTORY_STACK, Math.max(1, slot.qty));
      }
      normalizedInventory.push(slot);
    }
    acc.inventory = sortInventorySlots(normalizedInventory);
    return acc;
  }

  private createEmptyPlayerAccount(
    id: string,
    name: string,
    email = '',
    role: UserRole = 'player'
  ): PlayerAccount {
    return this.hydrateAccountDefaults({
      id,
      name,
      email,
      role,
      gems: 0,
      alterbits: 0,
      pixobytes: 0,
      xp: 0,
      level: 1,
      cropMasteryXp: 0,
      cropMasteryLevel: 1,
      farmablockMasteryXp: 0,
      farmablockMasteryLevel: 1,
      shirtColor: this.pickShirtColor(id),
      inventory: [
        { itemId: ITEM_IDS.FIST, qty: 1 },
        { itemId: ITEM_IDS.WRENCH, qty: 1 },
      ],
      equipped: {},
      stats: { ...DEFAULT_STATS },
      claimedAchievements: [],
      friends: [],
      incomingRequests: [],
      favoriteWorlds: ['NEXUS'],
      recentWorlds: ['NEXUS'],
      processedTxIds: [],
      activeBuffs: [],
      unclaimedWl: 0,
    });
  }

  private loadPlayerById(id: string): PlayerAccount | null {
    const cached = this.players.get(id);
    if (cached) return this.hydrateAccountDefaults(cached);
    const filePath = path.join(PLAYERS_DIR, `${this.safeFileId(id)}.json`);
    if (!fs.existsSync(filePath)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PlayerAccount;
      this.hydrateAccountDefaults(parsed);
      this.players.set(id, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  registerAccount(input: {
    email: string;
    username: string;
    password: string;
  }): { ok: true; token: string; account: PlayerAccount } | { ok: false; message: string } {
    const email = (input.email ?? '').trim().toLowerCase();
    const username = (input.username ?? '').trim();
    const password = input.password ?? '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    if (!/^[a-zA-Z0-9_-]{2,16}$/.test(username)) {
      return { ok: false, message: 'Username must be 2–16 letters, numbers, _ or -.' };
    }
    if (password.length < 6 || password.length > 64) {
      return { ok: false, message: 'Password must be at least 6 characters.' };
    }

    const usernameLower = username.toLowerCase();
    if (this.credentials.some((c) => c.email === email)) {
      return { ok: false, message: 'An account with this email already exists.' };
    }
    if (this.credentials.some((c) => c.usernameLower === usernameLower)) {
      return { ok: false, message: 'That username is already taken.' };
    }

    const accountId = `acc_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const role: UserRole = resolvePrivilegedRole('player', { email, username });
    const cred: CredentialRecord = {
      accountId,
      email,
      username,
      usernameLower,
      passwordHash: this.hashPassword(password),
      role,
      createdAt: Date.now(),
    };
    this.credentials.push(cred);
    this.saveCredentials();

    const account = this.createEmptyPlayerAccount(accountId, username, email, role);
    this.players.set(accountId, account);
    this.savePlayer(account);

    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, { token, accountId, createdAt: Date.now() });
    this.saveSessions();

    return { ok: true, token, account };
  }

  loginAccount(input: {
    identifier: string;
    password: string;
  }): { ok: true; token: string; account: PlayerAccount } | { ok: false; message: string } {
    const idLower = (input.identifier ?? '').trim().toLowerCase();
    const password = input.password ?? '';
    if (!idLower || !password) {
      return { ok: false, message: 'Enter your email or username and password.' };
    }

    const cred = this.credentials.find(
      (c) => c.email === idLower || c.usernameLower === idLower
    );
    if (!cred || !this.verifyPassword(password, cred.passwordHash)) {
      return { ok: false, message: 'Invalid email/username or password.' };
    }

    const effectiveRole = resolvePrivilegedRole(cred.role, {
      email: cred.email,
      username: cred.username,
    });
    if (cred.role !== effectiveRole) {
      cred.role = effectiveRole;
      this.saveCredentials();
    }

    let account = this.loadPlayerById(cred.accountId);
    if (!account) {
      account = this.createEmptyPlayerAccount(cred.accountId, cred.username, cred.email, effectiveRole);
      this.players.set(cred.accountId, account);
      this.savePlayer(account);
    } else {
      const roleChanged = account.role !== effectiveRole;
      account.role = effectiveRole;
      account.email = cred.email;
      account.name = cred.username;
      if (roleChanged) {
        this.savePlayer(account);
      }
    }

    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, { token, accountId: account.id, createdAt: Date.now() });
    this.saveSessions();

    return { ok: true, token, account };
  }

  loginOrCreateFirebaseAccount(input: {
    uid: string;
    email: string;
    displayName?: string;
    emailVerified?: boolean;
  }): { ok: true; token: string; account: PlayerAccount } | { ok: false; message: string } {
    const uid = (input.uid ?? '').trim();
    if (!uid) {
      return { ok: false, message: 'Missing Firebase user ID.' };
    }

    const email = (input.email ?? '').trim().toLowerCase();
    const fbAccountId = `fb_${this.safeFileId(uid)}`;

    let cred = this.credentials.find(
      (c) => (email && c.email === email) || c.accountId === fbAccountId
    );

    if (!cred) {
      const rawBase = (input.displayName || email.split('@')[0] || 'Player')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 12);
      const baseName = rawBase.length >= 2 ? rawBase : `Player_${uid.slice(0, 4)}`;
      let candidate = baseName;
      let suffix = 1;
      while (this.credentials.some((c) => c.usernameLower === candidate.toLowerCase())) {
        const suffixStr = String(suffix++);
        candidate = `${baseName.slice(0, Math.max(2, 16 - suffixStr.length))}${suffixStr}`;
      }

      const role: UserRole = resolvePrivilegedRole('player', { email, username: candidate });
      cred = {
        accountId: fbAccountId,
        email,
        username: candidate,
        usernameLower: candidate.toLowerCase(),
        passwordHash: this.hashPassword(crypto.randomBytes(24).toString('hex')),
        role,
        createdAt: Date.now(),
      };
      this.credentials.push(cred);
      this.saveCredentials();
    } else {
      let credChanged = false;
      if (email && cred.email !== email) {
        cred.email = email;
        credChanged = true;
      }
      const nextRole = resolvePrivilegedRole(cred.role, {
        email: cred.email,
        username: cred.username,
      });
      if (cred.role !== nextRole) {
        cred.role = nextRole;
        credChanged = true;
      }
      if (credChanged) {
        this.saveCredentials();
      }
    }

    let account = this.loadPlayerById(cred.accountId);
    if (!account) {
      account = this.createEmptyPlayerAccount(cred.accountId, cred.username, cred.email, cred.role);
      this.players.set(cred.accountId, account);
      this.savePlayer(account);
    } else {
      account.role = cred.role;
      account.email = cred.email;
      account.name = cred.username;
      this.savePlayer(account);
    }

    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, { token, accountId: account.id, createdAt: Date.now() });
    this.saveSessions();

    return { ok: true, token, account };
  }

  getAccountByToken(token: string | undefined): PlayerAccount | null {
    if (!token) return null;
    const sess = this.sessions.get(token);
    if (!sess) return null;
    const cred = this.credentials.find((c) => c.accountId === sess.accountId);
    const acc = this.loadPlayerById(sess.accountId);
    if (!acc) return null;
    const resolvedRole = resolvePrivilegedRole(cred?.role ?? acc.role, {
      email: cred?.email ?? acc.email,
      username: cred?.username ?? acc.name,
    });
    if (cred) {
      if (cred.role !== resolvedRole) {
        cred.role = resolvedRole;
        this.saveCredentials();
      }
      acc.email = cred.email;
    }
    if (acc.role !== resolvedRole) {
      acc.role = resolvedRole;
      this.savePlayer(acc);
    }
    return acc;
  }

  logoutToken(token: string | undefined) {
    if (!token) return;
    if (this.sessions.delete(token)) {
      this.saveSessions();
    }
  }

  pruneAndGetBuffs(account: PlayerAccount): ActiveBuff[] {
    const now = Date.now();
    account.activeBuffs = (account.activeBuffs ?? []).filter((b) => b.expiresAt > now);
    return account.activeBuffs;
  }

  getBuffBonusPct(account: PlayerAccount, buffType: BuffType): number {
    const active = this.pruneAndGetBuffs(account);
    let total = 0;
    for (const b of active) {
      if (b.buffType === buffType) total += b.bonusPct;
    }
    return total;
  }

  toAuthUserProfile(account: PlayerAccount): AuthUserProfile {
    return {
      playerId: account.id,
      playerName: account.name,
      email: account.email,
      role: account.role,
      gems: account.gems,
      alterbits: account.alterbits ?? 0,
      pixobytes: account.pixobytes ?? 0,
      xp: account.xp,
      level: account.level,
      cropMasteryXp: account.cropMasteryXp ?? 0,
      cropMasteryLevel: account.cropMasteryLevel ?? 1,
      farmablockMasteryXp: account.farmablockMasteryXp ?? 0,
      farmablockMasteryLevel: account.farmablockMasteryLevel ?? 1,
      inventory: account.inventory,
      equipped: account.equipped,
      stats: account.stats,
      claimedAchievements: account.claimedAchievements,
      friends: this.getFriendEntries(account),
      incomingRequests: account.incomingRequests,
      favoriteWorlds: account.favoriteWorlds,
      recentWorlds: account.recentWorlds,
      activeBuffs: this.pruneAndGetBuffs(account),
      unclaimedWl: account.unclaimedWl ?? 0,
      hasClaimedStarterLootbox: Boolean(account.hasClaimedStarterLootbox),
      maxInventorySlots: this.getMaxBackpackSlots(account),
    };
  }

  getPublicPlayerProfile(targetPlayerId: string): PublicPlayerProfile | null {
    const target = this.loadPlayerById(targetPlayerId) ?? this.findPlayerByNameOrId(targetPlayerId);
    if (!target) return null;
    const ownedWorldName = target.ownedWorldName ?? this.getUserPersonalWorld(target.id);
    return {
      playerId: target.id,
      playerName: target.name,
      role: target.role,
      level: target.level,
      cropMasteryLevel: target.cropMasteryLevel ?? 1,
      cropMasteryXp: target.cropMasteryXp ?? 0,
      farmablockMasteryLevel: target.farmablockMasteryLevel ?? 1,
      farmablockMasteryXp: target.farmablockMasteryXp ?? 0,
      ownedWorldName: ownedWorldName ?? null,
      claimedAchievementsCount: target.claimedAchievements.length,
      totalAchievementsCount: ACHIEVEMENTS.length,
      equipped: target.equipped,
    };
  }

  getAdminPlayerProfile(targetNameOrId: string): AdminPlayerProfile | null {
    const target = this.loadPlayerById(targetNameOrId) ?? this.findPlayerByNameOrId(targetNameOrId);
    if (!target) return null;

    const cred = this.credentials.find(
      (c) => c.accountId === target.id || c.usernameLower === target.name.toLowerCase()
    );

    let isOnline = false;
    let currentWorldName: string | null = null;
    for (const [wName, live] of this.worlds.entries()) {
      if (live.players.has(target.id)) {
        isOnline = true;
        currentWorldName = wName;
        break;
      }
    }

    const ownedWorldName = target.ownedWorldName ?? this.getUserPersonalWorld(target.id);

    return {
      id: target.id,
      name: target.name,
      email: target.email || cred?.email || 'N/A',
      role: target.role,
      level: target.level,
      xp: target.xp,
      gems: target.gems,
      alterbits: target.alterbits,
      cropMasteryLevel: target.cropMasteryLevel ?? 1,
      cropMasteryXp: target.cropMasteryXp ?? 0,
      farmablockMasteryLevel: target.farmablockMasteryLevel ?? 1,
      farmablockMasteryXp: target.farmablockMasteryXp ?? 0,
      unclaimedWl: target.unclaimedWl ?? 0,
      ownedWorldName: ownedWorldName ?? null,
      inventoryCount: target.inventory.filter((s) => s && s.qty > 0).length,
      inventorySlots: this.getMaxBackpackSlots(target),
      equipped: target.equipped,
      stats: target.stats as Record<string, number>,
      claimedAchievementsCount: target.claimedAchievements.length,
      totalAchievementsCount: ACHIEVEMENTS.length,
      favoriteWorlds: target.favoriteWorlds,
      recentWorlds: target.recentWorlds,
      createdAt: cred?.createdAt ?? null,
      isOnline,
      currentWorldName,
      lastSeenAt: isOnline ? Date.now() : (cred?.createdAt ?? Date.now()),
    };
  }

  getGameConfig(): GameConfig {
    return cloneGameConfig(this.gameConfig);
  }

  updateGameConfig(
    account: PlayerAccount,
    rawConfig: Partial<GameConfig>
  ): { ok: true; gameConfig: GameConfig } | { ok: false; message: string } {
    if (account.role !== 'admin') {
      return { ok: false, message: 'Administrator role required to update game configuration.' };
    }
    this.gameConfig = sanitizeGameConfig(rawConfig);
    this.saveGameConfig();
    return { ok: true, gameConfig: cloneGameConfig(this.gameConfig) };
  }

  private clearTileMetadata(live: LiveWorld, tx: number, ty: number) {
    const key = `${tx},${ty}`;
    if (live.state.plants?.[key]) delete live.state.plants[key];
    if (live.state.shareLocks?.[key]) delete live.state.shareLocks[key];
    if (live.state.areaLocks?.[key]) delete live.state.areaLocks[key];
    if (live.state.vendingMachines?.[key]) delete live.state.vendingMachines[key];
    if (live.state.furnaces?.[key]) delete live.state.furnaces[key];
    if (live.state.bfgCollectors?.[key]) delete live.state.bfgCollectors[key];
    if (live.state.matteragenEngines?.[key]) delete live.state.matteragenEngines[key];
    if (live.state.atmMachines?.[key]) delete live.state.atmMachines[key];
    if (live.state.vaultboxes?.[key]) delete live.state.vaultboxes[key];
    if (live.state.displayBlocks?.[key]) delete live.state.displayBlocks[key];
    if (live.state.guestbooks?.[key]) delete live.state.guestbooks[key];
    if (live.state.fishArchives?.[key]) delete live.state.fishArchives[key];
    if (live.state.seedPots?.[key]) delete live.state.seedPots[key];
    if (live.state.signs?.[key]) delete live.state.signs[key];
    if (live.state.doorLinks?.[key]) delete live.state.doorLinks[key];
  }

  private applyAdminTileSet(
    live: LiveWorld,
    tx: number,
    ty: number,
    itemId: number,
    layer: 'fg' | 'bg' | 'both' = 'fg',
    actorId = 'system',
    actorName = 'System'
  ): boolean {
    if (!inBoundsWorld(live.state, tx, ty)) return false;
    const h = live.state.height || 60;
    if (ty >= h - 1) return false; // preserve absolute bottom bedrock edge
    const idx = tileIndexIn(live.state, tx, ty);
    const key = `${tx},${ty}`;
    ensureFluidArrays(live.state);
    live.damage.delete(key);

    if (itemId === ITEM_IDS.AIR || itemId === ITEM_IDS.BG_SKY) {
      if (layer === 'fg' || layer === 'both') {
        live.state.fg[idx] = ITEM_IDS.AIR;
        live.state.fluidType![idx] = 0;
        live.state.fluidLevel![idx] = 0;
        this.clearTileMetadata(live, tx, ty);
      }
      if (layer === 'bg' || layer === 'both' || itemId === ITEM_IDS.BG_SKY) {
        live.state.bg[idx] = ITEM_IDS.BG_SKY;
        if (live.state.doorLinks?.[key]) delete live.state.doorLinks[key];
      }
      this.enqueueFluidNeighbors(live, tx, ty);
      return true;
    }

    const def = getItemDef(itemId);
    if (!def) return false;

    if (def.category === 'background' || layer === 'bg') {
      if (def.category === 'background') {
        live.state.bg[idx] = itemId;
        return true;
      }
      if (layer === 'bg') return false;
    }

    if (def.category === 'seed') {
      live.state.fg[idx] = ITEM_IDS.AIR;
      live.state.fluidType![idx] = 0;
      live.state.fluidLevel![idx] = 0;
      this.clearTileMetadata(live, tx, ty);
      const now = Date.now();
      const mult = Math.max(0.1, this.gameConfig.mechanics.growthMultiplier || 1);
      const growDuration = Math.round((def.growthTimeMs ?? PLANT_DEFAULT_GROWTH_MS) / mult);
      live.state.plants[key] = {
        x: tx,
        y: ty,
        seedId: itemId,
        plantedAt: now,
        maturityAt: now + growDuration,
        ownerId: actorId,
      };
      return true;
    }

    if (def.category === 'fluid') {
      this.clearTileMetadata(live, tx, ty);
      live.state.fg[idx] = itemId;
      live.state.fluidType![idx] = itemId === ITEM_IDS.ACID_SOURCE ? 2 : 1;
      live.state.fluidLevel![idx] = 4;
      this.enqueueFluidNeighbors(live, tx, ty);
      return true;
    }

    // Foreground / interactive / special prop
    this.clearTileMetadata(live, tx, ty);
    live.state.fluidType![idx] = 0;
    live.state.fluidLevel![idx] = 0;
    live.state.fg[idx] = itemId;
    if (getItemDef(itemId)?.key.includes('sign')) {
      live.state.signs = live.state.signs ?? {};
      live.state.signs[key] = `Sign by ${actorName}`;
    }
    this.enqueueFluidNeighbors(live, tx, ty);
    return true;
  }

  handleAdminAction(
    account: PlayerAccount,
    live: LiveWorld | null,
    opts: {
      action:
        | 'grant_item'
        | 'set_rod_quality'
        | 'grant_gems'
        | 'clear_inventory'
        | 'delete_inventory_slot'
        | 'grow_all_trees'
        | 'reset_config'
        | 'rebuild_nexus'
        | 'sys_paint_tile'
        | 'sys_clear_tile'
        | 'sys_fill_rect'
        | 'sys_set_spawn'
        | 'sys_reset_world';
      itemId?: number;
      qty?: number;
      gems?: number;
      slotIndex?: number;
      rodInstanceId?: string;
      rodHandlingQuality?: RodHandlingQualityLevel;
      fishInstanceId?: string;
      tx?: number;
      ty?: number;
      tx2?: number;
      ty2?: number;
      layer?: 'fg' | 'bg' | 'both';
      inventoryLayer?: 'backpack' | 'wardrobe' | 'all';
    }
  ):
    | {
        ok: true;
        notice: string;
        grownTiles?: { tx: number; ty: number }[];
        updatedTiles?: { tx: number; ty: number }[];
        fullWorldSync?: boolean;
        configReset?: boolean;
      }
    | { ok: false; message: string } {
    if (account.role !== 'admin') {
      return { ok: false, message: 'Administrator role required.' };
    }
    if (opts.action === 'reset_config') {
      this.gameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
      this.saveGameConfig();
      return { ok: true, notice: 'Reset mechanics and drop rates to defaults.', configReset: true };
    }
    if (opts.action === 'grant_gems') {
      const amt = Math.max(1, Math.min(100000, Math.floor(Number(opts.gems ?? 100))));
      account.gems += amt;
      this.savePlayer(account);
      return { ok: true, notice: `Granted +${amt} Gems.` };
    }
    if (opts.action === 'clear_inventory') {
      const targetLayer = opts.inventoryLayer ?? 'all';
      if (targetLayer === 'backpack') {
        const removedCount = account.inventory.filter(
          (s) => s.itemId !== ITEM_IDS.FIST && s.itemId !== ITEM_IDS.WRENCH && !isWardrobeItem(s.itemId)
        ).length;
        account.inventory = sortInventorySlots(
          account.inventory.filter(
            (s) => s.itemId === ITEM_IDS.FIST || s.itemId === ITEM_IDS.WRENCH || isWardrobeItem(s.itemId)
          )
        );
        this.savePlayer(account);
        return {
          ok: true,
          notice: `Cleared ${removedCount} Backpack slot${removedCount === 1 ? '' : 's'} (Wardrobe & core tools preserved).`,
        };
      }
      if (targetLayer === 'wardrobe') {
        const removedCount = account.inventory.filter((s) => isWardrobeItem(s.itemId)).length;
        account.inventory = sortInventorySlots(
          account.inventory.filter((s) => !isWardrobeItem(s.itemId))
        );
        account.equipped = {};
        this.savePlayer(account);
        return {
          ok: true,
          notice: `Cleared ${removedCount} Wardrobe slot${removedCount === 1 ? '' : 's'} (Backpack & core tools preserved).`,
        };
      }
      const removedCount = account.inventory.filter(
        (s) => s.itemId !== ITEM_IDS.FIST && s.itemId !== ITEM_IDS.WRENCH
      ).length;
      account.inventory = [
        { itemId: ITEM_IDS.FIST, qty: 1 },
        { itemId: ITEM_IDS.WRENCH, qty: 1 },
      ];
      account.equipped = {};
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Cleared ${removedCount} inventory slot${removedCount === 1 ? '' : 's'} (retained Fist & Tinker Wrench).`,
      };
    }
    if (opts.action === 'delete_inventory_slot') {
      let targetIdx = -1;
      if (
        typeof opts.slotIndex === 'number' &&
        Number.isInteger(opts.slotIndex) &&
        opts.slotIndex >= 0 &&
        opts.slotIndex < account.inventory.length
      ) {
        targetIdx = opts.slotIndex;
      } else if (opts.fishInstanceId) {
        targetIdx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
      } else if (opts.rodInstanceId) {
        targetIdx = account.inventory.findIndex((s) => s.rodInstanceId === opts.rodInstanceId);
      } else if (typeof opts.itemId === 'number') {
        targetIdx = account.inventory.findIndex((s) => s.itemId === opts.itemId);
      }
      if (targetIdx < 0 || targetIdx >= account.inventory.length) {
        return { ok: false, message: 'Inventory slot not found.' };
      }
      const targetSlot = account.inventory[targetIdx];
      if (targetSlot.itemId === ITEM_IDS.FIST || targetSlot.itemId === ITEM_IDS.WRENCH) {
        return { ok: false, message: 'Core Fist and Tinker Wrench tools cannot be deleted.' };
      }
      const [removed] = account.inventory.splice(targetIdx, 1);
      const removedDef = getItemDef(removed.itemId);
      if (
        removedDef?.wearableSlot &&
        account.equipped[removedDef.wearableSlot] === removed.itemId &&
        !account.inventory.some((s) => s.itemId === removed.itemId && s.qty > 0)
      ) {
        delete account.equipped[removedDef.wearableSlot];
      }
      account.inventory = sortInventorySlots(account.inventory);
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Deleted ${removed.qty}× ${removedDef?.name ?? `#${removed.itemId}`} slot.`,
      };
    }
    if (opts.action === 'grant_item') {
      const itemId = Number(opts.itemId ?? 0);
      const qty = Math.max(1, Math.min(200, Math.floor(Number(opts.qty ?? 10))));
      const def = getItemDef(itemId);
      if (!def || itemId === ITEM_IDS.AIR) {
        return { ok: false, message: 'Invalid item selected.' };
      }
      const addRes = this.addInventoryPartial(account, itemId, qty, {
        rodHandlingQuality: opts.rodHandlingQuality,
      });
      if (addRes.added <= 0) {
        return { ok: false, message: 'No free inventory slots available.' };
      }
      this.savePlayer(account);
      if (def.toolKind === 'rod') {
        const rodCfg = getRodProfile(itemId, this.gameConfig.fishing.system);
        const grantedQuality = clampRodHandlingQuality(
          opts.rodHandlingQuality ??
            (rodCfg ? handlingTierToQualityLevel(rodCfg.handlingTier) : 1)
        );
        const tierLabel = ROD_HANDLING_TIER_LABELS[handlingQualityLevelToTier(grantedQuality)];
        return {
          ok: true,
          notice: `Acquired ${addRes.added}× ${def.name} (${tierLabel}).`,
        };
      }
      return { ok: true, notice: `Granted ${addRes.added}× ${def.name}.` };
    }
    if (opts.action === 'set_rod_quality') {
      const nextQuality = clampRodHandlingQuality(opts.rodHandlingQuality ?? 1);
      const rodInstanceId =
        typeof opts.rodInstanceId === 'string' ? opts.rodInstanceId.trim() : '';
      const targetItemId = Number(opts.itemId ?? 0);
      let updatedCount = 0;
      let lastRodName = 'Fishing Rod';
      for (const slot of account.inventory) {
        const def = getItemDef(slot.itemId);
        if (def?.toolKind !== 'rod') continue;
        const matchInstance = rodInstanceId.length > 0 && slot.rodInstanceId === rodInstanceId;
        const matchItem =
          rodInstanceId.length === 0 && targetItemId > 0 && slot.itemId === targetItemId;
        if (matchInstance || matchItem) {
          slot.rodHandlingQuality = nextQuality;
          updatedCount += 1;
          lastRodName = def.name;
        }
      }
      if (updatedCount === 0) {
        return { ok: false, message: 'Target fishing rod not found in inventory.' };
      }
      this.savePlayer(account);
      const tierLabel = ROD_HANDLING_TIER_LABELS[handlingQualityLevelToTier(nextQuality)];
      return {
        ok: true,
        notice: `Modified ${lastRodName} quality to ${tierLabel}.`,
      };
    }
    if (opts.action === 'grow_all_trees') {
      if (!live) return { ok: false, message: 'Join a world to grow planted trees.' };
      const now = Date.now();
      const grownTiles: { tx: number; ty: number }[] = [];
      for (const plant of Object.values(live.state.plants)) {
        plant.maturityAt = now - 1000;
        grownTiles.push({ tx: plant.x, ty: plant.y });
      }
      live.state.revision += 1;
      this.saveWorld(live);
      return { ok: true, notice: `Matured ${grownTiles.length} planted trees.`, grownTiles };
    }
    if (opts.action === 'sys_paint_tile') {
      if (!live) return { ok: false, message: 'Join a world to modify tiles.' };
      const tx = Math.floor(Number(opts.tx ?? -1));
      const ty = Math.floor(Number(opts.ty ?? -1));
      const itemId = Number(opts.itemId ?? 0);
      const layer = opts.layer ?? 'fg';
      if (!inBoundsWorld(live.state, tx, ty)) {
        return { ok: false, message: 'Coordinates out of world bounds.' };
      }
      const changed = this.applyAdminTileSet(live, tx, ty, itemId, layer, account.id, account.name);
      if (!changed) {
        return { ok: false, message: 'Cannot modify that tile with selected item.' };
      }
      live.state.revision += 1;
      this.saveWorld(live);
      const name = getItemDef(itemId)?.name ?? 'Tile';
      return {
        ok: true,
        notice: `Placed ${name} at (${tx}, ${ty}) in ${live.state.name}.`,
        updatedTiles: [{ tx, ty }],
      };
    }
    if (opts.action === 'sys_clear_tile') {
      if (!live) return { ok: false, message: 'Join a world to modify tiles.' };
      const tx = Math.floor(Number(opts.tx ?? -1));
      const ty = Math.floor(Number(opts.ty ?? -1));
      const layer = opts.layer ?? 'fg';
      if (!inBoundsWorld(live.state, tx, ty)) {
        return { ok: false, message: 'Coordinates out of world bounds.' };
      }
      const changed = this.applyAdminTileSet(live, tx, ty, ITEM_IDS.AIR, layer, account.id, account.name);
      if (!changed) {
        return { ok: false, message: 'Cannot clear that tile.' };
      }
      live.state.revision += 1;
      this.saveWorld(live);
      return {
        ok: true,
        notice: `Cleared ${layer.toUpperCase()} at (${tx}, ${ty}) in ${live.state.name}.`,
        updatedTiles: [{ tx, ty }],
      };
    }
    if (opts.action === 'sys_fill_rect') {
      if (!live) return { ok: false, message: 'Join a world to fill tiles.' };
      const x1 = Math.max(0, Math.min((live.state.width || 100) - 1, Math.floor(Number(opts.tx ?? 0))));
      const y1 = Math.max(0, Math.min((live.state.height || 60) - 2, Math.floor(Number(opts.ty ?? 0))));
      const x2 = Math.max(0, Math.min((live.state.width || 100) - 1, Math.floor(Number(opts.tx2 ?? x1))));
      const y2 = Math.max(0, Math.min((live.state.height || 60) - 2, Math.floor(Number(opts.ty2 ?? y1))));
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      const area = (maxX - minX + 1) * (maxY - minY + 1);
      if (area > 400) {
        return { ok: false, message: `Selection too large (${area} tiles). Max 400 tiles per fill.` };
      }
      const itemId = Number(opts.itemId ?? ITEM_IDS.AIR);
      const layer = opts.layer ?? 'fg';
      const updatedTiles: { tx: number; ty: number }[] = [];
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          if (this.applyAdminTileSet(live, tx, ty, itemId, layer, account.id, account.name)) {
            updatedTiles.push({ tx, ty });
          }
        }
      }
      live.state.revision += 1;
      this.saveWorld(live);
      const itemLabel = itemId === ITEM_IDS.AIR ? 'Air (Clear)' : (getItemDef(itemId)?.name ?? `#${itemId}`);
      return {
        ok: true,
        notice: `Filled ${updatedTiles.length} tiles (${minX},${minY}→${maxX},${maxY}) with ${itemLabel}.`,
        updatedTiles: updatedTiles.length <= 36 ? updatedTiles : undefined,
        fullWorldSync: updatedTiles.length > 36,
      };
    }
    if (opts.action === 'sys_set_spawn') {
      if (!live) return { ok: false, message: 'Join a world to set spawn.' };
      const tx = Math.max(1, Math.min((live.state.width || 100) - 2, Math.floor(Number(opts.tx ?? live.state.spawnX))));
      const ty = Math.max(1, Math.min((live.state.height || 60) - 7, Math.floor(Number(opts.ty ?? live.state.spawnY))));
      live.state.spawnX = tx;
      live.state.spawnY = ty;
      const idx = tileIndexIn(live.state, tx, ty);
      this.clearTileMetadata(live, tx, ty);
      live.state.fg[idx] = ITEM_IDS.ENTRANCE_PORTAL;
      live.state.revision += 1;
      this.saveWorld(live);
      return {
        ok: true,
        notice: `Updated ${live.state.name} spawn point to (${tx}, ${ty}).`,
        fullWorldSync: true,
      };
    }
    if (opts.action === 'rebuild_nexus') {
      const nexusLive = this.getOrCreateWorld('NEXUS');
      const regenerated = this.hydrateWorldDefaults(generateWorld('NEXUS'));
      regenerated.revision = (nexusLive.state.revision ?? 1) + 1;
      nexusLive.state = regenerated;
      nexusLive.damage.clear();
      nexusLive.drops.clear();
      nexusLive.fluidFrontier = this.seedInitialFluidFrontier(regenerated);
      for (const k of Array.from(this.lastKnownPositions.keys())) {
        if (k.startsWith('NEXUS:')) this.lastKnownPositions.delete(k);
      }
      const defaultX = regenerated.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
      const defaultY = (regenerated.spawnY + 1) * TILE_SIZE - PLAYER_HEIGHT;
      for (const rp of nexusLive.players.values()) {
        rp.x = defaultX;
        rp.y = defaultY;
        rp.vx = 0;
        rp.vy = 0;
      }
      this.saveWorld(nexusLive);
      return {
        ok: true,
        notice: `Rebuilt NEXUS Sci-Fi Floating Platform Hub (v${NEXUS_LAYOUT_VERSION}).`,
        fullWorldSync: true,
      };
    }
    if (opts.action === 'sys_reset_world') {
      if (!live) return { ok: false, message: 'Join a world first.' };
      if (!isSystemWorld(live.state.name) && live.state.worldLock) {
        return { ok: false, message: 'Cannot reset player-owned realms. Only System & public worlds can be reset.' };
      }
      const regenerated = this.hydrateWorldDefaults(generateWorld(live.state.name));
      regenerated.revision = (live.state.revision ?? 1) + 1;
      live.state = regenerated;
      live.damage.clear();
      live.drops.clear();
      live.fluidFrontier = this.seedInitialFluidFrontier(regenerated);
      for (const k of Array.from(this.lastKnownPositions.keys())) {
        if (k.startsWith(`${live.state.name}:`)) this.lastKnownPositions.delete(k);
      }
      const defaultX = regenerated.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
      const defaultY = (regenerated.spawnY + 1) * TILE_SIZE - PLAYER_HEIGHT;
      for (const rp of live.players.values()) {
        rp.x = defaultX;
        rp.y = defaultY;
        rp.vx = 0;
        rp.vy = 0;
      }
      this.saveWorld(live);
      return {
        ok: true,
        notice: `Regenerated default layout for ${live.state.name}.`,
        fullWorldSync: true,
      };
    }
    return { ok: false, message: 'Unknown admin action.' };
  }

  getOrCreatePlayer(rawId: string, rawName: string): PlayerAccount {
    const id = this.safeFileId(rawId || crypto.randomUUID());
    const cleanName = (rawName || 'Explorer').trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16) || 'Explorer';

    const existing = this.players.get(id);
    if (existing) {
      existing.name = cleanName;
      return this.hydrateAccountDefaults(existing);
    }

    const loaded = this.loadPlayerById(id);
    if (loaded) {
      loaded.name = cleanName;
      return loaded;
    }

    const created = this.createEmptyPlayerAccount(id, cleanName, '', 'player');
    this.players.set(id, created);
    this.savePlayer(created);
    return created;
  }

  findPlayerByNameOrId(query: string): PlayerAccount | null {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    for (const acc of this.players.values()) {
      if (acc.id.toLowerCase() === q || acc.name.toLowerCase() === q) {
        return acc;
      }
    }
    const files = fs.readdirSync(PLAYERS_DIR).filter((f) => f.endsWith('.json'));
    for (const f of files) {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(PLAYERS_DIR, f), 'utf8')) as PlayerAccount;
        if (parsed.id.toLowerCase() === q || parsed.name.toLowerCase() === q) {
          this.hydrateAccountDefaults(parsed);
          this.players.set(parsed.id, parsed);
          return parsed;
        }
      } catch {
        // ignore
      }
    }
    return null;
  }

  getFriendEntries(account: PlayerAccount): FriendEntry[] {
    return account.friends.map((fid) => {
      const friendAcc = this.findPlayerByNameOrId(fid);
      let online = false;
      let worldName: string | null = null;
      for (const live of this.worlds.values()) {
        if (live.players.has(fid)) {
          online = true;
          worldName = live.state.name;
          break;
        }
      }
      return {
        id: fid,
        name: friendAcc?.name ?? fid,
        online,
        worldName,
      };
    });
  }

  savePlayer(account: PlayerAccount) {
    if (account.processedTxIds.length > 200) {
      account.processedTxIds = account.processedTxIds.slice(-200);
    }
    const filePath = path.join(PLAYERS_DIR, `${this.safeFileId(account.id)}.json`);
    fs.writeFileSync(filePath, JSON.stringify(account), 'utf8');
    if (isCloudSqlConfigured()) {
      void syncPlayerSnapshotToSql({
        uid: account.id,
        email: account.email,
        username: account.name,
        role: account.role,
        gems: account.gems,
        xp: account.xp,
        level: account.level,
        profileData: account as unknown as Record<string, unknown>,
      });
    }
    try {
      adminDb.collection('users').doc(account.id).set(account, { merge: true }).catch(() => {});
    } catch {}
  }

  private hydrateWorldDefaults(state: WorldState): WorldState {
    state.width = state.width || 100;
    state.height = state.height || 60;
    state.worldKind = state.worldKind ?? 'standard';
    state.areaLocks = state.areaLocks ?? {};
    state.shareLocks = state.shareLocks ?? {};
    state.vendingMachines = state.vendingMachines ?? {};
    state.furnaces = state.furnaces ?? {};
    state.bfgCollectors = state.bfgCollectors ?? {};
    state.seedPots = state.seedPots ?? {};
    state.matteragenEngines = state.matteragenEngines ?? {};
    state.atmMachines = state.atmMachines ?? {};
    state.vaultboxes = state.vaultboxes ?? {};
    state.displayBlocks = state.displayBlocks ?? {};
    state.guestbooks = state.guestbooks ?? {};
    state.fishArchives = state.fishArchives ?? {};
    state.signs = state.signs ?? {};
    state.doorLinks = state.name === 'NEXUS' ? {} : (state.doorLinks ?? {});
    state.worldXp = Math.max(0, Math.floor(Number(state.worldXp ?? 0)));
    state.worldLevel = Math.max(1, Math.floor(Number(state.worldLevel ?? 1)));
    state.coreTokens = Math.max(0, Math.floor(Number(state.coreTokens ?? 0)));
    state.hasFurnaceExpansion = Boolean(state.hasFurnaceExpansion);
    state.hasVaultboxExpansion = Boolean(state.hasVaultboxExpansion);
    state.hasFishArchiveExpansion = Boolean(state.hasFishArchiveExpansion);
    for (const vb of Object.values(state.vaultboxes)) {
      vb.slots = this.compactVaultboxSlots(vb.slots);
      const vbIdx = tileIndexIn(state, vb.x, vb.y);
      if (vbIdx >= 0 && vbIdx < state.fg.length) {
        if (state.fg[vbIdx] === ITEM_IDS.VAULTBOX) {
          state.fg[vbIdx] = ITEM_IDS.AIR;
          state.bg[vbIdx] = ITEM_IDS.VAULTBOX;
        }
      }
      if (vb.slots.some(Boolean)) {
        state.hasVaultboxExpansion = true;
      }
    }
    for (const fa of Object.values(state.fishArchives)) {
      if (!Array.isArray(fa.fishes)) fa.fishes = [];
      const faIdx = tileIndexIn(state, fa.x, fa.y);
      if (faIdx >= 0 && faIdx < state.bg.length) {
        state.bg[faIdx] = ITEM_IDS.FISH_ARCHIVE;
        state.hasFishArchiveExpansion = true;
      }
    }
    ensureFluidArrays(state);
    for (let i = 0; i < state.fg.length; i++) {
      const fgId = state.fg[i];
      if (fgId === ITEM_IDS.WATER_SOURCE) {
        state.fluidType![i] = 1;
        state.fluidLevel![i] = 4;
      } else if (fgId === ITEM_IDS.ACID_SOURCE) {
        state.fluidType![i] = 2;
        state.fluidLevel![i] = 4;
      } else if (fgId === ITEM_IDS.AIR && (state.fluidLevel![i] ?? 0) > 0) {
        if ((state.fluidLevel![i] ?? 0) >= 4 && (state.fluidType![i] ?? 0) > 0) {
          state.fg[i] = state.fluidType![i] === 2 ? ITEM_IDS.ACID_SOURCE : ITEM_IDS.WATER_SOURCE;
          state.fluidLevel![i] = 4;
        } else {
          state.fluidType![i] = 0;
          state.fluidLevel![i] = 0;
        }
      } else if (fgId !== ITEM_IDS.AIR) {
        state.fluidType![i] = 0;
        state.fluidLevel![i] = 0;
      }
    }

    // Retire legacy lock blocks, Share Locks, BFG Auto-Collector, and Exchange Terminal tiles
    for (let i = 0; i < state.fg.length; i++) {
      const fgId = state.fg[i];
      if (fgId !== ITEM_IDS.AIR && (RETIRED_ITEM_IDS.has(fgId) || !getItemDef(fgId))) {
        state.fg[i] = ITEM_IDS.AIR;
      }
    }
    state.areaLocks = {};
    state.shareLocks = {};
    state.bfgCollectors = {};
    for (const machine of Object.values(state.vendingMachines)) {
      if (RETIRED_ITEM_IDS.has(machine.priceItemId) || !getItemDef(machine.priceItemId)) {
        machine.priceItemId = ITEM_IDS.GP_RED_BRICKS;
      }
    }

    if (state.worldLock) {
      const oldIndex = tileIndexIn(state, state.worldLock.x, state.worldLock.y);
      if (state.fg[oldIndex] !== ITEM_IDS.WORLD_CORE) state.fg[oldIndex] = ITEM_IDS.AIR;
      const coreX = state.spawnX;
      const coreY = state.isPersonalRealm
        ? Math.max(1, state.spawnY - 3)
        : Math.min(state.height - 7, state.spawnY + 1);
      const coreIndex = tileIndexIn(state, coreX, coreY);
      state.fg[coreIndex] = ITEM_IDS.WORLD_CORE;
      state.worldLock.x = coreX;
      state.worldLock.y = coreY;
      state.worldLock.lockItemId = ITEM_IDS.WORLD_CORE;
      state.worldLock.publicAccess = Boolean(state.worldLock.publicAccess);
      state.worldLock.editors = Array.isArray(state.worldLock.editors) ? state.worldLock.editors : [];
      state.worldLock.editorNames = state.worldLock.editorNames ?? {};
    }
    return state;
  }

  private seedInitialFluidFrontier(state: WorldState): Set<string> {
    const frontier = new Set<string>();
    const w = state.width || 100;
    const h = state.height || 60;
    const { fluidLevel } = ensureFluidArrays(state);
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const idx = ty * w + tx;
        const fg = state.fg[idx];
        if (fg === ITEM_IDS.WATER_SOURCE || fg === ITEM_IDS.ACID_SOURCE || fluidLevel[idx] > 0) {
          frontier.add(`${tx},${ty}`);
        }
      }
    }
    return frontier;
  }

  enqueueFluidNeighbors(live: LiveWorld, tx: number, ty: number) {
    for (const [nx, ny] of [
      [tx, ty],
      [tx - 1, ty],
      [tx + 1, ty],
      [tx, ty - 1],
      [tx, ty + 1],
    ]) {
      if (inBoundsWorld(live.state, nx, ny)) {
        live.fluidFrontier.add(`${nx},${ny}`);
      }
    }
  }

  getExistingWorld(worldName: string): LiveWorld | null {
    return this.worlds.get(worldName.trim().toUpperCase()) ?? null;
  }

  getOrCreateWorld(rawName: string): LiveWorld {
    const check = validateWorldName(rawName);
    const name = check.ok ? check.normalized : 'START';

    const cached = this.worlds.get(name);
    if (cached) return cached;

    const filePath = path.join(WORLDS_DIR, `${name}.json`);
    let state: WorldState;
    if (fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as WorldState;
        if (name === 'NEXUS' && (parsed.nexusLayoutVersion ?? 0) !== NEXUS_LAYOUT_VERSION) {
          state = this.hydrateWorldDefaults(generateWorld('NEXUS'));
          for (const k of Array.from(this.lastKnownPositions.keys())) {
            if (k.startsWith('NEXUS:')) this.lastKnownPositions.delete(k);
          }
        } else {
          state = this.hydrateWorldDefaults(parsed);
        }
      } catch {
        state = generateWorld(name);
      }
    } else {
      state = generateWorld(name);
    }
    fs.writeFileSync(filePath, JSON.stringify(state), 'utf8');

    const live: LiveWorld = {
      state,
      players: new Map(),
      drops: new Map(),
      damage: new Map(),
      fluidFrontier: this.seedInitialFluidFrontier(state),
      activeCasts: new Map(),
      chatHistory: [
        {
          id: `sys_${Date.now()}`,
          senderId: 'system',
          senderName: 'Blockgrove',
          text: `Welcome to ${state.name}. ${state.worldLock ? `Locked by ${state.worldLock.ownerName}.` : 'This world is unlocked.'}`,
          timestamp: Date.now(),
          system: true,
        },
      ],
      dirty: false,
    };
    this.worlds.set(name, live);
    return live;
  }


  getUserPersonalWorld(userId: string): string | null {
    for (const live of this.worlds.values()) {
      if (live.state.worldLock?.ownerId === userId && live.state.isPersonalRealm) {
        return live.state.name;
      }
    }
    if (fs.existsSync(WORLDS_DIR)) {
      const files = fs.readdirSync(WORLDS_DIR).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        try {
          const raw = fs.readFileSync(path.join(WORLDS_DIR, file), 'utf8');
          const data = JSON.parse(raw);
          if (data?.worldLock?.ownerId === userId && data?.isPersonalRealm) {
            return data.name || file.replace(/\.json$/, '');
          }
        } catch {
          // ignore corrupted files
        }
      }
    }
    return null;
  }

  createOwnedWorld(
    account: PlayerAccount,
    rawName: string,
    terraBlast = false
  ): { ok: true; worldName: string; notice: string } | { ok: false; message: string } {
    const existingRealm = this.getUserPersonalWorld(account.id);
    if (existingRealm) {
      return {
        ok: false,
        message: `You already own the personal sanctuary "${existingRealm}". Personal world generation is limited to 1 per user.`,
      };
    }

    const validation = validateWorldName(rawName);
    if (!validation.ok) return { ok: false, message: validation.reason ?? 'Invalid world name.' };
    const name = validation.normalized;
    const reserved = new Set(['START', 'TRADE', 'FARM']);
    if (isSystemWorld(name) || reserved.has(name)) {
      return { ok: false, message: 'That name is reserved for a system world.' };
    }
    const filePath = path.join(WORLDS_DIR, `${name}.json`);
    if (this.worlds.has(name) || fs.existsSync(filePath)) {
      return { ok: false, message: 'That realm name is already taken. Choose another name.' };
    }
    if (terraBlast && !this.consumeInventory(account, ITEM_IDS.WORLD_BLAST, 1)) {
      return { ok: false, message: 'You need a World Blast to Terra Blast this realm.' };
    }

    const includeStarterLootbox = !account.hasClaimedStarterLootbox;
    const state = generateWorld(name, terraBlast, {
      isPersonalWorld: true,
      includeStarterLootbox,
    });
    state.isPersonalRealm = true;
    const coreX = state.spawnX; // 25
    const coreY = Math.max(1, state.spawnY - 3); // 16 (groundY - 4)
    const coreIndex = tileIndexIn(state, coreX, coreY);
    state.fg[coreIndex] = ITEM_IDS.WORLD_CORE;
    state.worldLock = {
      x: coreX,
      y: coreY,
      lockItemId: ITEM_IDS.WORLD_CORE,
      ownerId: account.id,
      ownerName: account.name,
      editors: [],
      editorNames: {},
      publicAccess: false,
    };
    state.revision += 1;

    const live: LiveWorld = {
      state,
      players: new Map(),
      drops: new Map(),
      damage: new Map(),
      fluidFrontier: this.seedInitialFluidFrontier(state),
      activeCasts: new Map(),
      chatHistory: [{
        id: `sys_${Date.now()}`,
        senderId: 'system',
        senderName: 'Alterbit Realms',
        text: `Welcome to ${name}. This 50×40 realm belongs to ${account.name}. Break the Starter Supply Lootbox beside the portal to claim your Farming Hoe, Dirt & Radish Seeds!`,
        timestamp: Date.now(),
        system: true,
      }],
      dirty: false,
    };
    this.worlds.set(name, live);
    live.lastActiveAt = Date.now();
    this.saveWorld(live);
    account.ownedWorldName = name;
    this.savePlayer(account);
    return {
      ok: true,
      worldName: name,
      notice: terraBlast
        ? `Terra Blasted 50×40 realm ${name} created. World Blast consumed.`
        : `50×40 Realm ${name} created! Break the Starter Supply Lootbox beside your Entrance Portal.`,
    };
  }

  /**
   * Marks a world dirty and schedules a coalesced disk/DB checkpoint (1.5s debounce)
   * so rapid tile break/place/plow bursts coalesce into a single write instead of
   * blocking the event loop on every single tile mutation.
   */
  scheduleWorldSave(live: LiveWorld) {
    if (live.state.worldKind === 'mine_shaft') {
      live.dirty = false;
      return;
    }
    live.dirty = true;
    live.lastActiveAt = Date.now();
    const worldName = live.state.name;
    this.worldSaveScheduler.schedule(worldName, () => {
      const current = this.worlds.get(worldName);
      if (current && current.dirty) {
        this.saveWorld(current);
      }
    });
  }

  saveWorld(live: LiveWorld) {
    if (live.state.worldKind === 'mine_shaft') {
      live.dirty = false;
      return;
    }
    this.worldSaveScheduler.cancel(live.state.name);
    const filePath = path.join(WORLDS_DIR, `${live.state.name}.json`);
    fs.writeFileSync(filePath, JSON.stringify(live.state), 'utf8');
    live.dirty = false;
    live.lastActiveAt = Date.now();
    this.worldsSummaryCache.invalidate();
    if (isCloudSqlConfigured()) {
      void syncWorldSnapshotToSql(live.state);
    }
    try {
      adminDb.collection('worlds').doc(live.state.name).set(live.state, { merge: true }).catch(() => {});
    } catch {}
  }

  invalidateWorldsCache() {
    this.worldsSummaryCache.invalidate();
  }

  evictIdleWorlds(idleMs = 10 * 60 * 1000): number {
    const evicted = evictIdleWorldsFromMemory(this.worlds, (lw) => this.saveWorld(lw), {
      idleMs,
    });
    if (evicted > 0) {
      this.worldsSummaryCache.invalidate();
    }
    return evicted;
  }

  listWorlds(): WorldSummary[] {
    const cached = this.worldsSummaryCache.get();
    if (cached) return cached;

    const files = fs.readdirSync(WORLDS_DIR).filter((f) => f.endsWith('.json'));
    const names = new Set<string>(['START', 'NEXUS', 'DWELLER', 'FISHING', 'STATION', 'TRADE', 'FARM']);
    for (const f of files) {
      const candidate = f.replace(/\.json$/, '');
      if (!isEphemeralTestWorldName(candidate)) {
        names.add(candidate);
      }
    }
    for (const [k, lw] of this.worlds.entries()) {
      if (lw.state.worldKind !== 'mine_shaft' && !isEphemeralTestWorldName(k)) {
        names.add(k);
      }
    }

    const summaries: WorldSummary[] = [];
    for (const name of names) {
      const resident = this.worlds.get(name);
      if (resident) {
        if (resident.state.worldKind === 'mine_shaft') continue;
        let lastSeen = resident.lastActiveAt ?? Date.now();
        if (resident.players.size > 0) {
          lastSeen = Date.now();
        }
        summaries.push({
          name: resident.state.name,
          playerCount: resident.players.size,
          ownerName: resident.state.worldLock?.ownerName ?? null,
          ownerId: resident.state.worldLock?.ownerId ?? null,
          publicAccess: resident.state.worldLock ? resident.state.worldLock.publicAccess : true,
          worldKind: resident.state.worldKind ?? 'standard',
          lastSeen,
          width: resident.state.width,
          height: resident.state.height,
          isPersonalRealm: Boolean(resident.state.isPersonalRealm),
          worldLevel: resident.state.worldLevel ?? 1,
          worldXp: resident.state.worldXp ?? 0,
        });
        continue;
      }

      // Unloaded world on disk: read lightweight summary without hydrating full LiveWorld into RAM
      const filePath = path.join(WORLDS_DIR, `${name}.json`);
      if (fs.existsSync(filePath)) {
        const diskSummary = readWorldSummaryFromDisk(filePath, name);
        if (diskSummary) {
          summaries.push(diskSummary);
          continue;
        }
      }

      // Core default world not yet on disk: generate and summarize
      const live = this.getOrCreateWorld(name);
      if (live.state.worldKind === 'mine_shaft') continue;
      summaries.push({
        name: live.state.name,
        playerCount: live.players.size,
        ownerName: live.state.worldLock?.ownerName ?? null,
        ownerId: live.state.worldLock?.ownerId ?? null,
        publicAccess: live.state.worldLock ? live.state.worldLock.publicAccess : true,
        worldKind: live.state.worldKind ?? 'standard',
        lastSeen: live.lastActiveAt ?? Date.now(),
        width: live.state.width,
        height: live.state.height,
        isPersonalRealm: Boolean(live.state.isPersonalRealm),
        worldLevel: live.state.worldLevel ?? 1,
        worldXp: live.state.worldXp ?? 0,
      });
    }
    const sorted = summaries.sort((a, b) => b.playerCount - a.playerCount || a.name.localeCompare(b.name));
    return this.worldsSummaryCache.set(sorted);
  }

  flushDirtyWorlds(): number {
    this.worldSaveScheduler.flushAll();
    let flushed = 0;
    for (const live of this.worlds.values()) {
      if (live.dirty && live.state.worldKind !== 'mine_shaft') {
        this.saveWorld(live);
        flushed += 1;
      }
    }
    return flushed;
  }

  /**
   * Explicitly persists a player's latest live progression and any dirty world edits
   * to disk/SQL/Firestore. Never resets or wipes progress.
   */
  persistPlayerAndWorldState(accountId?: string | null, worldName?: string | null): {
    savedPlayer: boolean;
    savedWorld: boolean;
  } {
    let savedPlayer = false;
    let savedWorld = false;
    if (accountId) {
      const account = this.players.get(accountId);
      if (account) {
        this.savePlayer(account);
        savedPlayer = true;
      }
    }
    if (worldName) {
      const live = this.worlds.get(worldName);
      if (live && live.dirty && live.state.worldKind !== 'mine_shaft') {
        this.saveWorld(live);
        savedWorld = true;
      }
    }
    return { savedPlayer, savedWorld };
  }

  /**
   * Persists all in-memory players and dirty worlds (e.g., on graceful shutdown).
   * Never wipes progress.
   */
  persistAllState(): { savedPlayers: number; savedWorlds: number } {
    const savedWorlds = this.flushDirtyWorlds();
    let savedPlayers = 0;
    for (const account of this.players.values()) {
      this.savePlayer(account);
      savedPlayers += 1;
    }
    return { savedPlayers, savedWorlds };
  }

  pushSystemChat(live: LiveWorld, text: string): ChatMessage {
    const now = Date.now();
    const msg: ChatMessage = {
      id: `sys_${now}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: 'system',
      senderName: 'System',
      text,
      timestamp: now,
      system: true,
    };
    live.chatHistory.push(msg);
    if (live.chatHistory.length > 60) {
      live.chatHistory.splice(0, live.chatHistory.length - 60);
    }
    return msg;
  }

  recordPlayerPose(worldName: string, playerId: string, pose: ResumePosition) {
    this.lastKnownPositions.set(`${worldName}:${playerId}`, {
      pose,
      savedAt: Date.now(),
    });
  }

  clearSavedPose(worldName: string, playerId: string) {
    this.lastKnownPositions.delete(`${worldName}:${playerId}`);
  }

  joinWorld(
    account: PlayerAccount,
    rawWorldName: string,
    resumePosition?: ResumePosition
  ):
    | { ok: true; world: LiveWorld; remote: RemotePlayerState; resumed: boolean }
    | { ok: false; message: string } {
    const v = validateWorldName(rawWorldName);
    if (!v.ok) return { ok: false, message: v.reason ?? 'Invalid world name.' };

    if (v.normalized.startsWith('MINE_') && !this.worlds.has(v.normalized)) {
      return { ok: false, message: 'This Mining Shaft has collapsed or expired.' };
    }

    const live = this.getOrCreateWorld(v.normalized);
    const isAdmin = account.role === 'admin';
    const enterCheck = canEnterWorld(live.state, account.id);
    if (!enterCheck.ok && !isAdmin) {
      return { ok: false, message: enterCheck.reason ?? 'World access is restricted.' };
    }

    const ownerId = live.state.worldLock?.ownerId;
    const playerLimit = ownerId ? MAX_OWNED_WORLD_PLAYERS : MAX_WORLD_PLAYERS;
    const ownerAlreadyPresent = ownerId ? live.players.has(ownerId) : true;
    const visitorLimit = ownerId && !ownerAlreadyPresent && account.id !== ownerId
      ? playerLimit - 1
      : playerLimit;
    if (!isAdmin && live.players.size >= visitorLimit && !live.players.has(account.id)) {
      return {
        ok: false,
        message: `World ${v.normalized} is full (${playerLimit}/${playerLimit}).`,
      };
    }

    if (live.state.worldKind !== 'mine_shaft') {
      account.recentWorlds = [
        live.state.name,
        ...account.recentWorlds.filter((w) => w !== live.state.name),
      ].slice(0, 8);
      this.savePlayer(account);
    }

    const posKey = `${live.state.name}:${account.id}`;
    const savedPoseEntry = this.lastKnownPositions.get(posKey);
    const candidatePose =
      resumePosition ??
      (savedPoseEntry && Date.now() - savedPoseEntry.savedAt < 30 * 1000
        ? savedPoseEntry.pose
        : undefined);

    const maxPxX = ((live.state.width || 100) - 1) * TILE_SIZE;
    const maxPxY = ((live.state.height || 60) - 1) * TILE_SIZE;
    const defaultX = live.state.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
    const defaultY = (live.state.spawnY + 1) * TILE_SIZE - PLAYER_HEIGHT;

    let spawnX = defaultX;
    let spawnY = defaultY;
    let facing: 1 | -1 = 1;
    let grounded = true;
    let resumed = false;

    if (
      candidatePose &&
      Number.isFinite(candidatePose.x) &&
      Number.isFinite(candidatePose.y) &&
      candidatePose.x >= 0 &&
      candidatePose.x <= maxPxX &&
      candidatePose.y >= 0 &&
      candidatePose.y <= maxPxY
    ) {
      spawnX = candidatePose.x;
      spawnY = candidatePose.y;
      facing = candidatePose.facing === -1 ? -1 : 1;
      grounded = Boolean(candidatePose.grounded);
      resumed = true;
    }

    const remote: RemotePlayerState = {
      id: account.id,
      name: account.name,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      facing,
      grounded,
      punching: false,
      shirtColor: account.shirtColor,
      level: account.level,
      equipped: account.equipped,
      role: account.role,
    };
    live.players.set(account.id, remote);
    live.lastActiveAt = Date.now();
    this.worldsSummaryCache.invalidate();
    this.recordPlayerPose(live.state.name, account.id, {
      x: remote.x,
      y: remote.y,
      vx: 0,
      vy: 0,
      facing: remote.facing,
      grounded: remote.grounded,
    });
    return { ok: true, world: live, remote, resumed };
  }

  leaveWorld(
    worldName: string,
    playerId: string,
    explicitExit = false
  ): { removed: boolean; hadActiveCast: boolean; remainingCount: number } {
    // Always persist the player's latest live progression before leaving/disconnecting
    const account = this.players.get(playerId);
    if (account) {
      this.savePlayer(account);
    }
    const live = this.worlds.get(worldName);
    if (!live) {
      return { removed: false, hadActiveCast: false, remainingCount: 0 };
    }
    const existing = live.players.get(playerId);
    const removed = Boolean(existing);
    if (existing && !explicitExit) {
      this.recordPlayerPose(worldName, playerId, {
        x: existing.x,
        y: existing.y,
        vx: existing.vx,
        vy: existing.vy,
        facing: existing.facing,
        grounded: existing.grounded,
      });
    } else if (explicitExit) {
      this.lastKnownPositions.delete(`${worldName}:${playerId}`);
    }
    live.players.delete(playerId);
    live.lastActiveAt = Date.now();
    this.worldsSummaryCache.invalidate();
    const hadActiveCast = live.activeCasts.delete(playerId);
    const remainingCount = live.players.size;
    if (explicitExit && live.state.worldKind === 'mine_shaft' && remainingCount === 0) {
      this.worlds.delete(worldName);
      return { removed, hadActiveCast, remainingCount: 0 };
    }
    if (live.dirty) {
      this.saveWorld(live);
    }
    return { removed, hadActiveCast, remainingCount };
  }

  getMaxBackpackSlots(account: PlayerAccount): number {
    return clampMaxInventorySlots(account.maxInventorySlots);
  }

  getBackpackSlotCount(account: PlayerAccount): number {
    return countStandardBackpackSlots(account.inventory);
  }

  getWardrobeSlotCount(account: PlayerAccount): number {
    return countWardrobeSlots(account.inventory);
  }

  canFitInventory(
    account: PlayerAccount,
    items: Array<{ itemId: number; qty: number }>
  ): { ok: true } | { ok: false; reason: string } {
    const maxBackpackSlots = this.getMaxBackpackSlots(account);
    let usedBackpackSlots = this.getBackpackSlotCount(account);
    let usedWardrobeSlots = this.getWardrobeSlotCount(account);
    const virtualQtys = new Map<number, number>();
    for (const s of account.inventory) {
      if (s.itemId === ITEM_IDS.FIST || s.itemId === ITEM_IDS.WRENCH) continue;
      virtualQtys.set(s.itemId, (virtualQtys.get(s.itemId) ?? 0) + s.qty);
    }
    for (const it of items) {
      if (it.qty <= 0) continue;
      const def = getItemDef(it.itemId);
      if (!def) return { ok: false, reason: 'Invalid item.' };
      const inWardrobe = isWardrobeItem(it.itemId);
      const maxSlotsForLayer = inWardrobe ? MAX_WARDROBE_SLOTS : maxBackpackSlots;
      const layerLabel = inWardrobe ? 'Wardrobe' : 'Backpack';
      if (def.maxDurability || def.toolKind === 'rod' || isFishItem(it.itemId)) {
        const curUsed = inWardrobe ? usedWardrobeSlots : usedBackpackSlots;
        if (curUsed + it.qty > maxSlotsForLayer) {
          return { ok: false, reason: `${layerLabel} full (${maxSlotsForLayer}/${maxSlotsForLayer} slots).` };
        }
        if (inWardrobe) usedWardrobeSlots += it.qty;
        else usedBackpackSlots += it.qty;
      } else {
        const maxStack = Math.min(MAX_INVENTORY_STACK, Math.max(1, def.stackLimit ?? MAX_INVENTORY_STACK));
        const curQty = virtualQtys.get(it.itemId);
        if (curQty === undefined) {
          const curUsed = inWardrobe ? usedWardrobeSlots : usedBackpackSlots;
          if (curUsed >= maxSlotsForLayer) {
            return { ok: false, reason: `${layerLabel} full (${maxSlotsForLayer}/${maxSlotsForLayer} slots).` };
          }
          if (it.qty > maxStack) {
            return { ok: false, reason: `${def.name} cannot exceed ${maxStack} units in a single slot.` };
          }
          if (inWardrobe) usedWardrobeSlots += 1;
          else usedBackpackSlots += 1;
          virtualQtys.set(it.itemId, it.qty);
        } else {
          if (curQty + it.qty > maxStack) {
            return {
              ok: false,
              reason: `${def.name} stack limit (${maxStack}/${maxStack}) reached. Clear slot space first.`,
            };
          }
          virtualQtys.set(it.itemId, curQty + it.qty);
        }
      }
    }
    return { ok: true };
  }

  addInventoryPartial(
    account: PlayerAccount,
    itemId: number,
    qty: number,
    opts?: { rodHandlingQuality?: RodHandlingQualityLevel }
  ): { added: number; remaining: number } {
    const cleanQty = Math.max(0, Math.floor(qty));
    if (cleanQty <= 0) return { added: 0, remaining: 0 };
    const def = getItemDef(itemId);
    if (!def) return { added: 0, remaining: cleanQty };

    const inWardrobe = isWardrobeItem(itemId);
    const layerLimit = inWardrobe ? MAX_WARDROBE_SLOTS : this.getMaxBackpackSlots(account);
    const usedSlots = inWardrobe ? this.getWardrobeSlotCount(account) : this.getBackpackSlotCount(account);

    if (def.maxDurability || def.toolKind === 'rod' || isFishItem(itemId)) {
      const avail = Math.max(0, layerLimit - usedSlots);
      const added = Math.min(cleanQty, avail);
      const speciesDef = isFishItem(itemId)
        ? this.gameConfig.fishing.system.depths
            .flatMap((d) => d.species)
            .find((s) => s.itemId === itemId)
        : undefined;
      for (let i = 0; i < added; i++) {
        if (isFishItem(itemId)) {
          const medianGrams = speciesDef
            ? Math.round((speciesDef.minWeightGrams + speciesDef.maxWeightGrams) / 2)
            : 500;
          account.inventory.push({
            itemId,
            qty: 1,
            fishInstanceId: crypto.randomUUID(),
            fishWeightGrams: medianGrams,
            fishSizeTier: 'medium',
            caughtDepth: speciesDef?.depth ?? def.fishDepth ?? 1,
            fishGemValue: getIndividualFishGemValue(
              itemId,
              medianGrams,
              undefined,
              this.gameConfig.fishing.system
            ),
          });
        } else {
          account.inventory.push({
            itemId,
            qty: 1,
            durability: def.maxDurability,
            maxDurability: def.maxDurability,
            ...(def.toolKind === 'rod'
              ? {
                  rodInstanceId: crypto.randomUUID(),
                  rodUpgradeLevel: 1 as const,
                  rodHandlingQuality: clampRodHandlingQuality(
                    opts?.rodHandlingQuality ??
                      (() => {
                        const rodCfg = getRodProfile(itemId, this.gameConfig.fishing.system);
                        return rodCfg ? handlingTierToQualityLevel(rodCfg.handlingTier) : 1;
                      })()
                  ),
                }
              : {}),
          });
        }
      }
      if (added > 0) account.inventory = sortInventorySlots(account.inventory);
      return { added, remaining: cleanQty - added };
    }

    const maxStack = Math.min(MAX_INVENTORY_STACK, Math.max(1, def.stackLimit ?? MAX_INVENTORY_STACK));
    const slot = account.inventory.find((s) => s.itemId === itemId);
    if (slot) {
      const room = Math.max(0, maxStack - slot.qty);
      const added = Math.min(room, cleanQty);
      slot.qty += added;
      return { added, remaining: cleanQty - added };
    }

    if (usedSlots >= layerLimit) {
      return { added: 0, remaining: cleanQty };
    }
    const added = Math.min(maxStack, cleanQty);
    account.inventory.push({ itemId, qty: added });
    account.inventory = sortInventorySlots(account.inventory);
    return { added, remaining: cleanQty - added };
  }

  /**
   * Mints a unique unstackable fish entry occupying 1 Backpack slot with its rolled
   * individual weight in grams, size tier, and capture depth.
   */
  addFishInventorySlot(
    account: PlayerAccount,
    fishItemId: number,
    weightGrams: number,
    sizeTier: FishSizeTier,
    caughtDepth: number,
    explicitGemValue?: number,
    existingInstanceId?: string
  ): { ok: true; slot: InventorySlot } | { ok: false; message: string } {
    const usedSlots = this.getBackpackSlotCount(account);
    const maxSlots = this.getMaxBackpackSlots(account);
    if (usedSlots >= maxSlots) {
      return {
        ok: false,
        message: `Backpack is full (${maxSlots}/${maxSlots} slots)! Free or upgrade your Backpack to store newly caught fish.`,
      };
    }
    const cleanWeight = Math.max(1, Math.round(weightGrams));
    const slot: InventorySlot = {
      itemId: fishItemId,
      qty: 1,
      fishInstanceId: existingInstanceId || crypto.randomUUID(),
      fishWeightGrams: cleanWeight,
      fishSizeTier: sizeTier,
      caughtDepth: Math.max(1, Math.min(6, Math.round(caughtDepth))),
      fishGemValue: getIndividualFishGemValue(
        fishItemId,
        cleanWeight,
        explicitGemValue,
        this.gameConfig.fishing.system
      ),
    };
    account.inventory.push(slot);
    account.inventory = sortInventorySlots(account.inventory);
    return { ok: true, slot };
  }

  addInventory(
    account: PlayerAccount,
    itemId: number,
    qty: number,
    opts?: { rodHandlingQuality?: RodHandlingQualityLevel }
  ): boolean {
    return this.addInventoryPartial(account, itemId, qty, opts).added > 0;
  }

  trashInventoryItem(
    account: PlayerAccount,
    opts: { itemId: number; qty?: number; rodInstanceId?: string; fishInstanceId?: string }
  ): { ok: true; notice: string } | { ok: false; message: string } {
    if (
      opts.itemId === ITEM_IDS.FIST ||
      opts.itemId === ITEM_IDS.WRENCH ||
      opts.itemId === ITEM_IDS.FARMING_HOE
    ) {
      return { ok: false, message: 'Core tools cannot be discarded.' };
    }
    const def = getItemDef(opts.itemId);
    if (!def) return { ok: false, message: 'Unknown item.' };
    if (opts.fishInstanceId) {
      const idx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
      if (idx < 0) return { ok: false, message: 'Fish not found in Backpack.' };
      const removed = account.inventory[idx];
      account.inventory.splice(idx, 1);
      account.inventory = sortInventorySlots(account.inventory);
      this.savePlayer(account);
      const wtLabel = removed.fishWeightGrams ? ` (${formatFishWeight(removed.fishWeightGrams)})` : '';
      return { ok: true, notice: `Released ${def.name}${wtLabel} from Backpack.` };
    }
    if (opts.rodInstanceId) {
      const idx = account.inventory.findIndex((s) => s.rodInstanceId === opts.rodInstanceId);
      if (idx < 0) return { ok: false, message: 'Item not found in Backpack.' };
      account.inventory.splice(idx, 1);
      if (
        def.wearableSlot &&
        account.equipped[def.wearableSlot] === opts.itemId &&
        !account.inventory.some((s) => s.itemId === opts.itemId && s.qty > 0)
      ) {
        delete account.equipped[def.wearableSlot];
      }
      account.inventory = sortInventorySlots(account.inventory);
      this.savePlayer(account);
      return { ok: true, notice: `Discarded ${def.name}.` };
    }
    const slotIdx = account.inventory.findIndex((s) => s.itemId === opts.itemId);
    if (slotIdx < 0) return { ok: false, message: 'Item not found in Backpack.' };
    const slot = account.inventory[slotIdx];
    const dropQty = opts.qty !== undefined ? Math.min(slot.qty, Math.max(1, Math.floor(opts.qty))) : slot.qty;
    slot.qty -= dropQty;
    if (slot.qty <= 0) {
      account.inventory.splice(slotIdx, 1);
      if (def.wearableSlot && account.equipped[def.wearableSlot] === opts.itemId) {
        delete account.equipped[def.wearableSlot];
      }
    }
    account.inventory = sortInventorySlots(account.inventory);
    this.savePlayer(account);
    return { ok: true, notice: `Cleared ${dropQty}× ${def.name} from Backpack.` };
  }

  handleDropInventoryItem(
    live: LiveWorld,
    account: PlayerAccount,
    opts: { itemId: number; qty?: number; rodInstanceId?: string; fishInstanceId?: string }
  ): { ok: true; drop: WorldDrop; notice: string } | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) {
      return { ok: false, message: 'Join a world to drop items.' };
    }
    if (opts.itemId === ITEM_IDS.FIST || opts.itemId === ITEM_IDS.WRENCH) {
      return { ok: false, message: 'Core Fist and Tinker Wrench tools cannot be dropped.' };
    }
    const def = getItemDef(opts.itemId);
    if (!def || opts.itemId === ITEM_IDS.AIR) {
      return { ok: false, message: 'Cannot drop that item.' };
    }

    let slotIdx = -1;
    if (opts.fishInstanceId) {
      slotIdx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
    } else if (opts.rodInstanceId) {
      slotIdx = account.inventory.findIndex((s) => s.rodInstanceId === opts.rodInstanceId);
    } else {
      slotIdx = account.inventory.findIndex((s) => s.itemId === opts.itemId && s.qty > 0);
    }
    if (slotIdx < 0) {
      return { ok: false, message: 'Selected item not found in inventory.' };
    }

    const slot = account.inventory[slotIdx];
    const dropQty =
      opts.qty !== undefined
        ? Math.min(slot.qty, Math.max(1, Math.floor(opts.qty)))
        : slot.qty;
    if (dropQty <= 0) {
      return { ok: false, message: 'Nothing to drop.' };
    }

    const removedCopy: InventorySlot = { ...slot, qty: dropQty };
    slot.qty -= dropQty;
    if (slot.qty <= 0) {
      account.inventory.splice(slotIdx, 1);
      if (
        def.wearableSlot &&
        account.equipped[def.wearableSlot] === opts.itemId &&
        !account.inventory.some((s) => s.itemId === opts.itemId && s.qty > 0)
      ) {
        delete account.equipped[def.wearableSlot];
        playerState.equipped = account.equipped;
      }
    }
    account.inventory = sortInventorySlots(account.inventory);

    // Spawn floating WorldDrop in front of the player (1 tile ahead if non-solid, otherwise at player center)
    const centerTx = Math.floor((playerState.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
    const centerTy = Math.floor((playerState.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE);
    const facingDir = playerState.facing === -1 ? -1 : 1;
    const candidateTx = centerTx + facingDir;
    let dropX = playerState.x + PLAYER_WIDTH * 0.5 + facingDir * 28;
    const dropY = playerState.y + PLAYER_HEIGHT * 0.5 - 4;

    if (inBoundsWorld(live.state, candidateTx, centerTy)) {
      const fgAtCandidate = live.state.fg[tileIndexIn(live.state, candidateTx, centerTy)];
      const fgDef = getItemDef(fgAtCandidate);
      if (fgDef?.collision !== 'solid') {
        dropX = (candidateTx + 0.5) * TILE_SIZE;
      } else {
        dropX = (centerTx + 0.5) * TILE_SIZE;
      }
    } else {
      dropX = (centerTx + 0.5) * TILE_SIZE;
    }

    const now = Date.now();
    const drop: WorldDrop = {
      id: `drop_${now}_${Math.random().toString(36).slice(2, 8)}`,
      itemId: removedCopy.itemId,
      qty: dropQty,
      x: dropX,
      y: dropY,
      droppedByPlayerId: account.id,
      pickupUnlockAt: now + 3000,
      ...(removedCopy.durability !== undefined ? { durability: removedCopy.durability } : {}),
      ...(removedCopy.maxDurability !== undefined ? { maxDurability: removedCopy.maxDurability } : {}),
      ...(removedCopy.rodInstanceId ? { rodInstanceId: removedCopy.rodInstanceId } : {}),
      ...(removedCopy.rodUpgradeLevel ? { rodUpgradeLevel: removedCopy.rodUpgradeLevel } : {}),
      ...(removedCopy.rodHandlingQuality ? { rodHandlingQuality: removedCopy.rodHandlingQuality } : {}),
      ...(removedCopy.fishInstanceId ? { fishInstanceId: removedCopy.fishInstanceId } : {}),
      ...(removedCopy.fishWeightGrams !== undefined ? { fishWeightGrams: removedCopy.fishWeightGrams } : {}),
      ...(removedCopy.fishSizeTier ? { fishSizeTier: removedCopy.fishSizeTier } : {}),
      ...(removedCopy.caughtDepth !== undefined ? { caughtDepth: removedCopy.caughtDepth } : {}),
      ...(removedCopy.fishGemValue !== undefined ? { fishGemValue: removedCopy.fishGemValue } : {}),
    };

    live.drops.set(drop.id, drop);
    live.dirty = true;
    this.scheduleWorldSave(live);
    this.savePlayer(account);

    const wtSuffix = removedCopy.fishWeightGrams
      ? ` (${formatFishWeight(removedCopy.fishWeightGrams)})`
      : '';
    return {
      ok: true,
      drop,
      notice: `Dropped ${dropQty}× ${def.name}${wtSuffix} into the world.`,
    };
  }

  consumeInventory(account: PlayerAccount, itemId: number, qty: number): boolean {
    const def = getItemDef(itemId);
    if ((def?.maxDurability || def?.toolKind === 'rod' || isFishItem(itemId)) && qty >= 1) {
      let removed = 0;
      const kept: InventorySlot[] = [];
      for (const s of account.inventory) {
        if (s.itemId === itemId && removed < qty) {
          removed += 1;
        } else {
          kept.push(s);
        }
      }
      if (removed < qty) return false;
      account.inventory = sortInventorySlots(kept);
      return true;
    }
    const slot = account.inventory.find((s) => s.itemId === itemId);
    if (!slot || slot.qty < qty) return false;
    slot.qty -= qty;
    if (slot.qty <= 0 && itemId !== ITEM_IDS.FIST && itemId !== ITEM_IDS.WRENCH) {
      account.inventory = sortInventorySlots(account.inventory.filter((s) => s !== slot));
    }
    return true;
  }

  public tryAwardCoreToken(
    live: LiveWorld,
    account: PlayerAccount,
    source: CoreTokenSource,
    rng: () => number = Math.random
  ): boolean {
    // Core Tokens are strictly relative to the World and only earned by the World Owner inside their owned world
    if (!live.state.worldLock || live.state.worldLock.ownerId !== account.id) return false;
    if (!live.players.has(account.id)) return false;
    const chance = getCoreTokenSpawnChance(source);
    if (rng() < chance) {
      // Strictly +1 Core Token per proc, transferred directly to WorldCore storage (no capacity limit)
      live.state.coreTokens = Math.max(0, Math.floor(Number(live.state.coreTokens ?? 0))) + 1;
      return true;
    }
    return false;
  }

  private awardWorldXp(
    live: LiveWorld,
    account: PlayerAccount,
    gained: number
  ): { worldXp: number; worldLevel: number; coreTokens: number; leveledUp: boolean } | null {
    if (gained <= 0) return null;
    // World only gains XP from its owner's actions while the owner is actively inside the world
    if (!live.state.worldLock || live.state.worldLock.ownerId !== account.id) return null;
    if (!live.players.has(account.id)) return null;
    const next = addWorldXp(live.state.worldLevel ?? 1, live.state.worldXp ?? 0, gained);
    live.state.worldLevel = next.level;
    live.state.worldXp = next.xp;
    const coreTokens = Math.max(0, Math.floor(Number(live.state.coreTokens ?? 0)));
    return { worldXp: next.xp, worldLevel: next.level, coreTokens, leveledUp: next.leveledUp };
  }

  handlePunchTile(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    toolItemId?: number,
    adminEdit = false
  ):
    | { ok: false; reason?: string }
    | {
        ok: true;
        broken: boolean;
        layer: 'fg' | 'bg' | 'plant' | 'fluid';
        hits: number;
        maxHits: number;
        drops: WorldDrop[];
        xpGained: number;
        gemsGained: number;
        worldXpUpdate?: { worldXp: number; worldLevel: number; coreTokens: number; leveledUp: boolean } | null;
        notice?: string;
      } {
    const effectiveAdminEdit = account.role === 'admin' && Boolean(adminEdit);
    const now = Date.now();
    const prevPunch = this.lastPunchAt.get(account.id) ?? 0;
    const breakSpeedBuff = this.getBuffBonusPct(account, 'break_speed');
    const baseCooldown = effectiveAdminEdit
      ? 65
      : Math.max(50, this.gameConfig.mechanics.punchCooldownMs - 35);
    const punchCooldown = breakSpeedBuff > 0 ? Math.max(45, Math.round(baseCooldown * 0.72)) : baseCooldown;
    if (now - prevPunch < punchCooldown) {
      return { ok: false };
    }
    this.lastPunchAt.set(account.id, now);

    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false };

    const reach = effectiveAdminEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;
    const check = canBreakTile(
      live.state,
      { id: account.id, x: playerState.x, y: playerState.y, adminWorldEdit: effectiveAdminEdit },
      tx,
      ty,
      reach
    );
    if (!check.ok || !check.layer) {
      return { ok: false, reason: check.reason };
    }

    const key = `${tx},${ty}`;
    const idx = tileIndexIn(live.state, tx, ty);

    // Fluid scooping / draining with Fist
    if (check.layer === 'fluid') {
      ensureFluidArrays(live.state);
      live.state.fluidType![idx] = 0;
      live.state.fluidLevel![idx] = 0;
      live.state.revision += 1;
      this.enqueueFluidNeighbors(live, tx, ty);
      this.scheduleWorldSave(live);
      return {
        ok: true,
        broken: true,
        layer: 'fluid',
        hits: 1,
        maxHits: 1,
        drops: [],
        xpGained: 0,
        gemsGained: 0,
      };
    }

    // Active Pickaxe tool power & luck
    let toolPower = 1;
    let pickaxeBonusChance = 0;
    let usedPickaxeSlot: InventorySlot | undefined;
    if (toolItemId && !effectiveAdminEdit) {
      const candidate = account.inventory.find(
        (s) => s.itemId === toolItemId && s.qty >= 1 && (s.durability ?? 1) > 0
      );
      const tDef = candidate ? getItemDef(candidate.itemId) : undefined;
      if (candidate && tDef?.toolKind === 'pickaxe') {
        usedPickaxeSlot = candidate;
        toolPower = tDef.toolPower ?? 2;
        if (tDef.id === ITEM_IDS.COOPER_PICKAXE) pickaxeBonusChance = 0.08;
        if (tDef.id === ITEM_IDS.IRON_PICKAXE) pickaxeBonusChance = 0.15;
        if (tDef.id === ITEM_IDS.TITANIUM_PICKAXE) pickaxeBonusChance = 0.22;
        if (tDef.id === ITEM_IDS.CRSTALIC_PICKAXE) pickaxeBonusChance = 0.30;
        if (tDef.id === ITEM_IDS.UNIVERSIUM_PICKAXE) pickaxeBonusChance = 0.45;
      }
    }
    const luckPct = this.getBuffBonusPct(account, 'luck');
    const bonusMultiplier = 1 + luckPct / 100 + pickaxeBonusChance;

    let maxHits = 3;
    let targetDef = getEffectiveItemDef(ITEM_IDS.GP_DIRT, this.gameConfig);
    if (check.layer === 'plant') {
      const plant = live.state.plants[key];
      const growth = getPlantGrowthState(plant, now);
      maxHits = effectiveAdminEdit ? 1 : growth.stage === 'mature' ? 1 : 2;
      targetDef = getEffectiveItemDef(plant.seedId, this.gameConfig);
    } else if (check.layer === 'fg') {
      const engine = live.state.matteragenEngines?.[key];
      if (engine && engine.isReady && !effectiveAdminEdit) {
        const storedDrops = Array.isArray(engine.storedDrops) ? engine.storedDrops : [];
        const spawnedEngineDrops: WorldDrop[] = [];
        let totalBlocksDropped = 0;
        for (let i = 0; i < storedDrops.length; i++) {
          const drop = storedDrops[i];
          if (drop && drop.itemId > 0 && drop.count > 0) {
            totalBlocksDropped += drop.count;
            spawnedEngineDrops.push(this.createDrop(live, drop.itemId, drop.count, tx, ty, i));
          }
        }
        const engLevel = Math.max(1, engine.level || 1);
        const branchTier: 1 | 2 | 3 | 4 | 5 =
          engine.typeId === ITEM_IDS.MATTERAGEN_COSMIC
            ? 5
            : engine.typeId === ITEM_IDS.MATTERAGEN_ARCANE
              ? 4
              : engine.typeId === ITEM_IDS.MATTERAGEN_LUMINESCENT
                ? 3
                : engine.typeId === ITEM_IDS.MATTERAGEN_GEOMINERAL
                  ? 2
                  : 1;
        const xpGain = 15 * engLevel;
        const gemBonus = 10 * engLevel;
        const gemDrops = this.spawnSortedGemDrops(live, gemBonus, tx, ty, 'gen');
        spawnedEngineDrops.push(...gemDrops);

        const leveled = addXp(account.level, account.xp, xpGain);
        account.level = leveled.level;
        account.xp = leveled.xp;
        playerState.level = account.level;

        const farmMasteryGain = Math.max(6, branchTier * 8);
        const mRes = addMasteryXp(
          account.farmablockMasteryLevel,
          account.farmablockMasteryXp,
          farmMasteryGain,
          'farmablock'
        );
        account.farmablockMasteryLevel = mRes.level;
        account.farmablockMasteryXp = mRes.xp;

        const tokenEarned = this.tryAwardCoreToken(live, account, {
          kind: 'matteragen_harvest',
          branchTier,
          level: engLevel,
        });
        const worldXpUpdate = this.awardWorldXp(live, account, 10 * engLevel);

        engine.isReady = false;
        engine.storedDrops = [];
        engine.lastHarvestMs = now;
        live.damage.delete(key);
        live.state.revision += 1;
        live.dirty = true;
        this.saveWorld(live);
        this.savePlayer(account);
        const eDef = getItemDef(engine.typeId);
        return {
          ok: true,
          broken: false,
          layer: 'fg',
          hits: 0,
          maxHits: 1,
          drops: spawnedEngineDrops,
          xpGained: xpGain,
          gemsGained: gemBonus,
          worldXpUpdate,
          notice: `Harvested ${totalBlocksDropped} blocks & +${gemBonus} Gems from ${eDef?.name ?? 'Generator'}${tokenEarned ? ' (+1 Core Token!)' : ''}! Next synthesis cycle started.`,
        };
      }
      const atm = live.state.atmMachines?.[key];
      if (atm && atm.isReady && !effectiveAdminEdit) {
        const stored = Math.max(5, Math.min(125, Math.round(atm.storedGems || 0)));
        const atmGemDrops = this.spawnSortedGemDrops(live, stored, tx, ty, 'atm');

        const leveled = addXp(account.level, account.xp, 12);
        account.level = leveled.level;
        account.xp = leveled.xp;
        playerState.level = account.level;
        const tokenEarned = this.tryAwardCoreToken(live, account, { kind: 'atm_harvest' });
        const worldXpUpdate = this.awardWorldXp(live, account, 8);

        atm.isReady = false;
        atm.storedGems = 0;
        atm.lastHarvestMs = now;
        atm.intervalMs = rollAtmIntervalMs();
        live.damage.delete(key);
        live.state.revision += 1;
        live.dirty = true;
        this.saveWorld(live);
        this.savePlayer(account);
        return {
          ok: true,
          broken: false,
          layer: 'fg',
          hits: 0,
          maxHits: 1,
          drops: atmGemDrops,
          xpGained: 12,
          gemsGained: stored,
          worldXpUpdate,
          notice: `Collected ${stored} Gems from ATM Machine${tokenEarned ? ' (+1 Core Token transferred to WorldCore!)' : ''}! Next payout cycle started.`,
        };
      }
      targetDef = getEffectiveItemDef(live.state.fg[idx], this.gameConfig);
      maxHits = effectiveAdminEdit ? 1 : Math.max(1, targetDef?.hardness ?? 3);
    } else {
      targetDef = getEffectiveItemDef(live.state.bg[idx], this.gameConfig);
      maxHits = effectiveAdminEdit ? 1 : Math.max(1, targetDef?.hardness ?? 2);
    }

    const hitDamage = effectiveAdminEdit
      ? 1
      : check.layer === 'plant'
        ? 1
        : toolPower + (breakSpeedBuff > 0 && Math.random() < 0.3 ? 1 : 0);

    const existing = live.damage.get(key);
    const hits =
      existing && existing.layer === check.layer && now - existing.lastHitAt < 4000
        ? existing.hits + hitDamage
        : hitDamage;

    if (hits < maxHits) {
      live.damage.set(key, { hits, lastHitAt: now, layer: check.layer });
      return {
        ok: true,
        broken: false,
        layer: check.layer,
        hits: Math.min(maxHits, hits),
        maxHits,
        drops: [],
        xpGained: 0,
        gemsGained: 0,
      };
    }

    // Tile broken!
    live.damage.delete(key);
    live.state.revision += 1;
    const spawnedDrops: WorldDrop[] = [];
    let xpGained = targetDef?.xpValue ?? 1;
    let gemsGained = 0;
    let notice: string | undefined;
    const isMineShaft = live.state.worldKind === 'mine_shaft';
    const suppressDrops = false;

    let tokenSource: CoreTokenSource = { kind: 'block_break' };
    if (check.layer === 'plant') {
      const plant = live.state.plants[key];
      const growth = getPlantGrowthState(plant, now);
      delete live.state.plants[key];
      if (live.state.seedPots?.[key]) {
        live.state.seedPots[key].hasPlant = false;
      }
      if (!suppressDrops) {
        if (growth.stage === 'mature' && targetDef?.producesTileId) {
          account.stats.treesHarvested = (account.stats.treesHarvested ?? 0) + 1;
          if (isCropSeed(plant.seedId)) {
            const cropIdx = CROP_SPECS.findIndex((c) => c.seedId === plant.seedId);
            const cropTier = Math.max(1, Math.min(6, cropIdx >= 0 ? cropIdx + 1 : 1)) as 1 | 2 | 3 | 4 | 5 | 6;
            tokenSource = { kind: 'soil_crop', tier: cropTier };
            // Harvesting a mature Crop plant does NOT drop items directly — instead it spawns the relative Crop Block in place!
            live.state.fg[idx] = targetDef.producesTileId;
            xpGained = targetDef.xpValue ?? 4;
            gemsGained = 0;
            const blockDef = getItemDef(targetDef.producesTileId);
            notice = `${blockDef?.name ?? 'Crop Block'} ripened! Mine it to harvest fresh crops.`;
          } else {
            const producedDef = getEffectiveItemDef(targetDef.producesTileId, this.gameConfig);
            const farmTier = (targetDef.farmableTier ?? producedDef?.farmableTier ?? 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
            tokenSource = { kind: 'farmable_harvest', tier: farmTier };
            for (const reward of rollTreeHarvestRewards(plant.seedId, targetDef, luckPct)) {
              spawnedDrops.push(this.createDrop(live, reward.itemId, reward.qty, tx, ty, spawnedDrops.length));
            }
            if (!isMineShaft) {
              gemsGained =
                farmTier > 0
                  ? farmTier * 3 + Math.floor(Math.random() * (farmTier * 2 + 3))
                  : 2 + Math.floor(Math.random() * 4);
            }
            xpGained += 4;
          }
        } else {
          spawnedDrops.push(this.createDrop(live, plant.seedId, 1, tx, ty, spawnedDrops.length));
        }
      }
    } else if (check.layer === 'fg') {
      const prevFg = live.state.fg[idx];
      if (isCropBlock(prevFg)) {
        const cropIdx = CROP_SPECS.findIndex((c) => c.blockId === prevFg);
        const cropTier = Math.max(1, Math.min(6, cropIdx >= 0 ? cropIdx + 1 : 1)) as 1 | 2 | 3 | 4 | 5 | 6;
        tokenSource = { kind: 'soil_crop', tier: cropTier };
      } else if (targetDef?.farmableTier) {
        tokenSource = { kind: 'farmable_harvest', tier: targetDef.farmableTier };
      }
      live.state.fg[idx] = ITEM_IDS.AIR;
      if (live.state.fluidType && live.state.fluidLevel) {
        live.state.fluidType[idx] = 0;
        live.state.fluidLevel[idx] = 0;
      }
      if (!suppressDrops) {
        account.stats.blocksBroken = (account.stats.blocksBroken ?? 0) + 1;
      }

      if (
        prevFg === ITEM_IDS.COAL_VEIN ||
        prevFg === ITEM_IDS.COPPER_VEIN ||
        prevFg === ITEM_IDS.IRON_VEIN ||
        prevFg === ITEM_IDS.CRYSTAL_ORE ||
        prevFg === ITEM_IDS.OBSIDIAN_VEIN
      ) {
        if (!suppressDrops) {
          account.stats.oresMined = (account.stats.oresMined ?? 0) + 1;
        }
      }

      if (getShareLockSpec(prevFg) && live.state.shareLocks) {
        delete live.state.shareLocks[key];
      }
      if (prevFg === ITEM_IDS.VENDING_MACHINE && live.state.vendingMachines) {
        delete live.state.vendingMachines[key];
      }
      if (prevFg === ITEM_IDS.STONE_FURNACE && live.state.furnaces) {
        delete live.state.furnaces[key];
      }
      if (getItemDef(prevFg)?.key.includes('sign') && live.state.signs) {
        delete live.state.signs[key];
      }
      if (isDoorBlock(prevFg) && live.state.doorLinks) {
        delete live.state.doorLinks[key];
      }
      if (live.state.matteragenEngines?.[key]) {
        delete live.state.matteragenEngines[key];
      }
      if (live.state.atmMachines?.[key]) {
        delete live.state.atmMachines[key];
      }
      if (prevFg === ITEM_IDS.SEED_POT && live.state.seedPots) {
        delete live.state.seedPots[key];
      }
      if (prevFg === ITEM_IDS.DISPLAY_BLOCK && live.state.displayBlocks) {
        delete live.state.displayBlocks[key];
      }

      this.enqueueFluidNeighbors(live, tx, ty);

      if (prevFg === ITEM_IDS.STARTER_LOOTBOX) {
        if (!account.hasClaimedStarterLootbox) {
          account.hasClaimedStarterLootbox = true;
          if (!account.inventory.some((s) => s.itemId === ITEM_IDS.FARMING_HOE && s.qty >= 1)) {
            this.addInventory(account, ITEM_IDS.FARMING_HOE, 1);
          }
          this.addInventory(account, ITEM_IDS.GP_DIRT, 25);
          this.addInventory(account, ITEM_IDS.CROP_SEED_RADISH, 3);
          notice =
            'Starter Supply Lootbox opened! Claimed 1× Farming Hoe, 25× Dirt Block & 3× Radish Seed.';
        } else {
          notice = 'Starter Supply Lootbox was already claimed on your account.';
        }
      } else if (!suppressDrops && targetDef?.drops) {
        for (const d of targetDef.drops) {
          const dropDef = getItemDef(d.itemId);
          if (dropDef?.category === 'seed' && !isFarmableSeed(d.itemId) && !isCropSeed(d.itemId)) continue;
          const effChance = isCropBlock(prevFg) ? d.chance : Math.min(1, d.chance * bonusMultiplier);
          if (Math.random() <= effChance) {
            let qty = d.minQty + Math.floor(Math.random() * (d.maxQty - d.minQty + 1));
            if (!isCropBlock(prevFg) && isMineShaft && pickaxeBonusChance > 0 && Math.random() < pickaxeBonusChance) {
              qty += 1;
            }
            if (qty > 0) {
              spawnedDrops.push(this.createDrop(live, d.itemId, qty, tx, ty, spawnedDrops.length));
            }
          }
        }
      }
      const isFarmableBlock = targetDef?.category === 'farmable' || Boolean(targetDef?.farmableTier);
      const farmSpec = getFarmableSpec(prevFg);
      const effectiveGemChance = isFarmableBlock
        ? Math.max(0.92, this.gameConfig.mechanics.globalGemDropChance)
        : this.gameConfig.mechanics.globalGemDropChance;
      if (!suppressDrops && !isMineShaft && targetDef && targetDef.gemValue > 0 && Math.random() <= effectiveGemChance) {
        if (farmSpec) {
          const minGems = Math.max(1, farmSpec.minGemDrop);
          const maxGems = Math.max(minGems, farmSpec.maxGemDrop);
          gemsGained = minGems + Math.floor(Math.random() * (maxGems - minGems + 1));
        } else if (isFarmableBlock) {
          const minGems = Math.max(2, Math.ceil(targetDef.gemValue * 0.45));
          const span = Math.max(1, targetDef.gemValue - minGems + 1);
          gemsGained = minGems + Math.floor(Math.random() * span);
        } else {
          gemsGained = 1 + Math.floor(Math.random() * targetDef.gemValue);
        }
      }

      // Decrement Pickaxe durability on foreground break
      if (usedPickaxeSlot && typeof usedPickaxeSlot.durability === 'number') {
        usedPickaxeSlot.durability = Math.max(0, usedPickaxeSlot.durability - 1);
        if (usedPickaxeSlot.durability === 0) {
          const pName = getItemDef(usedPickaxeSlot.itemId)?.name ?? 'Pickaxe';
          notice = `${pName} reached 0 durability! Repair it at any Stone Furnace.`;
        }
      }
    } else {
      const prevBg = live.state.bg[idx];
      if (isDoorBlock(prevBg) && live.state.doorLinks) {
        delete live.state.doorLinks[key];
      }
      if (prevBg === ITEM_IDS.VAULTBOX && live.state.vaultboxes?.[key]) {
        delete live.state.vaultboxes[key];
      }
      if (prevBg === ITEM_IDS.GUESTBOOK && live.state.guestbooks?.[key]) {
        delete live.state.guestbooks[key];
      }
      if (prevBg === ITEM_IDS.FISH_ARCHIVE && live.state.fishArchives?.[key]) {
        delete live.state.fishArchives[key];
      }
      live.state.bg[idx] = ITEM_IDS.BG_SKY;
      if (!suppressDrops) {
        account.stats.blocksBroken = (account.stats.blocksBroken ?? 0) + 1;
        if (targetDef?.drops) {
          for (const d of targetDef.drops) {
            if (Math.random() <= Math.min(1, d.chance * (1 + luckPct / 100))) {
              const qty = d.minQty + Math.floor(Math.random() * (d.maxQty - d.minQty + 1));
              if (qty > 0) {
                spawnedDrops.push(this.createDrop(live, d.itemId, qty, tx, ty, spawnedDrops.length));
              }
            }
          }
        }
        if (
          !isMineShaft &&
          targetDef &&
          targetDef.gemValue > 0 &&
          Math.random() <= this.gameConfig.mechanics.globalGemDropChance * 0.5
        ) {
          gemsGained = 1 + Math.floor(Math.random() * targetDef.gemValue);
        }
      }
    }

    if (gemsGained > 0) {
      const gemDrops = this.spawnSortedGemDrops(live, gemsGained, tx, ty, 'blk');
      spawnedDrops.push(...gemDrops);
    }

    const leveled = addXp(account.level, account.xp, xpGained);
    account.level = leveled.level;
    account.xp = leveled.xp;
    playerState.level = account.level;

    // Grant Crop Mastery or Farmablock Mastery XP
    if (!suppressDrops) {
      if (tokenSource.kind === 'soil_crop') {
        const cropMasteryGain = Math.max(4, tokenSource.tier * 6);
        const mRes = addMasteryXp(account.cropMasteryLevel, account.cropMasteryXp, cropMasteryGain, 'crop');
        account.cropMasteryLevel = mRes.level;
        account.cropMasteryXp = mRes.xp;
        if (mRes.leveledUp) {
          notice = notice
            ? `${notice} Crop Mastery Lv.${mRes.level}!`
            : `Crop Mastery reached Lv.${mRes.level}!`;
        }
      } else if (tokenSource.kind === 'farmable_harvest') {
        const farmMasteryGain = Math.max(4, tokenSource.tier * 5);
        const mRes = addMasteryXp(
          account.farmablockMasteryLevel,
          account.farmablockMasteryXp,
          farmMasteryGain,
          'farmablock'
        );
        account.farmablockMasteryLevel = mRes.level;
        account.farmablockMasteryXp = mRes.xp;
        if (mRes.leveledUp) {
          notice = notice
            ? `${notice} Farmablock Mastery Lv.${mRes.level}!`
            : `Farmablock Mastery reached Lv.${mRes.level}!`;
        }
      }
      const tokenEarned = this.tryAwardCoreToken(live, account, tokenSource);
      if (tokenEarned) {
        notice = notice
          ? `${notice} (+1 Core Token transferred to WorldCore!)`
          : '+1 Core Token earned and stored in WorldCore!';
      }
    }
    const worldXpGain = suppressDrops ? 0 : (targetDef?.worldXpValue ?? Math.max(1, xpGained));
    const worldXpUpdate = this.awardWorldXp(live, account, worldXpGain);

    this.scheduleWorldSave(live);
    this.savePlayer(account);

    return {
      ok: true,
      broken: true,
      layer: check.layer,
      hits: maxHits,
      maxHits,
      drops: spawnedDrops,
      xpGained,
      gemsGained: 0,
      worldXpUpdate,
      notice,
    };
  }

  handlePlowTile(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    adminEdit = false
  ):
    | {
        ok: true;
        worldXpUpdate?: { worldXp: number; worldLevel: number; coreTokens: number; leveledUp: boolean } | null;
        notice?: string;
      }
    | { ok: false; reason?: string } {
    const effectiveAdminEdit = account.role === 'admin' && Boolean(adminEdit);
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false };

    if (!effectiveAdminEdit) {
      const hasHoe = account.inventory.some((s) => s.itemId === ITEM_IDS.FARMING_HOE && s.qty >= 1);
      if (!hasHoe) {
        return { ok: false, reason: 'You need a Farming Hoe to plow Dirt Soil.' };
      }
    }

    const reach = effectiveAdminEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;
    const check = canPlowTile(
      live.state,
      { id: account.id, x: playerState.x, y: playerState.y, adminWorldEdit: effectiveAdminEdit },
      tx,
      ty,
      reach
    );
    if (!check.ok) {
      return { ok: false, reason: check.reason };
    }

    const idx = tileIndexIn(live.state, tx, ty);
    live.state.fg[idx] = ITEM_IDS.PLOWED_DIRT_SOIL;
    live.state.revision += 1;

    const leveled = addXp(account.level, account.xp, 1);
    account.level = leveled.level;
    account.xp = leveled.xp;
    playerState.level = account.level;
    const tokenEarned = this.tryAwardCoreToken(live, account, { kind: 'plow_soil' });
    const worldXpUpdate = this.awardWorldXp(live, account, 1);

    this.scheduleWorldSave(live);
    this.savePlayer(account);
    return {
      ok: true,
      worldXpUpdate,
      notice: tokenEarned ? '+1 Core Token earned and stored in WorldCore!' : undefined,
    };
  }

  private compactVaultboxSlots(slots?: (VaultboxSlot | null)[]): (VaultboxSlot | null)[] {
    const expanded: VaultboxSlot[] = [];
    for (const s of slots ?? []) {
      if (!s || s.qty <= 0) continue;
      if (isFishItem(s.itemId) || s.fishInstanceId) {
        const count = Math.max(1, Math.min(VAULTBOX_SLOT_COUNT, Math.floor(s.qty || 1)));
        const speciesDef = this.gameConfig.fishing.system.depths
          .flatMap((d) => d.species)
          .find((sp) => sp.itemId === s.itemId);
        const defaultWeight = speciesDef
          ? Math.round((speciesDef.minWeightGrams + speciesDef.maxWeightGrams) / 2)
          : 500;
        const wt = Math.max(1, Math.round(s.fishWeightGrams ?? defaultWeight));
        for (let i = 0; i < count; i++) {
          if (expanded.length >= VAULTBOX_SLOT_COUNT) break;
          expanded.push({
            itemId: s.itemId,
            qty: 1,
            fishInstanceId: i === 0 && s.fishInstanceId ? s.fishInstanceId : crypto.randomUUID(),
            fishWeightGrams: wt,
            fishSizeTier: s.fishSizeTier ?? 'medium',
            caughtDepth: s.caughtDepth ?? speciesDef?.depth ?? 1,
            fishGemValue: getIndividualFishGemValue(
              s.itemId,
              wt,
              s.fishGemValue,
              this.gameConfig.fishing.system
            ),
          });
        }
      } else {
        expanded.push(s);
      }
    }
    const compacted: (VaultboxSlot | null)[] = expanded.slice(0, VAULTBOX_SLOT_COUNT);
    while (compacted.length < VAULTBOX_SLOT_COUNT) {
      compacted.push(null);
    }
    return compacted;
  }

  private playerHasFarmingHoeAnywhere(account: PlayerAccount): boolean {
    if (account.inventory.some((s) => s.itemId === ITEM_IDS.FARMING_HOE && s.qty >= 1)) {
      return true;
    }
    for (const live of this.worlds.values()) {
      for (const vb of Object.values(live.state.vaultboxes ?? {})) {
        const effectiveOwnerId = live.state.worldLock?.ownerId ?? vb.ownerId;
        if (effectiveOwnerId === account.id && vb.slots.some((s) => s?.itemId === ITEM_IDS.FARMING_HOE && s.qty >= 1)) {
          return true;
        }
      }
    }
    return false;
  }

  handleVendorAction(
    account: PlayerAccount,
    opts: {
      action:
        | 'reclaim_hoe'
        | 'buy_hoe'
        | 'buy_seed'
        | 'sell_crop'
        | 'sell_all_crops'
        | 'sell_cart'
        | 'buy_pixobyte';
      itemId?: number;
      qty?: number;
      currency?: 'gems' | 'alterbits' | 'digibits';
      cart?: Array<{ itemId: number; qty: number }>;
    }
  ): { ok: true; notice: string } | { ok: false; message: string } {
    account.alterbits = Math.max(0, Math.floor(Number(account.alterbits ?? 0)));

    if (opts.action === 'reclaim_hoe') {
      if (this.playerHasFarmingHoeAnywhere(account)) {
        return { ok: false, message: 'You already have a Farming Hoe in your Backpack or Vaultbox.' };
      }
      if (!account.hasClaimedStarterLootbox) {
        return {
          ok: false,
          message: 'Conjure your personal 50×40 world at the Realm Steward and break your Starter Supply Lootbox first!',
        };
      }
      this.addInventory(account, ITEM_IDS.FARMING_HOE, 1);
      this.savePlayer(account);
      return { ok: true, notice: 'Reclaimed replacement Farming Hoe (0 Digibits)!' };
    }

    if (opts.action === 'buy_hoe') {
      return {
        ok: false,
        message: 'Farming Hoes are not sold in the Fresh Greens Market.',
      };
    }

    if (opts.action === 'buy_seed') {
      const seedId = Number(opts.itemId ?? 0);
      const qty = Math.max(1, Math.min(200, Math.floor(Number(opts.qty ?? 1))));
      if (!isCropSeed(seedId)) {
        return { ok: false, message: 'Invalid Crop Seed selected.' };
      }
      const spec = getCropSpec(seedId);
      const def = getItemDef(seedId);
      if (!spec || !def) {
        return { ok: false, message: 'Unknown Crop Seed.' };
      }
      const reqCropLv = getCropMasteryRequiredLevel(seedId);
      if (account.cropMasteryLevel < reqCropLv) {
        return {
          ok: false,
          message: `Requires Crop Mastery Lv.${reqCropLv} to unlock ${def.name}.`,
        };
      }
      const fitCheck = this.canFitInventory(account, [{ itemId: seedId, qty }]);
      if (!fitCheck.ok) {
        return { ok: false, message: fitCheck.reason };
      }
      if (opts.currency === 'gems') {
        return { ok: false, message: 'Fresh Greens Market trades exclusively in Digibits.' };
      }
      const totalDb = spec.seedAlterbitPrice * qty;
      if (account.alterbits < totalDb) {
        return { ok: false, message: `Need ${totalDb} Digibits to buy ${qty}× ${def.name}.` };
      }
      account.alterbits -= totalDb;
      this.addInventory(account, seedId, qty);
      this.savePlayer(account);
      return { ok: true, notice: `Bought ${qty}× ${def.name} for ${totalDb} Digibits!` };
    }

    if (opts.action === 'sell_crop') {
      const cropId = Number(opts.itemId ?? 0);
      if (!isCropItem(cropId)) {
        return { ok: false, message: 'Only harvested crops can be sold to the Fresh Greens Vendor.' };
      }
      const slot = account.inventory.find((s) => s.itemId === cropId && s.qty > 0);
      if (!slot) {
        return { ok: false, message: 'You do not have any of that crop in your inventory.' };
      }
      const sellQty = Math.max(1, Math.min(slot.qty, Math.floor(Number(opts.qty ?? slot.qty))));
      const spec = getCropSpec(cropId);
      const def = getItemDef(cropId);
      const unitDb = spec?.sellAlterbits ?? def?.cropSellAlterbits ?? 2;
      if (!this.consumeInventory(account, cropId, sellQty)) {
        return { ok: false, message: 'Could not deduct crops from inventory.' };
      }
      const earnedDb = sellQty * unitDb;
      account.alterbits += earnedDb;
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Sold ${sellQty}× ${def?.name ?? 'Crop'} for +${earnedDb} Digibits!`,
      };
    }

    if (opts.action === 'sell_cart') {
      const entries = Array.isArray(opts.cart) ? opts.cart : [];
      if (entries.length === 0) {
        return { ok: false, message: 'Your selling cart is empty.' };
      }
      let totalCropsSold = 0;
      let totalDbEarned = 0;
      for (const entry of entries) {
        const cropId = Number(entry?.itemId ?? 0);
        const reqQty = Math.floor(Number(entry?.qty ?? 0));
        if (!isCropItem(cropId) || reqQty <= 0) continue;
        const slot = account.inventory.find((s) => s.itemId === cropId && s.qty > 0);
        if (!slot) continue;
        const sellQty = Math.min(slot.qty, reqQty);
        const spec = getCropSpec(cropId);
        const def = getItemDef(cropId);
        const unitDb = spec?.sellAlterbits ?? def?.cropSellAlterbits ?? 2;
        if (this.consumeInventory(account, cropId, sellQty)) {
          totalCropsSold += sellQty;
          totalDbEarned += sellQty * unitDb;
        }
      }
      if (totalCropsSold === 0) {
        return { ok: false, message: 'No matching crops in your inventory to sell.' };
      }
      account.alterbits += totalDbEarned;
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Sold ${totalCropsSold} harvested crops for +${totalDbEarned} Digibits!`,
      };
    }

    if (opts.action === 'sell_all_crops') {
      let totalCropsSold = 0;
      let totalDbEarned = 0;
      const cropSlots = account.inventory.filter((s) => isCropItem(s.itemId) && s.qty > 0);
      if (cropSlots.length === 0) {
        return { ok: false, message: 'No harvested crops in your inventory to sell.' };
      }
      for (const s of cropSlots) {
        const qty = s.qty;
        const spec = getCropSpec(s.itemId);
        const def = getItemDef(s.itemId);
        const unitDb = spec?.sellAlterbits ?? def?.cropSellAlterbits ?? 2;
        if (this.consumeInventory(account, s.itemId, qty)) {
          totalCropsSold += qty;
          totalDbEarned += qty * unitDb;
        }
      }
      account.alterbits += totalDbEarned;
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Sold ${totalCropsSold} harvested crops for +${totalDbEarned} Digibits!`,
      };
    }

    if (opts.action === 'buy_pixobyte') {
      const qty = Math.max(1, Math.min(1000, Math.floor(Number(opts.qty ?? 1))));
      const snapshot = getPixostaticMarketSnapshot(Date.now());
      const unitCost = snapshot.currentRate;
      const totalDb = unitCost * qty;
      const curDb = Math.max(0, Math.floor(Number(account.alterbits ?? 0)));
      if (curDb < totalDb) {
        return {
          ok: false,
          message: `Need ${totalDb.toLocaleString()} Digibits to merge ${qty}× Pixobyte (Rate: ${unitCost.toLocaleString()} DB/PB).`,
        };
      }
      account.alterbits = curDb - totalDb;
      account.pixobytes = Math.max(0, Math.floor(Number(account.pixobytes ?? 0))) + qty;
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Merged ${qty}× Pixobyte for ${totalDb.toLocaleString()} Digibits (@ ${unitCost.toLocaleString()} DB/PB)!`,
      };
    }

    return { ok: false, message: 'Unknown vendor action.' };
  }

  private createDrop(
    live: LiveWorld,
    itemId: number,
    qty: number,
    tx: number,
    ty: number,
    slotIndex = 0
  ): WorldDrop {
    const maxStack = Math.max(1, getItemDef(itemId)?.stackLimit ?? 99);
    const originX = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const originY = ty * TILE_SIZE + TILE_SIZE * 0.5;
    let remaining = Math.max(1, Math.floor(qty));
    let firstDrop: WorldDrop | undefined;
    let existingInTileCount = 0;
    // Merge identical item drops strictly within their exact tile of origin (tx, ty).
    for (const existing of live.drops.values()) {
      const existingTx = Math.floor(existing.x / TILE_SIZE);
      const existingTy = Math.floor(existing.y / TILE_SIZE);
      if (existingTx !== tx || existingTy !== ty) continue;
      existingInTileCount += 1;
      if (existing.isGem || existing.itemId !== itemId) continue;
      const room = Math.max(0, maxStack - existing.qty);
      if (room <= 0) continue;
      const added = Math.min(room, remaining);
      existing.qty += added;
      remaining -= added;
      firstDrop ??= existing;
      if (remaining <= 0) return firstDrop;
    }
    // Keep any overflow-split drop offsets clamped cleanly inside the origin tile [tx*TILE_SIZE, (tx+1)*TILE_SIZE)
    const offsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [-9, -5],
      [9, -5],
      [-8, 8],
      [8, 8],
      [0, -9],
      [-10, 2],
      [10, 2],
      [-5, 10],
      [5, -9],
    ];
    let created = 0;
    const baseSlot = Math.max(slotIndex, existingInTileCount);
    const minTileX = tx * TILE_SIZE + 8;
    const maxTileX = (tx + 1) * TILE_SIZE - 8;
    const minTileY = ty * TILE_SIZE + 8;
    const maxTileY = (ty + 1) * TILE_SIZE - 8;
    while (remaining > 0) {
      const [ox, oy] = offsets[(baseSlot + created) % offsets.length];
      const stackQty = Math.min(maxStack, remaining);
      const clampedX = Math.max(minTileX, Math.min(maxTileX, originX + ox + (created > 0 ? created * 2 : 0)));
      const clampedY = Math.max(minTileY, Math.min(maxTileY, originY + oy));
      const drop: WorldDrop = {
        id: `drp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        itemId,
        qty: stackQty,
        x: clampedX,
        y: clampedY,
      };
      live.drops.set(drop.id, drop);
      firstDrop ??= drop;
      remaining -= stackQty;
      created += 1;
    }
    return firstDrop!;
  }

  /**
   * Automatically decomposes totalGems into exact denomination drops (100, 50, 10, 5, 1)
   * and spawns each gem at a randomized coordinate within its exact origin tile (tx, ty).
   */
  public spawnSortedGemDrops(
    live: LiveWorld,
    totalGems: number,
    tx: number,
    ty: number,
    tag = 'gem'
  ): WorldDrop[] {
    const denoms = decomposeGemValue(totalGems);
    if (denoms.length === 0) return [];

    const spawned: WorldDrop[] = [];
    const batchPositions: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < denoms.length; i++) {
      const denom = denoms[i];
      const pos = rollGemDropPositionInTile(tx, ty, batchPositions);
      batchPositions.push(pos);
      const gemDrop: WorldDrop = {
        id: `gem_${Date.now()}_${tag}_${i}_${Math.random().toString(36).slice(2, 7)}`,
        itemId: 0,
        qty: denom,
        x: pos.x,
        y: pos.y,
        isGem: true,
      };
      live.drops.set(gemDrop.id, gemDrop);
      spawned.push(gemDrop);
    }
    return spawned;
  }

  handlePlaceTile(
    live: LiveWorld,
    account: PlayerAccount,
    itemId: number,
    tx: number,
    ty: number,
    adminEdit = false
  ): { ok: true; layer: 'fg' | 'bg' | 'seed' | 'fluid'; notice?: string } | { ok: false; reason?: string } {
    const effectiveAdminEdit = account.role === 'admin' && Boolean(adminEdit);
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false };

    const hasItemInInventory = account.inventory.some((s) => s.itemId === itemId && s.qty >= 1);
    if (!effectiveAdminEdit && !hasItemInInventory) {
      return { ok: false, reason: 'Out of stock in inventory.' };
    }

    const reach = effectiveAdminEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;
    const check = canPlaceTile(
      live.state,
      { id: account.id, x: playerState.x, y: playerState.y, adminWorldEdit: effectiveAdminEdit },
      itemId,
      tx,
      ty,
      reach
    );
    if (!check.ok || !check.layer) {
      return { ok: false, reason: check.reason };
    }

    // Enforce Mastery Level unlocks for planting Crop Seeds & Farmable Seeds
    if (!effectiveAdminEdit && check.layer === 'seed') {
      if (isCropSeed(itemId)) {
        const reqLv = getCropMasteryRequiredLevel(itemId);
        if ((account.cropMasteryLevel ?? 1) < reqLv) {
          return {
            ok: false,
            reason: `Requires Crop Mastery Lv.${reqLv} to sow ${getItemDef(itemId)?.name ?? 'this crop seed'}.`,
          };
        }
      } else if (isFarmableSeed(itemId)) {
        const reqLv = getFarmableMasteryRequiredLevel(itemId);
        if ((account.farmablockMasteryLevel ?? 1) < reqLv) {
          return {
            ok: false,
            reason: `Requires Farmablock Mastery Lv.${reqLv} to plant ${getItemDef(itemId)?.name ?? 'this seed'}.`,
          };
        }
      }
    }

    if (hasItemInInventory && !isSystemWorld(live.state.name)) {
      if (!this.consumeInventory(account, itemId, 1) && !effectiveAdminEdit) {
        return { ok: false, reason: 'Failed to deduct item.' };
      }
    } else if (!effectiveAdminEdit) {
      if (!this.consumeInventory(account, itemId, 1)) {
        return { ok: false, reason: 'Failed to deduct item.' };
      }
    }

    const idx = tileIndexIn(live.state, tx, ty);
    const key = `${tx},${ty}`;
    const now = Date.now();
    let notice: string | undefined;

    if (check.layer === 'bg') {
      live.state.bg[idx] = itemId;
      if (itemId === ITEM_IDS.VAULTBOX) {
        live.state.vaultboxes = live.state.vaultboxes ?? {};
        live.state.vaultboxes[key] = {
          x: tx,
          y: ty,
          ownerId: live.state.worldLock?.ownerId ?? account.id,
          ownerName: live.state.worldLock?.ownerName ?? account.name,
          slots: Array.from({ length: VAULTBOX_SLOT_COUNT }, () => null),
        };
      } else if (itemId === ITEM_IDS.GUESTBOOK) {
        live.state.guestbooks = live.state.guestbooks ?? {};
        live.state.guestbooks[key] = {
          x: tx,
          y: ty,
          ownerId: account.id,
          ownerName: account.name,
          title: `${account.name}'s Guestbook`,
          entries: [],
        };
        notice = 'Guestbook placed! Anyone can leave a message; only you can edit or wipe it.';
      }
      if (!effectiveAdminEdit) account.stats.blocksPlaced = (account.stats.blocksPlaced ?? 0) + 1;
    } else if (check.layer === 'seed') {
      if (!isCropSeed(itemId)) {
        live.state.seedPots = live.state.seedPots ?? {};
        live.state.seedPots[key] = live.state.seedPots[key] ?? { x: tx, y: ty, hasPlant: true, placedAt: now };
        live.state.seedPots[key].hasPlant = true;
      }
      const mult = Math.max(0.1, this.gameConfig.mechanics.growthMultiplier || 1);
      const def = getEffectiveItemDef(itemId, this.gameConfig);
      const growDuration = Math.round((def?.growthTimeMs ?? PLANT_DEFAULT_GROWTH_MS) / mult);
      live.state.plants[key] = {
        x: tx,
        y: ty,
        seedId: itemId,
        plantedAt: now,
        maturityAt: now + growDuration,
        ownerId: account.id,
      };
    } else if (check.layer === 'fluid') {
      ensureFluidArrays(live.state);
      const fType = itemId === ITEM_IDS.ACID_SOURCE ? 2 : 1;
      live.state.fg[idx] = itemId;
      live.state.fluidType![idx] = fType;
      live.state.fluidLevel![idx] = 4;
      if (!effectiveAdminEdit) account.stats.blocksPlaced = (account.stats.blocksPlaced ?? 0) + 1;
      this.enqueueFluidNeighbors(live, tx, ty);
      notice = itemId === ITEM_IDS.ACID_SOURCE ? 'Acid Vat poured!' : 'Water Source placed!';
    } else {
      if (effectiveAdminEdit) this.clearTileMetadata(live, tx, ty);
      live.state.fg[idx] = itemId;
      if (!effectiveAdminEdit) account.stats.blocksPlaced = (account.stats.blocksPlaced ?? 0) + 1;
      this.enqueueFluidNeighbors(live, tx, ty);

      const shareSpec = getShareLockSpec(itemId);
      if (shareSpec) {
        live.state.shareLocks = live.state.shareLocks ?? {};
        live.state.shareLocks[key] = {
          x: tx,
          y: ty,
          itemId,
          width: shareSpec.width,
          height: shareSpec.height,
          ownerId: account.id,
          ownerName: account.name,
          access: {},
        };
        account.stats.locksPlaced = (account.stats.locksPlaced ?? 0) + 1;
        notice = `${shareSpec.name} placed · ${shareSpec.width}×${shareSpec.height} area claimed.`;
      } else if (itemId === ITEM_IDS.VENDING_MACHINE) {
        live.state.vendingMachines = live.state.vendingMachines ?? {};
        live.state.vendingMachines[key] = {
          x: tx,
          y: ty,
          ownerId: account.id,
          ownerName: account.name,
          stockItemId: 0,
          stockQty: 0,
          priceItemId: ITEM_IDS.GP_RED_BRICKS,
          priceQty: 1,
          earningsQty: 0,
        };
        notice = 'Vending Machine placed! Use Tinker Wrench to stock items.';
      } else if (itemId === ITEM_IDS.STONE_FURNACE) {
        live.state.furnaces = live.state.furnaces ?? {};
        live.state.furnaces[key] = {
          x: tx,
          y: ty,
          ownerId: account.id,
          recipeId: null,
          startedAt: null,
          finishesAt: null,
          readyOutputItemId: 0,
          readyOutputQty: 0,
        };
        notice = 'Stone Furnace placed! Wrench it to smelt ores, craft gear, or repair tools.';
      } else if (itemId === ITEM_IDS.SEED_POT) {
        live.state.seedPots = live.state.seedPots ?? {};
        live.state.seedPots[key] = { x: tx, y: ty, hasPlant: false, placedAt: now };
        notice = 'Seed Pot placed! Plant any farmable seed inside it.';
      } else if (itemId >= ITEM_IDS.MATTERAGEN_BOTANICAL && itemId <= ITEM_IDS.MATTERAGEN_COSMIC) {
        live.state.matteragenEngines = live.state.matteragenEngines ?? {};
        live.state.matteragenEngines[key] = {
          x: tx,
          y: ty,
          typeId: itemId,
          level: 1,
          placedAtMs: now,
          lastHarvestMs: now,
          isReady: false,
          storedDrops: [],
        };
        const engDef = getItemDef(itemId);
        notice = `${engDef?.name ?? 'Matteragen Engine'} placed! Synthesis cycle started.`;
      } else if (itemId === ITEM_IDS.ATM_MACHINE) {
        live.state.atmMachines = live.state.atmMachines ?? {};
        live.state.atmMachines[key] = {
          x: tx,
          y: ty,
          ownerId: account.id,
          placedAtMs: now,
          lastHarvestMs: now,
          intervalMs: rollAtmIntervalMs(),
          isReady: false,
          storedGems: 0,
        };
        notice = 'ATM Machine placed! Synthesizing 5–125 Gems (30m–1.5h cycle).';
      } else if (itemId === ITEM_IDS.SCENIC_MODULATOR) {
        notice = 'Scenic Modulator placed! Tap or Wrench it with a Shifter Orb to transform this world\'s scenery.';
      } else if (itemId === ITEM_IDS.DISPLAY_BLOCK) {
        live.state.displayBlocks = live.state.displayBlocks ?? {};
        live.state.displayBlocks[key] = {
          x: tx,
          y: ty,
          ownerId: account.id,
          ownerName: account.name,
          item: null,
        };
        notice = 'Display Block placed! Tap or Wrench it to showcase a single item inside.';
      } else if (getItemDef(itemId)?.key.includes('sign')) {
        live.state.signs = live.state.signs ?? {};
        live.state.signs[key] = `Sign by ${account.name}`;
        notice = 'Signboard placed! Use Tinker Wrench to edit inscription.';
      }
    }

    live.state.revision += 1;
    this.scheduleWorldSave(live);
    this.savePlayer(account);
    return { ok: true, layer: check.layer, notice };
  }

  handlePickupDrop(
    live: LiveWorld,
    account: PlayerAccount,
    dropId: string
  ):
    | { ok: true; drop: WorldDrop; partialRemaining?: number }
    | { ok: false; reason?: string } {
    const drop = live.drops.get(dropId);
    const playerState = live.players.get(account.id);
    if (!drop || !playerState) return { ok: false };

    if (
      drop.droppedByPlayerId === account.id &&
      drop.pickupUnlockAt &&
      Date.now() < drop.pickupUnlockAt
    ) {
      return { ok: false };
    }

    if (!isPlayerTouchingDrop(playerState, drop, 10)) {
      return { ok: false };
    }

    if (drop.isGem) {
      live.drops.delete(dropId);
      account.gems += drop.qty;
      this.savePlayer(account);
      return { ok: true, drop };
    }

    if (drop.fishInstanceId || isFishItem(drop.itemId)) {
      const fishRes = this.addFishInventorySlot(
        account,
        drop.itemId,
        drop.fishWeightGrams ?? 500,
        drop.fishSizeTier ?? 'medium',
        drop.caughtDepth ?? 1,
        drop.fishGemValue,
        drop.fishInstanceId
      );
      if (!fishRes.ok) {
        return { ok: false, reason: fishRes.message };
      }
      live.drops.delete(dropId);
      this.savePlayer(account);
      return { ok: true, drop };
    }

    const res = this.addInventoryPartial(account, drop.itemId, drop.qty);
    if (res.added <= 0) {
      const inWardrobe = isWardrobeItem(drop.itemId);
      const curCount = inWardrobe ? this.getWardrobeSlotCount(account) : this.getBackpackSlotCount(account);
      const maxSlots = inWardrobe ? MAX_WARDROBE_SLOTS : this.getMaxBackpackSlots(account);
      return {
        ok: false,
        reason: `${inWardrobe ? 'Wardrobe' : 'Backpack'} full (${curCount}/${maxSlots}) or stack maxed at ${MAX_INVENTORY_STACK}/500.`,
      };
    }

    if (drop.rodInstanceId || drop.durability !== undefined) {
      const targetSlot = account.inventory.find(
        (s) => s.itemId === drop.itemId && (!s.rodInstanceId || s.rodInstanceId === drop.rodInstanceId)
      );
      if (targetSlot) {
        if (drop.rodInstanceId) targetSlot.rodInstanceId = drop.rodInstanceId;
        if (drop.rodUpgradeLevel) targetSlot.rodUpgradeLevel = drop.rodUpgradeLevel;
        if (drop.rodHandlingQuality) targetSlot.rodHandlingQuality = clampRodHandlingQuality(drop.rodHandlingQuality);
        if (drop.durability !== undefined) targetSlot.durability = drop.durability;
        if (drop.maxDurability !== undefined) targetSlot.maxDurability = drop.maxDurability;
      }
    }

    if (res.remaining > 0) {
      drop.qty = res.remaining;
      this.savePlayer(account);
      return { ok: true, drop, partialRemaining: res.remaining };
    }

    live.drops.delete(dropId);
    this.savePlayer(account);
    return { ok: true, drop };
  }

  handleSplice(
    account: PlayerAccount,
    seedA: number,
    seedB: number
  ): { ok: true; resultSeedId: number; resultName: string } | { ok: false; message: string } {
    const result = resolveSplice(seedA, seedB);
    if (!result) return { ok: false, message: 'No known seed combination for those two seeds.' };

    const slotA = account.inventory.find((s) => s.itemId === seedA);
    const slotB = account.inventory.find((s) => s.itemId === seedB);
    if (seedA === seedB) {
      if (!slotA || slotA.qty < 2) return { ok: false, message: 'Need 2 of that seed.' };
    } else if (!slotA || slotA.qty < 1 || !slotB || slotB.qty < 1) {
      return { ok: false, message: 'Missing required seeds.' };
    }

    this.consumeInventory(account, seedA, 1);
    this.consumeInventory(account, seedB, 1);
    this.addInventory(account, result, 1);
    account.stats.seedsSpliced = (account.stats.seedsSpliced ?? 0) + 1;
    const leveled = addXp(account.level, account.xp, 8);
    account.level = leveled.level;
    account.xp = leveled.xp;
    this.savePlayer(account);
    const resultName = getItemDef(result)?.name ?? 'Hybrid Seed';
    return { ok: true, resultSeedId: result, resultName };
  }

  handleBuyGemStore(
    account: PlayerAccount,
    listingId: string,
    txId: string
  ): { ok: true; notice: string } | { ok: false; message: string } {
    if (!txId || account.processedTxIds.includes(txId)) {
      return { ok: false, message: 'Duplicate transaction ignored.' };
    }
    const storeListings = this.gameConfig.storeListings ?? GEM_STORE_LISTINGS;
    const listing = storeListings.find((l) => l.id === listingId);
    if (!listing) {
      return { ok: false, message: 'Store item not found.' };
    }
    if (account.gems < listing.gemPrice) {
      return { ok: false, message: `Not enough Gems (need ${listing.gemPrice}).` };
    }
    const rolledDrops = listing.randomPool
      ? rollStoreRandomPool(listing.randomPool)
      : [];
    const allGrants = [...listing.grants, ...rolledDrops];
    const fitCheck = this.canFitInventory(account, allGrants);
    if (!fitCheck.ok) {
      return { ok: false, message: fitCheck.reason };
    }

    account.gems -= listing.gemPrice;
    account.processedTxIds.push(txId);
    for (const grant of allGrants) {
      this.addInventory(account, grant.itemId, grant.qty);
    }
    account.stats.storePurchases = (account.stats.storePurchases ?? 0) + 1;
    const leveled = addXp(account.level, account.xp, 5);
    account.level = leveled.level;
    account.xp = leveled.xp;
    this.savePlayer(account);
    if (rolledDrops.length > 0) {
      const rolledSummary = rolledDrops
        .map((d) => `${d.qty}x ${getItemDef(d.itemId)?.name ?? `Item #${d.itemId}`}`)
        .join(', ');
      return {
        ok: true,
        notice: `Purchased ${listing.name}! Bonus drops: ${rolledSummary}`,
      };
    }
    return { ok: true, notice: `Purchased ${listing.name}!` };
  }

  handleConfigureLock(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      addEditorName?: string;
      removeEditorId?: string;
      permissionTargetId?: string;
      permissions?: Partial<ShareLockPermissions>;
    }
  ): { ok: true; shareLock: import('../src/game/worldGen.ts').ShareLockRecord; notice: string } | { ok: false; message: string } {
    const key = `${tx},${ty}`;
    const lock = live.state.shareLocks?.[key];
    if (!lock) return { ok: false, message: 'No Share Lock found at that tile.' };
    if (lock.ownerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: 'Only the world owner can manage Share Lock access.' };
    }

    lock.access = lock.access ?? {};
    if (opts.addEditorName) {
      const target = this.findPlayerByNameOrId(opts.addEditorName);
      if (!target) return { ok: false, message: 'Player not found. Check the exact username.' };
      if (target.id === lock.ownerId) return { ok: false, message: 'You already own this area.' };
      lock.access[target.id] = {
        playerName: target.name,
        permissions: { ...DEFAULT_SHARE_LOCK_PERMISSIONS },
      };
    }
    if (opts.removeEditorId) delete lock.access[opts.removeEditorId];
    if (opts.permissionTargetId && opts.permissions) {
      const existing = lock.access[opts.permissionTargetId];
      if (!existing) return { ok: false, message: 'That player does not have access to this Share Lock.' };
      existing.permissions = { ...DEFAULT_SHARE_LOCK_PERMISSIONS, ...existing.permissions, ...opts.permissions };
    }

    live.state.revision += 1;
    this.saveWorld(live);
    return { ok: true, shareLock: lock, notice: 'Share Lock access updated.' };
  }

  handleConfigureVending(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      action: 'stock' | 'withdraw';
      stockItemId?: number;
      stockQty?: number;
      priceItemId?: number;
      priceQty?: number;
    }
  ): { ok: true; machine: VendingMachineRecord; notice: string } | { ok: false; message: string } {
    const key = `${tx},${ty}`;
    const vm = live.state.vendingMachines?.[key];
    if (!vm) return { ok: false, message: 'Vending Machine not found.' };
    if (vm.ownerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: 'Only the Vending Machine owner can configure it.' };
    }

    if (opts.action === 'withdraw') {
      if (vm.stockQty > 0 && vm.stockItemId > 0) {
        this.addInventory(account, vm.stockItemId, vm.stockQty);
      }
      if (vm.earningsQty > 0 && vm.priceItemId > 0) {
        this.addInventory(account, vm.priceItemId, vm.earningsQty);
      }
      vm.stockItemId = 0;
      vm.stockQty = 0;
      vm.earningsQty = 0;
      live.state.revision += 1;
      this.saveWorld(live);
      this.savePlayer(account);
      return { ok: true, machine: vm, notice: 'Withdrew stock and payment earnings.' };
    }

    // Stocking machine
    const itemId = Number(opts.stockItemId ?? 0);
    const qty = Math.max(1, Math.floor(Number(opts.stockQty ?? 1)));
    const priceItemId = Number(opts.priceItemId ?? ITEM_IDS.GP_RED_BRICKS);
    const priceQty = Math.max(1, Math.floor(Number(opts.priceQty ?? 1)));

    const itemDef = getItemDef(itemId);
    const priceDef = getItemDef(priceItemId);
    if (!itemDef || !itemDef.tradeable) {
      return { ok: false, message: 'Selected item cannot be sold in a Vending Machine.' };
    }
    if (!priceDef || !priceDef.tradeable) {
      return { ok: false, message: 'Invalid payment item.' };
    }
    if (RETIRED_ITEM_IDS.has(priceItemId)) {
      return { ok: false, message: 'Retired items cannot be used as vending prices.' };
    }
    if (vm.stockQty > 0 && (vm.stockItemId !== itemId || vm.priceItemId !== priceItemId)) {
      return { ok: false, message: 'Withdraw existing listing before changing item type.' };
    }

    if (isFishItem(itemId) || isFishItem(priceItemId)) {
      return {
        ok: false,
        message: 'Caught fish have unique individual weights and catch values and cannot be stacked in Vending Machines.',
      };
    }

    if (!this.consumeInventory(account, itemId, qty)) {
      return { ok: false, message: `You do not have ${qty} ${itemDef.name} in your Backpack.` };
    }

    vm.stockItemId = itemId;
    vm.stockQty += qty;
    vm.priceItemId = priceItemId;
    vm.priceQty = priceQty;
    live.state.revision += 1;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      machine: vm,
      notice: `Listed ${vm.stockQty}× ${itemDef.name} for ${priceQty}× ${priceDef.name} each.`,
    };
  }

  handleBuyVending(
    live: LiveWorld,
    buyer: PlayerAccount,
    tx: number,
    ty: number,
    rawUnits: number,
    txId: string
  ): { ok: true; machine: VendingMachineRecord; notice: string } | { ok: false; message: string } {
    if (!txId || buyer.processedTxIds.includes(txId)) {
      return { ok: false, message: 'Duplicate transaction ignored.' };
    }
    const key = `${tx},${ty}`;
    if (buyer.role !== 'admin' && !hasEditPermission(live.state, buyer.id, tx, ty, 'interact')) {
      return { ok: false, message: 'You do not have permission to use this Vending Machine.' };
    }
    const vm = live.state.vendingMachines?.[key];
    if (!vm || vm.stockQty <= 0 || vm.stockItemId <= 0) {
      return { ok: false, message: 'This Vending Machine is out of stock.' };
    }

    const units = Math.max(1, Math.floor(rawUnits));
    if (vm.stockQty < units) {
      return { ok: false, message: `Only ${vm.stockQty} available in stock.` };
    }

    const totalCost = vm.priceQty * units;
    const paymentDef = getItemDef(vm.priceItemId);
    const stockDef = getItemDef(vm.stockItemId);
    if (!paymentDef || !stockDef) {
      return { ok: false, message: 'Invalid machine listing.' };
    }

    const buyerPaySlot = buyer.inventory.find((s) => s.itemId === vm.priceItemId);
    if (!buyerPaySlot || buyerPaySlot.qty < totalCost) {
      return {
        ok: false,
        message: `Need ${totalCost}× ${paymentDef.name} to buy ${units}× ${stockDef.name}.`,
      };
    }

    // Atomic exchange
    if (!this.consumeInventory(buyer, vm.priceItemId, totalCost)) {
      return { ok: false, message: 'Payment deduction failed.' };
    }
    buyer.processedTxIds.push(txId);
    vm.stockQty -= units;
    vm.earningsQty += totalCost;
    this.addInventory(buyer, vm.stockItemId, units);

    buyer.stats.vendingTrades = (buyer.stats.vendingTrades ?? 0) + 1;
    const leveled = addXp(buyer.level, buyer.xp, 6);
    buyer.level = leveled.level;
    buyer.xp = leveled.xp;

    // Also credit seller stats if seller exists
    const seller = this.findPlayerByNameOrId(vm.ownerId);
    if (seller && seller.id !== buyer.id) {
      seller.stats.vendingTrades = (seller.stats.vendingTrades ?? 0) + 1;
      this.savePlayer(seller);
    }

    live.state.revision += 1;
    this.saveWorld(live);
    this.savePlayer(buyer);
    return {
      ok: true,
      machine: vm,
      notice: `Bought ${units}× ${stockDef.name} for ${totalCost}× ${paymentDef.name}!`,
    };
  }

  handleConfigureSign(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    rawText: string
  ): { ok: true; text: string; notice: string } | { ok: false; message: string } {
    if (isSystemWorld(live.state.name) && account.role !== 'admin') {
      return { ok: false, message: 'System world directional signs cannot be modified.' };
    }
    if (account.role !== 'admin' && !hasEditPermission(live.state, account.id, tx, ty, 'interact')) {
      return { ok: false, message: 'You do not have permission to edit this sign.' };
    }
    const idx = tileIndexIn(live.state, tx, ty);
    if (!getItemDef(live.state.fg[idx])?.key.includes('sign')) {
      return { ok: false, message: 'No Signboard at that location.' };
    }
    const cleanText = rawText.trim().slice(0, 80) || 'Empty Sign';
    live.state.signs = live.state.signs ?? {};
    live.state.signs[`${tx},${ty}`] = cleanText;
    live.state.revision += 1;
    this.saveWorld(live);
    return { ok: true, text: cleanText, notice: 'Signboard inscription updated.' };
  }

  handleConfigureFurnace(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: { action: 'craft' | 'collect' | 'repair'; recipeId?: string; toolItemId?: number }
  ): { ok: true; furnace: FurnaceRecord; notice: string } | { ok: false; message: string } {
    if (account.role !== 'admin' && !hasEditPermission(live.state, account.id, tx, ty, 'interact')) {
      return { ok: false, message: 'Protected by Lock.' };
    }
    const key = `${tx},${ty}`;
    const furnace = live.state.furnaces?.[key];
    if (!furnace) return { ok: false, message: 'Stone Furnace not found.' };
    const now = Date.now();

    // Auto-complete finished job if ready
    if (furnace.recipeId && furnace.finishesAt && now >= furnace.finishesAt && furnace.readyOutputItemId === 0) {
      const doneRecipe = FURNACE_RECIPES.find((r) => r.id === furnace.recipeId);
      if (doneRecipe) {
        furnace.readyOutputItemId = doneRecipe.outputItemId;
        furnace.readyOutputQty = doneRecipe.outputQty;
      }
      furnace.recipeId = null;
      furnace.startedAt = null;
      furnace.finishesAt = null;
    }

    if (opts.action === 'collect') {
      if (furnace.readyOutputItemId <= 0 || furnace.readyOutputQty <= 0) {
        if (furnace.recipeId && furnace.finishesAt && now < furnace.finishesAt) {
          const secs = Math.max(1, Math.ceil((furnace.finishesAt - now) / 1000));
          return { ok: false, message: `Smelting in progress (${secs}s left).` };
        }
        return { ok: false, message: 'Furnace output tray is empty.' };
      }
      const outDef = getItemDef(furnace.readyOutputItemId);
      this.addInventory(account, furnace.readyOutputItemId, furnace.readyOutputQty);
      const qty = furnace.readyOutputQty;
      furnace.readyOutputItemId = 0;
      furnace.readyOutputQty = 0;
      account.stats.itemsSmelted = (account.stats.itemsSmelted ?? 0) + 1;
      const leveled = addXp(account.level, account.xp, 8);
      account.level = leveled.level;
      account.xp = leveled.xp;
      const tokenEarned = this.tryAwardCoreToken(live, account, { kind: 'furnace_smelt' });
      this.awardWorldXp(live, account, 4);
      live.state.revision += 1;
      this.saveWorld(live);
      this.savePlayer(account);
      return {
        ok: true,
        furnace,
        notice: `Collected ${qty}× ${outDef?.name ?? 'Crafted Item'}${tokenEarned ? ' (+1 Core Token transferred to WorldCore!)' : ''}!`,
      };
    }

    if (opts.action === 'repair') {
      const slot = account.inventory.find(
        (s) =>
          s.itemId === opts.toolItemId &&
          typeof s.maxDurability === 'number' &&
          (s.durability ?? s.maxDurability) < s.maxDurability
      );
      if (!slot) {
        return { ok: false, message: 'No damaged Pickaxe or Rod selected.' };
      }
      const def = getItemDef(slot.itemId);
      if (!def || !def.repairMaterialId || !def.repairQty) {
        return { ok: false, message: 'Tool does not support furnace repair.' };
      }
      const matDef = getItemDef(def.repairMaterialId);
      if (!this.consumeInventory(account, def.repairMaterialId, def.repairQty)) {
        return {
          ok: false,
          message: `Need ${def.repairQty}× ${matDef?.name ?? 'material'} to repair ${def.name}.`,
        };
      }
      slot.durability = slot.maxDurability;
      this.savePlayer(account);
      return {
        ok: true,
        furnace,
        notice: `Repaired ${def.name} to 100% durability!`,
      };
    }

    // Craft / smelt
    if (furnace.recipeId || furnace.readyOutputItemId > 0) {
      return { ok: false, message: 'Collect or wait for current furnace batch first.' };
    }
    const recipe = FURNACE_RECIPES.find((r) => r.id === opts.recipeId);
    if (!recipe) return { ok: false, message: 'Unknown furnace recipe.' };

    if (recipe.fuelQty > 0) {
      const coalSlot = account.inventory.find((s) => s.itemId === ITEM_IDS.COAL_FUEL);
      if (!coalSlot || coalSlot.qty < recipe.fuelQty) {
        return { ok: false, message: `Need ${recipe.fuelQty}× Coal Fuel to fire this recipe.` };
      }
    }
    for (const inp of recipe.inputs) {
      const s = account.inventory.find((sl) => sl.itemId === inp.itemId);
      if (!s || s.qty < inp.qty) {
        return {
          ok: false,
          message: `Need ${inp.qty}× ${getItemDef(inp.itemId)?.name ?? 'material'}.`,
        };
      }
    }

    if (recipe.fuelQty > 0) {
      this.consumeInventory(account, ITEM_IDS.COAL_FUEL, recipe.fuelQty);
    }
    for (const inp of recipe.inputs) {
      this.consumeInventory(account, inp.itemId, inp.qty);
    }

    furnace.recipeId = recipe.id;
    furnace.startedAt = now;
    furnace.finishesAt = now + recipe.durationMs;
    live.state.revision += 1;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      furnace,
      notice: `Started ${recipe.name} (${Math.round(recipe.durationMs / 1000)}s)...`,
    };
  }

  handleConfigureBfg(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: { action: 'toggle' | 'withdraw' }
  ): { ok: true; bfg: BfgCollectorRecord; notice: string } | { ok: false; message: string } {
    const key = `${tx},${ty}`;
    const bfg = live.state.bfgCollectors?.[key];
    if (!bfg) return { ok: false, message: 'BFG Auto-Collector not found.' };
    const isBfgOwner =
      bfg.ownerId === account.id ||
      live.state.worldLock?.ownerId === account.id ||
      account.role === 'admin';
    const hasSharedInteract = Boolean(live.state.worldLock && hasEditPermission(live.state, account.id, tx, ty, 'interact'));
    if (!isBfgOwner && !hasSharedInteract) {
      return { ok: false, message: 'You do not have permission to interact with this BFG Collector.' };
    }

    if (opts.action === 'toggle') {
      bfg.active = !bfg.active;
      live.state.revision += 1;
      this.saveWorld(live);
      return {
        ok: true,
        bfg,
        notice: `BFG Auto-Collector turned ${bfg.active ? 'ON' : 'OFF'}.`,
      };
    }

    // Withdraw buffered gems and items
    const gems = Math.max(0, Math.floor(bfg.storedGems));
    const items = [...bfg.storedItems];
    if (gems === 0 && items.length === 0) {
      return { ok: false, message: 'BFG Collector storage buffer is empty.' };
    }
    account.gems += gems;
    for (const it of items) {
      this.addInventory(account, it.itemId, it.qty);
    }
    bfg.storedGems = 0;
    bfg.storedItems = [];
    live.state.revision += 1;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      bfg,
      notice: `Withdrew ${gems} Gems and ${items.reduce((s, i) => s + i.qty, 0)} items from BFG!`,
    };
  }

  handleConfigureVaultbox(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      action: 'deposit' | 'withdraw';
      itemId?: number;
      qty?: number;
      slotIndex?: number;
      invIndex?: number;
      rodInstanceId?: string;
      fishInstanceId?: string;
    }
  ): { ok: true; vaultbox: VaultboxRecord; notice: string } | { ok: false; message: string } {
    const key = `${tx},${ty}`;
    const vault = live.state.vaultboxes?.[key];
    if (!vault) return { ok: false, message: 'Vaultbox not found.' };

    // Dynamic per-world ownership verification: tied directly to current world owner
    const effectiveOwnerId = live.state.worldLock?.ownerId ?? vault.ownerId;
    const effectiveOwnerName = live.state.worldLock?.ownerName ?? vault.ownerName;
    if (effectiveOwnerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: `Locked: Only ${effectiveOwnerName} can access this Vaultbox.` };
    }
    vault.ownerId = effectiveOwnerId;
    vault.ownerName = effectiveOwnerName;

    // Keep stored slots compacted cleanly (max VAULTBOX_SLOT_COUNT = 6 tiles)
    vault.slots = this.compactVaultboxSlots(vault.slots);

    if (opts.action === 'withdraw') {
      const slotIdx = Number(opts.slotIndex);
      if (!Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= VAULTBOX_SLOT_COUNT) {
        return { ok: false, message: 'Invalid Vaultbox storage tile.' };
      }
      const stored = vault.slots[slotIdx];
      if (!stored || stored.qty <= 0) {
        return { ok: false, message: 'Selected storage tile is already empty.' };
      }
      const def = getItemDef(stored.itemId);
      const isFish = Boolean(isFishItem(stored.itemId) || stored.fishInstanceId);
      const isUniqueGear = Boolean(def?.maxDurability || def?.toolKind === 'rod' || isFish);
      if (isUniqueGear) {
        const inWardrobe = isWardrobeItem(stored.itemId);
        const curUsed = inWardrobe ? this.getWardrobeSlotCount(account) : this.getBackpackSlotCount(account);
        const maxSlots = inWardrobe ? MAX_WARDROBE_SLOTS : this.getMaxBackpackSlots(account);
        if (curUsed >= maxSlots) {
          return {
            ok: false,
            message: `${inWardrobe ? 'Wardrobe' : 'Backpack'} is full (${maxSlots}/${maxSlots} slots)! Free a slot first.`,
          };
        }

        if (isFish) {
          const wt = Math.max(1, Math.round(stored.fishWeightGrams ?? 500));
          const gemVal = getIndividualFishGemValue(
            stored.itemId,
            wt,
            stored.fishGemValue,
            this.gameConfig.fishing.system
          );
          account.inventory.push({
            itemId: stored.itemId,
            qty: 1,
            fishInstanceId: stored.fishInstanceId || crypto.randomUUID(),
            fishWeightGrams: wt,
            fishSizeTier: stored.fishSizeTier ?? 'medium',
            caughtDepth: stored.caughtDepth ?? def?.fishDepth ?? 1,
            fishGemValue: gemVal,
          });
        } else {
          account.inventory.push({ ...stored, qty: 1 });
        }
        account.inventory = sortInventorySlots(account.inventory);

        if (stored.qty > 1) {
          stored.qty -= 1;
          if (isFish) stored.fishInstanceId = crypto.randomUUID();
        } else {
          vault.slots[slotIdx] = null;
        }
        vault.slots = this.compactVaultboxSlots(vault.slots);
        live.state.revision += 1;
        live.dirty = true;
        this.saveWorld(live);
        this.savePlayer(account);
        const wtSuffix = isFish && stored.fishWeightGrams ? ` (${formatFishWeight(stored.fishWeightGrams)})` : '';
        return {
          ok: true,
          vaultbox: vault,
          notice: `Withdrew ${def?.name ?? 'Item'}${wtSuffix} from Vaultbox.`,
        };
      }

      const requested = opts.qty !== undefined ? Math.max(1, Math.floor(opts.qty)) : stored.qty;
      const takeQty = Math.min(stored.qty, requested);
      const addedRes = this.addInventoryPartial(account, stored.itemId, takeQty);
      if (addedRes.added <= 0) {
        return { ok: false, message: 'Backpack is full or stack limit reached.' };
      }
      stored.qty -= addedRes.added;
      if (stored.qty <= 0) {
        vault.slots[slotIdx] = null;
        vault.slots = this.compactVaultboxSlots(vault.slots);
      }
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      return {
        ok: true,
        vaultbox: vault,
        notice: `Withdrew ${addedRes.added}× ${def?.name ?? 'Item'} from Vaultbox.`,
      };
    }

    // Deposit into Vaultbox
    const itemId = Number(opts.itemId ?? 0);
    if (itemId === ITEM_IDS.FIST || itemId === ITEM_IDS.WRENCH) {
      return { ok: false, message: 'Core tools cannot be stored in a Vaultbox.' };
    }
    const def = getItemDef(itemId);
    if (!def) return { ok: false, message: 'Unknown item.' };

    const isFish = isFishItem(itemId);
    const isUniqueGear = Boolean(def.maxDurability || def.toolKind === 'rod' || isFish);
    if (isUniqueGear) {
      let invIdx = -1;
      if (opts.fishInstanceId) {
        invIdx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
      } else if (opts.rodInstanceId) {
        invIdx = account.inventory.findIndex((s) => s.rodInstanceId === opts.rodInstanceId);
      } else if (
        typeof opts.invIndex === 'number' &&
        opts.invIndex >= 0 &&
        opts.invIndex < account.inventory.length &&
        account.inventory[opts.invIndex]?.itemId === itemId
      ) {
        invIdx = opts.invIndex;
      } else {
        invIdx = account.inventory.findIndex((s) => s.itemId === itemId);
      }
      if (invIdx < 0) {
        return { ok: false, message: `You do not have ${def.name} in your Backpack.` };
      }

      const targetSlotIdx = vault.slots.findIndex((s) => s === null);
      if (targetSlotIdx < 0) {
        return { ok: false, message: `No empty Vaultbox tile available (${VAULTBOX_SLOT_COUNT} slots max).` };
      }
      const [moved] = account.inventory.splice(invIdx, 1);
      if (
        def.wearableSlot &&
        account.equipped[def.wearableSlot] === itemId &&
        !account.inventory.some((s) => s.itemId === itemId && s.qty > 0)
      ) {
        delete account.equipped[def.wearableSlot];
        const p = live.players.get(account.id);
        if (p) p.equipped = account.equipped;
      }
      if (isFish) {
        const wt = Math.max(1, Math.round(moved.fishWeightGrams ?? 500));
        vault.slots[targetSlotIdx] = {
          itemId: moved.itemId,
          qty: 1,
          fishInstanceId: moved.fishInstanceId || crypto.randomUUID(),
          fishWeightGrams: wt,
          fishSizeTier: moved.fishSizeTier ?? 'medium',
          caughtDepth: moved.caughtDepth ?? def.fishDepth ?? 1,
          fishGemValue: getIndividualFishGemValue(
            moved.itemId,
            wt,
            moved.fishGemValue,
            this.gameConfig.fishing.system
          ),
        };
      } else {
        vault.slots[targetSlotIdx] = { ...moved, qty: 1 };
      }
      vault.slots = this.compactVaultboxSlots(vault.slots);
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      const wtSuffix = isFish && moved.fishWeightGrams ? ` (${formatFishWeight(moved.fishWeightGrams)})` : '';
      return {
        ok: true,
        vaultbox: vault,
        notice: `Stored ${def.name}${wtSuffix} in Vaultbox.`,
      };
    }

    const invSlot = account.inventory.find((s) => s.itemId === itemId);
    if (!invSlot || invSlot.qty <= 0) {
      return { ok: false, message: `You do not have any ${def.name} in your Backpack.` };
    }
    const maxStack = Math.max(1, def.stackLimit || 200);
    const reqQty = Math.min(invSlot.qty, Math.max(1, Math.floor(opts.qty ?? 1)));

    let targetSlotIdx = -1;
    let depositQty = 0;

    if (
      typeof opts.slotIndex === 'number' &&
      Number.isInteger(opts.slotIndex) &&
      opts.slotIndex >= 0 &&
      opts.slotIndex < VAULTBOX_SLOT_COUNT
    ) {
      const existing = vault.slots[opts.slotIndex];
      if (existing === null) {
        targetSlotIdx = vault.slots.findIndex((s) => s === null);
        depositQty = Math.min(reqQty, maxStack);
      } else if (existing.itemId === itemId && existing.qty < maxStack) {
        targetSlotIdx = opts.slotIndex;
        depositQty = Math.min(reqQty, maxStack - existing.qty);
      } else {
        return { ok: false, message: 'Selected Vaultbox tile cannot hold more of this item.' };
      }
    } else {
      const stackIdx = vault.slots.findIndex(
        (s) => s !== null && s.itemId === itemId && s.qty < maxStack
      );
      if (stackIdx !== -1) {
        targetSlotIdx = stackIdx;
        depositQty = Math.min(reqQty, maxStack - vault.slots[stackIdx]!.qty);
      } else {
        const emptyIdx = vault.slots.findIndex((s) => s === null);
        if (emptyIdx === -1) {
          return { ok: false, message: `Vaultbox is full (${VAULTBOX_SLOT_COUNT} storage tiles max).` };
        }
        targetSlotIdx = emptyIdx;
        depositQty = Math.min(reqQty, maxStack);
      }
    }

    if (depositQty <= 0 || !this.consumeInventory(account, itemId, depositQty)) {
      return { ok: false, message: 'Failed to move items to Vaultbox.' };
    }

    const cur = vault.slots[targetSlotIdx];
    if (cur && cur.itemId === itemId) {
      cur.qty += depositQty;
    } else {
      vault.slots[targetSlotIdx] = { itemId, qty: depositQty };
    }
    vault.slots = this.compactVaultboxSlots(vault.slots);

    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      vaultbox: vault,
      notice: `Stored ${depositQty}× ${def.name} into Vaultbox.`,
    };
  }

  handleConfigureDisplayBlock(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      action: 'store' | 'withdraw';
      itemId?: number;
      invIndex?: number;
      rodInstanceId?: string;
      fishInstanceId?: string;
    }
  ): { ok: true; displayBlock: DisplayBlockRecord; notice: string } | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Not in world.' };
    if (!Number.isInteger(tx) || !Number.isInteger(ty) || !inBoundsWorld(live.state, tx, ty)) {
      return { ok: false, message: 'Invalid Display Block coordinates.' };
    }
    if (!isWithinReach(playerState, tx, ty, Math.max(6, this.gameConfig.mechanics.reachTiles))) {
      return { ok: false, message: 'Move closer to configure this Display Block.' };
    }

    const idx = tileIndexIn(live.state, tx, ty);
    if (live.state.fg[idx] !== ITEM_IDS.DISPLAY_BLOCK) {
      return { ok: false, message: 'No Display Block found at that location.' };
    }
    const key = `${tx},${ty}`;
    live.state.displayBlocks = live.state.displayBlocks ?? {};
    const record: DisplayBlockRecord =
      live.state.displayBlocks[key] ?? {
        x: tx,
        y: ty,
        ownerId: live.state.worldLock?.ownerId ?? account.id,
        ownerName: live.state.worldLock?.ownerName ?? account.name,
        item: null,
      };
    live.state.displayBlocks[key] = record;

    const isOwner =
      record.ownerId === account.id ||
      live.state.worldLock?.ownerId === account.id ||
      account.role === 'admin';
    if (!isOwner) {
      return {
        ok: false,
        message: `Locked: Only ${record.ownerName} can change what is showcased in this Display Block.`,
      };
    }

    const returnStoredItem = (stored: VaultboxSlot): { ok: true } | { ok: false; message: string } => {
      const sDef = getItemDef(stored.itemId);
      const isFish = Boolean(isFishItem(stored.itemId) || stored.fishInstanceId);
      const isUniqueGear = Boolean(sDef?.maxDurability || sDef?.toolKind === 'rod' || isFish);
      if (isUniqueGear) {
        const inWardrobe = isWardrobeItem(stored.itemId);
        const curUsed = inWardrobe ? this.getWardrobeSlotCount(account) : this.getBackpackSlotCount(account);
        const maxSlots = inWardrobe ? MAX_WARDROBE_SLOTS : this.getMaxBackpackSlots(account);
        if (curUsed >= maxSlots) {
          return {
            ok: false,
            message: `${inWardrobe ? 'Wardrobe' : 'Backpack'} is full (${maxSlots}/${maxSlots} slots)! Free a slot first.`,
          };
        }
        if (isFish) {
          const wt = Math.max(1, Math.round(stored.fishWeightGrams ?? 500));
          account.inventory.push({
            itemId: stored.itemId,
            qty: 1,
            fishInstanceId: stored.fishInstanceId || crypto.randomUUID(),
            fishWeightGrams: wt,
            fishSizeTier: stored.fishSizeTier ?? 'medium',
            caughtDepth: stored.caughtDepth ?? sDef?.fishDepth ?? 1,
            fishGemValue: getIndividualFishGemValue(
              stored.itemId,
              wt,
              stored.fishGemValue,
              this.gameConfig.fishing.system
            ),
          });
        } else {
          account.inventory.push({ ...stored, qty: 1 });
        }
        account.inventory = sortInventorySlots(account.inventory);
        return { ok: true };
      }

      const addedRes = this.addInventoryPartial(account, stored.itemId, 1);
      if (addedRes.added <= 0) {
        return { ok: false, message: 'Inventory is full or stack limit reached.' };
      }
      return { ok: true };
    };

    if (opts.action === 'withdraw') {
      if (!record.item) {
        return { ok: false, message: 'Display Block is already empty.' };
      }
      const prev = record.item;
      const ret = returnStoredItem(prev);
      if (!ret.ok) return ret;
      record.item = null;
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      const prevDef = getItemDef(prev.itemId);
      return {
        ok: true,
        displayBlock: record,
        notice: `Withdrew ${prevDef?.name ?? 'Item'} from Display Block.`,
      };
    }

    // Store single unit inside Display Block
    const itemId = Number(opts.itemId ?? 0);
    if (itemId === ITEM_IDS.FIST || itemId === ITEM_IDS.WRENCH || itemId === ITEM_IDS.AIR) {
      return { ok: false, message: 'Core tools cannot be placed in a Display Block.' };
    }
    const def = getItemDef(itemId);
    if (!def) return { ok: false, message: 'Unknown item.' };

    const isFish = isFishItem(itemId);
    const isUniqueGear = Boolean(def.maxDurability || def.toolKind === 'rod' || isFish);
    let sourceIdx = -1;
    if (opts.fishInstanceId) {
      sourceIdx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
    } else if (opts.rodInstanceId) {
      sourceIdx = account.inventory.findIndex((s) => s.rodInstanceId === opts.rodInstanceId);
    } else if (
      typeof opts.invIndex === 'number' &&
      opts.invIndex >= 0 &&
      opts.invIndex < account.inventory.length &&
      account.inventory[opts.invIndex]?.itemId === itemId
    ) {
      sourceIdx = opts.invIndex;
    } else {
      sourceIdx = account.inventory.findIndex((s) => s.itemId === itemId && s.qty > 0);
    }

    if (sourceIdx < 0 || account.inventory[sourceIdx].qty < 1) {
      return { ok: false, message: `You do not have ${def.name} in your inventory.` };
    }

    const invBackup = account.inventory.map((s) => ({ ...s }));
    const equippedBackup = { ...account.equipped };
    const sourceSlot = account.inventory[sourceIdx];
    let nextDisplaySlot: VaultboxSlot;

    if (isUniqueGear) {
      const [moved] = account.inventory.splice(sourceIdx, 1);
      if (isFish) {
        const wt = Math.max(1, Math.round(moved.fishWeightGrams ?? 500));
        nextDisplaySlot = {
          itemId: moved.itemId,
          qty: 1,
          fishInstanceId: moved.fishInstanceId || crypto.randomUUID(),
          fishWeightGrams: wt,
          fishSizeTier: moved.fishSizeTier ?? 'medium',
          caughtDepth: moved.caughtDepth ?? def.fishDepth ?? 1,
          fishGemValue: getIndividualFishGemValue(
            moved.itemId,
            wt,
            moved.fishGemValue,
            this.gameConfig.fishing.system
          ),
        };
      } else {
        nextDisplaySlot = { ...moved, qty: 1 };
      }
    } else {
      sourceSlot.qty -= 1;
      if (sourceSlot.qty <= 0) {
        account.inventory.splice(sourceIdx, 1);
      }
      nextDisplaySlot = { itemId, qty: 1 };
    }

    if (
      def.wearableSlot &&
      account.equipped[def.wearableSlot] === itemId &&
      !account.inventory.some((s) => s.itemId === itemId && s.qty > 0)
    ) {
      delete account.equipped[def.wearableSlot];
    }

    if (record.item) {
      const prevRet = returnStoredItem(record.item);
      if (!prevRet.ok) {
        account.inventory = invBackup;
        account.equipped = equippedBackup;
        return prevRet;
      }
    }

    const pState = live.players.get(account.id);
    if (pState) pState.equipped = account.equipped;
    account.inventory = sortInventorySlots(account.inventory);
    record.item = nextDisplaySlot;
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      displayBlock: record,
      notice: `Now showcasing ${def.name} inside Display Block!`,
    };
  }

  handleConfigureGuestbook(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      action: 'post' | 'edit_title' | 'delete_entry' | 'wipe';
      message?: string;
      title?: string;
      entryId?: string;
    }
  ): { ok: true; guestbook: GuestbookRecord; notice: string } | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Not in world.' };
    if (!Number.isInteger(tx) || !Number.isInteger(ty) || !inBoundsWorld(live.state, tx, ty)) {
      return { ok: false, message: 'Invalid Guestbook coordinates.' };
    }
    if (!isWithinReach(playerState, tx, ty, Math.max(6, this.gameConfig.mechanics.reachTiles))) {
      return { ok: false, message: 'Move closer to read or sign this Guestbook.' };
    }

    const idx = tileIndexIn(live.state, tx, ty);
    if (live.state.bg[idx] !== ITEM_IDS.GUESTBOOK) {
      return { ok: false, message: 'No Guestbook found at that location.' };
    }
    const key = `${tx},${ty}`;
    live.state.guestbooks = live.state.guestbooks ?? {};
    const board: GuestbookRecord =
      live.state.guestbooks[key] ?? {
        x: tx,
        y: ty,
        ownerId: live.state.worldLock?.ownerId ?? account.id,
        ownerName: live.state.worldLock?.ownerName ?? account.name,
        title: `${live.state.worldLock?.ownerName ?? account.name}'s Guestbook`,
        entries: [],
      };
    live.state.guestbooks[key] = board;

    const isOwner =
      board.ownerId === account.id ||
      live.state.worldLock?.ownerId === account.id ||
      account.role === 'admin';

    const sanitizeBoardText = (raw: unknown, maxLen: number) =>
      String(raw ?? '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);

    if (opts.action === 'post') {
      const cleanMessage = sanitizeBoardText(opts.message, GUESTBOOK_MAX_MESSAGE_LEN);
      if (!cleanMessage) {
        return { ok: false, message: 'Please write a message before posting to the Guestbook.' };
      }
      const entry: GuestbookEntry = {
        id: crypto.randomUUID(),
        authorId: account.id,
        authorName: account.name,
        text: cleanMessage,
        createdAt: Date.now(),
      };
      board.entries = [entry, ...(board.entries ?? [])].slice(0, GUESTBOOK_MAX_ENTRIES);
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      return {
        ok: true,
        guestbook: board,
        notice: 'Signed the Guestbook!',
      };
    }

    if (!isOwner) {
      return {
        ok: false,
        message: `Only ${board.ownerName} (or the World Owner) can edit or wipe this Guestbook.`,
      };
    }

    if (opts.action === 'edit_title') {
      const cleanTitle = sanitizeBoardText(opts.title, GUESTBOOK_MAX_TITLE_LEN);
      if (!cleanTitle) {
        return { ok: false, message: 'Guestbook title cannot be empty.' };
      }
      board.title = cleanTitle;
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      return {
        ok: true,
        guestbook: board,
        notice: 'Guestbook title updated.',
      };
    }

    if (opts.action === 'delete_entry') {
      const targetId = String(opts.entryId ?? '');
      const before = board.entries.length;
      board.entries = board.entries.filter((e) => e.id !== targetId);
      if (board.entries.length === before) {
        return { ok: false, message: 'Guestbook message not found.' };
      }
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      return {
        ok: true,
        guestbook: board,
        notice: 'Removed note from Guestbook.',
      };
    }

    // Wipe entire board
    board.entries = [];
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    return {
      ok: true,
      guestbook: board,
      notice: 'Guestbook wiped clean.',
    };
  }

  handleConfigureFishArchive(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    opts: {
      action: 'deposit' | 'deposit_all' | 'withdraw';
      itemId?: number;
      invIndex?: number;
      fishInstanceId?: string;
    }
  ): { ok: true; fishArchive: FishArchiveRecord; notice: string } | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Not in world.' };
    if (!Number.isInteger(tx) || !Number.isInteger(ty) || !inBoundsWorld(live.state, tx, ty)) {
      return { ok: false, message: 'Invalid Fish Archive coordinates.' };
    }
    if (!isWithinReach(playerState, tx, ty, Math.max(6, this.gameConfig.mechanics.reachTiles))) {
      return { ok: false, message: 'Move closer to open this Fish Archive.' };
    }

    const idx = tileIndexIn(live.state, tx, ty);
    if (live.state.bg[idx] !== ITEM_IDS.FISH_ARCHIVE) {
      return { ok: false, message: 'Fish Archive not found at that location.' };
    }
    const key = `${tx},${ty}`;
    const archive = live.state.fishArchives?.[key];
    if (!archive) return { ok: false, message: 'Fish Archive record not found.' };

    const effectiveOwnerId = live.state.worldLock?.ownerId ?? archive.ownerId;
    const effectiveOwnerName = live.state.worldLock?.ownerName ?? archive.ownerName;
    if (effectiveOwnerId !== account.id && account.role !== 'admin') {
      return {
        ok: false,
        message: `Locked: Only ${effectiveOwnerName} can access this WorldCore Fish Archive.`,
      };
    }
    archive.ownerId = effectiveOwnerId;
    archive.ownerName = effectiveOwnerName;
    if (!Array.isArray(archive.fishes)) archive.fishes = [];

    if (opts.action === 'withdraw') {
      const targetFishId = String(opts.fishInstanceId ?? '');
      const fishIdx = archive.fishes.findIndex((f) => f.fishInstanceId === targetFishId);
      if (fishIdx < 0) {
        return { ok: false, message: 'Selected fish specimen is no longer in the Fish Archive.' };
      }
      const entry = archive.fishes[fishIdx];
      const def = getItemDef(entry.itemId);
      const addRes = this.addFishInventorySlot(
        account,
        entry.itemId,
        entry.fishWeightGrams,
        entry.fishSizeTier,
        entry.caughtDepth,
        entry.fishGemValue,
        entry.fishInstanceId
      );
      if (!addRes.ok) {
        return { ok: false, message: addRes.message };
      }
      archive.fishes.splice(fishIdx, 1);
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      return {
        ok: true,
        fishArchive: archive,
        notice: `Withdrew ${def?.name ?? 'Fish'} (${formatFishWeight(entry.fishWeightGrams)}) from Fish Archive.`,
      };
    }

    if (opts.action === 'deposit_all') {
      const fishSlots: InventorySlot[] = [];
      const keptSlots: InventorySlot[] = [];
      for (const s of account.inventory) {
        if (s.qty > 0 && isFishItem(s.itemId)) {
          fishSlots.push(s);
        } else {
          keptSlots.push(s);
        }
      }
      if (fishSlots.length === 0) {
        return { ok: false, message: 'No caught fish found in your Backpack to archive.' };
      }
      let movedCount = 0;
      const now = Date.now();
      for (const s of fishSlots) {
        const def = getItemDef(s.itemId);
        const count = Math.max(1, Math.floor(s.qty));
        for (let i = 0; i < count; i++) {
          const wt = Math.max(1, Math.round(s.fishWeightGrams ?? 500));
          const gemVal = getIndividualFishGemValue(
            s.itemId,
            wt,
            s.fishGemValue,
            this.gameConfig.fishing.system
          );
          archive.fishes.push({
            fishInstanceId: i === 0 && s.fishInstanceId ? s.fishInstanceId : crypto.randomUUID(),
            itemId: s.itemId,
            fishWeightGrams: wt,
            fishSizeTier: s.fishSizeTier ?? 'medium',
            caughtDepth: s.caughtDepth ?? def?.fishDepth ?? 1,
            fishGemValue: gemVal,
            storedAt: now,
          });
          movedCount += 1;
        }
      }
      account.inventory = sortInventorySlots(keptSlots);
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      return {
        ok: true,
        fishArchive: archive,
        notice: `Archived ${movedCount} caught fish into endless Fish Archive!`,
      };
    }

    // Deposit single fish
    let invIdx = -1;
    if (opts.fishInstanceId) {
      invIdx = account.inventory.findIndex((s) => s.fishInstanceId === opts.fishInstanceId);
    } else if (
      typeof opts.invIndex === 'number' &&
      opts.invIndex >= 0 &&
      opts.invIndex < account.inventory.length
    ) {
      invIdx = opts.invIndex;
    } else if (opts.itemId) {
      invIdx = account.inventory.findIndex((s) => s.itemId === opts.itemId && s.qty > 0);
    }
    if (invIdx < 0 || account.inventory[invIdx].qty < 1) {
      return { ok: false, message: 'Fish not found in your Backpack.' };
    }
    const targetSlot = account.inventory[invIdx];
    if (!isFishItem(targetSlot.itemId)) {
      return { ok: false, message: 'Only caught fish can be stored in the Fish Archive.' };
    }
    const def = getItemDef(targetSlot.itemId);
    const wt = Math.max(1, Math.round(targetSlot.fishWeightGrams ?? 500));
    const archived: ArchivedFishEntry = {
      fishInstanceId: targetSlot.fishInstanceId || crypto.randomUUID(),
      itemId: targetSlot.itemId,
      fishWeightGrams: wt,
      fishSizeTier: targetSlot.fishSizeTier ?? 'medium',
      caughtDepth: targetSlot.caughtDepth ?? def?.fishDepth ?? 1,
      fishGemValue: getIndividualFishGemValue(
        targetSlot.itemId,
        wt,
        targetSlot.fishGemValue,
        this.gameConfig.fishing.system
      ),
      storedAt: Date.now(),
    };
    if (targetSlot.qty > 1) {
      targetSlot.qty -= 1;
      targetSlot.fishInstanceId = crypto.randomUUID();
    } else {
      account.inventory.splice(invIdx, 1);
    }
    archive.fishes.push(archived);
    account.inventory = sortInventorySlots(account.inventory);
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      fishArchive: archive,
      notice: `Archived ${def?.name ?? 'Fish'} (${formatFishWeight(archived.fishWeightGrams)}) in Fish Archive.`,
    };
  }

  handleUseConsumable(
    account: PlayerAccount,
    itemId: number
  ):
    | { ok: true; kind: 'buff' | 'mine_scroll'; notice: string; mineWorldName?: string }
    | { ok: false; message: string } {
    const def = getItemDef(itemId);
    if (!def || def.category !== 'consumable') {
      return { ok: false, message: 'Item cannot be activated.' };
    }
    const slot = account.inventory.find((s) => s.itemId === itemId);
    if (!slot || slot.qty < 1) {
      return { ok: false, message: `You do not have any ${def.name}.` };
    }

    if (def.buffEffect) {
      this.consumeInventory(account, itemId, 1);
      const now = Date.now();
      this.pruneAndGetBuffs(account);
      account.activeBuffs = account.activeBuffs.filter((b) => b.buffType !== def.buffEffect!.buffType);
      account.activeBuffs.push({
        buffType: def.buffEffect.buffType,
        label: def.buffEffect.label,
        bonusPct: def.buffEffect.bonusPct,
        expiresAt: now + def.buffEffect.durationMs,
      });
      this.savePlayer(account);
      return {
        ok: true,
        kind: 'buff',
        notice: `Activated ${def.name} (${def.buffEffect.label})!`,
      };
    }

    if (isShifterOrbItem(itemId)) {
      return {
        ok: false,
        message: 'Place a Scenic Modulator in your personal owned world and tap it to apply this Shifter Orb.',
      };
    }

    return { ok: false, message: 'No effect defined for this consumable.' };
  }

  handleApplyShifterOrb(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    orbItemId: number
  ):
    | { ok: true; sceneryTheme: WorldSceneryTheme; orbItemId: number; notice: string }
    | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Not in world.' };

    if (!Number.isInteger(tx) || !Number.isInteger(ty) || !inBoundsWorld(live.state, tx, ty)) {
      return { ok: false, message: 'Invalid Scenic Modulator coordinates.' };
    }
    if (!Number.isInteger(orbItemId) || !isShifterOrbItem(orbItemId)) {
      return { ok: false, message: 'Only Shifter Orbs can be loaded into a Scenic Modulator.' };
    }
    if (isSystemWorld(live.state.name) || live.state.worldKind === 'mine_shaft') {
      return { ok: false, message: 'Scenic Modulator cannot alter system or mine worlds.' };
    }
    if (!isWithinReach(playerState, tx, ty, Math.max(6, this.gameConfig.mechanics.reachTiles))) {
      return { ok: false, message: 'Move closer to operate the Scenic Modulator.' };
    }

    const idx = tileIndexIn(live.state, tx, ty);
    if (live.state.fg[idx] !== ITEM_IDS.SCENIC_MODULATOR) {
      return { ok: false, message: 'No Scenic Modulator found at that tile.' };
    }

    const isOwner = Boolean(live.state.worldLock && live.state.worldLock.ownerId === account.id);
    const hasInteract = isOwner || hasEditPermission(live.state, account.id, tx, ty, 'interact');
    if (!hasInteract) {
      return { ok: false, message: 'Only the world owner or authorized editors can operate this Scenic Modulator.' };
    }

    const targetTheme = getSceneryThemeForOrb(orbItemId);
    if (!targetTheme) {
      return { ok: false, message: 'Unsupported Shifter Orb theme.' };
    }

    const currentTheme: WorldSceneryTheme = live.state.sceneryTheme ?? 'baseline';
    if (currentTheme === targetTheme) {
      const spec = getSceneryThemeSpec(targetTheme);
      return {
        ok: false,
        message: `World scenery is already set to ${spec.name}. No Shifter Orb consumed.`,
      };
    }

    if (!this.consumeInventory(account, orbItemId, 1)) {
      const orbDef = getItemDef(orbItemId);
      return {
        ok: false,
        message: `You need at least 1× ${orbDef?.name ?? 'Shifter Orb'} in your inventory.`,
      };
    }

    live.state.sceneryTheme = targetTheme;
    live.state.revision += 1;
    this.scheduleWorldSave(live);
    this.savePlayer(account);

    const spec = getSceneryThemeSpec(targetTheme);
    return {
      ok: true,
      sceneryTheme: targetTheme,
      orbItemId,
      notice: `World scenery shifted to ${spec.name}! 1× ${getItemDef(orbItemId)?.name ?? 'Shifter Orb'} consumed.`,
    };
  }

  

  handleCastFishing(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    rodItemId: number,
    baitItemId?: number
  ): { ok: true; cast: ServerFishingCast } | { ok: false; message: string } {
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Not in world.' };

    const wornHandId = account.equipped.hand;
    if (!wornHandId || getItemDef(wornHandId)?.toolKind !== 'rod') {
      return { ok: false, message: 'Equip a fishing rod in your Hand slot before casting.' };
    }
    const effectiveRodId = wornHandId;

    const rodSlot = account.inventory
      .filter((s) => s.itemId === effectiveRodId && s.qty >= 1 && (s.durability ?? 1) > 0)
      .sort(
        (a, b) =>
          (b.rodHandlingQuality ?? 1) - (a.rodHandlingQuality ?? 1) ||
          (b.rodUpgradeLevel ?? 1) - (a.rodUpgradeLevel ?? 1)
      )[0];
    const rodDef = rodSlot ? getItemDef(rodSlot.itemId) : undefined;
    if (!rodSlot || rodDef?.toolKind !== 'rod') {
      return { ok: false, message: 'Equip a fishing rod in your Hand slot before casting.' };
    }
    if ((rodSlot.durability ?? 1) <= 0) {
      return { ok: false, message: `${rodDef.name} is at 0 durability! Repair it at a Stone Furnace.` };
    }

    // Mandatory Bait / Lure validation (cannot begin fishing without having Bait or Lure)
    const cleanBaitId =
      typeof baitItemId === 'number' && isBaitItem(baitItemId)
        ? baitItemId
        : typeof account.equipped.bait === 'number' && isBaitItem(account.equipped.bait)
          ? account.equipped.bait
          : 0;
    if (!isBaitItem(cleanBaitId)) {
      return { ok: false, message: 'Equip a Bait or Lure in your Wardrobe Bait slot before casting!' };
    }
    const baitSlot = account.inventory.find((s) => s.itemId === cleanBaitId && s.qty >= 1);
    if (!baitSlot) {
      if (account.equipped.bait === cleanBaitId) {
        delete account.equipped.bait;
        this.savePlayer(account);
      }
      return { ok: false, message: 'You are out of the equipped Bait/Lure! Equip another bait in Wardrobe to fish.' };
    }

    if (!inBoundsWorld(live.state, tx, ty)) {
      return { ok: false, message: 'Target out of bounds.' };
    }
    if (
      !isWithinFishingCastRange(
        { x: playerState.x, y: playerState.y },
        tx,
        ty,
        FISHING_CAST_MAX_RANGE_TILES
      )
    ) {
      return { ok: false, message: 'Move within 2 blocks of the water surface to cast.' };
    }

    const bobberTx = tx;
    const bobberTy = ty;
    const waterScan = measureWaterColumnDepth(live.state, bobberTx, bobberTy);
    if (!waterScan.isWaterSurface || waterScan.fluidType !== 1 || waterScan.waterColumnTiles <= 0) {
      return { ok: false, message: 'Tap a highlighted surface water tile within 2 blocks to cast!' };
    }
    const pool: LiquidPoolInfo = floodFillLiquidDepth(live.state, bobberTx, bobberTy);
    if (pool.fluidType === 0 || pool.depthTier === 'none') {
      return { ok: false, message: 'Cast your line into a surface Water tile!' };
    }

    // Measure exact vertical water column depth (1 water block in height = Depth 1, etc.)
    const waterColumnDepth = Math.max(1, waterScan.waterColumnTiles);

    const fishingSys = this.gameConfig.fishing.system;
    const rodCfg = getRodProfile(effectiveRodId, fishingSys);
    const baitCfg = getBaitProfile(cleanBaitId, fishingSys);
    if (!rodCfg || !baitCfg) {
      return { ok: false, message: 'Invalid fishing rod or bait configuration.' };
    }

    // Auto-calculated floater depth = min(waterColumnDepth, rod.maxDepth)
    // Any rod can fish in deeper pools, simply capped at its own rod depth limitation!
    const effectiveDepth = computeAutoFloaterDepth(waterColumnDepth, rodCfg.maxDepth);
    const depthCfg = getDepthConfig(effectiveDepth, fishingSys);

    // Consume 1 Bait/Lure on fishing action start (per spec)
    if (fishingSys.minigame.consume_lure_on_cast_start) {
      if (!this.consumeInventory(account, cleanBaitId, 1)) {
        return { ok: false, message: 'You need at least 1 Bait or Lure to start fishing.' };
      }
      if (!account.inventory.some((s) => s.itemId === cleanBaitId && s.qty > 0)) {
        if (account.equipped.bait === cleanBaitId) {
          delete account.equipped.bait;
        }
      }
      this.savePlayer(account);
    }

    const upgradeLevel = (rodSlot.rodUpgradeLevel ?? 1) as 1 | 2 | 3;
    const falloff = computeBaitDepthFalloff(
      effectiveDepth,
      baitCfg.intendedDepth,
      baitCfg.depthFalloffFactor
    );
    const effectiveExoticFilter = baitCfg.exoticFilter * falloff;
    const effectiveBigFishMagnet = baitCfg.bigFishMagnet * falloff;

    // Pre-roll authoritative bite outcome:
    // instant_catch_chance (default 8%) non-fish instant catch bypassing reeling,
    // remaining live depth-matched real-world fish with bait falloff + Exotic Filter + Big Fish Magnet.
    let bitePayload: FishingBitePayload;
    let rolledSpecies: ReturnType<typeof rollSpeciesForDepth> | null = null;
    let rolledSizeTier: FishSizeTier | undefined;

    if (Math.random() < (fishingSys.minigame.instant_catch_chance ?? 0.08)) {
      const instantPool = [
        { itemId: ITEM_IDS.GP_WOOD_BLOCK, name: 'Sunken Timber Block', gemBonus: 8 + effectiveDepth * 5 },
        { itemId: ITEM_IDS.CRYSTAL_FRAGMENT, name: 'Driftwood Crystal Fragment', gemBonus: 6 + effectiveDepth * 4 },
      ];
      const pick = instantPool[Math.floor(Math.random() * instantPool.length)];
      bitePayload = {
        kind: 'instant_item',
        itemId: pick.itemId,
        name: pick.name,
        depth: effectiveDepth,
        qty: 1,
        gemValue: pick.gemBonus,
      };
    } else {
      const species = rollSpeciesForDepth(depthCfg, effectiveExoticFilter);
      const { weightGrams, sizeTier } = rollFishWeightAndTier(
        species,
        depthCfg.sizeChances,
        effectiveBigFishMagnet
      );
      const gemValue = appraiseFishGemValue(species, weightGrams);
      rolledSpecies = species;
      rolledSizeTier = sizeTier;
      bitePayload = {
        kind: 'fish',
        itemId: species.itemId,
        name: species.name,
        depth: effectiveDepth,
        weightGrams,
        sizeTier,
        difficulty: species.difficulty,
        fishRunBias: species.fishRunBias,
        gemValue,
      };
    }

    const handlingQuality: RodHandlingQualityLevel = clampRodHandlingQuality(rodSlot.rodHandlingQuality ?? 1);
    const modifiers = buildFishingModifiers({
      rod: rodCfg,
      rodUpgradeLevel: upgradeLevel,
      rodHandlingQuality: handlingQuality,
      bait: baitCfg,
      effectiveDepth,
      connectedArea: waterScan.connectedArea,
      species: rolledSpecies,
      sizeTier: rolledSizeTier,
      config: fishingSys.minigame,
      pullingMultiplierByUpgrade: this.gameConfig.fishing.pullingMultiplierByUpgrade,
    });
    const waitDurationSec = rollBiteWaitSeconds(fishingSys.minigame, modifiers, effectiveDepth);
    const delayMs = Math.round(waitDurationSec * 1000);

    const now = Date.now();
    const strikeWindowMs = Math.round(modifiers.strike_window_duration * 1000);

    const cast: ServerFishingCast = {
      playerId: account.id,
      playerName: account.name,
      worldName: live.state.name,
      bobberTx,
      bobberTy,
      fluidType: pool.fluidType,
      depthTier: pool.depthTier,
      depthLevel: effectiveDepth,
      waterColumnDepth,
      effectiveDepth: effectiveDepth as 1 | 2 | 3 | 4 | 5 | 6,
      rodItemId: effectiveRodId,
      rodInstanceId: rodSlot.rodInstanceId ?? (rodSlot.rodInstanceId = crypto.randomUUID()),
      rodUpgradeLevel: upgradeLevel,
      baitItemId: cleanBaitId,
      modifiers,
      waitDurationSec,
      bitePayload,
      hooked: false,
      pullingStrength: getFishingPullStrength(rodDef.rodType ?? 1, upgradeLevel, this.gameConfig.fishing),
      fishItemId: bitePayload.itemId,
      pullProgress: 0,
      lineTension: 0,
      bobberOffset: 0,
      fightStartedAt: now,
      lastFightUpdateAt: now,
      biting: false,
      startedAt: now,
      biteAt: now + delayMs,
      expiresAt: now + delayMs + strikeWindowMs + 4000,
    };
    live.activeCasts.set(account.id, cast);
    return { ok: true, cast };
  }

  handleUpgradeFishingRod(
    account: PlayerAccount,
    rodInstanceId: string
  ): { ok: true; notice: string } | { ok: false; message: string } {
    const slot = account.inventory.find((s) => s.rodInstanceId === rodInstanceId);
    const def = slot ? getItemDef(slot.itemId) : undefined;
    if (!slot || def?.toolKind !== 'rod' || !def.rodType) {
      return { ok: false, message: 'That fishing rod is no longer in your inventory.' };
    }
    const currentLevel = slot.rodUpgradeLevel ?? 1;
    if (currentLevel >= 3) return { ok: false, message: 'This fishing rod is already fully upgraded.' };
    const targetLevel = (currentLevel + 1) as 1 | 2 | 3;
    const cost = getRodUpgradeGemCost(def.rodType, targetLevel, this.gameConfig.fishing);
    if (!Number.isFinite(cost) || cost <= 0) return { ok: false, message: 'Invalid fishing rod upgrade cost.' };
    if (account.gems < cost) return { ok: false, message: `You need ${cost} Gems to upgrade ${def.name}.` };
    account.gems -= cost;
    slot.rodUpgradeLevel = targetLevel;
    this.savePlayer(account);
    return { ok: true, notice: `${def.name} upgraded to Level ${targetLevel} for ${cost} Gems!` };
  }

  handleFishingHook(
    live: LiveWorld,
    account: PlayerAccount
  ):
    | {
        ok: true;
        instantCatch: boolean;
        caughtItemId?: number;
        caughtName?: string;
        gemValue?: number;
        depth?: number;
        notice?: string;
      }
    | { ok: false; message: string } {
    const cast = live.activeCasts.get(account.id);
    if (!cast) return { ok: false, message: 'No active fishing cast.' };
    if (!cast.biting && Date.now() >= cast.biteAt - 450) {
      cast.biting = true;
    }
    if (!cast.biting) {
      live.activeCasts.delete(account.id);
      return { ok: false, message: 'Hooked too early — wait for the STRIKE alert.' };
    }

    // Non-fish instant catch bypasses reeling completely!
    if (cast.bitePayload.kind === 'instant_item') {
      live.activeCasts.delete(account.id);
      const itemId = cast.bitePayload.itemId;
      const itemName = cast.bitePayload.name;
      const bonusGems = Math.max(0, cast.bitePayload.gemValue ?? 0);
      this.addInventoryPartial(account, itemId, 1);
      if (bonusGems > 0) account.gems += bonusGems;
      const leveled = addXp(account.level, account.xp, 6 + cast.effectiveDepth * 3);
      account.level = leveled.level;
      account.xp = leveled.xp;
      const p = live.players.get(account.id);
      if (p) p.level = account.level;
      this.savePlayer(account);
      return {
        ok: true,
        instantCatch: true,
        caughtItemId: itemId,
        caughtName: itemName,
        gemValue: bonusGems,
        depth: cast.effectiveDepth,
        notice: `Instant Catch! Pulled up ${itemName}${bonusGems > 0 ? ` (+${bonusGems} Gems)` : ''}.`,
      };
    }

    // Live fish hooked: extend cast timeout generously for active horizontal reeling
    cast.hooked = true;
    cast.fightStartedAt = Date.now();
    cast.expiresAt = Date.now() + 65_000;
    return { ok: true, instantCatch: false };
  }

  handleFishingComplete(
    live: LiveWorld,
    account: PlayerAccount,
    outcome: 'landed' | 'escaped' | 'line_snap' | 'lure_stolen' | 'missed_strike' | 'cancelled'
  ):
    | {
        ok: true;
        landed: boolean;
        caughtItemId?: number;
        caughtName?: string;
        weightGrams?: number;
        sizeTier?: FishSizeTier;
        caughtDepth?: number;
        gemValue?: number;
        depthTier?: LiquidPoolInfo['depthTier'];
        notice: string;
      }
    | { ok: false; message: string } {
    const cast = live.activeCasts.get(account.id);
    if (!cast) {
      return { ok: true, landed: false, notice: '' };
    }
    live.activeCasts.delete(account.id);

    if (outcome !== 'landed') {
      const reasonCopy: Record<typeof outcome, string> = {
        escaped: 'The fish broke free and escaped!',
        line_snap: 'Your fishing line snapped!',
        lure_stolen: 'A sneaky fish stole your bait!',
        missed_strike: 'Missed the strike window — the fish swam away.',
        cancelled: 'Reeled line back in.',
      };
      return {
        ok: true,
        landed: false,
        depthTier: cast.depthTier,
        notice: reasonCopy[outcome],
      };
    }

    if (!cast.biting && Date.now() >= cast.biteAt - 450) {
      cast.biting = true;
    }
    if (!cast.biting) {
      return { ok: false, message: 'Cannot land a fish before a strike occurs.' };
    }

    const payload = cast.bitePayload;
    const weightGrams = payload.weightGrams ?? 500;
    const sizeTier: FishSizeTier = payload.sizeTier ?? 'medium';
    const gemValue = payload.gemValue ?? 10;

    // Mint unique unstackable fish entry in Backpack (1 slot per fish) with its exact catch gemValue
    const addRes = this.addFishInventorySlot(
      account,
      payload.itemId,
      weightGrams,
      sizeTier,
      cast.effectiveDepth,
      gemValue
    );
    if (!addRes.ok) {
      return { ok: false, message: addRes.message };
    }

    // Consume 1 rod durability on successful catch
    const rodSlot = account.inventory.find(
      (s) => s.rodInstanceId === cast.rodInstanceId && s.itemId === cast.rodItemId
    );
    if (rodSlot && typeof rodSlot.durability === 'number') {
      rodSlot.durability = Math.max(0, rodSlot.durability - 1);
    }

    account.stats.fishCaught = (account.stats.fishCaught ?? 0) + 1;
    const xpGain = 10 + cast.effectiveDepth * 8 + (sizeTier === 'huge' ? 18 : sizeTier === 'large' ? 8 : 0);
    const leveled = addXp(account.level, account.xp, xpGain);
    account.level = leveled.level;
    account.xp = leveled.xp;
    const p = live.players.get(account.id);
    if (p) p.level = account.level;
    this.awardWorldXp(live, account, 4 + cast.effectiveDepth * 2);
    this.savePlayer(account);

    const wtStr = formatFishWeight(weightGrams);
    const tierLabel = sizeTier.charAt(0).toUpperCase() + sizeTier.slice(1);
    return {
      ok: true,
      landed: true,
      caughtItemId: payload.itemId,
      caughtName: payload.name,
      weightGrams,
      sizeTier,
      caughtDepth: cast.effectiveDepth,
      gemValue,
      depthTier: cast.depthTier,
      notice: `Landed ${tierLabel} ${payload.name} (${wtStr}) at Depth ${cast.effectiveDepth}!`,
    };
  }

  handleReelFishing(
    live: LiveWorld,
    account: PlayerAccount
  ):
    | { ok: true; caught: boolean; finished: boolean; progress: number; caughtItemId?: number; caughtName?: string; depthTier?: LiquidPoolInfo['depthTier']; notice: string }
    | { ok: false; message: string } {
    // Legacy compatibility shim: delegate to hook/cancel cleanly
    const cast = live.activeCasts.get(account.id);
    if (!cast) return { ok: false, message: 'No active fishing cast.' };
    if (!cast.biting) {
      live.activeCasts.delete(account.id);
      return { ok: true, caught: false, finished: true, progress: 0, notice: 'Reeled line back in.' };
    }
    const hookRes = this.handleFishingHook(live, account);
    if (!hookRes.ok) return hookRes;
    if (hookRes.instantCatch) {
      return {
        ok: true,
        caught: true,
        finished: true,
        progress: 100,
        caughtItemId: hookRes.caughtItemId,
        caughtName: hookRes.caughtName,
        depthTier: cast.depthTier,
        notice: hookRes.notice ?? 'Instant catch!',
      };
    }
    return { ok: true, caught: false, finished: false, progress: 0, notice: 'Fish hooked!' };
  }

  handleExchangeAction(
    account: PlayerAccount,
    opts: {
      action: 'list' | 'post' | 'buy' | 'cancel' | 'claim_wl';
      itemId?: number;
      bundleSize?: number;
      bundles?: number;
      priceWl?: number;
      listingId?: string;
      txId?: string;
    }
  ): { ok: true; notice?: string; sellerIdToNotify?: string } | { ok: false; message: string } {
    if (opts.action === 'list') {
      return { ok: true };
    }

    if (opts.action === 'cancel') {
      const idx = this.exchangeState.listings.findIndex((l) => l.id === opts.listingId);
      if (idx === -1) return { ok: false, message: 'Listing not found.' };
      const listing = this.exchangeState.listings[idx];
      if (listing.sellerId !== account.id && account.role !== 'admin') {
        return { ok: false, message: 'Only the seller can cancel this listing.' };
      }
      const refundQty = listing.bundleSize * listing.bundlesAvailable;
      this.addInventory(account, listing.itemId, refundQty);
      this.exchangeState.listings.splice(idx, 1);
      this.saveExchange();
      this.savePlayer(account);
      return { ok: true, notice: `Cancelled listing and returned ${refundQty}× items.` };
    }

    return { ok: false, message: 'The Exchange Terminal and World Lock trading are retired.' };
  }

  /** Periodic 250ms tick helpers called by server.ts */
  tickAllWorlds(now: number): {
    fluidUpdates: Array<{ worldName: string; deltas: FluidDelta[] }>;
    fishingBites: Array<{ worldName: string; cast: ServerFishingCast }>;
    fishingTimeouts: Array<{ worldName: string; playerId: string }>;
    fishingStates: Array<{ worldName: string; cast: ServerFishingCast }>;
    completedFurnaces: Array<{ worldName: string; tx: number; ty: number }>;
    completedEngines: Array<{ worldName: string; tx: number; ty: number }>;
    expiredMines: Array<{ worldName: string; playerIds: string[] }>;
  } {
    const fluidUpdates: Array<{ worldName: string; deltas: FluidDelta[] }> = [];
    const fishingBites: Array<{ worldName: string; cast: ServerFishingCast }> = [];
    const fishingTimeouts: Array<{ worldName: string; playerId: string }> = [];
    const fishingStates: Array<{ worldName: string; cast: ServerFishingCast }> = [];
    const completedFurnaces: Array<{ worldName: string; tx: number; ty: number }> = [];
    const completedEngines: Array<{ worldName: string; tx: number; ty: number }> = [];
    const expiredMines: Array<{ worldName: string; playerIds: string[] }> = [];

    for (const [wName, live] of this.worlds.entries()) {
      if (live.state.worldKind === 'mine_shaft' && live.state.expiresAt && now >= live.state.expiresAt) {
        expiredMines.push({ worldName: wName, playerIds: Array.from(live.players.keys()) });
        this.worlds.delete(wName);
        continue;
      }

      if (live.players.size === 0 && live.activeCasts.size === 0) continue;

      if (live.fluidFrontier.size > 0) {
        const deltas = stepFluidFrontier(live.state, live.fluidFrontier, 220);
        if (deltas.length > 0) {
          live.dirty = true;
          fluidUpdates.push({ worldName: wName, deltas });
        }
      }

      for (const [pid, cast] of live.activeCasts.entries()) {
        if (!cast.biting && now >= cast.biteAt) {
          cast.biting = true;
          fishingBites.push({ worldName: wName, cast });
        } else if (cast.biting && now >= cast.expiresAt) {
          live.activeCasts.delete(pid);
          fishingTimeouts.push({ worldName: wName, playerId: pid });
        }
      }

      if (live.state.furnaces) {
        for (const f of Object.values(live.state.furnaces)) {
          if (f.recipeId && f.finishesAt && now >= f.finishesAt && f.readyOutputItemId === 0) {
            const recipe = FURNACE_RECIPES.find((r) => r.id === f.recipeId);
            if (recipe) {
              f.readyOutputItemId = recipe.outputItemId;
              f.readyOutputQty = recipe.outputQty;
            }
            f.recipeId = null;
            f.startedAt = null;
            f.finishesAt = null;
            live.state.revision += 1;
            live.dirty = true;
            completedFurnaces.push({ worldName: wName, tx: f.x, ty: f.y });
          }
        }
      }
      if (live.state.matteragenEngines) {
        let enginesChanged = false;
        for (const engine of Object.values(live.state.matteragenEngines)) {
          if (engine.isReady) continue; // Stops past a singular yield until claimed
          const interval = getEffectiveMatteragenIntervalMs(engine.typeId, engine.level || 1);
          if (now - (engine.lastHarvestMs || engine.placedAtMs || now) >= interval) {
            engine.isReady = true;
            const engineTier = getMatteragenTier(engine.typeId);
            const filterOverride = this.gameConfig.matteragenFilters?.[engineTier];
            engine.storedDrops = rollMatteragenYield(engine.typeId, engine.level || 1, filterOverride);
            live.dirty = true;
            enginesChanged = true;
            completedEngines.push({ worldName: wName, tx: engine.x, ty: engine.y });
          }
        }
        if (enginesChanged) {
          live.state.revision += 1;
        }
      }
      if (live.state.atmMachines) {
        let atmsChanged = false;
        for (const atm of Object.values(live.state.atmMachines)) {
          if (atm.isReady) continue; // Holds single payout until collected
          const interval = atm.intervalMs || ATM_MIN_INTERVAL_MS;
          if (now - (atm.lastHarvestMs || atm.placedAtMs || now) >= interval) {
            atm.isReady = true;
            atm.storedGems = rollAtmGems();
            live.dirty = true;
            atmsChanged = true;
            completedEngines.push({ worldName: wName, tx: atm.x, ty: atm.y });
          }
        }
        if (atmsChanged) {
          live.state.revision += 1;
        }
      }
    }

    return { fluidUpdates, fishingBites, fishingTimeouts, fishingStates, completedFurnaces, completedEngines, expiredMines };
  }

  claimMatteragenEngine(
    account: PlayerAccount,
    worldName: string,
    tx: number,
    ty: number
  ):
    | {
        ok: true;
        notice: string;
        worldXpUpdate?: { worldXp: number; worldLevel: number; coreTokens: number; leveledUp: boolean } | null;
      }
    | { ok: false; message: string } {
    const live = this.worlds.get(worldName);
    if (!live) return { ok: false, message: 'World not found.' };
    const key = `${tx},${ty}`;
    const engine = live.state.matteragenEngines?.[key];
    if (!engine) return { ok: false, message: 'Matteragen Engine not found.' };
    if (
      live.state.worldLock &&
      live.state.worldLock.ownerId !== account.id &&
      !live.state.worldLock.editors.includes(account.id) &&
      account.role !== 'admin'
    ) {
      return { ok: false, message: 'Only the world owner or editors can claim engine yields.' };
    }
    if (!engine.isReady || !engine.storedDrops || engine.storedDrops.length === 0) {
      return { ok: false, message: 'Yield is not ready yet.' };
    }

    const unclaimed: { itemId: number; count: number }[] = [];
    let totalClaimed = 0;
    for (const drop of engine.storedDrops) {
      const res = this.addInventoryPartial(account, drop.itemId, drop.count);
      totalClaimed += res.added;
      if (res.remaining > 0) {
        unclaimed.push({ itemId: drop.itemId, count: res.remaining });
      }
    }

    if (totalClaimed === 0) {
      return {
        ok: false,
        message: 'Backpack full (20/20 slots) or item stacks maxed at 500/500. Clear space to claim yield.',
      };
    }

    const engLevel = Math.max(1, engine.level || 1);
    const branchTier: 1 | 2 | 3 | 4 | 5 =
      engine.typeId === ITEM_IDS.MATTERAGEN_COSMIC
        ? 5
        : engine.typeId === ITEM_IDS.MATTERAGEN_ARCANE
          ? 4
          : engine.typeId === ITEM_IDS.MATTERAGEN_LUMINESCENT
            ? 3
            : engine.typeId === ITEM_IDS.MATTERAGEN_GEOMINERAL
              ? 2
              : 1;

    if (unclaimed.length > 0) {
      engine.storedDrops = unclaimed;
      live.state.revision += 1;
      live.dirty = true;
      this.saveWorld(live);
      this.savePlayer(account);
      return {
        ok: true,
        notice: `Claimed ${totalClaimed} blocks (${unclaimed.reduce((s, d) => s + d.count, 0)} remaining — free Backpack space).`,
      };
    }

    const now = Date.now();
    const xpGain = 15 * engLevel;
    const gemBonus = 10 * engLevel;
    account.gems += gemBonus;
    const leveled = addXp(account.level, account.xp, xpGain);
    account.level = leveled.level;
    account.xp = leveled.xp;
    const remote = live.players.get(account.id);
    if (remote) remote.level = account.level;

    const farmMasteryGain = Math.max(6, branchTier * 8);
    const mRes = addMasteryXp(
      account.farmablockMasteryLevel,
      account.farmablockMasteryXp,
      farmMasteryGain,
      'farmablock'
    );
    account.farmablockMasteryLevel = mRes.level;
    account.farmablockMasteryXp = mRes.xp;

    const tokenEarned = this.tryAwardCoreToken(live, account, {
      kind: 'matteragen_harvest',
      branchTier,
      level: engLevel,
    });
    const worldXpUpdate = this.awardWorldXp(live, account, 10 * engLevel);

    engine.isReady = false;
    engine.storedDrops = [];
    engine.lastHarvestMs = now;
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    const eDef = getItemDef(engine.typeId);
    const notice = `Claimed ${totalClaimed} blocks & +${gemBonus} Gems from ${eDef?.name ?? 'Engine'}${tokenEarned ? ' (+1 Core Token!)' : ''}!`;
    return { ok: true, notice, worldXpUpdate };
  }

  unlockWorldCoreFurnace(
    account: PlayerAccount,
    worldName: string
  ):
    | {
        ok: true;
        tx: number;
        ty: number;
        coreTokens: number;
        notice: string;
      }
    | { ok: false; message: string } {
    const live = this.worlds.get(worldName);
    if (!live) return { ok: false, message: 'World not found.' };
    if (!live.state.worldLock) {
      return { ok: false, message: 'WorldCore Expansion requires an owned realm.' };
    }
    if (live.state.worldLock.ownerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: 'Only the World Owner can unlock WorldCore Expansions.' };
    }
    const worldLevel = Math.max(1, Math.floor(Number(live.state.worldLevel ?? 1)));
    if (worldLevel < 5) {
      return { ok: false, message: 'WorldCore Expansion unlocks at World Level 5.' };
    }
    if (live.state.hasFurnaceExpansion) {
      return { ok: false, message: 'Furnace Expansion is already unlocked in this world.' };
    }

    const dbCost = 2500;
    const tokenCost = 3;
    const curDb = Math.max(0, Math.floor(Number(account.alterbits ?? 0)));
    const curTokens = Math.max(0, Math.floor(Number(live.state.coreTokens ?? 0)));
    if (curDb < dbCost) {
      return { ok: false, message: `Need ${dbCost.toLocaleString()} Digibits (you have ${curDb.toLocaleString()}).` };
    }
    if (curTokens < tokenCost) {
      return { ok: false, message: `Need ${tokenCost} Core Tokens (WorldCore has ${curTokens}).` };
    }

    const coreX = live.state.worldLock.x;
    const coreY = live.state.worldLock.y;
    const fTx = coreX;
    const fTy = Math.max(1, coreY - 1);
    const fIdx = tileIndexIn(live.state, fTx, fTy);
    const fKey = `${fTx},${fTy}`;

    account.alterbits = curDb - dbCost;
    live.state.coreTokens = curTokens - tokenCost;
    live.state.hasFurnaceExpansion = true;
    live.state.fg[fIdx] = ITEM_IDS.AIR;
    if (live.state.plants[fKey]) delete live.state.plants[fKey];
    live.state.bg[fIdx] = ITEM_IDS.STONE_FURNACE;
    live.state.furnaces = live.state.furnaces ?? {};
    live.state.furnaces[fKey] = {
      x: fTx,
      y: fTy,
      ownerId: live.state.worldLock.ownerId,
      recipeId: null,
      startedAt: null,
      finishesAt: null,
      readyOutputItemId: 0,
      readyOutputQty: 0,
    };
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      tx: fTx,
      ty: fTy,
      coreTokens: live.state.coreTokens,
      notice: `WorldCore Expansion unlocked! Interactive Furnace spawned above WorldCore at (${fTx}, ${fTy}).`,
    };
  }

  unlockWorldCoreVaultbox(
    account: PlayerAccount,
    worldName: string,
    tx: number,
    ty: number
  ):
    | {
        ok: true;
        tx: number;
        ty: number;
        notice: string;
      }
    | { ok: false; message: string } {
    const live = this.worlds.get(worldName);
    if (!live) return { ok: false, message: 'World not found.' };
    if (!live.state.worldLock || isSystemWorld(live.state.name) || live.state.worldKind === 'mine_shaft') {
      return { ok: false, message: 'WorldCore Vaultbox upgrade requires an owned standard world.' };
    }
    if (live.state.worldLock.ownerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: 'Only the World Owner can unlock WorldCore upgrades.' };
    }
    const worldLevel = Math.max(1, Math.floor(Number(live.state.worldLevel ?? 1)));
    if (worldLevel < VAULTBOX_UPGRADE_MIN_LEVEL) {
      return { ok: false, message: `WorldCore Vaultbox unlocks at World Level ${VAULTBOX_UPGRADE_MIN_LEVEL}.` };
    }
    if (live.state.hasVaultboxExpansion) {
      return { ok: false, message: 'Vaultbox Expansion is already placed in this world.' };
    }

    const curDb = Math.max(0, Math.floor(Number(account.alterbits ?? 0)));
    if (curDb < VAULTBOX_UPGRADE_DIGIBITS_COST) {
      return {
        ok: false,
        message: `Need ${VAULTBOX_UPGRADE_DIGIBITS_COST.toLocaleString()} Digibits (you have ${curDb.toLocaleString()}).`,
      };
    }

    const ptx = Math.floor(Number(tx));
    const pty = Math.floor(Number(ty));
    const placementCheck = canPlaceWorldCoreVaultbox(live.state, ptx, pty);
    if (!placementCheck.ok) {
      return { ok: false, message: placementCheck.reason ?? 'Invalid Vaultbox placement tile.' };
    }

    const vIdx = tileIndexIn(live.state, ptx, pty);
    const vKey = `${ptx},${pty}`;

    account.alterbits = curDb - VAULTBOX_UPGRADE_DIGIBITS_COST;
    live.state.hasVaultboxExpansion = true;
    live.state.fg[vIdx] = ITEM_IDS.AIR;
    if (live.state.plants[vKey]) delete live.state.plants[vKey];
    live.state.bg[vIdx] = ITEM_IDS.VAULTBOX;
    live.state.vaultboxes = live.state.vaultboxes ?? {};
    live.state.vaultboxes[vKey] = {
      x: ptx,
      y: pty,
      ownerId: live.state.worldLock.ownerId,
      ownerName: live.state.worldLock.ownerName,
      slots: Array.from({ length: VAULTBOX_SLOT_COUNT }, () => null),
    };
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      tx: ptx,
      ty: pty,
      notice: `WorldCore Vaultbox placed at (${ptx}, ${pty})! Use Tinker Wrench to manage storage.`,
    };
  }

  unlockWorldCoreFishArchive(
    account: PlayerAccount,
    worldName: string,
    tx: number,
    ty: number
  ):
    | {
        ok: true;
        tx: number;
        ty: number;
        notice: string;
      }
    | { ok: false; message: string } {
    const live = this.worlds.get(worldName);
    if (!live) return { ok: false, message: 'World not found.' };
    if (!live.state.worldLock || isSystemWorld(live.state.name) || live.state.worldKind === 'mine_shaft') {
      return { ok: false, message: 'WorldCore Fish Archive expansion requires an owned standard world.' };
    }
    if (live.state.worldLock.ownerId !== account.id && account.role !== 'admin') {
      return { ok: false, message: 'Only the World Owner can unlock WorldCore expansions.' };
    }
    const worldLevel = Math.max(1, Math.floor(Number(live.state.worldLevel ?? 1)));
    if (worldLevel < FISH_ARCHIVE_UPGRADE_MIN_LEVEL) {
      return { ok: false, message: `WorldCore Fish Archive unlocks at World Level ${FISH_ARCHIVE_UPGRADE_MIN_LEVEL}.` };
    }
    if (live.state.hasFishArchiveExpansion) {
      return { ok: false, message: 'Fish Archive Expansion is already placed in this world.' };
    }

    const curPx = Math.max(0, Math.floor(Number(account.pixobytes ?? 0)));
    if (curPx < FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST) {
      return {
        ok: false,
        message: `Need ${FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST} Pixobytes (you have ${curPx}).`,
      };
    }

    const ptx = Math.floor(Number(tx));
    const pty = Math.floor(Number(ty));
    const placementCheck = canPlaceWorldCoreFishArchive(live.state, ptx, pty);
    if (!placementCheck.ok) {
      return { ok: false, message: placementCheck.reason ?? 'Invalid Fish Archive placement tile.' };
    }

    const aIdx = tileIndexIn(live.state, ptx, pty);
    const aKey = `${ptx},${pty}`;

    account.pixobytes = curPx - FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST;
    live.state.hasFishArchiveExpansion = true;
    live.state.fg[aIdx] = ITEM_IDS.AIR;
    if (live.state.plants[aKey]) delete live.state.plants[aKey];
    live.state.bg[aIdx] = ITEM_IDS.FISH_ARCHIVE;
    live.state.fishArchives = live.state.fishArchives ?? {};
    live.state.fishArchives[aKey] = {
      x: ptx,
      y: pty,
      ownerId: live.state.worldLock.ownerId,
      ownerName: live.state.worldLock.ownerName,
      fishes: [],
    };
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    this.savePlayer(account);
    return {
      ok: true,
      tx: ptx,
      ty: pty,
      notice: `WorldCore Fish Archive placed at (${ptx}, ${pty})! Tap or Wrench it to sort & store caught fish.`,
    };
  }

  upgradeMatteragenEngine(
    account: PlayerAccount,
    worldName: string,
    tx: number,
    ty: number
  ): { ok: true; level: number; coreTokens: number; notice: string } | { ok: false; message: string } {
    const live = this.worlds.get(worldName);
    if (!live) return { ok: false, message: 'World not found.' };
    const key = `${tx},${ty}`;
    const engine = live.state.matteragenEngines?.[key];
    if (!engine) return { ok: false, message: 'Matteragen Engine not found.' };
    if (
      live.state.worldLock &&
      live.state.worldLock.ownerId !== account.id &&
      !live.state.worldLock.editors.includes(account.id) &&
      account.role !== 'admin'
    ) {
      return { ok: false, message: 'Only the world owner can upgrade engines.' };
    }
    if (engine.level >= 5) {
      return { ok: false, message: 'Engine is already at maximum Level 5.' };
    }
    const cost = MATTERAGEN_UPGRADE_COSTS[engine.level] ?? 6;
    const availableTokens = Math.max(0, Math.floor(Number(live.state.coreTokens ?? 0)));
    if (availableTokens < cost) {
      return {
        ok: false,
        message: `Upgrading to Level ${engine.level + 1} requires ${cost} Core Tokens from WorldCore Storage. (World has ${availableTokens} Core Tokens)`,
      };
    }
    live.state.coreTokens = availableTokens - cost;
    engine.level += 1;
    live.state.revision += 1;
    live.dirty = true;
    this.saveWorld(live);
    return {
      ok: true,
      level: engine.level,
      coreTokens: live.state.coreTokens,
      notice: `Upgraded to Level ${engine.level} (-5% cycle time) using ${cost} Core Tokens!`,
    };
  }

  handleConfigureDoor(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number,
    targetX: number,
    targetY: number,
    rawLabel?: string
  ):
    | { ok: true; doorLink: import('../src/game/worldGen.ts').DoorLinkRecord; notice: string }
    | { ok: false; message: string } {
    if (isSystemWorld(live.state.name) && account.role !== 'admin') {
      return { ok: false, message: 'System world doorways cannot be reconfigured.' };
    }
    if (account.role !== 'admin' && !hasEditPermission(live.state, account.id, tx, ty, 'build')) {
      return { ok: false, message: 'Only the world owner or authorized editors can link this Door.' };
    }
    if (!inBoundsWorld(live.state, tx, ty) || !inBoundsWorld(live.state, targetX, targetY)) {
      return { ok: false, message: 'Target doorway coordinates are out of world bounds.' };
    }
    const idx = tileIndexIn(live.state, tx, ty);
    if (!isDoorBlock(live.state.bg[idx]) && !isDoorBlock(live.state.fg[idx])) {
      return { ok: false, message: 'No Doorway found at that tile.' };
    }
    const cleanLabel = (rawLabel ?? '').trim().slice(0, 32) || `Gateway (${targetX}, ${targetY})`;
    live.state.doorLinks = live.state.doorLinks ?? {};
    const record = {
      x: tx,
      y: ty,
      targetX: Math.floor(targetX),
      targetY: Math.floor(targetY),
      label: cleanLabel,
    };
    live.state.doorLinks[`${tx},${ty}`] = record;
    live.state.revision += 1;
    this.saveWorld(live);
    return {
      ok: true,
      doorLink: record,
      notice: `Linked Door at (${tx}, ${ty}) → (${record.targetX}, ${record.targetY}) [${cleanLabel}].`,
    };
  }

  handleUseDoor(
    live: LiveWorld,
    account: PlayerAccount,
    tx: number,
    ty: number
  ):
    | { ok: true; targetX: number; targetY: number; remote: RemotePlayerState; notice: string }
    | { ok: false; message: string } {
    if (live.state.name === 'NEXUS') {
      return { ok: false, message: 'Use the NEXUS Gateway menu to choose a destination.' };
    }
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Player not in world.' };
    const link = live.state.doorLinks?.[`${tx},${ty}`];
    if (!link) {
      return { ok: false, message: 'This Doorway is not linked yet. Use a Tinker Wrench to configure target coordinates.' };
    }
    if (!inBoundsWorld(live.state, link.targetX, link.targetY)) {
      return { ok: false, message: 'Linked destination is out of bounds.' };
    }
    playerState.x = link.targetX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
    playerState.y = (link.targetY + 1) * TILE_SIZE - PLAYER_HEIGHT;
    playerState.vx = 0;
    playerState.vy = 0;
    this.recordPlayerPose(live.state.name, account.id, {
      x: playerState.x,
      y: playerState.y,
      vx: 0,
      vy: 0,
      facing: playerState.facing,
      grounded: true,
    });
    return {
      ok: true,
      targetX: link.targetX,
      targetY: link.targetY,
      remote: playerState,
      notice: `Entered ${link.label || `Doorway → (${link.targetX}, ${link.targetY})`}!`,
    };
  }

  handleNexusTeleport(
    live: LiveWorld,
    account: PlayerAccount,
    targetX: number,
    targetY: number,
    rawLabel?: string
  ):
    | { ok: true; targetX: number; targetY: number; remote: RemotePlayerState; notice: string }
    | { ok: false; message: string } {
    if (live.state.name !== 'NEXUS') {
      return { ok: false, message: 'NEXUS Transit Door is only available inside NEXUS.' };
    }
    const playerState = live.players.get(account.id);
    if (!playerState) return { ok: false, message: 'Player not in NEXUS.' };
    const tx = Math.max(2, Math.min((live.state.width || 100) - 3, Math.floor(Number(targetX))));
    const ty = Math.max(2, Math.min((live.state.height || 60) - 3, Math.floor(Number(targetY))));
    playerState.x = tx * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
    playerState.y = (ty + 1) * TILE_SIZE - PLAYER_HEIGHT;
    playerState.vx = 0;
    playerState.vy = 0;
    this.recordPlayerPose(live.state.name, account.id, {
      x: playerState.x,
      y: playerState.y,
      vx: 0,
      vy: 0,
      facing: playerState.facing,
      grounded: true,
    });
    return {
      ok: true,
      targetX: tx,
      targetY: ty,
      remote: playerState,
      notice: `Traveled via NEXUS Multi-Way Door to ${rawLabel || `(${tx}, ${ty})`}!`,
    };
  }

  listWorldEntities(
    live: LiveWorld,
    callerAccount?: PlayerAccount | null
  ): {
    worldName: string;
    worldWidth: number;
    worldHeight: number;
    adminTx: number;
    adminTy: number;
    entities: WorldEntityDescriptor[];
  } {
    const w = worldWidth(live.state);
    const h = worldHeight(live.state);
    const entities: WorldEntityDescriptor[] = [];

    for (const p of live.players.values()) {
      const tx = Math.max(0, Math.min(w - 1, Math.floor((p.x + PLAYER_WIDTH * 0.5) / TILE_SIZE)));
      const ty = Math.max(0, Math.min(h - 1, Math.floor((p.y + PLAYER_HEIGHT - 4) / TILE_SIZE)));
      entities.push({
        entityId: p.id,
        kind: 'player',
        name: p.name,
        tx,
        ty,
        role: p.role,
        level: p.level,
      });
    }

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const fgId = live.state.fg[ty * w + tx];
        if (fgId === ITEM_IDS.LANDLORD_NPC || fgId === ITEM_IDS.GREENS_VENDOR_NPC) {
          entities.push({
            entityId: `npc:${fgId}:${tx},${ty}`,
            kind: 'npc',
            name:
              fgId === ITEM_IDS.LANDLORD_NPC
                ? 'Landlord · Realm Steward'
                : 'Fresh Greens Vendor',
            tx,
            ty,
            itemId: fgId,
          });
        }
      }
    }

    let adminTx = live.state.spawnX;
    let adminTy = live.state.spawnY;
    if (callerAccount) {
      const adminRemote = live.players.get(callerAccount.id);
      if (adminRemote) {
        adminTx = Math.max(
          0,
          Math.min(w - 1, Math.floor((adminRemote.x + PLAYER_WIDTH * 0.5) / TILE_SIZE))
        );
        adminTy = Math.max(
          0,
          Math.min(h - 1, Math.floor((adminRemote.y + PLAYER_HEIGHT - 4) / TILE_SIZE))
        );
      }
    }

    return {
      worldName: live.state.name,
      worldWidth: w,
      worldHeight: h,
      adminTx,
      adminTy,
      entities,
    };
  }

  handleAdminTeleportEntity(
    account: PlayerAccount,
    live: LiveWorld | null,
    opts: {
      entityKind: 'player' | 'npc';
      entityId: string;
      targetTx?: number;
      targetTy?: number;
      summon?: boolean;
    }
  ):
    | {
        ok: true;
        kind: 'player';
        playerId: string;
        remote: RemotePlayerState;
        tx: number;
        ty: number;
        notice: string;
        snapshot: ReturnType<AuthoritativeWorldStore['listWorldEntities']>;
      }
    | {
        ok: true;
        kind: 'npc';
        itemId: number;
        npcName: string;
        oldTx: number;
        oldTy: number;
        tx: number;
        ty: number;
        notice: string;
        snapshot: ReturnType<AuthoritativeWorldStore['listWorldEntities']>;
      }
    | { ok: false; message: string } {
    if (account.role !== 'admin') {
      return { ok: false, message: 'Administrator role required.' };
    }
    if (!live) {
      return { ok: false, message: 'Join a world to manage entities.' };
    }

    const w = worldWidth(live.state);
    const h = worldHeight(live.state);
    const adminRemote = live.players.get(account.id);
    const adminTx = adminRemote
      ? Math.max(0, Math.min(w - 1, Math.floor((adminRemote.x + PLAYER_WIDTH * 0.5) / TILE_SIZE)))
      : live.state.spawnX;
    const adminTy = adminRemote
      ? Math.max(0, Math.min(h - 2, Math.floor((adminRemote.y + PLAYER_HEIGHT - 4) / TILE_SIZE)))
      : live.state.spawnY;

    const rawTx = opts.summon ? adminTx : Number(opts.targetTx);
    const rawTy = opts.summon ? adminTy : Number(opts.targetTy);
    if (!Number.isFinite(rawTx) || !Number.isFinite(rawTy)) {
      return { ok: false, message: 'Valid target coordinates (X, Y) are required.' };
    }

    if (opts.entityKind === 'player') {
      const targetRemote = live.players.get(opts.entityId);
      if (!targetRemote) {
        return { ok: false, message: 'Selected player is not currently active in this world.' };
      }
      const tx = Math.max(0, Math.min(w - 1, Math.floor(rawTx)));
      const ty = Math.max(0, Math.min(h - 2, Math.floor(rawTy)));
      targetRemote.x = tx * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
      targetRemote.y = (ty + 1) * TILE_SIZE - PLAYER_HEIGHT;
      targetRemote.vx = 0;
      targetRemote.vy = 0;
      targetRemote.grounded = true;
      this.recordPlayerPose(live.state.name, targetRemote.id, {
        x: targetRemote.x,
        y: targetRemote.y,
        vx: 0,
        vy: 0,
        facing: targetRemote.facing,
        grounded: true,
      });
      const verb = opts.summon ? 'Summoned' : 'Teleported';
      const notice = `${verb} player ${targetRemote.name} to (${tx}, ${ty}).`;
      return {
        ok: true,
        kind: 'player',
        playerId: targetRemote.id,
        remote: targetRemote,
        tx,
        ty,
        notice,
        snapshot: this.listWorldEntities(live, account),
      };
    }

    if (opts.entityKind === 'npc') {
      const match = /^npc:(\d+):(\d+),(\d+)$/.exec(opts.entityId);
      if (!match) {
        return { ok: false, message: 'Invalid NPC identifier.' };
      }
      const itemId = Number(match[1]);
      const oldTx = Number(match[2]);
      const oldTy = Number(match[3]);
      if (
        (itemId !== ITEM_IDS.LANDLORD_NPC && itemId !== ITEM_IDS.GREENS_VENDOR_NPC) ||
        !inBoundsWorld(live.state, oldTx, oldTy)
      ) {
        return { ok: false, message: 'NPC is out of bounds or unsupported.' };
      }
      const oldIdx = tileIndexIn(live.state, oldTx, oldTy);
      if (live.state.fg[oldIdx] !== itemId) {
        return { ok: false, message: 'NPC is no longer at that location. Refresh the list.' };
      }

      // Clamp target coordinates inside valid 3x2 stand bounds [1..w-2, 1..h-2]
      const tx = Math.max(1, Math.min(w - 2, Math.floor(rawTx)));
      const ty = Math.max(1, Math.min(h - 2, Math.floor(rawTy)));
      const npcName =
        itemId === ITEM_IDS.LANDLORD_NPC
          ? 'Landlord · Realm Steward'
          : 'Fresh Greens Vendor';

      if (tx !== oldTx || ty !== oldTy) {
        const newIdx = tileIndexIn(live.state, tx, ty);
        const destFg = live.state.fg[newIdx];
        if (destFg !== ITEM_IDS.AIR) {
          return {
            ok: false,
            message: `Cannot relocate ${npcName} to (${tx}, ${ty}): target tile is occupied.`,
          };
        }
        live.state.fg[oldIdx] = ITEM_IDS.AIR;
        live.damage.delete(`${oldTx},${oldTy}`);
        live.state.fg[newIdx] = itemId;
        live.state.revision += 1;
        this.saveWorld(live);
      }

      const verb = opts.summon ? 'Summoned' : 'Teleported';
      const notice = `${verb} ${npcName} to (${tx}, ${ty}).`;
      return {
        ok: true,
        kind: 'npc',
        itemId,
        npcName,
        oldTx,
        oldTy,
        tx,
        ty,
        notice,
        snapshot: this.listWorldEntities(live, account),
      };
    }

    return { ok: false, message: 'Unsupported entity kind.' };
  }

  tickBfgCollectors(now: number): Array<{
    worldName: string;
    collectorTiles: Array<{ tx: number; ty: number }>;
    harvestedTiles: Array<{ tx: number; ty: number }>;
    removedDropIds: string[];
  }> {
    const updates: Array<{
      worldName: string;
      collectorTiles: Array<{ tx: number; ty: number }>;
      harvestedTiles: Array<{ tx: number; ty: number }>;
      removedDropIds: string[];
    }> = [];

    for (const [wName, live] of this.worlds.entries()) {
      if (live.players.size === 0 || !live.state.bfgCollectors) continue;
      const collectors = Object.values(live.state.bfgCollectors);
      if (collectors.length === 0) continue;

      const collectorTiles: Array<{ tx: number; ty: number }> = [];
      const harvestedTiles: Array<{ tx: number; ty: number }> = [];
      const removedDropIds: string[] = [];

      const storeInBfg = (bfg: BfgCollectorRecord, itemId: number, qty: number) => {
        const existing = bfg.storedItems.find((s) => s.itemId === itemId);
        if (existing) existing.qty += qty;
        else bfg.storedItems.push({ itemId, qty });
      };

      for (const bfg of collectors) {
        if (!bfg.active) continue;
        let touched = false;

        // 1. Harvest mature trees within 3-tile radius (excluding soil crops which ripen into Crop Blocks)
        for (const [key, plant] of Object.entries(live.state.plants)) {
          if (isCropSeed(plant.seedId)) continue;
          if (Math.max(Math.abs(plant.x - bfg.x), Math.abs(plant.y - bfg.y)) > 3) continue;
          const growth = getPlantGrowthState(plant, now);
          if (growth.stage !== 'mature') continue;
          const seedDef = getEffectiveItemDef(plant.seedId, this.gameConfig);
          delete live.state.plants[key];
          harvestedTiles.push({ tx: plant.x, ty: plant.y });
          for (const reward of rollTreeHarvestRewards(plant.seedId, seedDef)) {
            storeInBfg(bfg, reward.itemId, reward.qty);
          }
          bfg.storedGems += 2 + Math.floor(Math.random() * 3);
          touched = true;
        }

        // 2. Magnet nearby drops within 5 tiles into buffer (skip unstackable fish drops so they retain unique weight/value)
        for (const [dropId, drop] of live.drops.entries()) {
          if (drop.fishInstanceId || isFishItem(drop.itemId)) continue;
          const dTiles = Math.hypot(
            drop.x / TILE_SIZE - (bfg.x + 0.5),
            drop.y / TILE_SIZE - (bfg.y + 0.5)
          );
          if (dTiles <= 5.2) {
            live.drops.delete(dropId);
            removedDropIds.push(dropId);
            if (drop.isGem) bfg.storedGems += drop.qty;
            else storeInBfg(bfg, drop.itemId, drop.qty);
            touched = true;
          }
        }

        if (touched) {
          collectorTiles.push({ tx: bfg.x, ty: bfg.y });
        }
      }

      if (collectorTiles.length > 0 || harvestedTiles.length > 0 || removedDropIds.length > 0) {
        live.state.revision += 1;
        this.saveWorld(live);
        updates.push({ worldName: wName, collectorTiles, harvestedTiles, removedDropIds });
      }
    }
    return updates;
  }

  handleEquipWearable(
    account: PlayerAccount,
    itemId: number
  ): { ok: true; notice: string } | { ok: false; message: string } {
    const def = getItemDef(itemId);
    const slot = getWardrobeSlotForItem(itemId);
    if (!def || !slot) {
      return { ok: false, message: 'Item is not a wearable cosmetic, handheld tool, or fishing bait.' };
    }
    const owned = account.inventory.find((s) => s.itemId === itemId);
    if (!owned || owned.qty < 1) {
      return { ok: false, message: 'You do not own that item.' };
    }

    if (slot === 'bait') {
      if (!isFishingRodItem(account.equipped.hand)) {
        return { ok: false, message: 'Equip a Fishing Rod in your Hand slot first to unlock the Bait slot.' };
      }
      if (account.equipped.bait === itemId) {
        delete account.equipped.bait;
        this.savePlayer(account);
        return { ok: true, notice: `Returned ${def.name} to Backpack.` };
      }
      account.equipped.bait = itemId;
      this.savePlayer(account);
      return { ok: true, notice: `Equipped ${def.name} in Bait slot!` };
    }

    if (account.equipped[slot] === itemId) {
      delete account.equipped[slot];
      // If unequipping a Fishing Rod from Hand slot, vanish the Bait slot and return equipped bait to inventory
      if (slot === 'hand' && isFishingRodItem(itemId) && account.equipped.bait) {
        delete account.equipped.bait;
      }
      this.savePlayer(account);
      return { ok: true, notice: `Unequipped ${def.name}.` };
    }

    account.equipped[slot] = itemId;
    // If replacing a Fishing Rod in Hand slot with a non-rod tool, vanish the Bait slot
    if (slot === 'hand' && !isFishingRodItem(itemId) && account.equipped.bait) {
      delete account.equipped.bait;
    }
    this.savePlayer(account);
    return { ok: true, notice: `Equipped ${def.name}!` };
  }

  handleUpgradeInventorySlots(
    account: PlayerAccount
  ): { ok: true; newMaxSlots: number; costGems: number; notice: string } | { ok: false; message: string } {
    const curMax = this.getMaxBackpackSlots(account);
    if (curMax >= MAX_UPGRADED_INVENTORY_SLOTS) {
      return {
        ok: false,
        message: `Backpack is already at maximum capacity (${MAX_UPGRADED_INVENTORY_SLOTS} slots).`,
      };
    }
    const costGems = getNextInventoryUpgradeCost(curMax);
    if (costGems === null) {
      return { ok: false, message: 'Maximum Backpack capacity reached.' };
    }
    if (account.gems < costGems) {
      return {
        ok: false,
        message: `Need ${costGems} Gems to expand Backpack to ${curMax + INVENTORY_UPGRADE_STEP} slots (have ${account.gems} Gems).`,
      };
    }
    account.gems -= costGems;
    const newMaxSlots = Math.min(MAX_UPGRADED_INVENTORY_SLOTS, curMax + INVENTORY_UPGRADE_STEP);
    account.maxInventorySlots = newMaxSlots;
    this.savePlayer(account);
    return {
      ok: true,
      newMaxSlots,
      costGems,
      notice: `Backpack upgraded to ${newMaxSlots} slots (+${INVENTORY_UPGRADE_STEP} slots)!`,
    };
  }

  handleFriendAction(
    account: PlayerAccount,
    action: 'send_request' | 'accept' | 'decline' | 'remove',
    targetNameOrId: string
  ): { ok: true; targetAccount?: PlayerAccount; notice: string } | { ok: false; message: string } {
    const cleanTarget = targetNameOrId.trim();
    if (!cleanTarget) return { ok: false, message: 'Enter a player name.' };

    if (action === 'send_request') {
      const target = this.findPlayerByNameOrId(cleanTarget);
      if (!target) {
        return { ok: false, message: `Player "${cleanTarget}" not found.` };
      }
      if (target.id === account.id) {
        return { ok: false, message: 'You cannot send a friend request to yourself.' };
      }
      if (account.friends.includes(target.id)) {
        return { ok: false, message: `${target.name} is already on your Friend List.` };
      }
      if (!target.incomingRequests.some((r) => r.fromId === account.id)) {
        target.incomingRequests.push({
          fromId: account.id,
          fromName: account.name,
          timestamp: Date.now(),
        });
        this.savePlayer(target);
      }
      return { ok: true, targetAccount: target, notice: `Friend request sent to ${target.name}.` };
    }

    if (action === 'accept') {
      const req = account.incomingRequests.find((r) => r.fromId === cleanTarget || r.fromName === cleanTarget);
      if (!req) return { ok: false, message: 'Friend request not found.' };
      account.incomingRequests = account.incomingRequests.filter((r) => r.fromId !== req.fromId);
      if (!account.friends.includes(req.fromId)) {
        account.friends.push(req.fromId);
        account.stats.friendsAdded = (account.stats.friendsAdded ?? 0) + 1;
      }
      const sender = this.findPlayerByNameOrId(req.fromId);
      if (sender && !sender.friends.includes(account.id)) {
        sender.friends.push(account.id);
        sender.stats.friendsAdded = (sender.stats.friendsAdded ?? 0) + 1;
        this.savePlayer(sender);
      }
      this.savePlayer(account);
      return { ok: true, targetAccount: sender ?? undefined, notice: `You and ${req.fromName} are now friends!` };
    }

    if (action === 'decline') {
      account.incomingRequests = account.incomingRequests.filter(
        (r) => r.fromId !== cleanTarget && r.fromName !== cleanTarget
      );
      this.savePlayer(account);
      return { ok: true, notice: 'Declined friend request.' };
    }

    if (action === 'remove') {
      account.friends = account.friends.filter((id) => id !== cleanTarget);
      const target = this.findPlayerByNameOrId(cleanTarget);
      if (target) {
        target.friends = target.friends.filter((id) => id !== account.id);
        this.savePlayer(target);
      }
      this.savePlayer(account);
      return { ok: true, targetAccount: target ?? undefined, notice: 'Removed friend.' };
    }

    return { ok: false, message: 'Unknown friend action.' };
  }

  handleClaimAchievement(
    account: PlayerAccount,
    achievementId: string
  ): { ok: true; notice: string } | { ok: false; message: string } {
    const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
    if (!ach) return { ok: false, message: 'Achievement not found.' };
    if (account.claimedAchievements.includes(ach.id)) {
      return { ok: false, message: 'Achievement reward already claimed.' };
    }
    const progress = account.stats[ach.statKey] ?? 0;
    if (progress < ach.target) {
      return { ok: false, message: `Progress ${progress}/${ach.target} — not yet complete.` };
    }

    account.claimedAchievements.push(ach.id);
    account.gems += ach.gemReward;
    const leveled = addXp(account.level, account.xp, ach.xpReward);
    account.level = leveled.level;
    account.xp = leveled.xp;
    this.savePlayer(account);
    return {
      ok: true,
      notice: `Claimed "${ach.name}": +${ach.gemReward} Gems & +${ach.xpReward} XP!`,
    };
  }

  handleToggleFavoriteWorld(account: PlayerAccount, rawWorldName: string): string {
    const v = validateWorldName(rawWorldName);
    if (!v.ok) return 'Invalid world name.';
    const name = v.normalized;
    if (account.favoriteWorlds.includes(name)) {
      account.favoriteWorlds = account.favoriteWorlds.filter((w) => w !== name);
      this.savePlayer(account);
      return `Removed ${name} from Favorites.`;
    }
    account.favoriteWorlds.push(name);
    this.savePlayer(account);
    return `Added ${name} to Favorites!`;
  }

  handleChat(live: LiveWorld, account: PlayerAccount, rawText: string): ChatMessage | null {
    const now = Date.now();
    const prev = this.lastChatAt.get(account.id) ?? 0;
    if (now - prev < 500) return null;
    const text = rawText.trim().slice(0, 140);
    if (!text) return null;
    this.lastChatAt.set(account.id, now);

    const msg: ChatMessage = {
      id: `msg_${now}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: account.id,
      senderName: account.name,
      text,
      timestamp: now,
    };
    live.chatHistory.push(msg);
    if (live.chatHistory.length > 40) {
      live.chatHistory.shift();
    }
    return msg;
  }
}
