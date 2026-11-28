import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG,
  ITEM_IDS,
  MATTERAGEN_TIER_FILTER_DEFAULTS,
  RETIRED_ITEM_IDS,
  getFarmableSpec,
  getMatteragenTier,
  rollMatteragenYield,
} from './catalog.ts';
import {
  DEFAULT_DEPTH_WAIT_LIMITS_SEC,
  DEFAULT_FISHING_BAITS,
  DEFAULT_FISHING_DEPTHS,
  DEFAULT_FISHING_RODS,
  FISHING_MINIGAME_CONFIG,
  FishingMinigameController,
  buildFishingModifiers,
  computeAdjustedSpeciesChances,
  computeAutoFloaterDepth,
  computeBaitDepthFalloff,
  computeSpeciesSizeDifficultyMultiplier,
  formatFishCatchTitle,
  formatFishWeight,
  formatFishWeightPrecise,
  getDepthWaitLimits,
  getFishSizeBadgeSpec,
  getFishSizeCode,
  getFishSizeRank,
  getFishSizeTierForWeight,
  getFishSpeciesProfile,
  getFishVisualScale,
  getSpeciesWeightRanges,
  isWithinFishingCastRange,
  measureWaterColumnDepth,
  rollBiteWaitSeconds,
  rollFishWeightAndTier,
} from './fishing.ts';
import { DROP_MAGNET_RADIUS, PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from './constants.ts';
import { ensureFluidArrays } from './fluids.ts';
import { generateWorld } from './worldGen.ts';
import { isPlayerTouchingDrop, isWearableHandTool, tileIndexIn } from './rules.ts';

test('6 pre-existing rods, water column depth (1 block = D1), and auto floater depth capping', () => {
  assert.equal(DEFAULT_FISHING_RODS.length, 6);
  const expectedRodIds = [
    ITEM_IDS.TOY_OF_A_ROD,
    ITEM_IDS.RUSTY_DUSTY_ROD,
    ITEM_IDS.HOBBYIST_FISHING_ROD,
    ITEM_IDS.COMPETITIVE_FISHING_ROD,
    ITEM_IDS.REINFORCED_STRONGMAN_ROD,
    ITEM_IDS.UNIVERSAL_MASTER_ROD,
  ];
  DEFAULT_FISHING_RODS.forEach((rod, idx) => {
    assert.equal(rod.itemId, expectedRodIds[idx]);
    assert.equal(rod.maxDepth, idx + 1);
    assert.ok(rod.reelerReflex > 0);
    assert.ok(rod.dragStrength > 0);
  });

  // Auto floater depth caps at rod.maxDepth in deeper water, and matches shallower water
  assert.equal(computeAutoFloaterDepth(5, 1), 1);
  assert.equal(computeAutoFloaterDepth(2, 6), 2);
  assert.equal(computeAutoFloaterDepth(8, 6), 6);

  // Measure vertical water column depth (1 water tile height = Depth 1)
  const world = generateWorld('DEPTHCHECK');
  ensureFluidArrays(world);
  const tx = 20;
  for (let y = 10; y < 20; y++) {
    const idx = tileIndexIn(world, tx, y);
    world.fg[idx] = ITEM_IDS.AIR;
    world.fluidType![idx] = 0;
    world.fluidLevel![idx] = 0;
  }
  // Fill 4 water tiles vertically from y=12..15, solid stone at y=16
  for (let y = 12; y <= 15; y++) {
    const idx = tileIndexIn(world, tx, y);
    world.fluidType![idx] = 1;
    world.fluidLevel![idx] = 8;
  }
  world.fg[tileIndexIn(world, tx, 16)] = ITEM_IDS.GP_ROCK;

  assert.equal(measureWaterColumnDepth(world, tx, 12).waterColumnTiles, 4);
  assert.equal(measureWaterColumnDepth(world, tx, 12).isWaterSurface, true);
  assert.equal(measureWaterColumnDepth(world, tx, 14).isWaterSurface, false);
});

test('12 baits/lures (2 per depth) decay by 0.5 per depth step up AND down', () => {
  assert.equal(DEFAULT_FISHING_BAITS.length, 12);
  for (let d = 1; d <= 6; d++) {
    const pair = DEFAULT_FISHING_BAITS.filter((b) => b.intendedDepth === d);
    assert.equal(pair.length, 2, `Depth ${d} must have exactly 2 baits`);
    assert.ok(pair[1].bigFishMagnet > pair[0].bigFishMagnet, `Upgraded bait at D${d} must beat standard`);
    assert.ok(pair[1].exoticFilter > pair[0].exoticFilter, `Upgraded bait at D${d} must beat standard`);
  }

  // Exact halving both shallower and deeper from intendedDepth = 3
  assert.equal(computeBaitDepthFalloff(3, 3, 0.5), 1);
  assert.equal(computeBaitDepthFalloff(2, 3, 0.5), 0.5);
  assert.equal(computeBaitDepthFalloff(4, 3, 0.5), 0.5);
  assert.equal(computeBaitDepthFalloff(1, 3, 0.5), 0.25);
  assert.equal(computeBaitDepthFalloff(5, 3, 0.5), 0.25);
  assert.equal(computeBaitDepthFalloff(6, 3, 0.5), 0.125);
});

test('20 real-world fish species across D1-D6 match exact per-depth counts, sum to 100%, and support Exotic Filter & Big Fish Magnet', () => {
  const expectedCounts: Record<number, number> = { 1: 3, 2: 2, 3: 2, 4: 5, 5: 4, 6: 4 };
  let totalSpecies = 0;

  for (const depthCfg of DEFAULT_FISHING_DEPTHS) {
    assert.equal(
      depthCfg.species.length,
      expectedCounts[depthCfg.depth],
      `Depth ${depthCfg.depth} species count mismatch`
    );
    totalSpecies += depthCfg.species.length;

    const sum = depthCfg.species.reduce((acc, s) => acc + s.biteChancePct, 0);
    assert.ok(Math.abs(sum - 100) < 0.01, `Depth ${depthCfg.depth} bite percentages must sum to 100% (got ${sum})`);

    // Every fish species must exist in CATALOG as unstackable (stackLimit === 1)
    for (const sp of depthCfg.species) {
      const def = CATALOG[sp.itemId];
      assert.ok(def, `Missing catalog item for ${sp.name}`);
      assert.equal(def.stackLimit, 1, `${sp.name} must be unstackable (stackLimit === 1)`);
      assert.ok(sp.minWeightGrams > 0 && sp.maxWeightGrams > sp.minWeightGrams);
    }
  }
  assert.equal(totalSpecies, 20, 'Total fish species across D1-D6 must equal 20');

  // Exotic Filter increases rare fish share while keeping total at 100%
  const d4 = DEFAULT_FISHING_DEPTHS.find((d) => d.depth === 4)!;
  const d4Bait = DEFAULT_FISHING_BAITS.find((b) => b.intendedDepth === 4 && b.pairRank === 2)!;
  const baseChances = computeAdjustedSpeciesChances(d4.species, 0);
  const filteredChances = computeAdjustedSpeciesChances(d4.species, d4Bait.exoticFilter);
  const filteredSum = filteredChances.reduce((acc, c) => acc + c.chancePct, 0);
  assert.ok(Math.abs(filteredSum - 100) < 0.05, `Filtered D4 chances must sum to 100% (got ${filteredSum})`);
  const oarfishBase = baseChances.find((c) => c.species.itemId === ITEM_IDS.FISH_GIANT_OARFISH)!.chancePct;
  const oarfishFiltered = filteredChances.find((c) => c.species.itemId === ITEM_IDS.FISH_GIANT_OARFISH)!.chancePct;
  assert.ok(oarfishFiltered > oarfishBase, 'Exotic Filter must boost rarer fish bite share');

  // Weight formatting always in 0.00kg format (never grams directly)
  assert.equal(formatFishWeight(420), '0.42kg');
  assert.equal(formatFishWeight(14650), '14.65kg');

  // Big Fish Magnet shifts weight upward on average
  const sp = d4.species[0];
  const rollLow = rollFishWeightAndTier(sp, d4.sizeChances, 0, () => 0.85);
  const rollBoosted = rollFishWeightAndTier(sp, d4.sizeChances, d4Bait.bigFishMagnet, () => 0.85);
  assert.ok(rollBoosted.weightGrams >= rollLow.weightGrams, 'Big Fish Magnet must bias weight upward');
});

test('FishingMinigameController enforces 5 FSM phases, horizontal momentum reticle physics, instant-catch bypass, and manual Land gate', () => {
  let rngVal = 0.99; // Avoid random lure steal / instant runs when deterministic
  const ctrl = new FishingMinigameController({
    config: { ...FISHING_MINIGAME_CONFIG, base_lure_stolen_chance: 0 },
    rng: () => rngVal,
  });

  // 1. IDLE_READY -> WAITING
  assert.equal(ctrl.getPhase(), 'IDLE_READY');
  ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 2, facing: 1, waitDurationSec: 1.5 });
  assert.equal(ctrl.getPhase(), 'WAITING');

  // 2. Instant-catch non-fish bypasses REELING immediately on Hook tap
  ctrl.triggerBite({
    kind: 'instant_item',
    itemId: ITEM_IDS.GP_WOOD_BLOCK,
    name: 'Sunken Planks',
    depth: 2,
    qty: 2,
  });
  assert.equal(ctrl.getPhase(), 'STRIKE_WINDOW');
  const instantRes = ctrl.pressActionButton();
  assert.equal(instantRes.snapshot.phase, 'IDLE_READY');
  assert.equal(instantRes.snapshot.lastEvent, 'instant_catch');
  assert.equal(instantRes.awardPayload?.itemId, ITEM_IDS.GP_WOOD_BLOCK);

  // 3. Live fish hooked -> REELING with horizontal momentum reticle & wall clamp
  ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 1, facing: 1, waitDurationSec: 1.0 });
  ctrl.triggerBite({
    kind: 'fish',
    itemId: ITEM_IDS.FISH_BLUEGILL,
    name: 'Bluegill Sunfish',
    depth: 1,
    weightGrams: 380,
    sizeTier: 'medium',
    difficulty: 0.6,
    fishRunBias: 0.5,
  });
  ctrl.pressActionButton();
  assert.equal(ctrl.getPhase(), 'REELING');

  // Hold Right -> reticle accelerates smoothly, then releasing glides with drag (not instant 0 velocity)
  ctrl.setTrackInput(false, true);
  ctrl.step(0.1);
  const velWhileHolding = ctrl.getSnapshot().reticleVel;
  assert.ok(velWhileHolding > 0.2, 'Holding Right must accelerate reticle positively');

  ctrl.setTrackInput(false, false);
  ctrl.step(0.05);
  const velAfterRelease = ctrl.getSnapshot().reticleVel;
  assert.ok(
    velAfterRelease > 0 && velAfterRelease < velWhileHolding,
    'Releasing input must smoothly damp velocity with reticle_drag instead of stopping instantaneously'
  );

  // SAFETY GUARDRAIL: Premature Land tap while catchProgress < 1.0 is strictly ignored
  const beforePremature = ctrl.getSnapshot();
  assert.ok(beforePremature.catchProgress < 1.0);
  const afterPremature = ctrl.pressActionButton().snapshot;
  assert.equal(afterPremature.phase, 'REELING', 'Premature tap must NOT cancel or end reeling');

  // Simulate staying overlapped until 100% -> enters LAND_READY without auto-catching
  ctrl.updateModifiers({
    target_zone_width: 0.9, // Wide enough to keep fish continuously overlapped for test determinism
    reticle_speed_multiplier: 1.0,
    fish_resistance_damping: 1.5,
    progress_fill_rate: 4.0,
    fish_move_speed: 0.3,
    fish_run_probability: 0.0,
    strike_window_duration: 2.0,
    bite_wait_rate: 1.0,
    small_bite_sensitivity: 0.8,
    prevent_lure_stolen: true,
  });
  for (let i = 0; i < 40; i++) {
    ctrl.step(0.05);
  }
  assert.equal(ctrl.getPhase(), 'LAND_READY', 'Reaching 100% must wait at LAND_READY for manual Land tap');
  assert.equal(ctrl.getSnapshot().catchProgress, 1.0);

  // Manual Land tap resolves the catch cleanly!
  const landRes = ctrl.pressActionButton();
  assert.equal(landRes.snapshot.phase, 'IDLE_READY');
  assert.equal(landRes.snapshot.lastEvent, 'catch_landed');
  assert.equal(landRes.awardPayload?.itemId, ITEM_IDS.FISH_BLUEGILL);
});

