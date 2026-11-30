import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEM_IDS } from './catalog.ts';
import { tileIndexIn } from './rules.ts';
import {
  blocksJoystickBreakRay,
  buildTileRegistryContext,
  detectRegistrySmartContext,
  isRegistrySpecialBlock,
  shouldInspectOnBlockedBreak,
  shouldSmartInteractOnTap,
} from './tileRegistry.ts';
import { generateWorld } from './worldGen.ts';

test('tileRegistry identifies special blocks, smart interact priority, and context badges accurately', () => {
  const world = generateWorld('REGISTRY_TEST');
  world.oreCrushers ??= {};
  world.displayBlocks ??= {};
  world.matteragenEngines ??= {};

  // Stone Furnace in background
  const fTx = 12;
  const fTy = 18;
  world.fg[tileIndexIn(world, fTx, fTy)] = ITEM_IDS.AIR;
  world.bg[tileIndexIn(world, fTx, fTy)] = ITEM_IDS.STONE_FURNACE;
  const furnaceCtx = buildTileRegistryContext(world, fTx, fTy, ITEM_IDS.FIST);
  assert.equal(isRegistrySpecialBlock(furnaceCtx), true);
  assert.equal(blocksJoystickBreakRay(furnaceCtx), true);
  assert.equal(shouldSmartInteractOnTap(furnaceCtx), true);
  assert.equal(shouldInspectOnBlockedBreak(furnaceCtx), true);
  const furnaceAction = detectRegistrySmartContext(furnaceCtx);
  assert.equal(furnaceAction?.label, 'Stone Furnace');
  assert.equal(furnaceAction?.verb, 'Smelt');

  // Ore Crusher transitions: idle (breakable on fist tap) -> active (smart interact) -> ready (Collect badge)
  const cTx = 14;
  const cTy = 18;
  world.fg[tileIndexIn(world, cTx, cTy)] = ITEM_IDS.ORE_CRUSHER;
  const crusherIdleCtx = buildTileRegistryContext(world, cTx, cTy, ITEM_IDS.FIST);
  assert.equal(isRegistrySpecialBlock(crusherIdleCtx), true);
  assert.equal(shouldSmartInteractOnTap(crusherIdleCtx), false);
  assert.equal(detectRegistrySmartContext(crusherIdleCtx)?.verb, 'Crush');

  world.oreCrushers[`${cTx},${cTy}`] = {
    x: cTx,
    y: cTy,
    ownerId: 'u1',
    recipeId: 'copper',
    batchQty: 1,
    startedAt: 1000,
    finishesAt: 2000,
    readyOutputItemId: 0,
    readyOutputQty: 0,
  };
  const crusherBusyCtx = buildTileRegistryContext(world, cTx, cTy, ITEM_IDS.FIST);
  assert.equal(shouldSmartInteractOnTap(crusherBusyCtx), true);
  assert.equal(detectRegistrySmartContext(crusherBusyCtx)?.verb, 'Inspect');

  world.oreCrushers[`${cTx},${cTy}`].recipeId = null;
  world.oreCrushers[`${cTx},${cTy}`].readyOutputItemId = ITEM_IDS.COPPER_FRAGMENT;
  world.oreCrushers[`${cTx},${cTy}`].readyOutputQty = 4;
  const crusherReadyCtx = buildTileRegistryContext(world, cTx, cTy, ITEM_IDS.FIST);
  assert.equal(shouldSmartInteractOnTap(crusherReadyCtx), true);
  const crusherReadyBadge = detectRegistrySmartContext(crusherReadyCtx);
  assert.equal(crusherReadyBadge?.verb, 'Collect');
  assert.equal(crusherReadyBadge?.tone, 'emerald');

  // Background Fish Archive & Guestbook require AIR in foreground to smart-badge
  const aTx = 16;
  const aTy = 18;
  world.fg[tileIndexIn(world, aTx, aTy)] = ITEM_IDS.AIR;
  world.bg[tileIndexIn(world, aTx, aTy)] = ITEM_IDS.FISH_ARCHIVE;
  const archiveCtx = buildTileRegistryContext(world, aTx, aTy, ITEM_IDS.FIST);
  assert.equal(isRegistrySpecialBlock(archiveCtx), true);
  assert.equal(shouldSmartInteractOnTap(archiveCtx), true);
  assert.equal(detectRegistrySmartContext(archiveCtx)?.label, 'Fish Archive');

  const gTx = 17;
  const gTy = 18;
  world.fg[tileIndexIn(world, gTx, gTy)] = ITEM_IDS.AIR;
  world.bg[tileIndexIn(world, gTx, gTy)] = ITEM_IDS.GUESTBOOK;
  const guestbookCtx = buildTileRegistryContext(world, gTx, gTy, ITEM_IDS.FIST);
  assert.equal(isRegistrySpecialBlock(guestbookCtx), true);
  assert.equal(shouldInspectOnBlockedBreak(guestbookCtx), true);
  assert.equal(detectRegistrySmartContext(guestbookCtx)?.label, 'Guestbook');

  // Display block smart-interacts only when an item is displayed
  const dTx = 19;
  const dTy = 18;
  world.fg[tileIndexIn(world, dTx, dTy)] = ITEM_IDS.DISPLAY_BLOCK;
  const dispEmptyCtx = buildTileRegistryContext(world, dTx, dTy, ITEM_IDS.FIST);
  assert.equal(shouldSmartInteractOnTap(dispEmptyCtx), false);
  world.displayBlocks[`${dTx},${dTy}`] = {
    x: dTx,
    y: dTy,
    ownerId: 'u1',
    ownerName: 'Tester',
    item: { itemId: ITEM_IDS.COPPER_INGOT, qty: 1 },
  };
  const dispFullCtx = buildTileRegistryContext(world, dTx, dTy, ITEM_IDS.FIST);
  assert.equal(shouldSmartInteractOnTap(dispFullCtx), true);

  // Matteragen ready triggers smart tap & Collect badge
  const mTx = 21;
  const mTy = 18;
  world.fg[tileIndexIn(world, mTx, mTy)] = ITEM_IDS.MATTERAGEN_BOTANICAL;
  world.matteragenEngines[`${mTx},${mTy}`] = {
    x: mTx,
    y: mTy,
    typeId: ITEM_IDS.MATTERAGEN_BOTANICAL,
    level: 1,
    active: true,
    placedAtMs: 0,
    lastHarvestMs: 0,
    isReady: true,
    storedDrops: [],
  };
  const matCtx = buildTileRegistryContext(world, mTx, mTy, ITEM_IDS.FIST);
  assert.equal(isRegistrySpecialBlock(matCtx), true);
  assert.equal(shouldSmartInteractOnTap(matCtx), true);
  assert.equal(detectRegistrySmartContext(matCtx)?.verb, 'Collect');
});
