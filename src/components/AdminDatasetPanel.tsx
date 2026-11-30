import React, { useMemo, useState } from 'react';
import {
  DEFAULT_DATASET_VALUE_CONFIG,
  resolveDatasetLevelRequirement,
  sanitizeDatasetCurve,
  sanitizeDatasetValueConfig,
  type BuiltinDatasetKey,
  type DatasetProgressionCurve,
  type DatasetValueConfig,
  type GameConfig,
} from '../game/config.ts';
import { CROP_SPECS, getItemDef } from '../game/catalog.ts';
import { isOpeningFrameTickLocked, openingFrameTick } from '../game/openingFrameTick.ts';
import { formatHudNumber } from '../game/format.ts';

import type { DeviceOrientation } from '../game/orientation.ts';
import { WindowCloseButton } from './WindowCloseButton.tsx';

export interface AdminDatasetPanelProps {
  config: GameConfig;
  onUpdateDraftDatasets: (nextDatasets: DatasetValueConfig) => void;
  onSaveConfig: (nextConfig: GameConfig) => void;
  onBackToHub: () => void;
  orientation?: DeviceOrientation;
  embedded?: boolean;
  onClose?: () => void;
}

const BUILTIN_KEYS: BuiltinDatasetKey[] = [
  'playerMainXp',
  'cropMastery',
  'farmablockMastery',
  'worldCoreXp',
];

const DATASET_THEMES: Record<
  string,
  { badge: string; accentBorder: string; headerBg: string; pillBg: string; pillText: string }
> = {
  playerMainXp: {
    badge: 'PLAYER LEVEL',
    accentBorder: 'border-[#38bdf8]/65',
    headerBg: 'from-[#0a2544]/90 to-[#081a33]/90',
    pillBg: 'bg-[#0284c7]',
    pillText: 'text-[#7dd3fc]',
  },
  cropMastery: {
    badge: 'AGRICULTURE',
    accentBorder: 'border-[#34d399]/65',
    headerBg: 'from-[#052e16]/80 to-[#071f17]/90',
    pillBg: 'bg-[#059669]',
    pillText: 'text-[#6ee7b7]',
  },
  farmablockMastery: {
    badge: 'FARMABLOCKS',
    accentBorder: 'border-[#f5b942]/65',
    headerBg: 'from-[#3b2506]/75 to-[#211507]/90',
    pillBg: 'bg-[#d97706]',
    pillText: 'text-[#fde68a]',
  },
  worldCoreXp: {
    badge: 'WORLDCORE',
    accentBorder: 'border-[#a78bfa]/65',
    headerBg: 'from-[#22143d]/85 to-[#150d29]/90',
    pillBg: 'bg-[#7c3aed]',
    pillText: 'text-[#c4b5fd]',
  },
};