test('5-Tier Fuel Cell Farmablocks (25 blocks) replace all 40 legacy Farmablocks & Seeds and obey Matteragen per-unit 1-4 tier filters', () => {
  // All 40 legacy Farmablocks (900..939) & 40 legacy Seeds (950..989) are retired & absent from CATALOG
  for (let id = 900; id <= 939; id++) {
    assert.equal(CATALOG[id], undefined, `Legacy farmablock #${id} must be removed from CATALOG`);
    assert.ok(RETIRED_ITEM_IDS.has(id), `Legacy farmablock #${id} must be in RETIRED_ITEM_IDS`);
  }
  for (let id = 950; id <= 989; id++) {
    assert.equal(CATALOG[id], undefined, `Legacy farmablock seed #${id} must be removed from CATALOG`);
    assert.ok(RETIRED_ITEM_IDS.has(id), `Legacy farmablock seed #${id} must be in RETIRED_ITEM_IDS`);
  }

  // Exactly 25 Fuel Cell Farmablocks (5 Tiers x 5 Volumes: 1200..1224) with ascending tier hardness & gem bands
  const fuelCells = Object.values(CATALOG).filter((d) => d.id >= 1200 && d.id <= 1224);
  assert.equal(fuelCells.length, 25);

  for (let tier = 1; tier <= 5; tier++) {
    const tierCells = fuelCells.filter((c) => c.farmableTier === tier).sort((a, b) => a.id - b.id);
    assert.equal(tierCells.length, 5, `Tier ${tier} must have 5 volume states`);
    const v1Spec = getFarmableSpec(tierCells[0].id)!;
    const v5Spec = getFarmableSpec(tierCells[4].id)!;
    // Volume 5 must pay more gems than Volume 1 within the same tier
    assert.ok(
      v5Spec.maxGemDrop > v1Spec.maxGemDrop,
      `Tier ${tier} Vol 5 gem payout must exceed Vol 1`
    );
    if (tier > 1) {
      const prevTierFirst = fuelCells.find((c) => c.farmableTier === tier - 1)!;
      assert.ok(
        tierCells[0].hardness > prevTierFirst.hardness,
        `Tier ${tier} hardness must exceed Tier ${tier - 1}`
      );
    }
  }

  // Matteragen generators locked to their Tier roll 1-4 Total Units, each individually filtered within that Tier
  const genIds = [
    ITEM_IDS.MATTERAGEN_BOTANICAL,
    ITEM_IDS.MATTERAGEN_GEOMINERAL,
    ITEM_IDS.MATTERAGEN_LUMINESCENT,
    ITEM_IDS.MATTERAGEN_ARCANE,
    ITEM_IDS.MATTERAGEN_COSMIC,
  ];
  genIds.forEach((genId, idx) => {
    const expectedTier = (idx + 1) as 1 | 2 | 3 | 4 | 5;
    assert.equal(getMatteragenTier(genId), expectedTier);
    const filter = MATTERAGEN_TIER_FILTER_DEFAULTS[expectedTier];
    assert.equal(filter.minUnits, 1);
    assert.equal(filter.maxUnits, 4);

    for (let trial = 0; trial < 25; trial++) {
      const drops = rollMatteragenYield(genId, 1, filter);
      const totalUnits = drops.reduce((acc, d) => acc + d.count, 0);
      assert.ok(totalUnits >= 1 && totalUnits <= 4, `Gen Tier ${expectedTier} must yield 1-4 units (got ${totalUnits})`);
      for (const drop of drops) {
        const def = CATALOG[drop.itemId];
        assert.ok(def, `Drop #${drop.itemId} must exist`);
        assert.equal(
          def.farmableTier,
          expectedTier,
          `Gen Tier ${expectedTier} must only drop Tier ${expectedTier} Fuel Cells (got T${def.farmableTier})`
        );
      }
    }
  });
});

