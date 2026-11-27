import React, { useEffect, useRef, useState } from 'react';
import {
  type AnnouncementBannerPreset,
  type AnnouncementCategory,
  type AnnouncementMutationInput,
  type AnnouncementThemeAccent,
  type GameAnnouncement,
} from '../game/announcements.ts';
import type { DeviceOrientation } from '../game/orientation.ts';
import { WindowCloseButton } from './WindowCloseButton.tsx';
import { ArrowLeft, Copy, Edit3, Eye, Pin, Plus, Sparkles, Trash2 } from 'lucide-react';

const STUDIO_CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  promo: 'PROMOTIONAL SPOTLIGHT',
  update: 'MAJOR UPDATE',
  event: 'LIVE EVENT',
  patch: 'PATCH NOTES',
  alert: 'SERVER NOTICE',
};

const PROMO_STARTER_TEMPLATES: Array<{
  id: string;
  label: string;
  title: string;
  subtitle: string;
  category: AnnouncementCategory;
  accent: AnnouncementThemeAccent;
  bannerPreset: AnnouncementBannerPreset;
  bannerCaption: string;
  body: string;
  ctaLabel: string;
  ctaWorldName: string;
}> = [
  {
    id: 'store_promo',
    label: 'Store Promo',
    title: 'COSMIC GEAR & WINGS SPOTLIGHT',
    subtitle: 'Limited-Time Gem Store Bundle · Modular Flight Gear',
    category: 'promo',
    accent: 'gold',
    bannerPreset: 'gem_promo',
    bannerCaption: 'FEATURED STORE PROMOTION',
    body: '## Featured Store Bundle\nUnlock [gold]Dragon Bone Wings[/gold] and [cyan]Cosmic Visors[/cyan] in the Gem Store.\n- Enhanced glide mobility across all worlds\n- Exclusive particle aura trail\n> Available now in the in-game Gem Store!',
    ctaLabel: 'Launch Into NEXUS →',
    ctaWorldName: 'NEXUS',
  },
  {
    id: 'major_update',
    label: 'Major Update',
    title: 'WORLDCORE LV.7 & ORBITAL EXPANSION',
    subtitle: 'Vaultbox Storage · 1×2 Custom Portals & Synthesizers',
    category: 'update',
    accent: 'cyan',
    bannerPreset: 'cosmic_update',
    bannerCaption: 'ORBITAL REALM EXPANSION',
    body: '## Major Server Expansion\nUpgrade your personal sanctuary with [cyan]WorldCore Level 7[/cyan] and [emerald]Matteragen Synthesizers[/emerald].\n- 20-slot secure Vaultbox expansion\n- Custom 1×2 linked realm doors\n> Visit your Personal Realm to begin upgrading!',
    ctaLabel: 'Explore NEXUS Hub →',
    ctaWorldName: 'NEXUS',
  },
  {
    id: 'live_event',
    label: 'Live Event',
    title: 'NEXUS PLAZA HARVEST & TRADE FESTIVAL',
    subtitle: 'Bonus Crop Mastery XP & Global WL Exchange Gathering',
    category: 'event',
    accent: 'emerald',
    bannerPreset: 'nexus_event',
    bannerCaption: 'NEXUS REALMS LIVE EVENT',
    body: '## Live Community Event\nJoin explorers in [emerald]NEXUS Central Plaza[/emerald] for live trading and mastery bonuses!\n- Trade crops with the Greens Vendor for [gold]DigiBits[/gold]\n- Deep trench fishing tournaments in FISCORE\n> Warp to NEXUS now to participate!',
    ctaLabel: 'Join Event in NEXUS →',
    ctaWorldName: 'NEXUS',
  },
  {
    id: 'patch_notes',
    label: 'Patch Notes',
    title: 'SERVER BALANCE & MASTERY PATCH NOTES',
    subtitle: 'Engine Optimizations · Zero-Loss Reconnect & UI Refinements',
    category: 'patch',
    accent: 'purple',
    bannerPreset: 'fiscore_deep',
    bannerCaption: 'LIVE SERVER PATCH NOTES',
    body: '## Latest Server Improvements\n- Instant [cyan]Zero-Loss Live Reconnect[/cyan] protection across all worlds\n- Smooth HUD currency ticker and dedicated System Action Chat tab\n- Responsive mobile Portrait & Landscape Admin tools',
    ctaLabel: 'Enter NEXUS →',
    ctaWorldName: 'NEXUS',
  },
  {
    id: 'server_notice',
    label: 'Server Notice',
    title: 'SCHEDULED ORBITAL RELAY MAINTENANCE',
    subtitle: 'All World & Inventory States Automatically Preserved',
    category: 'alert',
    accent: 'ruby',
    bannerPreset: 'none',
    bannerCaption: '',
    body: '## Administrator Broadcast\nPlease note that [gold]all world tile changes and inventory progress[/gold] are continuously saved in real time.\n> No action is required from online explorers.',
    ctaLabel: '',
    ctaWorldName: '',
  },
];

