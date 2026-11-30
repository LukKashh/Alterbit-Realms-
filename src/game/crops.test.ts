import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG,
  CROP_SPECS,
  getCoreTokenSpawnChance,
  getCropSpec,
  getCropTier,
  isCropBlock,
  isCropItem,
  isCropSeed,
  ITEM_IDS,
} from './catalog';
import { DEFAULT_DATASET_VALUE_CONFIG } from './config';
import { getCropMasteryRequiredLevel } from './rules';

const EXPECTED_LEVELS = [
  1, 3, 5, 7, 9, 11, 12, 14, 16, 19,
  22, 24, 26, 29, 31, 33, 37, 40, 42, 45,
];

test('20-crop catalog lineup preserves legacy IDs and registers unique entries', () => {
  assert.equal(CROP_SPECS.length, 20);
  assert.equal(ITEM_IDS.CROP_SEED_RADISH, 1000);
  assert.equal(ITEM_IDS.CROP_SEED_MELON, 1005);
  assert.equal(ITEM_IDS.CROP_BLOCK_RADISH, 1010);
  assert.equal(ITEM_IDS.CROP_BLOCK_MELON, 1015);
  assert.equal(ITEM_IDS.CROP_RADISH, 1020);
  assert.equal(ITEM_IDS.CROP_MELON, 1025);

  const seenIds = new Set<number>();
  const seenKeys = new Set<string>();

  CROP_SPECS.forEach((crop, idx) => {
    assert.equal(crop.tier, idx + 1);
    assert.equal(crop.requiredCropLevel, EXPECTED_LEVELS[idx]);
    assert.equal(getCropMasteryRequiredLevel(crop.seedId), EXPECTED_LEVELS[idx]);
    assert.equal(
      DEFAULT_DATASET_VALUE_CONFIG.cropMastery.unlockLevelOverrides?.[crop.seedId],
      EXPECTED_LEVELS[idx]
    );

    assert.equal(seenKeys.has(crop.keyBase), false);
    seenKeys.add(crop.keyBase);

    for (const id of [crop.seedId, crop.blockId, crop.cropItemId]) {
      assert.equal(seenIds.has(id), false, `Duplicate crop ID ${id}`);
      seenIds.add(id);
      assert.ok(CATALOG[id], `Missing CATALOG entry for ID ${id}`);
    }

    assert.equal(isCropSeed(crop.seedId), true);
    assert.equal(isCropBlock(crop.seedId), false);
    assert.equal(isCropBlock(crop.blockId), true);
    assert.equal(isCropItem(crop.cropItemId), true);
    assert.equal(getCropSpec(crop.seedId)?.keyBase, crop.keyBase);
    assert.equal(getCropSpec(crop.blockId)?.keyBase, crop.keyBase);
    assert.equal(getCropSpec(crop.cropItemId)?.keyBase, crop.keyBase);
    assert.equal(getCropTier(crop.seedId), crop.tier);

    const seedDef = CATALOG[crop.seedId];
    const blockDef = CATALOG[crop.blockId];
    const itemDef = CATALOG[crop.cropItemId];
    assert.equal(seedDef.producesTileId, crop.blockId);
    assert.equal(seedDef.seedMedium, 'plowed_soil');
    assert.equal(seedDef.growthTimeMs, crop.growthTimeSec * 1000);
    assert.equal(blockDef.drops?.[0]?.itemId, crop.cropItemId);
    assert.equal(itemDef.cropSellAlterbits, crop.sellAlterbits);
  });
});

test('20-crop economy enforces extra-slow strictly ascending investment, growth time, net profit, and ROI', () => {
  let prevCost = 0;
  let prevTime = 0;
  let prevSell = 0;
  let prevNet = 0;
  let prevRoi = 0;
  let prevPerHour = 0;
  let prevTokenChance = 0;

  for (const crop of CROP_SPECS) {
    const avgYield = (crop.minYield + crop.maxYield) / 2;
    const avgGross = avgYield * crop.sellAlterbits;
    const avgNet = avgGross - crop.seedAlterbitPrice;
    const roi = avgNet / crop.seedAlterbitPrice;
    const profitPerHour = avgNet / (crop.growthTimeSec / 3600);
    const tokenChance = getCoreTokenSpawnChance({ kind: 'soil_crop', tier: crop.tier });

    assert.ok(crop.seedAlterbitPrice > prevCost, `${crop.keyBase} seed cost must exceed tier below`);
    assert.ok(crop.growthTimeSec > prevTime, `${crop.keyBase} growth time must exceed tier below`);
    assert.ok(crop.sellAlterbits > prevSell, `${crop.keyBase} sell price must exceed tier below`);
    assert.ok(avgNet > prevNet, `${crop.keyBase} avg net profit must exceed tier below`);
    assert.ok(roi >= prevRoi, `${crop.keyBase} ROI must not regress`);
    assert.ok(roi >= 0.199 && roi <= 0.501, `${crop.keyBase} ROI ${roi.toFixed(3)} must stay in extra-slow [0.20..0.50] band`);
    assert.ok(profitPerHour > prevPerHour, `${crop.keyBase} profit/hr must exceed tier below`);
    assert.ok(tokenChance > prevTokenChance, `${crop.keyBase} Core Token chance must rise`);

    prevCost = crop.seedAlterbitPrice;
    prevTime = crop.growthTimeSec;
    prevSell = crop.sellAlterbits;
    prevNet = avgNet;
    prevRoi = roi;
    prevPerHour = profitPerHour;
    prevTokenChance = tokenChance;
  }
});