test('Inventory Drop Item spawns full-quantity floating WorldDrop with 3s self-pickup cooldown, Admin delete_inventory_slot deletes individual fish/stack slots, and FishingMinigameController subscribeFrame streams 60fps updates', async () => {
  const { AuthoritativeWorldStore } = await import('../../server/worldStore.ts');

  // SubscribeFrame and pre-populated bitePayload race safety
  const ctrl = new FishingMinigameController();
  let frameCallbacks = 0;
  const unsub = ctrl.subscribeFrame(() => {
    frameCallbacks++;
  });
  ctrl.startCast({
    bobberTx: 12,
    bobberTy: 10,
    effectiveDepth: 2,
    facing: 1,
    waitDurationSec: 0.2,
    bitePayload: {
      kind: 'fish',
      itemId: ITEM_IDS.FISH_RAINBOW_TROUT,
      name: 'Rainbow Trout',
      depth: 2,
      weightGrams: 1850,
      sizeTier: 'large',
      difficulty: 0.85,
      fishRunBias: 0.4,
    },
  });
  // Expire wait timer purely via step() before server triggerBite arrives (step clamps dt to 0.1s per frame)
  ctrl.step(0.1);
  ctrl.step(0.1);
  ctrl.step(0.1);
  assert.equal(ctrl.getPhase(), 'STRIKE_WINDOW');
  assert.equal(ctrl.getSnapshot().bitePayload?.itemId, ITEM_IDS.FISH_RAINBOW_TROUT);
  assert.ok(frameCallbacks >= 2, 'subscribeFrame must fire on startCast and step');
  unsub();

  // Join world via AuthoritativeWorldStore to test full-quantity dropInventoryItemToWorld, 3s pickup cooldown, and trashInventoryItem
  const store = new AuthoritativeWorldStore();
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  const reg = store.registerAccount({
    email: `droptest_${suffix.toLowerCase()}@alteria.test`,
    username: `DR${suffix}`,
    password: 'StrongPass123!',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  const account = reg.account;

  const joined = store.joinWorld(account, `DROPTEST${suffix}`);
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  const live = joined.world;

  store.addInventoryPartial(account, ITEM_IDS.BAIT_D1_EARTHWORM, 42);
  assert.equal(account.inventory.find((s) => s.itemId === ITEM_IDS.BAIT_D1_EARTHWORM)?.qty, 42);

  const dropRes = store.handleDropInventoryItem(live, account, { itemId: ITEM_IDS.BAIT_D1_EARTHWORM });
  assert.equal(dropRes.ok, true);
  if (!dropRes.ok) return;
  assert.equal(
    account.inventory.find((s) => s.itemId === ITEM_IDS.BAIT_D1_EARTHWORM),
    undefined,
    'Drop Item must drop full quantity from inventory'
  );
  assert.equal(live.drops.has(dropRes.drop.id), true, 'Drop Item must spawn a floating WorldDrop in the world');
  assert.equal(dropRes.drop.itemId, ITEM_IDS.BAIT_D1_EARTHWORM);
  assert.equal(dropRes.drop.qty, 42);
  assert.equal(dropRes.drop.droppedByPlayerId, account.id);
  assert.ok((dropRes.drop.pickupUnlockAt ?? 0) > Date.now(), 'Spawned drop must have a 3s self-pickup cooldown');

  // Immediate self-pickup before cooldown expires must be ignored
  const immediatePickup = store.handlePickupDrop(live, account, dropRes.drop.id);
  assert.equal(immediatePickup.ok, false, 'Self-pickup must be blocked during 3s cooldown');
  assert.equal(live.drops.has(dropRes.drop.id), true);

  // Admin delete_inventory_slot (trashInventoryItem) for individual caught fish instance
  const f1 = store.addFishInventorySlot(account, ITEM_IDS.FISH_SWORDFISH, 124500, 'huge', 4);
  const f2 = store.addFishInventorySlot(account, ITEM_IDS.FISH_BLUEGILL, 310, 'medium', 1);
  assert.equal(f1.ok && f2.ok, true);
  if (!f1.ok || !f2.ok) return;

  const delRes = store.trashInventoryItem(account, {
    itemId: ITEM_IDS.FISH_SWORDFISH,
    fishInstanceId: f1.slot.fishInstanceId,
  });
  assert.equal(delRes.ok, true);
  assert.equal(
    account.inventory.some((s) => s.fishInstanceId === f1.slot.fishInstanceId),
    false,
    'Deleted fish slot must be removed'
  );
  assert.equal(
    account.inventory.some((s) => s.fishInstanceId === f2.slot.fishInstanceId),
    true,
    'Other fish slots must remain untouched'
  );

  // Multiple fishes of the EXACT same species must NEVER stack in Vaultbox or merge on withdrawal
  const bluegillTiny = store.addFishInventorySlot(account, ITEM_IDS.FISH_BLUEGILL, 150, 'tiny', 1);
  const bluegillHuge = store.addFishInventorySlot(account, ITEM_IDS.FISH_BLUEGILL, 880, 'huge', 1);
  assert.equal(bluegillTiny.ok && bluegillHuge.ok, true);
  if (!bluegillTiny.ok || !bluegillHuge.ok) return;

  assert.notEqual(bluegillTiny.slot.fishInstanceId, bluegillHuge.slot.fishInstanceId);
  assert.ok(
    (bluegillHuge.slot.fishGemValue ?? 0) > (bluegillTiny.slot.fishGemValue ?? 0),
    'Heavier fish of same species must have higher individual catch gem value'
  );

  // Create a Vaultbox in the world owned by account
  live.state.vaultboxes = live.state.vaultboxes ?? {};
  live.state.vaultboxes['10,10'] = {
    x: 10,
    y: 10,
    ownerId: account.id,
    ownerName: account.name,
    slots: [null, null, null, null, null, null],
  };

  // Deposit first Bluegill (150g) -> occupies Vaultbox tile 0, leaving the other Bluegills in Backpack
  const dep1 = store.handleConfigureVaultbox(live, account, 10, 10, {
    action: 'deposit',
    itemId: ITEM_IDS.FISH_BLUEGILL,
    fishInstanceId: bluegillTiny.slot.fishInstanceId,
  });
  assert.equal(dep1.ok, true);
  assert.equal(
    account.inventory.some((s) => s.fishInstanceId === bluegillTiny.slot.fishInstanceId),
    false,
    'Deposited tiny Bluegill must leave Backpack'
  );
  assert.equal(
    account.inventory.some((s) => s.fishInstanceId === bluegillHuge.slot.fishInstanceId),
    true,
    'Huge Bluegill of same species must NOT be consumed or merged when depositing tiny Bluegill'
  );

  // Deposit second Bluegill (880g) -> must occupy Vaultbox tile 1 (NEVER stacking onto tile 0!)
  const dep2 = store.handleConfigureVaultbox(live, account, 10, 10, {
    action: 'deposit',
    itemId: ITEM_IDS.FISH_BLUEGILL,
    fishInstanceId: bluegillHuge.slot.fishInstanceId,
  });
  assert.equal(dep2.ok, true);
  const vb = live.state.vaultboxes['10,10'];
  const occupied = vb.slots.filter((s) => s !== null);
  assert.equal(occupied.length, 2, 'Two fishes of the same species must occupy 2 separate Vaultbox tiles');
  assert.equal(occupied[0]?.qty, 1);
  assert.equal(occupied[1]?.qty, 1);
  assert.equal(occupied[0]?.fishWeightGrams, 150);
  assert.equal(occupied[1]?.fishWeightGrams, 880);
  assert.equal(occupied[0]?.fishGemValue, bluegillTiny.slot.fishGemValue);
  assert.equal(occupied[1]?.fishGemValue, bluegillHuge.slot.fishGemValue);

  // Withdraw both Bluegills -> both return as distinct unstackable Backpack slots with their original weights & values
  const w1 = store.handleConfigureVaultbox(live, account, 10, 10, {
    action: 'withdraw',
    slotIndex: 0,
  });
  const w2 = store.handleConfigureVaultbox(live, account, 10, 10, {
    action: 'withdraw',
    slotIndex: 0, // After compacting, the second fish shifts to index 0
  });
  assert.equal(w1.ok && w2.ok, true);

  const restoredTiny = account.inventory.find((s) => s.fishInstanceId === bluegillTiny.slot.fishInstanceId);
  const restoredHuge = account.inventory.find((s) => s.fishInstanceId === bluegillHuge.slot.fishInstanceId);
  assert.ok(restoredTiny, 'Tiny Bluegill must be restored as its own Backpack slot');
  assert.ok(restoredHuge, 'Huge Bluegill must be restored as its own Backpack slot');
  assert.equal(restoredTiny?.fishWeightGrams, 150);
  assert.equal(restoredHuge?.fishWeightGrams, 880);
  assert.equal(restoredTiny?.fishGemValue, bluegillTiny.slot.fishGemValue);
  assert.equal(restoredHuge?.fishGemValue, bluegillHuge.slot.fishGemValue);
});

test('Wardrobe Bait slot only allows equipping bait when a Fishing Rod is equipped, vanishes on rod unequip, and Backpack slots can be upgraded', async () => {
  const { AuthoritativeWorldStore } = await import('../../server/worldStore.ts');
  const store = new AuthoritativeWorldStore();
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  const reg = store.registerAccount({
    email: `baittest_${suffix.toLowerCase()}@alteria.test`,
    username: `BT${suffix}`,
    password: 'StrongPass123!',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  const account = reg.account;

  const rodId = DEFAULT_FISHING_RODS[0].itemId;
  const baitId = ITEM_IDS.BAIT_D1_EARTHWORM;
  store.addInventoryPartial(account, rodId, 1);
  store.addInventoryPartial(account, baitId, 4);

  // 1. Cannot equip bait in Wardrobe when no Fishing Rod is equipped in hand
  const failNoRod = store.handleEquipWearable(account, baitId);
  assert.equal(failNoRod.ok, false);
  assert.equal(account.equipped.bait, undefined);

  // 2. Equip Fishing Rod in hand -> now Bait slot is available and Bait can be equipped
  const eqRod = store.handleEquipWearable(account, rodId);
  assert.equal(eqRod.ok, true);
  assert.equal(account.equipped.hand, rodId);

  const eqBait = store.handleEquipWearable(account, baitId);
  assert.equal(eqBait.ok, true);
  assert.equal(account.equipped.bait, baitId);

  // 3. Unequipping the Fishing Rod automatically clears the Wardrobe Bait slot while keeping the bait in inventory
  const uneqRod = store.handleEquipWearable(account, rodId);
  assert.equal(uneqRod.ok, true);
  assert.equal(account.equipped.hand, undefined);
  assert.equal(account.equipped.bait, undefined, 'Bait slot must vanish and clear when rod is unequipped');
  assert.equal(
    account.inventory.find((s) => s.itemId === baitId)?.qty,
    4,
    'Bait quantity must remain safely in inventory when rod is unequipped'
  );

  // 4. Personal Inventory capacity upgrade expands maxInventorySlots from 20 -> 25 -> 30
  account.gems = 1000;
  assert.equal(store.getMaxBackpackSlots(account), 20);
  const up1 = store.handleUpgradeInventorySlots(account);
  assert.equal(up1.ok, true);
  assert.equal(store.getMaxBackpackSlots(account), 25);
  assert.equal(account.gems, 850);

  const up2 = store.handleUpgradeInventorySlots(account);
  assert.equal(up2.ok, true);
  assert.equal(store.getMaxBackpackSlots(account), 30);
  assert.equal(account.gems, 550);
});

test('5-Level Rod Handling Quality (Lv 1..5) starts at Level 1 on all 6 fresh rods and scales sideways speed, reeling speed, and zone width', () => {
  // All 6 fresh rods default to Handling Quality Level 1 ('poor')
  for (const rod of DEFAULT_FISHING_RODS) {
    assert.equal(rod.handlingTier, 'poor', `${rod.name} fresh default must start at Level 1 ('poor')`);
  }

  const rod = DEFAULT_FISHING_RODS[2];
  const bait = DEFAULT_FISHING_BAITS[0];
  const species = getFishSpeciesProfile(ITEM_IDS.FISH_BLUEGILL)!;

  const modsByLevel = ([1, 2, 3, 4, 5] as const).map((level) =>
    buildFishingModifiers({
      rod,
      rodHandlingQuality: level,
      bait,
      effectiveDepth: 1,
      connectedArea: 12,
      species,
      sizeTier: 'medium',
    })
  );

  for (let i = 1; i < modsByLevel.length; i++) {
    assert.ok(
      modsByLevel[i].target_zone_width > modsByLevel[i - 1].target_zone_width,
      `Handling Lv ${i + 1} zone width must exceed Lv ${i}`
    );
    assert.ok(
      modsByLevel[i].reticle_speed_multiplier > modsByLevel[i - 1].reticle_speed_multiplier,
      `Handling Lv ${i + 1} sideways maneuvering speed must exceed Lv ${i}`
    );
    assert.ok(
      modsByLevel[i].progress_fill_rate > modsByLevel[i - 1].progress_fill_rate,
      `Handling Lv ${i + 1} reeling speed must exceed Lv ${i}`
    );
  }

  // Verify actual sideways reticle velocity in FishingMinigameController increases with Handling Quality Lv 1 -> Lv 5
  const measureReticleSpeed = (mods: (typeof modsByLevel)[number]) => {
    const ctrl = new FishingMinigameController({ modifiers: mods, rng: () => 0.99 });
    ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 1, facing: 1, waitDurationSec: 0.5 });
    ctrl.triggerBite({
      kind: 'fish',
      itemId: species.itemId,
      name: species.name,
      depth: 1,
      weightGrams: 350,
      sizeTier: 'medium',
      difficulty: species.difficulty,
      fishRunBias: species.fishRunBias,
    });
    ctrl.pressActionButton();
    ctrl.setTrackInput(false, true);
    ctrl.step(0.08);
    return ctrl.getSnapshot().reticleVel;
  };

  assert.ok(
    measureReticleSpeed(modsByLevel[4]) > measureReticleSpeed(modsByLevel[0]),
    'Handling Lv 5 must achieve higher sideways reticle maneuvering velocity than Lv 1'
  );
});

test('Species-specific 5-tier fish weight ranges, species-specific size difficulty, 5 visual size scales, and minimalist catch title', () => {
  for (const depthCfg of DEFAULT_FISHING_DEPTHS) {
    for (const sp of depthCfg.species) {
      const ranges = getSpeciesWeightRanges(sp);
      assert.equal(ranges.tiny.minGrams, sp.minWeightGrams);
      assert.equal(ranges.huge.maxGrams, sp.maxWeightGrams);
      assert.equal(ranges.small.minGrams, ranges.tiny.maxGrams + 1);
      assert.equal(ranges.medium.minGrams, ranges.small.maxGrams + 1);
      assert.equal(ranges.large.minGrams, ranges.medium.maxGrams + 1);
      assert.equal(ranges.huge.minGrams, ranges.large.maxGrams + 1);
      assert.equal(getFishSizeTierForWeight(sp, sp.minWeightGrams), 'tiny');
      assert.equal(getFishSizeTierForWeight(sp, sp.maxWeightGrams), 'huge');
    }
  }

  // Size difficulty scales monotonically Tiny -> Huge and escalates steeper for apex species than D1 panfish
  const bluegill = getFishSpeciesProfile(ITEM_IDS.FISH_BLUEGILL)!;
  const oarfish = getFishSpeciesProfile(ITEM_IDS.FISH_GIANT_OARFISH)!;
  const bgTiny = computeSpeciesSizeDifficultyMultiplier(bluegill, 'tiny');
  const bgHuge = computeSpeciesSizeDifficultyMultiplier(bluegill, 'huge');
  const oarTiny = computeSpeciesSizeDifficultyMultiplier(oarfish, 'tiny');
  const oarHuge = computeSpeciesSizeDifficultyMultiplier(oarfish, 'huge');
  assert.ok(bgHuge.moveSpeedMult > bgTiny.moveSpeedMult);
  assert.ok(bgHuge.runProbMult > bgTiny.runProbMult);
  assert.ok(
    oarHuge.moveSpeedMult - oarTiny.moveSpeedMult > bgHuge.moveSpeedMult - bgTiny.moveSpeedMult,
    'Giant Oarfish size difficulty span must escalate more steeply than Bluegill'
  );

  // 5 distinct visual scale states strictly increasing Tiny -> Huge and <= 1.0
  const scales = (['tiny', 'small', 'medium', 'large', 'huge'] as const).map((t) => getFishVisualScale(t));
  for (let i = 1; i < scales.length; i++) {
    assert.ok(scales[i] > scales[i - 1], `Visual scale ${i} must exceed ${i - 1}`);
  }
  assert.ok(scales[0] >= 0.5 && scales[4] <= 1.0);

  // Minimalist Successful Catch title format: Species (Size) 0.00kg
  assert.equal(formatFishCatchTitle('Bluegill', 'large', 850), 'Bluegill (Large) 0.85kg');
  assert.equal(formatFishCatchTitle('Giant Oarfish', 'huge', 184250), 'Giant Oarfish (Huge) 184.25kg');
});

test('2-block surface water fishing cast range, wearable hand tool check, and server worn-rod & range enforcement', async () => {
  // Player standing with feet inside tile (10, 10)
  const player = { x: 10 * TILE_SIZE, y: 11 * TILE_SIZE - PLAYER_HEIGHT };
  assert.equal(isWithinFishingCastRange(player, 12, 10), true, '2 blocks right must be within range');
  assert.equal(isWithinFishingCastRange(player, 8, 12), true, '2 blocks diagonally must be within range');
  assert.equal(isWithinFishingCastRange(player, 13, 10), false, '3 blocks right must be rejected');
  assert.equal(isWithinFishingCastRange(player, 10, 13), false, '3 blocks down must be rejected');

  // Wearable hand tools (rods, pickaxes, hoes) vs non-wearable tools/items
  assert.equal(isWearableHandTool(ITEM_IDS.TOY_OF_A_ROD), true);
  assert.equal(isWearableHandTool(ITEM_IDS.UNIVERSAL_MASTER_ROD), true);
  assert.equal(isWearableHandTool(ITEM_IDS.FIST), false);
  assert.equal(isWearableHandTool(ITEM_IDS.WRENCH), false);
  assert.equal(isWearableHandTool(ITEM_IDS.BAIT_D1_EARTHWORM), false);
  assert.equal(isWearableHandTool(ITEM_IDS.GP_DIRT), false);

  // Server enforces worn rod + 2-block range on cast
  const { AuthoritativeWorldStore } = await import('../../server/worldStore.ts');
  const store = new AuthoritativeWorldStore();
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  const reg = store.registerAccount({
    email: `castcheck_${suffix.toLowerCase()}@alteria.test`,
    username: `CC${suffix}`,
    password: 'StrongPass123!',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  const account = reg.account;
  const joined = store.joinWorld(account, `CASTCHK${suffix}`);
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  const live = joined.world;

  ensureFluidArrays(live.state);
  const px = 20;
  const py = 20;
  const p = live.players.get(account.id)!;
  p.x = px * TILE_SIZE;
  p.y = (py + 1) * TILE_SIZE - PLAYER_HEIGHT;

  // Place clean surface water tiles at (22, 20) [within 2 blocks] and (23, 20) [3 blocks away]
  for (const wx of [22, 23]) {
    live.state.fg[tileIndexIn(live.state, wx, py - 1)] = ITEM_IDS.AIR;
    live.state.fluidType![tileIndexIn(live.state, wx, py - 1)] = 0;
    live.state.fluidLevel![tileIndexIn(live.state, wx, py - 1)] = 0;
    live.state.fg[tileIndexIn(live.state, wx, py)] = ITEM_IDS.AIR;
    live.state.fluidType![tileIndexIn(live.state, wx, py)] = 1;
    live.state.fluidLevel![tileIndexIn(live.state, wx, py)] = 8;
  }

  store.addInventoryPartial(account, ITEM_IDS.TOY_OF_A_ROD, 1);
  store.addInventoryPartial(account, ITEM_IDS.BAIT_D1_EARTHWORM, 5);

  // Fresh rod in backpack gets Handling Quality Level 1
  const freshRodSlot = account.inventory.find((s) => s.itemId === ITEM_IDS.TOY_OF_A_ROD);
  assert.equal(freshRodSlot?.rodHandlingQuality, 1);

  // Casting without wearing the rod in hand must fail
  const notWornRes = store.handleCastFishing(
    live,
    account,
    22,
    py,
    ITEM_IDS.TOY_OF_A_ROD,
    ITEM_IDS.BAIT_D1_EARTHWORM
  );
  assert.equal(notWornRes.ok, false, 'Casting without equipping the fishing rod in hand must be rejected');

  // Wear rod and bait
  assert.equal(store.handleEquipWearable(account, ITEM_IDS.TOY_OF_A_ROD).ok, true);
  assert.equal(store.handleEquipWearable(account, ITEM_IDS.BAIT_D1_EARTHWORM).ok, true);

  // Casting 3 blocks away must fail
  const tooFarRes = store.handleCastFishing(
    live,
    account,
    23,
    py,
    ITEM_IDS.TOY_OF_A_ROD,
    ITEM_IDS.BAIT_D1_EARTHWORM
  );
  assert.equal(tooFarRes.ok, false, 'Casting to surface water 3 blocks away must be rejected');

  // Casting 2 blocks away must succeed
  const okCastRes = store.handleCastFishing(
    live,
    account,
    22,
    py,
    ITEM_IDS.TOY_OF_A_ROD,
    ITEM_IDS.BAIT_D1_EARTHWORM
  );
  assert.equal(okCastRes.ok, true, 'Casting to surface water within 2 blocks with worn rod must succeed');
});

test('Depth-scaled preset bite wait limits (D1..D6 strictly longer) and stronger fish resistance & bar movement per depth', () => {
  const rod = DEFAULT_FISHING_RODS[5];
  const bait = DEFAULT_FISHING_BAITS[0];
  const species = getFishSpeciesProfile(ITEM_IDS.FISH_BLUEGILL)!;
  const baseMods = buildFishingModifiers({
    rod,
    rodHandlingQuality: 3,
    bait,
    effectiveDepth: 1,
    connectedArea: 10,
    species,
    sizeTier: 'medium',
  });

  // Preset limits increase strictly with each deeper depth, and rolled waits stay strictly inside [minSec, maxSec]
  let prevMin = 0;
  let prevMax = 0;
  for (const depth of [1, 2, 3, 4, 5, 6] as const) {
    const lim = getDepthWaitLimits(FISHING_MINIGAME_CONFIG, depth);
    assert.deepEqual(lim, DEFAULT_DEPTH_WAIT_LIMITS_SEC[depth]);
    assert.ok(lim.minSec > prevMin, `Depth ${depth} min wait must exceed Depth ${depth - 1}`);
    assert.ok(lim.maxSec > prevMax, `Depth ${depth} max wait must exceed Depth ${depth - 1}`);
    assert.ok(lim.minSec >= 6, 'Wait times must be substantially longer than old 1-2s waits');

    for (const r of [0.0, 0.25, 0.5, 0.85, 0.999]) {
      const rolled = rollBiteWaitSeconds(FISHING_MINIGAME_CONFIG, baseMods, depth, () => r);
      assert.ok(
        rolled >= lim.minSec && rolled <= lim.maxSec,
        `Depth ${depth} rolled wait ${rolled}s must stay within [${lim.minSec}, ${lim.maxSec}]`
      );
    }
    prevMin = lim.minSec;
    prevMax = lim.maxSec;
  }

  // Fish movement speed & run probability scale strictly higher for every deeper depth
  const modsByDepth = ([1, 2, 3, 4, 5, 6] as const).map((d) =>
    buildFishingModifiers({
      rod,
      rodHandlingQuality: 3,
      bait,
      effectiveDepth: d,
      connectedArea: 10,
      species,
      sizeTier: 'medium',
    })
  );
  for (let i = 1; i < modsByDepth.length; i++) {
    assert.ok(
      modsByDepth[i].fish_move_speed > modsByDepth[i - 1].fish_move_speed,
      `Depth ${i + 1} fish_move_speed must exceed Depth ${i}`
    );
    assert.ok(
      modsByDepth[i].fish_run_probability > modsByDepth[i - 1].fish_run_probability,
      `Depth ${i + 1} fish_run_probability must exceed Depth ${i}`
    );
  }

  // Simulated average fish velocity inside FishingMinigameController is significantly faster at Depth 6 than Depth 1
  const measureAvgFishSpeed = (depth: 1 | 6) => {
    let seed = 42;
    const detRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const ctrl = new FishingMinigameController({
      modifiers: modsByDepth[depth - 1],
      rng: detRng,
    });
    ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: depth, facing: 1, waitDurationSec: 0.5 });
    ctrl.triggerBite({
      kind: 'fish',
      itemId: species.itemId,
      name: species.name,
      depth,
      weightGrams: 400,
      sizeTier: 'medium',
      difficulty: species.difficulty,
      fishRunBias: species.fishRunBias,
    });
    ctrl.pressActionButton();
    let totalAbsVel = 0;
    const steps = 60;
    for (let s = 0; s < steps; s++) {
      ctrl.step(0.05);
      if (ctrl.getPhase() !== 'REELING') break;
      totalAbsVel += Math.abs(ctrl.getSnapshot().fishVel);
    }
    return totalAbsVel / steps;
  };

  assert.ok(
    measureAvgFishSpeed(6) > measureAvgFishSpeed(1) * 1.35,
    'Depth 6 fish bar movement must be substantially faster and more challenging than Depth 1'
  );
});

test('Floating item collection disables magnetic pull and strictly requires direct walk-over body touch', async () => {
  assert.equal(DROP_MAGNET_RADIUS, 0, 'Magnetic pull radius must be disabled (0)');

  const player = { x: 10 * TILE_SIZE, y: 10 * TILE_SIZE };
  const centerX = player.x + PLAYER_WIDTH * 0.5;
  const centerY = player.y + PLAYER_HEIGHT * 0.5;

  // Drop 1 tile away (60px from center, outside player body + 14px drop half-extent = 38px) must NOT touch
  assert.equal(
    isPlayerTouchingDrop(player, { x: centerX + 60, y: centerY }),
    false,
    'Floating drop 1 tile away must NOT trigger magnetic/distant pickup'
  );
  // Drop directly overlapped by player walking over it MUST touch
  assert.equal(
    isPlayerTouchingDrop(player, { x: centerX + 10, y: centerY + 20 }),
    true,
    'Walking directly over floating drop must trigger direct touch pickup'
  );

  // Server handlePickupDrop enforces direct touch overlap (rejects distant drop, accepts walk-over drop)
  const { AuthoritativeWorldStore } = await import('../../server/worldStore.ts');
  const store = new AuthoritativeWorldStore();
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  const reg = store.registerAccount({
    email: `touchdrop_${suffix.toLowerCase()}@alteria.test`,
    username: `TD${suffix}`,
    password: 'StrongPass123!',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  const account = reg.account;
  const joined = store.joinWorld(account, `TOUCH${suffix}`);
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  const live = joined.world;
  const ps = live.players.get(account.id)!;

  const dropId = 'test_direct_touch_drop';
  live.drops.set(dropId, {
    id: dropId,
    itemId: ITEM_IDS.GP_DIRT,
    qty: 5,
    x: ps.x + PLAYER_WIDTH * 0.5 + 85, // Well within old magnet+44 (113px), but NOT touching player body!
    y: ps.y + PLAYER_HEIGHT * 0.5,
  });

  const farAttempt = store.handlePickupDrop(live, account, dropId);
  assert.equal(farAttempt.ok, false, 'Server must reject pickup when player is not directly touching the drop');
  assert.equal(live.drops.has(dropId), true);

  // Move player directly on top of the drop -> pickup succeeds
  ps.x += 80;
  const touchAttempt = store.handlePickupDrop(live, account, dropId);
  assert.equal(touchAttempt.ok, true, 'Server must collect drop when player walks directly over it');
  assert.equal(live.drops.has(dropId), false);
});

test('Smooth inertia and momentum reeling physics avoid choppy velocity snaps on press, reversal, and higher depths', () => {
  const rod = DEFAULT_FISHING_RODS[2];
  const bait = DEFAULT_FISHING_BAITS[0];
  const species = getFishSpeciesProfile(ITEM_IDS.FISH_SWORDFISH) ?? getFishSpeciesProfile(ITEM_IDS.FISH_BLUEGILL)!;
  const modsD1 = buildFishingModifiers({
    rod,
    rodHandlingQuality: 3,
    bait,
    effectiveDepth: 1,
    connectedArea: 12,
    species,
    sizeTier: 'medium',
  });
  const modsD6 = buildFishingModifiers({
    rod,
    rodHandlingQuality: 3,
    bait,
    effectiveDepth: 6,
    connectedArea: 28,
    species,
    sizeTier: 'large',
  });

  // 1. Reticle builds momentum smoothly (accelerates gradually rather than snapping instantly) and reverses smoothly
  const ctrl = new FishingMinigameController({ modifiers: modsD1, rng: () => 0.45 });
  ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 1, facing: 1, waitDurationSec: 0.4 });
  ctrl.triggerBite({
    kind: 'fish',
    itemId: species.itemId,
    name: species.name,
    depth: 1,
    weightGrams: 500,
    sizeTier: 'medium',
    difficulty: species.difficulty,
    fishRunBias: species.fishRunBias,
  });
  ctrl.pressActionButton();

  ctrl.setTrackInput(false, true);
  const velSamples: number[] = [];
  for (let i = 0; i < 12; i++) {
    ctrl.step(1 / 60);
    velSamples.push(ctrl.getSnapshot().reticleVel);
  }
  // Smooth S-curve build-up: first frame velocity is positive yet much smaller than 12th frame velocity
  assert.ok(velSamples[0] > 0 && velSamples[0] < velSamples[11] * 0.3, 'Tracking zone should ramp smoothly with inertia');
  assert.ok(velSamples[11] > velSamples[5], 'Tracking zone velocity should accumulate momentum under sustained hold');

  // Releasing input allows glide carry-over via momentum instead of dead-stopping in 1 frame
  const peakVel = velSamples[11];
  ctrl.setTrackInput(false, false);
  ctrl.step(1 / 60);
  const glideVel1 = ctrl.getSnapshot().reticleVel;
  assert.ok(glideVel1 > peakVel * 0.55 && glideVel1 < peakVel, 'Releasing input must preserve smooth glide momentum');

  // Pressing opposite direction counter-steers smoothly through zero rather than teleporting sign
  ctrl.setTrackInput(true, false);
  ctrl.step(1 / 60);
  const counterVel = ctrl.getSnapshot().reticleVel;
  assert.ok(counterVel < glideVel1, 'Counter-steering must smoothly brake positive momentum');
  for (let i = 0; i < 16; i++) {
    ctrl.step(1 / 60);
  }
  assert.ok(ctrl.getSnapshot().reticleVel < 0, 'Sustained opposite input must smoothly invert tracking zone momentum');

  // 2. Fish velocity transitions are smooth (bounded step-to-step acceleration delta) while still agile at Depth 6
  const measureMaxJerkAndSpeed = (mods: typeof modsD1, depth: 1 | 6) => {
    let seed = 1337;
    const detRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const fCtrl = new FishingMinigameController({ modifiers: mods, rng: detRng });
    fCtrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: depth, facing: 1, waitDurationSec: 0.4 });
    fCtrl.triggerBite({
      kind: 'fish',
      itemId: species.itemId,
      name: species.name,
      depth,
      weightGrams: 600,
      sizeTier: 'medium',
      difficulty: species.difficulty,
      fishRunBias: species.fishRunBias,
    });
    fCtrl.pressActionButton();

    let prevVel = fCtrl.getSnapshot().fishVel;
    let maxStepDelta = 0;
    let totalAbsVel = 0;
    const frames = 180;
    for (let i = 0; i < frames; i++) {
      fCtrl.step(1 / 60);
      if (fCtrl.getPhase() !== 'REELING') break;
      const snap = fCtrl.getSnapshot();
      assert.ok(snap.fishPos >= 0.03 && snap.fishPos <= 0.97, 'Fish position must remain cleanly inside bar bounds');
      const dv = Math.abs(snap.fishVel - prevVel);
      if (dv > maxStepDelta) maxStepDelta = dv;
      prevVel = snap.fishVel;
      totalAbsVel += Math.abs(snap.fishVel);
    }
    return { maxStepDelta, avgSpeed: totalAbsVel / frames };
  };

  const d1Metrics = measureMaxJerkAndSpeed(modsD1, 1);
  const d6Metrics = measureMaxJerkAndSpeed(modsD6, 6);
  assert.ok(d1Metrics.maxStepDelta < 0.14, `D1 fish velocity must change smoothly per frame (got ${d1Metrics.maxStepDelta})`);
  assert.ok(d6Metrics.maxStepDelta < 0.35, `D6 fish velocity must remain smooth per frame without harsh snaps (got ${d6Metrics.maxStepDelta})`);
  assert.ok(d6Metrics.avgSpeed > d1Metrics.avgSpeed * 1.2, 'D6 fish must challenge players with noticeably faster agile swimming than D1');
});

