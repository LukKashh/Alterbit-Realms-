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
  DEFAULT_FISHING_BAITS,
  DEFAULT_FISHING_DEPTHS,
  DEFAULT_FISHING_RODS,
  FISHING_MINIGAME_CONFIG,
  FishingMinigameController,
  computeAdjustedSpeciesChances,
  computeAutoFloaterDepth,
  computeBaitDepthFalloff,
  formatFishWeight,
  measureWaterColumnDepth,
  rollFishWeightAndTier,
} from './fishing.ts';
import { ensureFluidArrays } from './fluids.ts';
import { generateWorld } from './worldGen.ts';
import { tileIndexIn } from './rules.ts';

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

  // Weight formatting in grams and kg
  assert.equal(formatFishWeight(420), '420 g');
  assert.equal(formatFishWeight(14650), '14.65 kg');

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


