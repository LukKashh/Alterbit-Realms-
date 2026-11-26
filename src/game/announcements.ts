import type { UserRole } from './network.ts';

export type AnnouncementCategory = 'promo' | 'update' | 'event' | 'patch' | 'alert';

export type AnnouncementBannerPreset =
  | 'cosmic_update'
  | 'gem_promo'
  | 'nexus_event'
  | 'fiscore_deep'
  | 'custom_url'
  | 'none';

export type AnnouncementThemeAccent = 'cyan' | 'gold' | 'emerald' | 'purple' | 'ruby';

export interface GameAnnouncement {
  id: string;
  title: string;
  subtitle?: string;
  category: AnnouncementCategory;
  pinned: boolean;
  bannerPreset: AnnouncementBannerPreset;
  bannerImageUrl?: string;
  bannerCaption?: string;
  body: string;
  ctaLabel?: string;
  ctaWorldName?: string;
  accent: AnnouncementThemeAccent;
  authorName: string;
  createdAt: number;
  updatedAt: number;
}

export interface AnnouncementMutationInput {
  id?: string;
  title: string;
  subtitle?: string;
  category?: AnnouncementCategory;
  pinned?: boolean;
  bannerPreset?: AnnouncementBannerPreset;
  bannerImageUrl?: string;
  bannerCaption?: string;
  body: string;
  ctaLabel?: string;
  ctaWorldName?: string;
  accent?: AnnouncementThemeAccent;
}

export interface FormattedInlineSpan {
  kind: 'text' | 'bold' | 'italic' | 'code' | 'gold' | 'cyan' | 'emerald' | 'ruby';
  text: string;
}

export type FormattedBlock =
  | { type: 'heading'; spans: FormattedInlineSpan[] }
  | { type: 'subheading'; spans: FormattedInlineSpan[] }
  | { type: 'bullet'; spans: FormattedInlineSpan[] }
  | { type: 'callout'; spans: FormattedInlineSpan[] }
  | { type: 'divider' }
  | { type: 'paragraph'; spans: FormattedInlineSpan[] };

const VALID_CATEGORIES: readonly AnnouncementCategory[] = [
  'promo',
  'update',
  'event',
  'patch',
  'alert',
];

const VALID_BANNERS: readonly AnnouncementBannerPreset[] = [
  'cosmic_update',
  'gem_promo',
  'nexus_event',
  'fiscore_deep',
  'custom_url',
  'none',
];

const VALID_ACCENTS: readonly AnnouncementThemeAccent[] = [
  'cyan',
  'gold',
  'emerald',
  'purple',
  'ruby',
];

export const DEFAULT_ANNOUNCEMENTS: GameAnnouncement[] = [
  {
    id: 'ann_orbital_promo_wings',
    title: 'DRAGON BONE WINGS & EVA SHOWCASE',
    subtitle: 'Featured Store Promotion · Modular Back Wearables',
    category: 'promo',
    pinned: true,
    bannerPreset: 'gem_promo',
    bannerCaption: 'NEW SHOULDER-LINKED WINGS & 5-PIECE ASTRONAUT SET',
    body: [
      '## Suit Up For Deep-Space Exploration',
      'Equip the [gold]Dragon Bone Wings[/gold] or [cyan]Sky Wings[/cyan] with dual shoulder-linked wing articulation rendered cleanly behind your explorer.',
      '- **Full 5-Piece Astronaut EVA Set** available now in the Gem Store',
      '- **Dual Wing Modulation** with animated flight flapping and crisp hand priority',
      '> Visit the Gem Store in any realm to preview and equip your cosmic gear!',
    ].join('\n'),
    ctaLabel: 'Launch Into NEXUS →',
    ctaWorldName: 'NEXUS',
    accent: 'gold',
    authorName: 'GameDev',
    createdAt: 1763360000000,
    updatedAt: 1763360000000,
  },
  {
    id: 'ann_worldcore_vaultbox_lv7',
    title: 'WORLDCORE LV.7 VAULTBOX & 1×2 PORTALS',
    subtitle: 'Live Server Update · Sanctuary Storage & Archway Gates',
    category: 'update',
    pinned: false,
    bannerPreset: 'cosmic_update',
    bannerCaption: 'INDESTRUCTIBLE VAULTBOX STORAGE & 1×2 VORTEX ARCHWAYS',
    body: [
      '### WorldCore Progression & Storage Upgrade',
      'Upgrade your personal realm **WorldCore to Level 7** to unlock the [emerald]WorldCore Vaultbox Expansion[/emerald] for **1,750 Digibits**.',
      '- Place your indestructible **Vaultbox** anywhere within a [cyan]5-tile radius[/cyan] of your WorldCore',
      '- Tap **+** to store items directly from a temporary Backpack view with **All Stack** or **Custom Amount** controls',
      '- Step through redesigned **1×2 Cosmic Entrance Portals** with live vortex entry and exit animations',
    ].join('\n'),
    accent: 'cyan',
    authorName: 'GameDev',
    createdAt: 1763356400000,
    updatedAt: 1763356400000,
  },
];

export function canManageAnnouncements(role: UserRole | undefined | null): boolean {
  return role === 'admin';
}