test('Fish size category codes (XS..XL), color-coded badge specs, and Framed Stasis Field farmablocks', () => {
  const tiers = ['tiny', 'small', 'medium', 'large', 'huge'] as const;
  const expectedCodes = ['XS', 'S', 'M', 'L', 'XL'] as const;
  tiers.forEach((tier, idx) => {
    assert.equal(getFishSizeCode(tier), expectedCodes[idx]);
    assert.equal(getFishSizeRank(tier), idx + 1);
    const badge = getFishSizeBadgeSpec(tier);
    assert.equal(badge.code, expectedCodes[idx]);
    assert.ok(badge.badgeClass.length > 0 && badge.textColor.length > 0 && badge.borderColor.length > 0 && badge.bgColor.length > 0);
  });
  assert.equal(getFishSizeCode(undefined), 'M');

  // All 25 farmablocks (1200..1224) represent Framed Stasis Fields suspending tier-colored dust clumps
  const stasisFields = Object.values(CATALOG).filter((d) => d.id >= 1200 && d.id <= 1224);
  assert.equal(stasisFields.length, 25);
  for (const field of stasisFields) {
    assert.ok(
      field.name.includes('Stasis Field'),
      `Farmablock #${field.id} (${field.name}) should use Framed Stasis Field naming`
    );
  }
});