export interface AnnouncementPreviewDraft {
  id: string;
  title: string;
  subtitle?: string;
  category: AnnouncementCategory;
  accent: AnnouncementThemeAccent;
  pinned: boolean;
  bannerPreset: AnnouncementBannerPreset;
  bannerImageUrl?: string;
  bannerCaption?: string;
  body: string;
  ctaLabel?: string;
  ctaWorldName?: string;
  authorName: string;
  updatedAt: number;
}

export interface AnnouncementStudioModalProps {
  orientation: DeviceOrientation;
  playerName: string;
  announcements: GameAnnouncement[];
  initialEditAnnouncement: GameAnnouncement | null;
  onManageAnnouncement: (opts: {
    action: 'create' | 'update' | 'delete' | 'toggle_pin';
    id?: string;
    announcement?: AnnouncementMutationInput;
  }) => void;
  onEnterWorld: (worldName: string) => void;
  onClose: () => void;
  renderPreviewCard: (draft: AnnouncementPreviewDraft, testId: string) => React.ReactNode;
}

export const AnnouncementStudioModal: React.FC<AnnouncementStudioModalProps> = ({
  orientation,
  playerName,
  announcements,
  initialEditAnnouncement,
  onManageAnnouncement,
  onEnterWorld,
  onClose,
  renderPreviewCard,
}) => {
  const isPortrait = orientation === 'portrait';

  const [studioStep, setStudioStep] = useState<'composer' | 'posts' | 'preview'>('composer');
  const [editingId, setEditingId] = useState<string | null>(initialEditAnnouncement?.id ?? null);
  const [title, setTitle] = useState(initialEditAnnouncement?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialEditAnnouncement?.subtitle ?? '');
  const [category, setCategory] = useState<AnnouncementCategory>(
    initialEditAnnouncement?.category ?? 'promo'
  );
  const [accent, setAccent] = useState<AnnouncementThemeAccent>(
    initialEditAnnouncement?.accent ?? 'gold'
  );
  const [pinned, setPinned] = useState(initialEditAnnouncement?.pinned ?? true);
  const [bannerPreset, setBannerPreset] = useState<AnnouncementBannerPreset>(
    initialEditAnnouncement?.bannerPreset ?? 'gem_promo'
  );
  const [bannerImageUrl, setBannerImageUrl] = useState(
    initialEditAnnouncement?.bannerImageUrl ?? ''
  );
  const [bannerCaption, setBannerCaption] = useState(
    initialEditAnnouncement?.bannerCaption ?? ''
  );
  const [body, setBody] = useState(
    initialEditAnnouncement?.body ??
      '## Featured Cosmic Promotion\nHighlight [gold]limited-time items[/gold], [cyan]world events[/cyan], or server patch notes.\n- Bullet point detail\n> Callout tip for explorers!'
  );
  const [ctaLabel, setCtaLabel] = useState(
    initialEditAnnouncement ? initialEditAnnouncement.ctaLabel ?? '' : 'Launch Into NEXUS →'
  );
  const [ctaWorldName, setCtaWorldName] = useState(
    initialEditAnnouncement ? initialEditAnnouncement.ctaWorldName ?? '' : 'NEXUS'
  );
  const [formError, setFormError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const openBlankComposer = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setCategory('promo');
    setAccent('gold');
    setPinned(true);
    setBannerPreset('gem_promo');
    setBannerImageUrl('');
    setBannerCaption('');
    setBody(
      '## Featured Cosmic Promotion\nHighlight [gold]limited-time items[/gold], [cyan]world events[/cyan], or server patch notes.\n- Bullet point detail\n> Callout tip for explorers!'
    );
    setCtaLabel('Launch Into NEXUS →');
    setCtaWorldName('NEXUS');
    setFormError(null);
    setStudioStep('composer');
  };

  const openEditPost = (ann: GameAnnouncement) => {
    setEditingId(ann.id);
    setTitle(ann.title);
    setSubtitle(ann.subtitle ?? '');
    setCategory(ann.category);
    setAccent(ann.accent);
    setPinned(ann.pinned);
    setBannerPreset(ann.bannerPreset);
    setBannerImageUrl(ann.bannerImageUrl ?? '');
    setBannerCaption(ann.bannerCaption ?? '');
    setBody(ann.body);
    setCtaLabel(ann.ctaLabel ?? '');
    setCtaWorldName(ann.ctaWorldName ?? '');
    setFormError(null);
    setStudioStep('composer');
  };

  const handleDuplicateAnnouncement = (ann: GameAnnouncement) => {
    setEditingId(null);
    setTitle(`${ann.title} (COPY)`);
    setSubtitle(ann.subtitle ?? '');
    setCategory(ann.category);
    setAccent(ann.accent);
    setPinned(ann.pinned);
    setBannerPreset(ann.bannerPreset);
    setBannerImageUrl(ann.bannerImageUrl ?? '');
    setBannerCaption(ann.bannerCaption ?? '');
    setBody(ann.body);
    setCtaLabel(ann.ctaLabel ?? '');
    setCtaWorldName(ann.ctaWorldName ?? '');
    setFormError(null);
    setStudioStep('composer');
  };

  const applyStarterTemplate = (tpl: (typeof PROMO_STARTER_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setSubtitle(tpl.subtitle);
    setCategory(tpl.category);
    setAccent(tpl.accent);
    setBannerPreset(tpl.bannerPreset);
    setBannerCaption(tpl.bannerCaption);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel);
    setCtaWorldName(tpl.ctaWorldName);
    setFormError(null);
  };

  const insertFormatSnippet = (prefix: string, suffix = '', defaultText = 'Highlighted Text') => {
    const el = bodyRef.current;
    if (!el) {
      setBody((prev) => `${prev}\n${prefix}${defaultText}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end) || defaultText;
    const next = `${body.slice(0, start)}${prefix}${selected}${suffix}${body.slice(end)}`;
    setBody(next);
    window.setTimeout(() => {
      el.focus();
      const cursor = start + prefix.length + selected.length + suffix.length;
      el.setSelectionRange(cursor, cursor);
    }, 10);
  };

  const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = typeof reader.result === 'string' ? reader.result : '';
      if (!resultStr) return;
      const img = new Image();
      img.onload = () => {
        const maxW = 680;
        const maxH = 220;
        const scale = Math.min(1, maxW / Math.max(1, img.width), maxH / Math.max(1, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.84);
          setBannerImageUrl(compressed);
          setBannerPreset('custom_url');
        }
      };
      img.src = resultStr;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Enter an announcement headline title.');
      return;
    }
    if (!body.trim()) {
      setFormError('Enter formatted announcement content.');
      return;
    }
    setFormError(null);
    onManageAnnouncement({
      action: editingId ? 'update' : 'create',
      id: editingId ?? undefined,
      announcement: {
        id: editingId ?? undefined,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        category,
        accent,
        pinned,
        bannerPreset,
        bannerImageUrl: bannerImageUrl.trim() || undefined,
        bannerCaption: bannerCaption.trim() || undefined,
        body: body.trim(),
        ctaLabel: ctaLabel.trim() || undefined,
        ctaWorldName: ctaWorldName.trim().toUpperCase() || undefined,
      },
    });
    onClose();
  };

  const livePreviewDraft: AnnouncementPreviewDraft = {
    id: editingId ?? 'draft_preview',
    title: title.trim() || 'HEADLINE PREVIEW',
    subtitle: subtitle.trim() || undefined,
    category,
    accent,
    pinned,
    bannerPreset,
    bannerImageUrl: bannerImageUrl.trim() || undefined,
    bannerCaption: bannerCaption.trim() || undefined,
    body: body.trim() || 'Enter formatted announcement text to preview it here.',
    ctaLabel: ctaLabel.trim() || undefined,
    ctaWorldName: ctaWorldName.trim().toUpperCase() || undefined,
    authorName: playerName,
    updatedAt: Date.now(),
  };

  // Preserve onEnterWorld reference for preview cards
  void onEnterWorld;

  return (
    <div
      data-testid="admin-announcement-studio-modal"
      data-orientation={orientation}
      className="fixed inset-0 z-40 bg-[#04091a]/82 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Server Internal Announcement Editor Panel"
    >
      <div className="w-full max-w-[940px] h-full max-h-[92dvh] alteria-window alteria-trim-admin flex flex-col overflow-hidden">
        <div className="alteria-window-header shrink-0 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles size={16} className="text-[#f5b942] shrink-0" />
            <div className="min-w-0">
              <h2 className="ui-pixel-heading text-xs sm:text-base truncate">
                Server Announcement &amp; Promo Studio
              </h2>
              <span className="text-[10px] text-[#96b7d8] block truncate">
                Administrator console · {orientation} layout
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <button
                type="button"
                data-testid="studio-tab-composer"
                onClick={() => setStudioStep('composer')}
                className={`px-2.5 py-1.5 rounded-[7px] text-[10px] font-pixel border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  studioStep === 'composer'
                    ? 'bg-[#f5b942]/25 text-[#fef3c7] border-[#f5b942]'
                    : 'bg-[#060c1a]/70 text-[#96b7d8] border-[#36628f]/50 hover:text-[#ecf6ff]'
                }`}
              >
                <Edit3 size={11} />
                <span>1. Composer</span>
              </button>
              <button
                type="button"
                data-testid="studio-tab-posts"
                onClick={() => setStudioStep('posts')}
                className={`px-2.5 py-1.5 rounded-[7px] text-[10px] font-pixel border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  studioStep === 'posts'
                    ? 'bg-[#38bdf8]/25 text-[#ecf6ff] border-[#38bdf8]'
                    : 'bg-[#060c1a]/70 text-[#96b7d8] border-[#36628f]/50 hover:text-[#ecf6ff]'
                }`}
              >
                <span>2. Posts ({announcements.length})</span>
              </button>
              {isPortrait && (
                <button
                  type="button"
                  data-testid="studio-tab-preview"
                  onClick={() => setStudioStep('preview')}
                  className={`px-2.5 py-1.5 rounded-[7px] text-[10px] font-pixel border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                    studioStep === 'preview'
                      ? 'bg-[#34d399]/25 text-[#ecfdf5] border-[#34d399]'
                      : 'bg-[#060c1a]/70 text-[#96b7d8] border-[#36628f]/50 hover:text-[#ecf6ff]'
                  }`}
                >
                  <Eye size={11} />
                  <span>3. Preview</span>
                </button>
              )}
            </div>
            <WindowCloseButton
              testId="studio-close-btn"
              ariaLabel="Close Announcement Studio"
              onClick={onClose}
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 p-2.5 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
          {studioStep === 'posts' ? (
            <div
              data-testid="studio-posts-manager"
              className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStudioStep('composer')}
                  className="alteria-utility-btn px-2.5 py-1 text-[10px] flex items-center gap-1"
                >
                  <ArrowLeft size={11} />
                  <span>Back to Composer</span>
                </button>
                <button
                  type="button"
                  onClick={openBlankComposer}
                  className="alteria-cta-btn px-3 py-1 text-[10px] flex items-center gap-1"
                >
                  <Plus size={12} />
                  <span>+ New Blank Announcement</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-[9px] border border-[#38bdf8]/45 bg-[#081534]/90 p-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-pixel">
                        <span className="text-[#fde047]">{STUDIO_CATEGORY_LABELS[ann.category]}</span>
                        {ann.pinned && (
                          <span className="px-1.5 py-0.2 rounded bg-[#facc15]/20 border border-[#facc15]/60 text-[#fde047] text-[9px]">
                            PINNED
                          </span>
                        )}
                        <span className="text-[#94a3b8]">by {ann.authorName}</span>
                      </div>
                      <h4 className="alteria-font-art text-xs sm:text-sm truncate mt-0.5">
                        {ann.title}
                      </h4>
                      {ann.subtitle && (
                        <p className="text-[11px] text-[#bae6fd] truncate">{ann.subtitle}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onManageAnnouncement({ action: 'toggle_pin', id: ann.id })}
                        className="alteria-utility-btn px-2 py-1 text-[10px] flex items-center gap-1"
                      >
                        <Pin size={10} />
                        <span>{ann.pinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditPost(ann)}
                        className="alteria-utility-btn px-2 py-1 text-[10px] !border-[#38bdf8] !text-[#67e8f9] flex items-center gap-1"
                      >
                        <Edit3 size={10} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateAnnouncement(ann)}
                        className="alteria-utility-btn px-2 py-1 text-[10px] flex items-center gap-1"
                      >
                        <Copy size={10} />
                        <span>Clone</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onManageAnnouncement({ action: 'delete', id: ann.id })}
                        className="alteria-utility-btn px-2 py-1 text-[10px] !border-[#f87171]/65 !text-[#fecaca] flex items-center gap-1"
                      >
                        <Trash2 size={10} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : studioStep === 'preview' && isPortrait ? (
            <div
              data-testid="studio-portrait-preview"
              className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStudioStep('composer')}
                  className="alteria-utility-btn px-2.5 py-1 text-[10px] flex items-center gap-1"
                >
                  <ArrowLeft size={11} />
                  <span>Back to Composer</span>
                </button>
                <span className="text-[10px] font-pixel text-[#6ee7b7] uppercase">
                  Live General Feed Card Preview
                </span>
              </div>
              {renderPreviewCard(livePreviewDraft, 'studio-live-preview-card')}
            </div>
          ) : (
            <div
              className={`flex-1 min-h-0 grid gap-3 overflow-hidden ${
                isPortrait ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
              }`}
            >
              <form
                data-testid="admin-announcement-editor"
                onSubmit={handleSaveAnnouncement}
                className={`${
                  isPortrait ? '' : 'lg:col-span-7'
                } h-full min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5`}
              >
                <div className="rounded-[8px] border border-[#38bdf8]/40 bg-[#081534]/85 p-2 flex flex-col gap-1.5 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-pixel uppercase tracking-wider text-[#7dd3fc]">
                      Quick Starter Templates (1-Tap Fill)
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-pixel text-[#fde047] cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        data-testid="announcement-pin-checkbox"
                        checked={pinned}
                        onChange={(e) => setPinned(e.target.checked)}
                        className="accent-[#facc15]"
                      />
                      <span>Pin to Top</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {PROMO_STARTER_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`announcement-template-${tpl.id}`}
                        onClick={() => applyStarterTemplate(tpl)}
                        className="alteria-utility-btn px-2 py-0.5 text-[10px] whitespace-nowrap shrink-0"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Headline Title</span>
                    <input
                      type="text"
                      data-testid="announcement-title-input"
                      maxLength={90}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. COSMIC WINGS PROMO & LV.7 VAULTBOX"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Subtitle / Promo Kicker</span>
                    <input
                      type="text"
                      data-testid="announcement-subtitle-input"
                      maxLength={120}
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="e.g. Limited-Time Bundle · Live Server Update"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Category</span>
                    <select
                      data-testid="announcement-category-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                      className="alteria-input px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="promo">Promotional Spotlight</option>
                      <option value="update">Major Update</option>
                      <option value="event">Live Event</option>
                      <option value="patch">Patch Notes</option>
                      <option value="alert">Server Notice</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Frame Theme Accent</span>
                    <select
                      data-testid="announcement-accent-select"
                      value={accent}
                      onChange={(e) => setAccent(e.target.value as AnnouncementThemeAccent)}
                      className="alteria-input px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="gold">Golden Promo Glow</option>
                      <option value="cyan">Orbital Cyan</option>
                      <option value="emerald">Emerald Event</option>
                      <option value="purple">Cosmic Violet</option>
                      <option value="ruby">Crimson Alert</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Banner Artwork Preset</span>
                    <select
                      data-testid="announcement-banner-preset-select"
                      value={bannerPreset}
                      onChange={(e) =>
                        setBannerPreset(e.target.value as AnnouncementBannerPreset)
                      }
                      className="alteria-input px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="gem_promo">Store Promo &amp; Wings Banner</option>
                      <option value="cosmic_update">Orbital Expansion &amp; Vaultbox</option>
                      <option value="nexus_event">NEXUS Plaza &amp; Event Banner</option>
                      <option value="fiscore_deep">Fiscore Deep Trench Banner</option>
                      <option value="custom_url">Custom Image URL / Upload</option>
                      <option value="none">No Banner (Text Only)</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <div className="flex items-center justify-between gap-1">
                      <span>Image Banner URL or Upload</span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[10px] font-pixel text-[#67e8f9] hover:text-white underline cursor-pointer"
                      >
                        Upload Image
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleBannerFileUpload}
                        className="hidden"
                      />
                    </div>
                    <input
                      type="text"
                      data-testid="announcement-banner-url-input"
                      value={bannerImageUrl}
                      onChange={(e) => {
                        setBannerImageUrl(e.target.value);
                        if (e.target.value.trim()) {
                          setBannerPreset('custom_url');
                        }
                      }}
                      placeholder="https://... or upload banner image"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>

                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Banner Headline Overlay Caption</span>
                    <input
                      type="text"
                      data-testid="announcement-banner-caption-input"
                      maxLength={90}
                      value={bannerCaption}
                      onChange={(e) => setBannerCaption(e.target.value)}
                      placeholder="e.g. NEW DRAGON BONE WINGS IN STORE"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-[#bae6fd]">
                      Formatted Announcement Body
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertFormatSnippet('## ', '', 'Section Heading')}
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatSnippet('**', '**', 'Bold Text')}
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                      >
                        Bold
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatSnippet('*', '*', 'Italic')}
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                      >
                        Italic
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatSnippet('[gold]', '[/gold]', 'Gold Promo')}
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px] !text-[#fde047]"
                      >
                        Gold
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertFormatSnippet('[cyan]', '[/cyan]', 'Cyan Highlight')
                        }
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px] !text-[#67e8f9]"
                      >
                        Cyan
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertFormatSnippet('[emerald]', '[/emerald]', 'Emerald Perk')
                        }
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px] !text-[#6ee7b7]"
                      >
                        Emerald
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatSnippet('\n- ', '', 'Feature item')}
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                      >
                        • List
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertFormatSnippet('\n> ', '', 'Promotional callout banner')
                        }
                        className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                      >
                        ❝ Callout
                      </button>
                    </div>
                  </div>
                  <textarea
                    ref={bodyRef}
                    data-testid="announcement-body-input"
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Use ## Headings, **Bold**, [gold]Gold Promo[/gold], [cyan]Cyan[/cyan], - Bullet points, and > Callouts..."
                    className="alteria-input px-2.5 py-1.5 text-xs font-medium leading-relaxed resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Promo Action Button Label (Optional)</span>
                    <input
                      type="text"
                      data-testid="announcement-cta-label-input"
                      maxLength={48}
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="e.g. Visit NEXUS Event →"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-[#bae6fd]">
                    <span>Target Realm Name (Optional)</span>
                    <input
                      type="text"
                      data-testid="announcement-cta-world-input"
                      maxLength={24}
                      value={ctaWorldName}
                      onChange={(e) => setCtaWorldName(e.target.value.toUpperCase())}
                      placeholder="NEXUS"
                      className="alteria-input px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-[7px] text-xs font-semibold text-[#fecaca] bg-[#7f1d1d]/75 border border-[#f87171]/75 px-2.5 py-1"
                  >
                    {formError}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => setStudioStep('posts')}
                    className="alteria-utility-btn px-2.5 py-1.5 text-xs"
                  >
                    Manage Posts ({announcements.length})
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      data-testid="admin-save-announcement-btn"
                      className="alteria-cta-btn px-4 py-1.5 text-xs whitespace-nowrap"
                    >
                      {editingId ? 'Save Changes Live' : 'Publish Announcement Live'}
                    </button>
                  </div>
                </div>
              </form>

              {!isPortrait && (
                <div className="lg:col-span-5 h-full min-h-0 overflow-y-auto rounded-[9px] border border-[#36628f]/55 bg-[#060c1a]/88 p-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-pixel uppercase tracking-wider text-[#34d399] flex items-center gap-1">
                      <Eye size={12} />
                      <span>Live Player Feed Card Preview</span>
                    </span>
                    <span className="text-[9px] font-pixel text-[#96b7d8]">
                      {editingId ? 'Editing Existing Post' : 'New Draft'}
                    </span>
                  </div>
                  {renderPreviewCard(livePreviewDraft, 'studio-live-preview-card')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnnouncementStudioModal;