export const AdminDatasetPanel: React.FC<AdminDatasetPanelProps> = ({
  config,
  onUpdateDraftDatasets,
  onSaveConfig,
  onBackToHub,
  orientation = 'landscape',
  embedded = false,
  onClose,
}) => {
  const isPortrait = orientation === 'portrait';
  const datasets = useMemo(
    () => sanitizeDatasetValueConfig(config.datasets ?? DEFAULT_DATASET_VALUE_CONFIG),
    [config.datasets]
  );

  const [selectedDatasetId, setSelectedDatasetId] = useState<string | null>(null);
  const [editorSubStep, setEditorSubStep] = useState<'parameters' | 'table'>('parameters');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Range modifier state inside a selected dataset menu
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(10);
  const [rangeDelta, setRangeDelta] = useState<number>(25);
  const [levelSearch, setLevelSearch] = useState<string>('');

  // New custom dataset form state in navigational hub
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomUnit, setNewCustomUnit] = useState('XP');
  const [newCustomDesc, setNewCustomDesc] = useState('');
  const [newCustomBase, setNewCustomBase] = useState(50);
  const [newCustomStep, setNewCustomStep] = useState(25);
  const [newCustomMaxLevel, setNewCustomMaxLevel] = useState(50);

  const flashBanner = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const allCurves = useMemo(() => {
    return [
      datasets.playerMainXp,
      datasets.cropMastery,
      datasets.farmablockMastery,
      datasets.worldCoreXp,
      ...datasets.customDatasets,
    ];
  }, [datasets]);

  const activeCurve = useMemo(() => {
    if (!selectedDatasetId) return null;
    return allCurves.find((c) => c.id === selectedDatasetId) ?? null;
  }, [allCurves, selectedDatasetId]);

  const commitDatasets = (next: DatasetValueConfig, autoSave = false, bannerMsg?: string) => {
    const clean = sanitizeDatasetValueConfig(next);
    onUpdateDraftDatasets(clean);
    if (autoSave) {
      onSaveConfig({
        ...config,
        datasets: clean,
      });
    }
    if (bannerMsg) {
      flashBanner(bannerMsg);
    }
  };

  const updateCurve = (
    datasetId: string,
    updater: (prev: DatasetProgressionCurve) => DatasetProgressionCurve,
    autoSave = false,
    bannerMsg?: string
  ) => {
    if (
      datasetId === 'playerMainXp' ||
      datasetId === 'cropMastery' ||
      datasetId === 'farmablockMastery' ||
      datasetId === 'worldCoreXp'
    ) {
      const updated = sanitizeDatasetCurve(
        updater(datasets[datasetId]),
        DEFAULT_DATASET_VALUE_CONFIG[datasetId]
      );
      commitDatasets(
        {
          ...datasets,
          [datasetId]: updated,
        },
        autoSave,
        bannerMsg
      );
      return;
    }

    const nextCustom = datasets.customDatasets.map((c) =>
      c.id === datasetId ? sanitizeDatasetCurve(updater(c), c) : c
    );
    commitDatasets(
      {
        ...datasets,
        customDatasets: nextCustom,
      },
      autoSave,
      bannerMsg
    );
  };

  const handleResetSingleDataset = (datasetId: string) => {
    if (isOpeningFrameTickLocked()) return;
    openingFrameTick();
    if (
      datasetId === 'playerMainXp' ||
      datasetId === 'cropMastery' ||
      datasetId === 'farmablockMastery' ||
      datasetId === 'worldCoreXp'
    ) {
      const fallback = JSON.parse(
        JSON.stringify(DEFAULT_DATASET_VALUE_CONFIG[datasetId])
      ) as DatasetProgressionCurve;
      commitDatasets(
        {
          ...datasets,
          [datasetId]: fallback,
        },
        true,
        `Reset ${fallback.label} to default progression values.`
      );
    } else {
      updateCurve(
        datasetId,
        (prev) => ({
          ...prev,
          baseAmount: 50,
          levelStepAmount: 25,
          growthFactor: 1,
          levelOverrides: {},
        }),
        true,
        'Reset custom dataset progression curve.'
      );
    }
  };

  const handleCreateCustomDataset = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpeningFrameTickLocked()) return;
    const trimmed = newCustomLabel.trim();
    if (!trimmed) return;
    openingFrameTick();
    const slug =
      'custom_' +
      trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 28) +
      '_' +
      (datasets.customDatasets.length + 1);

    const created: DatasetProgressionCurve = sanitizeDatasetCurve(
      {
        id: slug,
        label: trimmed,
        unitLabel: newCustomUnit.trim() || 'XP',
        description:
          newCustomDesc.trim() ||
          `Custom progression dataset for ${trimmed} level advancement requirements.`,
        baseAmount: newCustomBase,
        levelStepAmount: newCustomStep,
        growthFactor: 1,
        maxLevel: newCustomMaxLevel,
        levelOverrides: {},
      },
      {
        id: slug,
        label: trimmed,
        unitLabel: 'XP',
        description: 'Custom progression dataset.',
        baseAmount: 50,
        levelStepAmount: 25,
        growthFactor: 1,
        maxLevel: 50,
        levelOverrides: {},
      }
    );

    const next: DatasetValueConfig = {
      ...datasets,
      customDatasets: [...datasets.customDatasets, created],
    };
    commitDatasets(next, true, `Added dataset "${created.label}"!`);
    setNewCustomLabel('');
    setNewCustomDesc('');
    setShowAddCustom(false);
    setSelectedDatasetId(created.id);
  };

  const handleDeleteCustomDataset = (datasetId: string) => {
    if (isOpeningFrameTickLocked()) return;
    openingFrameTick();
    const next: DatasetValueConfig = {
      ...datasets,
      customDatasets: datasets.customDatasets.filter((c) => c.id !== datasetId),
    };
    commitDatasets(next, true, 'Removed custom dataset.');
    if (selectedDatasetId === datasetId) {
      setSelectedDatasetId(null);
    }
  };

  // ============================================================================
  // VIEW 1: NAVIGATIONAL DATASET SELECTION MENU (HUB)
  // ============================================================================
  if (!activeCurve) {
    return (
      <div
        data-testid="admin-dataset-hub"
        className="flex flex-col h-full w-full bg-[#091326] text-[#ecf6ff] select-none overflow-hidden rounded-b-[8px]"
      >
        {/* Top Bar */}
        <div className="px-3 py-2 bg-[#101f3d]/90 border-b border-[#2c537e] flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-2">
            {!embedded && (
              <button
                type="button"
                data-testid="dataset-back-to-admin-hub"
                onClick={() => {
                  if (isOpeningFrameTickLocked()) return;
                  openingFrameTick();
                  onBackToHub();
                }}
                className="px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase tracking-wider bg-[#0b1b36] text-[#7dd3fc] border border-[#36628f] hover:border-[#38bdf8] hover:text-[#ecf6ff] cursor-pointer whitespace-nowrap"
              >
                ← Tools Hub
              </button>
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
              DataSet Value Panel · Progression Navigator
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="dataset-save-all-btn"
              onClick={() => {
                if (isOpeningFrameTickLocked()) return;
                openingFrameTick();
                onSaveConfig({
                  ...config,
                  datasets,
                });
                flashBanner('Saved all DataSet progression curves to live server!');
              }}
              className="px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-[#059669] text-white border border-[#6ee7b7]/65 hover:bg-[#047857] cursor-pointer whitespace-nowrap"
            >
              Save All Datasets
            </button>
            <button
              type="button"
              onClick={() => {
                if (isOpeningFrameTickLocked()) return;
                openingFrameTick();
                const fresh = JSON.parse(
                  JSON.stringify(DEFAULT_DATASET_VALUE_CONFIG)
                ) as DatasetValueConfig;
                commitDatasets(fresh, true, 'Reset all progression datasets to factory defaults.');
              }}
              className="px-2 py-1 rounded-[6px] text-[10px] font-bold uppercase bg-[#450a0a]/80 text-[#fecaca] border border-[#f87171]/60 hover:bg-[#7f1d1d] cursor-pointer whitespace-nowrap"
            >
              Reset Defaults
            </button>
            {!embedded && onClose && (
              <WindowCloseButton
                size="sm"
                testId="dataset-close-btn"
                ariaLabel="Close Dataset Panel"
                onClick={onClose}
              />
            )}
          </div>
        </div>

        {statusBanner && (
          <div className="px-3 py-1.5 bg-[#052e16]/90 border-b border-[#34d399]/60 text-[#6ee7b7] text-[11px] font-bold flex items-center justify-between shrink-0">
            <span>✓ {statusBanner}</span>
          </div>
        )}

        {/* Scrollable Dataset Variation Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3">
          <div className="bg-[#0e1c36]/90 border border-[#2c537e] rounded-[8px] p-2.5 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
                Select User-Stored Progression Dataset
              </h3>
              <p className="text-[11px] text-[#96b7d8]">
                Choose a progression dataset below to inspect and modify level-to-level advancement
                requirements, base values, step increments, or milestone unlocks.
              </p>
            </div>
            <button
              type="button"
              data-testid="dataset-toggle-add-custom"
              onClick={() => {
                if (isOpeningFrameTickLocked()) return;
                openingFrameTick();
                setShowAddCustom((prev) => !prev);
              }}
              className="px-2.5 py-1.5 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-[#0284c7] text-white border border-[#7dd3fc]/70 hover:bg-[#0369a1] cursor-pointer shrink-0 whitespace-nowrap"
            >
              {showAddCustom ? 'Cancel New Dataset' : '+ Add Progression Dataset'}
            </button>
          </div>

          {showAddCustom && (
            <form
              onSubmit={handleCreateCustomDataset}
              data-testid="dataset-add-custom-form"
              className="bg-[#0e1c36]/95 border border-[#38bdf8]/70 rounded-[8px] p-3 flex flex-col gap-2.5 shrink-0"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                Create New Stored Progression Dataset
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Dataset Name</span>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g. Fishing Mastery XP"
                    value={newCustomLabel}
                    onChange={(e) => setNewCustomLabel(e.target.value)}
                    className="hud-input px-2 py-1 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Unit Label</span>
                  <input
                    type="text"
                    maxLength={16}
                    placeholder="e.g. Fish XP"
                    value={newCustomUnit}
                    onChange={(e) => setNewCustomUnit(e.target.value)}
                    className="hud-input px-2 py-1 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Max Level Cap</span>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={newCustomMaxLevel}
                    onChange={(e) => setNewCustomMaxLevel(Number(e.target.value) || 50)}
                    className="hud-input px-2 py-1 text-xs font-mono-num"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Lv.1 → Lv.2 Base Amount</span>
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    value={newCustomBase}
                    onChange={(e) => setNewCustomBase(Number(e.target.value) || 50)}
                    className="hud-input px-2 py-1 text-xs font-mono-num"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Level-to-Level Step (+Amt)</span>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    value={newCustomStep}
                    onChange={(e) => setNewCustomStep(Number(e.target.value) || 0)}
                    className="hud-input px-2 py-1 text-xs font-mono-num"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
                  <span>Description</span>
                  <input
                    type="text"
                    maxLength={140}
                    placeholder="Progression description..."
                    value={newCustomDesc}
                    onChange={(e) => setNewCustomDesc(e.target.value)}
                    className="hud-input px-2 py-1 text-xs"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  data-testid="dataset-create-custom-submit"
                  className="px-3 py-1 rounded-[6px] text-[10px] font-bold uppercase bg-[#059669] text-white border border-[#6ee7b7]/65 hover:bg-[#047857] cursor-pointer"
                >
                  Create &amp; Open Dataset Menu
                </button>
              </div>
            </form>
          )}

          {/* Dataset Variation Cards Grid (Auto-reflows 1 col in Portrait, 2 cols in Landscape) */}
          <div className={`grid gap-3 shrink-0 ${isPortrait ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {allCurves.map((curve) => {
              const theme = DATASET_THEMES[curve.id] ?? {
                badge: 'CUSTOM DATASET',
                accentBorder: 'border-[#2dd4bf]/65',
                headerBg: 'from-[#062d2c]/85 to-[#061d21]/90',
                pillBg: 'bg-[#0d9488]',
                pillText: 'text-[#5eead4]',
              };
              const overrideCount = Object.keys(curve.levelOverrides ?? {}).length;
              const lv1Req = resolveDatasetLevelRequirement(curve, 1);
              const lv5Req = resolveDatasetLevelRequirement(curve, 5);
              const lv10Req = resolveDatasetLevelRequirement(curve, 10);
              const isBuiltin = BUILTIN_KEYS.includes(curve.id as BuiltinDatasetKey);

              return (
                <div
                  key={curve.id}
                  data-testid={`dataset-card-${curve.id}`}
                  className={`shrink-0 rounded-[10px] border ${theme.accentBorder} bg-[#0e1c36]/92 p-3.5 flex flex-col justify-between gap-2.5 hover:brightness-[1.06] transition-all`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-[4px] ${theme.pillBg} text-white text-[9px] font-bold uppercase tracking-wider`}
                      >
                        {theme.badge}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold text-[#96b7d8]">
                        Max Lv.{curve.maxLevel} · {overrideCount} Custom Overrides
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-[#ecf6ff]">{curve.label}</h4>
                    <p className="text-[11px] text-[#96b7d8] leading-snug">{curve.description}</p>
                  </div>

                  {/* Formula & Level Progression Summary Box */}
                  <div
                    className={`rounded-[7px] bg-gradient-to-r ${theme.headerBg} p-2.5 border border-[#2c537e]/75 flex flex-col gap-1.5`}
                  >
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      <div className="bg-[#060d1b]/85 rounded-[5px] px-2 py-1 border border-[#2c537e]/70">
                        <span className="block text-[9px] text-[#96b7d8] uppercase">Base (Lv.1)</span>
                        <span className="font-mono-num font-bold text-[#ecf6ff]">
                          {formatHudNumber(curve.baseAmount)} {curve.unitLabel}
                        </span>
                      </div>
                      <div className="bg-[#060d1b]/85 rounded-[5px] px-2 py-1 border border-[#2c537e]/70">
                        <span className="block text-[9px] text-[#96b7d8] uppercase">Per-Level Step</span>
                        <span className="font-mono-num font-bold text-[#ecf6ff]">
                          +{formatHudNumber(curve.levelStepAmount)} {curve.unitLabel}
                        </span>
                      </div>
                      <div className="bg-[#060d1b]/85 rounded-[5px] px-2 py-1 border border-[#2c537e]/70">
                        <span className="block text-[9px] text-[#96b7d8] uppercase">Curve Scale</span>
                        <span className="font-mono-num font-bold text-[#ecf6ff]">
                          {curve.growthFactor.toFixed(2)}×
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#cbdcf0] px-1 pt-0.5">
                      <span>L1→2: {formatHudNumber(lv1Req)}</span>
                      <span>·</span>
                      <span>L5→6: {formatHudNumber(lv5Req)}</span>
                      <span>·</span>
                      <span>L10→11: {formatHudNumber(lv10Req)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      data-testid={`open-dataset-menu-${curve.id}`}
                      onClick={() => {
                        if (isOpeningFrameTickLocked()) return;
                        openingFrameTick();
                        setSelectedDatasetId(curve.id);
                        setEditorSubStep('parameters');
                        setRangeStart(1);
                        setRangeEnd(Math.min(10, curve.maxLevel));
                      }}
                      className={`flex-1 py-1.5 px-3 rounded-[6px] ${theme.pillBg} hover:brightness-110 text-white font-bold text-[11px] uppercase tracking-wider cursor-pointer transition-all`}
                    >
                      Open {curve.label} Menu →
                    </button>
                    {!isBuiltin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomDataset(curve.id)}
                        className="px-2.5 py-1.5 rounded-[6px] bg-[#450a0a]/85 text-[#fecaca] border border-[#f87171]/65 text-[10px] font-bold uppercase cursor-pointer hover:bg-[#7f1d1d]"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: INDIVIDUAL INTERACTIVE DATASET LEVEL ADVANCEMENT EDITOR
  // ============================================================================
  const theme = DATASET_THEMES[activeCurve.id] ?? {
    badge: 'CUSTOM DATASET',
    accentBorder: 'border-[#2dd4bf]/65',
    headerBg: 'from-[#062d2c]/85 to-[#061d21]/90',
    pillBg: 'bg-[#0d9488]',
    pillText: 'text-[#5eead4]',
  };

  // Build level-by-level table rows with cumulative total
  const levelRows = (() => {
    const rows: Array<{
      level: number;
      requiredAmount: number;
      formulaAmount: number;
      isOverridden: boolean;
      cumulativeBefore: number;
      cumulativeAfter: number;
    }> = [];
    let cumulative = 0;
    for (let lvl = 1; lvl <= activeCurve.maxLevel; lvl++) {
      const formulaAmount = Math.max(
        1,
        Math.round(
          (activeCurve.baseAmount + (lvl - 1) * activeCurve.levelStepAmount) *
            activeCurve.growthFactor
        )
      );
      const overrideVal = activeCurve.levelOverrides?.[lvl];
      const isOverridden =
        typeof overrideVal === 'number' && Number.isFinite(overrideVal) && overrideVal >= 1;
      const requiredAmount = isOverridden ? Math.round(overrideVal) : formulaAmount;
      const cumulativeBefore = cumulative;
      cumulative += requiredAmount;
      rows.push({
        level: lvl,
        requiredAmount,
        formulaAmount,
        isOverridden,
        cumulativeBefore,
        cumulativeAfter: cumulative,
      });
    }
    if (!levelSearch.trim()) return rows;
    const q = Number(levelSearch.trim());
    if (Number.isFinite(q) && q >= 1) {
      return rows.filter((r) => r.level === q || String(r.level).includes(levelSearch.trim()));
    }
    return rows;
  })();

  const applyBulkRangeDelta = (mode: 'add' | 'set' | 'clear') => {
    if (isOpeningFrameTickLocked()) return;
    openingFrameTick();
    const lo = Math.max(1, Math.min(activeCurve.maxLevel, Math.min(rangeStart, rangeEnd)));
    const hi = Math.max(lo, Math.min(activeCurve.maxLevel, Math.max(rangeStart, rangeEnd)));
    updateCurve(
      activeCurve.id,
      (prev) => {
        const nextOverrides = { ...(prev.levelOverrides ?? {}) };
        for (let lvl = lo; lvl <= hi; lvl++) {
          if (mode === 'clear') {
            delete nextOverrides[lvl];
          } else if (mode === 'set') {
            nextOverrides[lvl] = Math.max(1, Math.round(rangeDelta));
          } else {
            const currentReq = resolveDatasetLevelRequirement(prev, lvl);
            nextOverrides[lvl] = Math.max(1, Math.round(currentReq + rangeDelta));
          }
        }
        return {
          ...prev,
          levelOverrides: nextOverrides,
        };
      },
      false,
      mode === 'clear'
        ? `Cleared custom overrides for Lv.${lo}–Lv.${hi}.`
        : mode === 'set'
          ? `Set Lv.${lo}–Lv.${hi} requirement to ${formatHudNumber(Math.max(1, Math.round(rangeDelta)))} ${activeCurve.unitLabel}.`
          : `Adjusted Lv.${lo}–Lv.${hi} requirements by ${rangeDelta >= 0 ? '+' : ''}${formatHudNumber(rangeDelta)} ${activeCurve.unitLabel}.`
    );
  };

  return (
    <div
      data-testid={`dataset-editor-${activeCurve.id}`}
      className="flex flex-col h-full w-full bg-[#091326] text-[#ecf6ff] select-none overflow-hidden rounded-b-[8px]"
    >
      {/* Top Bar */}
      <div className="px-3 py-2 bg-[#101f3d]/90 border-b border-[#2c537e] flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {editorSubStep === 'table' ? (
            <button
              type="button"
              data-testid="dataset-back-to-parameters"
              onClick={() => setEditorSubStep('parameters')}
              className="px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase tracking-wider bg-[#0c3559] text-[#ecf6ff] border border-[#38bdf8] hover:bg-[#0e4472] cursor-pointer whitespace-nowrap"
            >
              ← Curve Parameters
            </button>
          ) : null}
          <button
            type="button"
            data-testid="dataset-back-to-selector"
            onClick={() => {
              if (isOpeningFrameTickLocked()) return;
              openingFrameTick();
              setSelectedDatasetId(null);
            }}
            className="px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase tracking-wider bg-[#0b1b36] text-[#7dd3fc] border border-[#36628f] hover:border-[#38bdf8] hover:text-[#ecf6ff] cursor-pointer whitespace-nowrap"
          >
            ← Dataset Menu
          </button>
          <span
            className={`px-2 py-0.5 rounded-[4px] ${theme.pillBg} text-white text-[9px] font-bold uppercase`}
          >
            {theme.badge}
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
            {activeCurve.label}
          </span>
          {/* Step Switcher Pills */}
          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              data-testid="dataset-step-parameters-btn"
              onClick={() => setEditorSubStep('parameters')}
              className={`px-2 py-0.5 rounded-[5px] text-[9px] font-bold uppercase border cursor-pointer whitespace-nowrap ${
                editorSubStep === 'parameters'
                  ? 'bg-[#0c3559] text-[#ecf6ff] border-[#38bdf8]'
                  : 'bg-[#081223] text-[#96b7d8] border-[#284a70] hover:text-[#ecf6ff]'
              }`}
            >
              Step 1: Formula &amp; Range
            </button>
            <button
              type="button"
              data-testid="dataset-step-table-btn"
              onClick={() => setEditorSubStep('table')}
              className={`px-2 py-0.5 rounded-[5px] text-[9px] font-bold uppercase border cursor-pointer whitespace-nowrap ${
                editorSubStep === 'table'
                  ? 'bg-[#0c3559] text-[#ecf6ff] border-[#38bdf8]'
                  : 'bg-[#081223] text-[#96b7d8] border-[#284a70] hover:text-[#ecf6ff]'
              }`}
            >
              Step 2: Level Table (1–{activeCurve.maxLevel})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="dataset-editor-save-btn"
            onClick={() => {
              if (isOpeningFrameTickLocked()) return;
              openingFrameTick();
              onSaveConfig({
                ...config,
                datasets,
              });
              flashBanner(`Saved ${activeCurve.label} progression requirements!`);
            }}
            className="px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-[#059669] text-white border border-[#6ee7b7]/65 hover:bg-[#047857] cursor-pointer whitespace-nowrap"
          >
            Save &amp; Apply Live
          </button>
          <button
            type="button"
            data-testid="dataset-editor-reset-btn"
            onClick={() => handleResetSingleDataset(activeCurve.id)}
            className="px-2 py-1 rounded-[6px] text-[10px] font-bold uppercase bg-[#450a0a]/80 text-[#fecaca] border border-[#f87171]/60 hover:bg-[#7f1d1d] cursor-pointer whitespace-nowrap"
          >
            Reset Curve
          </button>
          {!embedded && onClose && (
            <WindowCloseButton
              size="sm"
              testId="dataset-editor-close-btn"
              ariaLabel="Close Dataset Editor"
              onClick={onClose}
            />
          )}
        </div>
      </div>

      {statusBanner && (
        <div className="px-3 py-1.5 bg-[#052e16]/90 border-b border-[#34d399]/60 text-[#6ee7b7] text-[11px] font-bold flex items-center justify-between shrink-0">
          <span>✓ {statusBanner}</span>
        </div>
      )}

      {/* Main Editor Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3">
        {/* Section 1: Core Progression Formula & Level-to-Level Step Controls */}
        <div className="bg-[#0e1c36]/92 border border-[#2c537e] rounded-[8px] p-3 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
                1. Progression Curve &amp; Level-to-Level Formula
              </h3>
              <p className="text-[11px] text-[#96b7d8]">
                Formula:{' '}
                <span className="font-mono-num font-bold text-[#7dd3fc]">
                  Required(Lv) = (Base + (Lv - 1) × Step) × Scale
                </span>{' '}
                (unless overridden for a specific level below).
              </p>
            </div>
            <span className="text-[10px] font-mono-num font-bold text-[#7dd3fc] bg-[#0a2544] px-2 py-0.5 rounded-[5px] border border-[#38bdf8]/55">
              Unit: {activeCurve.unitLabel}
            </span>
          </div>

          <div className={`grid gap-2.5 ${isPortrait ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {/* Base Level 1 Amount */}
            <div className="bg-[#071122] border border-[#2c537e] rounded-[6px] p-2 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-[#96b7d8] uppercase">
                Lv.1 → Lv.2 Base Amount
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      baseAmount: Math.max(1, prev.baseAmount - 10),
                    }))
                  }
                  className="px-2 py-1 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                >
                  -10
                </button>
                <input
                  type="number"
                  data-testid="dataset-base-amount-input"
                  min={1}
                  max={1000000}
                  value={activeCurve.baseAmount}
                  onChange={(e) =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      baseAmount: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="hud-input w-full px-2 py-1 text-xs font-mono-num font-bold text-center"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      baseAmount: Math.min(1000000, prev.baseAmount + 10),
                    }))
                  }
                  className="px-2 py-1 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                >
                  +10
                </button>
              </div>
            </div>

            {/* Level-to-Level Increment */}
            <div className="bg-[#071122] border border-[#2c537e] rounded-[6px] p-2 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-[#96b7d8] uppercase">
                Level-to-Level Step (+Amt)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      levelStepAmount: Math.max(0, prev.levelStepAmount - 5),
                    }))
                  }
                  className="px-2 py-1 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                >
                  -5
                </button>
                <input
                  type="number"
                  data-testid="dataset-step-amount-input"
                  min={0}
                  max={500000}
                  value={activeCurve.levelStepAmount}
                  onChange={(e) =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      levelStepAmount: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="hud-input w-full px-2 py-1 text-xs font-mono-num font-bold text-center"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      levelStepAmount: Math.min(500000, prev.levelStepAmount + 5),
                    }))
                  }
                  className="px-2 py-1 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                >
                  +5
                </button>
              </div>
            </div>

            {/* Growth Factor Multiplier */}
            <div className="bg-[#071122] border border-[#2c537e] rounded-[6px] p-2 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-[#96b7d8] uppercase">
                Range Scale Multiplier
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  data-testid="dataset-growth-factor-input"
                  step={0.05}
                  min={0.1}
                  max={10}
                  value={activeCurve.growthFactor}
                  onChange={(e) =>
                    updateCurve(activeCurve.id, (prev) => ({
                      ...prev,
                      growthFactor: Math.max(0.1, Math.min(10, Number(e.target.value) || 1)),
                    }))
                  }
                  className="hud-input w-full px-2 py-1 text-xs font-mono-num font-bold text-center"
                />
              </div>
            </div>

            {/* Max Level Cap */}
            <div className="bg-[#071122] border border-[#2c537e] rounded-[6px] p-2 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-[#96b7d8] uppercase">
                Max Progression Level
              </span>
              <input
                type="number"
                data-testid="dataset-max-level-input"
                min={5}
                max={500}
                value={activeCurve.maxLevel}
                onChange={(e) =>
                  updateCurve(activeCurve.id, (prev) => ({
                    ...prev,
                    maxLevel: Math.max(5, Math.min(500, Number(e.target.value) || 50)),
                  }))
                }
                className="hud-input w-full px-2 py-1 text-xs font-mono-num font-bold text-center"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Bulk Range Modification Tool */}
        <div className="bg-[#0e1c36]/92 border border-[#2c537e] rounded-[8px] p-3 flex flex-col gap-2 shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
            2. Bulk Progression Range Editor (Apply Across Level Span)
          </span>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
              <span>From Level</span>
              <input
                type="number"
                min={1}
                max={activeCurve.maxLevel}
                value={rangeStart}
                onChange={(e) => setRangeStart(Number(e.target.value) || 1)}
                className="hud-input w-20 px-2 py-1 text-xs font-mono-num font-bold"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
              <span>To Level</span>
              <input
                type="number"
                min={1}
                max={activeCurve.maxLevel}
                value={rangeEnd}
                onChange={(e) => setRangeEnd(Number(e.target.value) || activeCurve.maxLevel)}
                className="hud-input w-20 px-2 py-1 text-xs font-mono-num font-bold"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#cbdcf0]">
              <span>Amount / Delta ({activeCurve.unitLabel})</span>
              <input
                type="number"
                data-testid="dataset-range-delta-input"
                value={rangeDelta}
                onChange={(e) => setRangeDelta(Number(e.target.value) || 0)}
                className="hud-input w-28 px-2 py-1 text-xs font-mono-num font-bold"
              />
            </label>
            <button
              type="button"
              data-testid="dataset-range-add-btn"
              onClick={() => applyBulkRangeDelta('add')}
              className="px-2.5 py-1.5 rounded-[5px] bg-[#0284c7] text-white border border-[#7dd3fc]/60 text-[10px] font-bold uppercase cursor-pointer hover:bg-[#0369a1]"
            >
              Add Delta to Range
            </button>
            <button
              type="button"
              data-testid="dataset-range-set-btn"
              onClick={() => applyBulkRangeDelta('set')}
              className="px-2.5 py-1.5 rounded-[5px] bg-[#0d9488] text-white border border-[#5eead4]/60 text-[10px] font-bold uppercase cursor-pointer hover:bg-[#0f766e]"
            >
              Set Fixed Value on Range
            </button>
            <button
              type="button"
              data-testid="dataset-range-clear-btn"
              onClick={() => applyBulkRangeDelta('clear')}
              className="px-2.5 py-1.5 rounded-[5px] bg-[#081223] text-[#cbdcf0] border border-[#36628f] text-[10px] font-bold uppercase cursor-pointer hover:border-[#38bdf8]"
            >
              Restore Formula on Range
            </button>
          </div>
        </div>

        {/* Section 2B: Unlock Milestone Thresholds (for Crop Mastery & Farmablock Mastery) */}
        {activeCurve.id === 'cropMastery' && (
          <div className="bg-[#0e1c36]/92 border border-[#34d399]/60 rounded-[8px] p-3 flex flex-col gap-2 shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6ee7b7]">
              Crop Tier Mastery Level Unlock Requirements
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {CROP_SPECS.map((crop) => {
                const seedDef = getItemDef(crop.seedId);
                const reqLvl =
                  activeCurve.unlockLevelOverrides?.[crop.seedId] ?? crop.requiredCropLevel;
                return (
                  <label
                    key={crop.seedId}
                    className="bg-[#052e16]/75 border border-[#34d399]/50 rounded-[6px] p-2 flex flex-col gap-1 text-[10px]"
                  >
                    <span className="font-bold text-[#ecfdf5] truncate">
                      T{crop.tier} · {seedDef?.name ?? `Crop #${crop.seedId}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[#6ee7b7] font-semibold">Req Lv.</span>
                      <input
                        type="number"
                        min={1}
                        max={activeCurve.maxLevel}
                        value={reqLvl}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 1);
                          updateCurve('cropMastery', (prev) => ({
                            ...prev,
                            unlockLevelOverrides: {
                              ...(prev.unlockLevelOverrides ?? {}),
                              [crop.seedId]: val,
                            },
                          }));
                        }}
                        className="hud-input w-full px-1.5 py-0.5 font-mono-num font-bold text-xs"
                      />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {activeCurve.id === 'farmablockMastery' && (
          <div className="bg-[#0e1c36]/92 border border-[#f5b942]/60 rounded-[8px] p-3 flex flex-col gap-2 shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-[#fde68a]">
              Fuel Cell Farmablock Tier 1–5 Mastery Level Unlock Requirements
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((tier) => {
                const reqLvl = activeCurve.unlockLevelOverrides?.[tier] ?? 1;
                return (
                  <label
                    key={tier}
                    className="bg-[#3b2506]/70 border border-[#f5b942]/50 rounded-[6px] p-2 flex flex-col gap-1 text-[10px]"
                  >
                    <span className="font-bold text-[#fef3c7]">Tier {tier} Fuel Cells</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[#fde68a] font-semibold">Lv.</span>
                      <input
                        type="number"
                        min={1}
                        max={activeCurve.maxLevel}
                        value={reqLvl}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 1);
                          updateCurve('farmablockMastery', (prev) => ({
                            ...prev,
                            unlockLevelOverrides: {
                              ...(prev.unlockLevelOverrides ?? {}),
                              [tier]: val,
                            },
                          }));
                        }}
                        className="hud-input w-full px-1.5 py-0.5 font-mono-num font-bold text-xs"
                      />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: Interactive Level-to-Level Advancement Table */}
        <div className="bg-[#0e1c36]/92 border border-[#2c537e] rounded-[8px] p-3 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#ecf6ff]">
                3. Level-to-Level Advancement Requirement Table (Lv.1 → Lv.{activeCurve.maxLevel})
              </h3>
              <p className="text-[11px] text-[#96b7d8]">
                Edit any individual level transition directly to set custom advancement requirements.
              </p>
            </div>
            <input
              type="text"
              placeholder="Filter level #..."
              value={levelSearch}
              onChange={(e) => setLevelSearch(e.target.value)}
              className="hud-input w-36 px-2.5 py-1 text-xs"
            />
          </div>

          <div className="max-h-72 overflow-y-auto border border-[#2c537e] rounded-[6px] divide-y divide-[#1b3556]">
            {levelRows.map((row) => (
              <div
                key={row.level}
                data-testid={`dataset-level-row-${row.level}`}
                className={`px-3 py-1.5 flex items-center justify-between gap-2 text-xs ${
                  row.isOverridden ? 'bg-[#3b2506]/65' : 'bg-[#071122] hover:bg-[#0c1d36]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#0a2544] border border-[#38bdf8]/55 font-mono-num font-bold text-[10px] text-[#7dd3fc] shrink-0">
                    Lv.{row.level} → Lv.{row.level + 1}
                  </span>
                  {row.isOverridden ? (
                    <span className="px-1.5 py-0.5 rounded-[4px] bg-[#f5b942]/25 border border-[#f5b942]/60 text-[#fde68a] font-bold text-[9px] uppercase">
                      Custom Override (Formula: {formatHudNumber(row.formulaAmount)})
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#96b7d8] font-mono-num">
                      Formula Default
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-[#96b7d8] font-mono-num hidden sm:inline mr-2">
                    Cumulative: {formatHudNumber(row.cumulativeAfter)} {activeCurve.unitLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurve(activeCurve.id, (prev) => ({
                        ...prev,
                        levelOverrides: {
                          ...(prev.levelOverrides ?? {}),
                          [row.level]: Math.max(1, row.requiredAmount - 10),
                        },
                      }))
                    }
                    className="px-1.5 py-0.5 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                  >
                    -10
                  </button>
                  <input
                    type="number"
                    data-testid={`dataset-level-input-${row.level}`}
                    min={1}
                    max={10000000}
                    value={row.requiredAmount}
                    onChange={(e) => {
                      const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                      updateCurve(activeCurve.id, (prev) => ({
                        ...prev,
                        levelOverrides: {
                          ...(prev.levelOverrides ?? {}),
                          [row.level]: val,
                        },
                      }));
                    }}
                    className="hud-input w-24 px-2 py-0.5 font-mono-num font-bold text-xs text-center"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurve(activeCurve.id, (prev) => ({
                        ...prev,
                        levelOverrides: {
                          ...(prev.levelOverrides ?? {}),
                          [row.level]: Math.min(10000000, row.requiredAmount + 10),
                        },
                      }))
                    }
                    className="px-1.5 py-0.5 rounded-[4px] bg-[#0e1e38] border border-[#36628f] text-[#ecf6ff] text-[10px] font-bold cursor-pointer hover:border-[#38bdf8]"
                  >
                    +10
                  </button>
                  {row.isOverridden && (
                    <button
                      type="button"
                      onClick={() =>
                        updateCurve(activeCurve.id, (prev) => {
                          const nextOv = { ...(prev.levelOverrides ?? {}) };
                          delete nextOv[row.level];
                          return {
                            ...prev,
                            levelOverrides: nextOv,
                          };
                        })
                      }
                      className="px-1.5 py-0.5 rounded-[4px] bg-[#450a0a]/85 text-[#fecaca] border border-[#f87171]/60 text-[9px] font-bold uppercase cursor-pointer hover:bg-[#7f1d1d]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDatasetPanel;