test('Precise 3-decimal kilogram Catch Card weight formatting and proportional analog sideways joystick steering', () => {
  assert.equal(formatFishWeightPrecise(420), '0.420kg');
  assert.equal(formatFishWeightPrecise(857), '0.857kg');
  assert.equal(formatFishWeightPrecise(14650), '14.650kg');

  const species = DEFAULT_FISHING_DEPTHS[0].species[0];
  const mods = buildFishingModifiers({
    rod: DEFAULT_FISHING_RODS[2],
    rodHandlingQuality: 3,
    bait: DEFAULT_FISHING_BAITS[0],
    effectiveDepth: 1,
    connectedArea: 8,
    species,
    sizeTier: 'medium',
  });

  const makeCtrl = () => {
    const c = new FishingMinigameController({ modifiers: mods, rng: () => 0.5 });
    c.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 1, facing: 1, waitDurationSec: 0.4 });
    c.triggerBite({
      kind: 'fish',
      itemId: species.itemId,
      name: species.name,
      depth: 1,
      weightGrams: 500,
      sizeTier: 'medium',
      difficulty: species.difficulty,
      fishRunBias: species.fishRunBias,
    });
    c.pressActionButton();
    return c;
  };

  const gentle = makeCtrl();
  const full = makeCtrl();
  gentle.setAnalogInput(0.35);
  full.setAnalogInput(1.0);
  for (let i = 0; i < 10; i++) {
    gentle.step(1 / 60);
    full.step(1 / 60);
  }
  const vGentle = gentle.getSnapshot().reticleVel;
  const vFull = full.getSnapshot().reticleVel;
  assert.ok(vGentle > 0 && vFull > vGentle * 1.8, 'Proportional joystick deflection should scale steering speed smoothly');

  gentle.setAnalogInput(-0.8);
  for (let i = 0; i < 20; i++) {
    gentle.step(1 / 60);
  }
  assert.ok(gentle.getSnapshot().reticleVel < 0, 'Negative analog deflection must steer reticle left');

  gentle.setAnalogInput(null);
  gentle.setTrackInput(false, false);
  for (let i = 0; i < 40; i++) {
    gentle.step(1 / 60);
  }
  assert.ok(Math.abs(gentle.getSnapshot().reticleVel) < 0.05, 'Releasing analog joystick must allow reticle to settle cleanly');
});