export function sortAnnouncements(list: GameAnnouncement[]): GameAnnouncement[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export function sanitizeAnnouncementInput(
  input: Partial<AnnouncementMutationInput>,
  authorName: string,
  nowMs = Date.now(),
  existing?: GameAnnouncement
): { ok: true; announcement: GameAnnouncement } | { ok: false; message: string } {
  const title = String(input.title ?? existing?.title ?? '').trim().slice(0, 90);
  if (!title) {
    return { ok: false, message: 'Announcement title is required.' };
  }

  const body = String(input.body ?? existing?.body ?? '').trim().slice(0, 4000);
  if (!body) {
    return { ok: false, message: 'Announcement body text is required.' };
  }

  const subtitle = String(input.subtitle ?? existing?.subtitle ?? '').trim().slice(0, 120) || undefined;
  const rawCategory = (input.category ?? existing?.category ?? 'update') as AnnouncementCategory;
  const category: AnnouncementCategory = VALID_CATEGORIES.includes(rawCategory)
    ? rawCategory
    : 'update';

  const rawBanner = (input.bannerPreset ?? existing?.bannerPreset ?? 'cosmic_update') as AnnouncementBannerPreset;
  const bannerPreset: AnnouncementBannerPreset = VALID_BANNERS.includes(rawBanner)
    ? rawBanner
    : 'cosmic_update';

  const rawAccent = (input.accent ?? existing?.accent ?? 'cyan') as AnnouncementThemeAccent;
  const accent: AnnouncementThemeAccent = VALID_ACCENTS.includes(rawAccent) ? rawAccent : 'cyan';

  const rawBannerUrl = String(input.bannerImageUrl ?? existing?.bannerImageUrl ?? '').trim();
  // Allow http(s), relative / paths, or data:image/ URLs up to 350KB
  const bannerImageUrl =
    rawBannerUrl &&
    (rawBannerUrl.startsWith('https://') ||
      rawBannerUrl.startsWith('http://') ||
      rawBannerUrl.startsWith('/') ||
      rawBannerUrl.startsWith('data:image/'))
      ? rawBannerUrl.slice(0, 350_000)
      : undefined;

  const bannerCaption =
    String(input.bannerCaption ?? existing?.bannerCaption ?? '').trim().slice(0, 90) || undefined;
  const ctaLabel =
    String(input.ctaLabel ?? existing?.ctaLabel ?? '').trim().slice(0, 48) || undefined;
  const ctaWorldName =
    String(input.ctaWorldName ?? existing?.ctaWorldName ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24) || undefined;

  const pinned = input.pinned !== undefined ? Boolean(input.pinned) : Boolean(existing?.pinned);

  const id =
    existing?.id ||
    (input.id && /^[a-zA-Z0-9_-]{3,48}$/.test(input.id)
      ? input.id
      : `ann_${nowMs}_${Math.random().toString(36).slice(2, 7)}`);

  const announcement: GameAnnouncement = {
    id,
    title,
    category,
    pinned,
    bannerPreset,
    body,
    accent,
    authorName: (existing?.authorName || authorName || 'Admin').slice(0, 32),
    createdAt: existing?.createdAt ?? nowMs,
    updatedAt: nowMs,
  };

  if (subtitle) announcement.subtitle = subtitle;
  if (bannerImageUrl) announcement.bannerImageUrl = bannerImageUrl;
  if (bannerCaption) announcement.bannerCaption = bannerCaption;
  if (ctaLabel) announcement.ctaLabel = ctaLabel;
  if (ctaWorldName) announcement.ctaWorldName = ctaWorldName;

  return {
    ok: true,
    announcement,
  };
}

export function parseInlineFormatting(line: string): FormattedInlineSpan[] {
  const spans: FormattedInlineSpan[] = [];
  const tokenRegex =
    /(\[gold\]([\s\S]*?)\[\/gold\]|\[cyan\]([\s\S]*?)\[\/cyan\]|\[emerald\]([\s\S]*?)\[\/emerald\]|\[ruby\]([\s\S]*?)\[\/ruby\]|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ kind: 'text', text: line.slice(lastIndex, match.index) });
    }
    if (match[2] !== undefined) {
      spans.push({ kind: 'gold', text: match[2] });
    } else if (match[3] !== undefined) {
      spans.push({ kind: 'cyan', text: match[3] });
    } else if (match[4] !== undefined) {
      spans.push({ kind: 'emerald', text: match[4] });
    } else if (match[5] !== undefined) {
      spans.push({ kind: 'ruby', text: match[5] });
    } else if (match[6] !== undefined) {
      spans.push({ kind: 'bold', text: match[6] });
    } else if (match[7] !== undefined) {
      spans.push({ kind: 'italic', text: match[7] });
    } else if (match[8] !== undefined) {
      spans.push({ kind: 'code', text: match[8] });
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    spans.push({ kind: 'text', text: line.slice(lastIndex) });
  }

  return spans.length > 0 ? spans : [{ kind: 'text', text: line }];
}

export function parseAnnouncementRichBlocks(body: string): FormattedBlock[] {
  const lines = String(body ?? '').split(/\r?\n/);
  const blocks: FormattedBlock[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'divider' });
    } else if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'subheading', spans: parseInlineFormatting(trimmed.slice(4).trim()) });
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'heading', spans: parseInlineFormatting(trimmed.slice(3).trim()) });
    } else if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'heading', spans: parseInlineFormatting(trimmed.slice(2).trim()) });
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      blocks.push({ type: 'bullet', spans: parseInlineFormatting(trimmed.slice(2).trim()) });
    } else if (trimmed.startsWith('> ')) {
      blocks.push({ type: 'callout', spans: parseInlineFormatting(trimmed.slice(2).trim()) });
    } else {
      blocks.push({ type: 'paragraph', spans: parseInlineFormatting(trimmed) });
    }
  }

  return blocks;
}