test('High-difficulty Depth 6 fish movement stays bounded and reactable without sharp turn snaps', () => {
  const rod = DEFAULT_FISHING_RODS[5];
  const bait = DEFAULT_FISHING_BAITS[11];
  const hardestSpecies =
    DEFAULT_FISHING_DEPTHS[5].species.reduce((best, s) =>
      s.difficulty > best.difficulty ? s : best
    ) ?? DEFAULT_FISHING_DEPTHS[5].species[0];

  const modsD6 = buildFishingModifiers({
    rod,
    rodHandlingQuality: 1,
    bait,
    effectiveDepth: 6,
    connectedArea: 40,
    species: hardestSpecies,
    sizeTier: 'huge',
  });

  assert.ok(
    modsD6.fish_move_speed <= 2.35,
    `High-difficulty fish_move_speed should stay capped for reactability (got ${modsD6.fish_move_speed})`
  );

  let seed = 9001;
  const detRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const ctrl = new FishingMinigameController({ modifiers: modsD6, rng: detRng });
  ctrl.startCast({ bobberTx: 10, bobberTy: 10, effectiveDepth: 6, facing: 1, waitDurationSec: 0.4 });
  ctrl.triggerBite({
    kind: 'fish',
    itemId: hardestSpecies.itemId,
    name: hardestSpecies.name,
    depth: 6,
    weightGrams: hardestSpecies.maxWeightGrams,
    sizeTier: 'huge',
    difficulty: hardestSpecies.difficulty,
    fishRunBias: hardestSpecies.fishRunBias,
  });
  ctrl.pressActionButton();

  let peakAbsVel = 0;
  let maxSingleFrameTurnDelta = 0;
  let prevVel = ctrl.getSnapshot().fishVel;
  for (let i = 0; i < 360; i++) {
    ctrl.step(1 / 60);
    if (ctrl.getPhase() !== 'REELING') break;
    const snap = ctrl.getSnapshot();
    const absV = Math.abs(snap.fishVel);
    if (absV > peakAbsVel) peakAbsVel = absV;
    const dv = Math.abs(snap.fishVel - prevVel);
    if (dv > maxSingleFrameTurnDelta) maxSingleFrameTurnDelta = dv;
    prevVel = snap.fishVel;
  }

  assert.ok(
    peakAbsVel <= 0.98,
    `Even max-difficulty D6 huge fish peak velocity must remain reactable <= 0.98 bar/s (got ${peakAbsVel.toFixed(3)})`
  );
  assert.ok(
    maxSingleFrameTurnDelta < 0.25,
    `D6 fish direction turns must sweep smoothly without harsh single-frame snaps (got ${maxSingleFrameTurnDelta.toFixed(4)})`
  );
});

test('Admin Fishcore grant_item acquires exact rodHandlingQuality (1..5), honors config default, and set_rod_quality modifies owned rods', async () => {
  const { AuthoritativeWorldStore } = await import('../../server/worldStore.ts');
  const store = new AuthoritativeWorldStore();
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  const reg = store.registerAccount({
    email: `rodadmin_${suffix.toLowerCase()}@alteria.test`,
    username: `RA${suffix}`,
    password: 'StrongPass123!',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  const account = reg.account;
  account.role = 'admin';

  // 1. Grant rod with explicit Lv 5 (Master) exact quality
  const rodItemId = DEFAULT_FISHING_RODS[2].itemId;
  const grantLv5 = store.handleAdminAction(account, null, {
    action: 'grant_item',
    itemId: rodItemId,
    qty: 1,
    rodHandlingQuality: 5,
  });
  assert.equal(grantLv5.ok, true);
  const ownedMaster = account.inventory.find(
    (s) => s.itemId === rodItemId && s.rodHandlingQuality === 5
  );
  assert.ok(ownedMaster, 'Admin grant_item must create rod slot with exact Lv 5 rodHandlingQuality');
  assert.ok(ownedMaster.rodInstanceId, 'Granted rod must receive unique rodInstanceId');

  // 2. Grant same rod with explicit Lv 2 (Average) exact quality -> creates separate rod instance at Lv 2
  const grantLv2 = store.handleAdminAction(account, null, {
    action: 'grant_item',
    itemId: rodItemId,
    qty: 1,
    rodHandlingQuality: 2,
  });
  assert.equal(grantLv2.ok, true);
  const ownedAverage = account.inventory.find(
    (s) => s.itemId === rodItemId && s.rodHandlingQuality === 2
  );
  assert.ok(ownedAverage, 'Admin grant_item must create separate rod slot with exact Lv 2 rodHandlingQuality');

  // 3. Modify existing rod instance exact quality via set_rod_quality
  const modifyRes = store.handleAdminAction(account, null, {
    action: 'set_rod_quality',
    itemId: rodItemId,
    rodInstanceId: ownedAverage.rodInstanceId,
    rodHandlingQuality: 4,
  });
  assert.equal(modifyRes.ok, true);
  assert.equal(
    ownedAverage.rodHandlingQuality,
    4,
    'set_rod_quality must update target owned rod instance to exact Lv 4'
  );
  assert.equal(
    ownedMaster.rodHandlingQuality,
    5,
    'set_rod_quality targeting specific rodInstanceId must not overwrite other rod instances'
  );

  // 4. Default spawn quality honors gameConfig.fishing.system rod handlingTier when omitted
  const prevCfg = JSON.parse(JSON.stringify(store.getGameConfig()));
  const cfg = JSON.parse(JSON.stringify(prevCfg));
  const cfgRod = cfg.fishing.system.rods.find((r: { itemId: number }) => r.itemId === DEFAULT_FISHING_RODS[0].itemId);
  assert.ok(cfgRod);
  cfgRod.handlingTier = 'good'; // Lv 3
  store.updateGameConfig(account, cfg);

  try {
    const grantDefault = store.handleAdminAction(account, null, {
      action: 'grant_item',
      itemId: DEFAULT_FISHING_RODS[0].itemId,
      qty: 1,
    });
    assert.equal(grantDefault.ok, true);
    const spawnedDefault = account.inventory.find((s) => s.itemId === DEFAULT_FISHING_RODS[0].itemId);
    assert.equal(
      spawnedDefault?.rodHandlingQuality,
      3,
      'Granting rod without explicit override must honor configured default Spawn Handling Quality (Lv 3 good)'
    );
  } finally {
    store.updateGameConfig(account, prevCfg);
  }
});

