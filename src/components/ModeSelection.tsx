import React, { lazy, Suspense, useState } from 'react';
import {
  canManageAnnouncements,
  parseAnnouncementRichBlocks,
  type AnnouncementBannerPreset,
  type AnnouncementCategory,
  type AnnouncementMutationInput,
  type AnnouncementThemeAccent,
  type FormattedInlineSpan,
  type GameAnnouncement,
} from '../game/announcements.ts';
import { formatHudNumber } from '../game/format.ts';
import { useViewportOrientation } from '../game/orientation.ts';
import type { UserRole } from '../game/network.ts';
import { RedGemIcon } from './RedGemIcon.tsx';
import { FisherPointIcon } from './FisherPointIcon.tsx';
import { AnimatedCurrencyValue } from './AnimatedCurrencyValue.tsx';
import {
  Compass,
  Edit3,
  Home,
  LogOut,
  Megaphone,
  Pin,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';

const AnnouncementStudioModal = lazy(() => import('./AnnouncementStudioModal.tsx'));

if (import.meta.env.DEV) {
  void import('./AnnouncementStudioModal.tsx');
}

interface ModeSelectionProps {
  playerName: string;
  role: UserRole;
  level: number;
  gems: number;
  ownedWorldName?: string | null;
  connected: boolean;
  announcements: GameAnnouncement[];
  toastMessage?: string | null;
  onManageAnnouncement: (opts: {
    action: 'create' | 'update' | 'delete' | 'toggle_pin';
    id?: string;
    announcement?: AnnouncementMutationInput;
  }) => void;
  onReconnectNow: () => void;
  onEnterWorld: (worldName: string) => void;
  onOpenLeaderboard?: () => void;
  onSignOut: () => void;
}

const MODES = [
  {
    id: 'nexus',
    title: 'NEXUS REALMS',
    subtitle: 'Build, own and share your personal realms.',
    detail: 'Persistent sandbox worlds · WorldCore & Share Locks',
    action: 'world',
    worldName: 'NEXUS',
  },
] as const;

const CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  promo: 'PROMOTIONAL SPOTLIGHT',
  update: 'MAJOR UPDATE',
  event: 'LIVE EVENT',
  patch: 'PATCH NOTES',
  alert: 'SERVER NOTICE',
};

const ACCENT_STYLES: Record<
  AnnouncementThemeAccent,
  {
    border: string;
    kicker: string;
    calloutBorder: string;
    calloutBg: string;
  }
> = {
  cyan: {
    border: 'border-[#38bdf8]/65 shadow-[0_0_20px_rgba(56,189,248,0.18)]',
    kicker: 'text-[#67e8f9]',
    calloutBorder: 'border-[#38bdf8]/55',
    calloutBg: 'bg-[#082046]/75',
  },
  gold: {
    border: 'border-[#facc15]/65 shadow-[0_0_22px_rgba(250,204,21,0.2)]',
    kicker: 'text-[#fde047]',
    calloutBorder: 'border-[#facc15]/55',
    calloutBg: 'bg-[#2c1f08]/70',
  },
  emerald: {
    border: 'border-[#34d399]/65 shadow-[0_0_20px_rgba(52,211,153,0.18)]',
    kicker: 'text-[#6ee7b7]',
    calloutBorder: 'border-[#34d399]/55',
    calloutBg: 'bg-[#062c24]/70',
  },
  purple: {
    border: 'border-[#a855f7]/65 shadow-[0_0_20px_rgba(168,85,247,0.2)]',
    kicker: 'text-[#d8b4fe]',
    calloutBorder: 'border-[#a855f7]/55',
    calloutBg: 'bg-[#22103b]/70',
  },
  ruby: {
    border: 'border-[#f87171]/65 shadow-[0_0_20px_rgba(248,113,113,0.2)]',
    kicker: 'text-[#fca5a5]',
    calloutBorder: 'border-[#f87171]/55',
    calloutBg: 'bg-[#361019]/70',
  },
};

const PromoBannerArtwork: React.FC<{
  preset: AnnouncementBannerPreset;
  bannerImageUrl?: string;
  caption?: string;
  title: string;
}> = ({ preset, bannerImageUrl, caption, title }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (preset === 'none' && !bannerImageUrl) {
    return null;
  }

  const showCustomImage =
    Boolean(bannerImageUrl) && !imgFailed && (preset === 'custom_url' || Boolean(bannerImageUrl));

  if (showCustomImage && bannerImageUrl) {
    return (
      <div className="relative w-full h-20 sm:h-32 rounded-[8px] border-2 border-[#38bdf8]/55 bg-[#060c22] overflow-hidden mb-1.5 sm:mb-2.5 shrink-0 shadow-[inset_0_1px_0_rgba(165,243,252,0.22),0_4px_14px_rgba(2,6,23,0.65)]">
        <img
          src={bannerImageUrl}
          alt={caption || title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060c22]/90 via-[#060c22]/25 to-transparent" />
        {caption && (
          <div className="absolute bottom-1.5 left-2.5 right-2.5">
            <span className="alteria-subtitle-art text-[9px] sm:text-[11px] block truncate">
              {caption}
            </span>
          </div>
        )}
      </div>
    );
  }

  const palette =
    preset === 'gem_promo'
      ? {
          skyStart: '#120c2e',
          skyMid: '#281854',
          skyEnd: '#3b1d5e',
          halo: '#facc15',
          coreA: '#fde047',
          coreB: '#f59e0b',
          coreC: '#c084fc',
          headline: caption || 'FEATURED STORE PROMOTION',
          subline: 'LIMITED COSMIC GEAR & MODULAR WINGS',
        }
      : preset === 'nexus_event'
        ? {
            skyStart: '#061a2e',
            skyMid: '#0b2d48',
            skyEnd: '#103b5c',
            halo: '#34d399',
            coreA: '#6ee7b7',
            coreB: '#38bdf8',
            coreC: '#818cf8',
            headline: caption || 'NEXUS REALMS LIVE EVENT',
            subline: 'GATHER IN THE CENTRAL PLAZA & EXCHANGE',
          }
        : preset === 'fiscore_deep'
          ? {
              skyStart: '#041226',
              skyMid: '#072244',
              skyEnd: '#0c355e',
              halo: '#38bdf8',
              coreA: '#67e8f9',
              coreB: '#0284c7',
              coreC: '#38bdf8',
              headline: caption || 'DEEP TRENCH FISCORE EXPEDITION',
              subline: '6 DEPTH ZONES · ROD UPGRADES & MATTERAGEN',
            }
          : {
              skyStart: '#060c22',
              skyMid: '#0d1b42',
              skyEnd: '#162458',
              halo: '#38bdf8',
              coreA: '#67e8f9',
              coreB: '#38bdf8',
              coreC: '#818cf8',
              headline: caption || 'ORBITAL REALM EXPANSION',
              subline: 'WORLDCORE LV.7 VAULTBOX & 1×2 PORTALS',
            };

  const gradId = `annBanner_${preset}_${title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}`;

  return (
    <div
      className="relative w-full h-16 sm:h-24 rounded-[8px] border-2 border-[#38bdf8]/55 bg-[#060c22] overflow-hidden mb-1.5 sm:mb-2.5 shrink-0 shadow-[inset_0_1px_0_rgba(165,243,252,0.22),0_4px_14px_rgba(2,6,23,0.65)] flex items-center gap-2.5 sm:gap-3.5 px-2.5 sm:px-4"
      role="img"
      aria-label={palette.headline}
    >
      <svg
        viewBox="0 0 600 108"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gradId}_sky`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.skyStart} />
            <stop offset="55%" stopColor={palette.skyMid} />
            <stop offset="100%" stopColor={palette.skyEnd} />
          </linearGradient>
        </defs>

        <rect width="600" height="108" fill={`url(#${gradId}_sky)`} />

        {/* Orbital Rings & Star Sparks */}
        <ellipse
          cx="310"
          cy="64"
          rx="270"
          ry="28"
          transform="rotate(-4 310 64)"
          fill="none"
          stroke={palette.halo}
          strokeWidth="1.5"
          strokeOpacity="0.34"
        />
        <rect x="24" y="12" width="4" height="4" fill="#a5f3fc" />
        <rect x="168" y="14" width="4" height="4" fill="#fde047" />
        <rect x="546" y="16" width="5" height="5" fill="#c084fc" />
        <rect x="492" y="28" width="3" height="3" fill="#67e8f9" />

        {/* Bottom Deck Accent Line */}
        <rect y="90" width="600" height="3" fill={palette.halo} opacity="0.8" />
        <rect y="93" width="600" height="15" fill="#060c22" opacity="0.85" />
      </svg>

      {/* Dedicated Left Cosmic Hex Crest */}
      <svg
        viewBox="0 0 68 64"
        className="relative z-10 w-10 h-10 sm:w-14 sm:h-14 shrink-0 pb-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gradId}_core`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.coreA} />
            <stop offset="50%" stopColor={palette.coreB} />
            <stop offset="100%" stopColor={palette.coreC} />
          </linearGradient>
        </defs>
        <ellipse
          cx="34"
          cy="32"
          rx="30"
          ry="11"
          transform="rotate(-20 34 32)"
          fill="none"
          stroke={palette.halo}
          strokeWidth="2.5"
          strokeOpacity="0.75"
        />
        <polygon
          points="34,5 56,18 56,46 34,59 12,46 12,18"
          fill="#0b1330"
          stroke={palette.halo}
          strokeWidth="3"
        />
        <polygon
          points="34,14 46,43 39,43 34,31 29,43 22,43"
          fill={`url(#${gradId}_core)`}
        />
        <rect x="28" y="36" width="12" height="4" fill="#e0f2fe" />
      </svg>

      <div className="relative z-10 pb-1 flex flex-col justify-center min-w-0 flex-1">
        <span className="alteria-font-art text-xs sm:text-base leading-tight truncate block">
          {palette.headline.toUpperCase()}
        </span>
        <span className="alteria-subtitle-art text-[8px] sm:text-[10px] mt-0.5 truncate block">
          {palette.subline}
        </span>
      </div>
    </div>
  );
};

const InlineSpanView: React.FC<{ spans: FormattedInlineSpan[] }> = ({ spans }) => (
  <>
    {spans.map((span, idx) => {
      switch (span.kind) {
        case 'bold':
          return (
            <strong key={idx} className="font-bold text-[#f8fafc]">
              {span.text}
            </strong>
          );
        case 'italic':
          return (
            <em key={idx} className="italic text-[#bae6fd]">
              {span.text}
            </em>
          );
        case 'code':
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-[#0b1636] border border-[#38bdf8]/40 font-mono-num text-[11px] text-[#67e8f9]"
            >
              {span.text}
            </code>
          );
        case 'gold':
          return (
            <span
              key={idx}
              className="font-bold text-[#fde047] drop-shadow-[0_1px_4px_rgba(250,204,21,0.35)]"
            >
              {span.text}
            </span>
          );
        case 'cyan':
          return (
            <span
              key={idx}
              className="font-bold text-[#67e8f9] drop-shadow-[0_1px_4px_rgba(56,189,248,0.35)]"
            >
              {span.text}
            </span>
          );
        case 'emerald':
          return (
            <span
              key={idx}
              className="font-bold text-[#6ee7b7] drop-shadow-[0_1px_4px_rgba(52,211,153,0.35)]"
            >
              {span.text}
            </span>
          );
        case 'ruby':
          return (
            <span
              key={idx}
              className="font-bold text-[#fca5a5] drop-shadow-[0_1px_4px_rgba(248,113,113,0.35)]"
            >
              {span.text}
            </span>
          );
        default:
          return <React.Fragment key={idx}>{span.text}</React.Fragment>;
      }
    })}
  </>
);

const AnnouncementCardView: React.FC<{
  ann: {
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
  };
  isAdmin?: boolean;
  showAdminActions?: boolean;
  onPin?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onEnterWorld: (worldName: string) => void;
  testId?: string;
}> = ({
  ann,
  isAdmin = false,
  showAdminActions = false,
  onPin,
  onEdit,
  onDelete,
  onEnterWorld,
  testId,
}) => {
  const style = ACCENT_STYLES[ann.accent] ?? ACCENT_STYLES.cyan;
  const blocks = parseAnnouncementRichBlocks(ann.body);
  const dateLabel = new Date(ann.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <article
      data-testid={testId ?? `announcement-card-${ann.id}`}
      className={`shrink-0 rounded-[10px] border-2 bg-[#07102a]/90 p-2.5 sm:p-3 flex flex-col gap-1.5 transition-all ${style.border}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] sm:text-[10px] font-pixel tracking-[0.12em]">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <span className={style.kicker}>{CATEGORY_LABELS[ann.category]}</span>
          {ann.pinned && (
            <>
              <span aria-hidden="true" className="text-[#64748b]">
                ·
              </span>
              <span className="text-[#fde047]">PINNED</span>
            </>
          )}
          <span aria-hidden="true" className="text-[#64748b]">
            ·
          </span>
          <span className="text-[#94a3b8]">
            BY {ann.authorName.toUpperCase()} · {dateLabel.toUpperCase()}
          </span>
        </div>

        {isAdmin && showAdminActions && (
          <div className="flex items-center gap-1 shrink-0">
            {onPin && (
              <button
                type="button"
                data-testid={`admin-pin-announcement-${ann.id}`}
                onClick={onPin}
                className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px]"
              >
                {ann.pinned ? 'Unpin' : 'Pin'}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                data-testid={`admin-edit-announcement-${ann.id}`}
                onClick={onEdit}
                className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px]"
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                data-testid={`admin-delete-announcement-${ann.id}`}
                onClick={onDelete}
                className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px] !border-[#f87171]/60 !text-[#fecaca]"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      <PromoBannerArtwork
        preset={ann.bannerPreset}
        bannerImageUrl={ann.bannerImageUrl}
        caption={ann.bannerCaption}
        title={ann.title || 'Announcement Preview'}
      />

      <div>
        <h3 className="alteria-font-art text-xs sm:text-base leading-snug">
          {ann.title || 'Untitled Server Announcement'}
        </h3>
        {ann.subtitle && (
          <p className="alteria-subtitle-art text-[9px] sm:text-[11px] mt-0.5">{ann.subtitle}</p>
        )}
      </div>

      <div className="flex flex-col gap-1 text-[11px] sm:text-xs text-[#e0f2fe] leading-snug sm:leading-relaxed">
        {blocks.map((block, bIdx) => {
          if (block.type === 'divider') {
            return (
              <hr key={bIdx} className="border-0 border-t border-[#38bdf8]/25 my-0.5" />
            );
          }
          if (block.type === 'heading') {
            return (
              <h4
                key={bIdx}
                className="font-pixel text-[11px] sm:text-sm text-[#7dd3fc] tracking-wide mt-0.5"
              >
                <InlineSpanView spans={block.spans} />
              </h4>
            );
          }
          if (block.type === 'subheading') {
            return (
              <h5 key={bIdx} className="font-pixel text-[11px] text-[#a5f3fc] tracking-wide">
                <InlineSpanView spans={block.spans} />
              </h5>
            );
          }
          if (block.type === 'bullet') {
            return (
              <div key={bIdx} className="flex items-start gap-1.5 pl-0.5">
                <span className="text-[#38bdf8] font-bold select-none">▸</span>
                <span>
                  <InlineSpanView spans={block.spans} />
                </span>
              </div>
            );
          }
          if (block.type === 'callout') {
            return (
              <div
                key={bIdx}
                className={`rounded-[7px] border px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-[#f0f9ff] ${style.calloutBorder} ${style.calloutBg}`}
              >
                <InlineSpanView spans={block.spans} />
              </div>
            );
          }
          return (
            <p key={bIdx} className="text-[11px] sm:text-xs text-[#dbeafe]">
              <InlineSpanView spans={block.spans} />
            </p>
          );
        })}
      </div>

      {ann.ctaLabel && (
        <div className="pt-0.5 flex justify-end">
          <button
            type="button"
            onClick={() => onEnterWorld(ann.ctaWorldName || 'NEXUS')}
            className="alteria-cta-btn px-3 py-1 text-[11px] sm:text-xs whitespace-nowrap"
          >
            {ann.ctaLabel}
          </button>
        </div>
      )}
    </article>
  );
};

const NexusWorldGraphicBox: React.FC<{
  onEnter: () => void;
}> = ({ onEnter }) => {
  return (
    <button
      type="button"
      data-testid="mode-nexus"
      onClick={onEnter}
      className="group relative w-full h-full min-h-[180px] sm:min-h-[240px] rounded-[12px] border-2 border-[#38bdf8]/75 bg-[#060c22] overflow-hidden shadow-[inset_0_1px_0_rgba(165,243,252,0.3),0_10px_28px_rgba(2,6,23,0.8)] hover:border-[#7dd3fc] hover:shadow-[0_0_28px_rgba(56,189,248,0.35)] transition-all cursor-pointer flex flex-col justify-end p-4 sm:p-5 text-left"
    >
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nexusBoxSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#050b1f" />
            <stop offset="50%" stopColor="#0d1e4a" />
            <stop offset="100%" stopColor="#17255a" />
          </linearGradient>
          <linearGradient id="nexusCitadelGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <rect width="600" height="320" fill="url(#nexusBoxSky)" />

        {/* Starfield */}
        <rect x="42" y="28" width="4" height="4" fill="#a5f3fc" />
        <rect x="130" y="54" width="3" height="3" fill="#e0f2fe" />
        <rect x="240" y="22" width="5" height="5" fill="#fde047" />
        <rect x="420" y="34" width="4" height="4" fill="#c084fc" />
        <rect x="525" y="48" width="4" height="4" fill="#67e8f9" />
        <rect x="485" y="96" width="3" height="3" fill="#bae6fd" />

        {/* Orbital Halo Rings */}
        <ellipse
          cx="300"
          cy="145"
          rx="235"
          ry="52"
          transform="rotate(-8 300 145)"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeOpacity="0.4"
        />
        <ellipse
          cx="300"
          cy="145"
          rx="170"
          ry="34"
          transform="rotate(6 300 145)"
          fill="none"
          stroke="#818cf8"
          strokeWidth="2"
          strokeOpacity="0.35"
        />

        {/* Nexus System Spire & Floating Islands Silhouette */}
        <polygon points="90,235 160,185 225,235" fill="#0b1739" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.45" />
        <polygon points="375,235 445,178 515,235" fill="#0b1739" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.45" />

        {/* Central Nexus Core Monolith */}
        <polygon
          points="300,46 356,96 356,222 244,222 244,96"
          fill="#0a1433"
          stroke="#67e8f9"
          strokeWidth="3"
        />
        <polygon
          points="300,66 334,104 334,205 266,205 266,104"
          fill="url(#nexusCitadelGlow)"
        />
        <polygon
          points="300,90 318,136 306,136 300,118 294,136 282,136"
          fill="#e0f2fe"
        />
        <rect x="288" y="146" width="24" height="6" fill="#fde047" />
        <text
          x="300"
          y="310"
          textAnchor="middle"
          fill="#7dd3fc"
          fontFamily="'Silkscreen', 'Pixelify Sans', monospace"
          fontSize="8"
          fontWeight="700"
          opacity="0"
        >
          ALTERIA REALMS
        </text>

        {/* Plaza Horizon Deck */}
        <rect x="0" y="222" width="600" height="4" fill="#38bdf8" opacity="0.85" />
        <rect x="0" y="226" width="600" height="94" fill="#050a1c" opacity="0.92" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-3 pt-2">
        <span className="alteria-font-art text-base sm:text-xl tracking-wider text-[#ecf6ff] drop-shadow-[0_2px_8px_rgba(56,189,248,0.5)]">
          NEXUS SYSTEM WORLD
        </span>
        <span className="px-3 py-1 rounded-[8px] bg-[#0ea5e9]/25 border border-[#38bdf8] font-pixel text-[11px] sm:text-xs text-[#7dd3fc] group-hover:bg-[#38bdf8] group-hover:text-[#041022] transition-colors shrink-0">
          ENTER →
        </span>
      </div>
    </button>
  );
};

const PersonalWorldGraphicBox: React.FC<{
  ownedWorldName?: string | null;
  onEnter: () => void;
}> = ({ ownedWorldName, onEnter }) => {
  return (
    <button
      type="button"
      data-testid="mode-my-world"
      onClick={onEnter}
      className="group relative w-full h-full min-h-[180px] sm:min-h-[240px] rounded-[12px] border-2 border-[#34d399]/75 bg-[#051c18] overflow-hidden shadow-[inset_0_1px_0_rgba(167,243,208,0.3),0_10px_28px_rgba(2,6,23,0.8)] hover:border-[#6ee7b7] hover:shadow-[0_0_28px_rgba(52,211,153,0.35)] transition-all cursor-pointer flex flex-col justify-end p-4 sm:p-5 text-left"
    >
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="personalBoxSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#041916" />
            <stop offset="52%" stopColor="#082e2b" />
            <stop offset="100%" stopColor="#0c2642" />
          </linearGradient>
          <linearGradient id="personalCoreGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <rect width="600" height="320" fill="url(#personalBoxSky)" />

        {/* Sanctuary Starlight */}
        <rect x="64" y="34" width="4" height="4" fill="#a7f3d0" />
        <rect x="174" y="24" width="4" height="4" fill="#fde047" />
        <rect x="442" y="30" width="5" height="5" fill="#6ee7b7" />
        <rect x="518" y="64" width="3" height="3" fill="#a5f3fc" />

        {/* Sanctuary Dome Shield Arc */}
        <path
          d="M 110 222 A 190 145 0 0 1 490 222"
          fill="none"
          stroke="#34d399"
          strokeWidth="2.5"
          strokeDasharray="10 6"
          strokeOpacity="0.5"
        />
        <path
          d="M 150 222 A 150 112 0 0 1 450 222"
          fill="#06372c"
          fillOpacity="0.35"
          stroke="#6ee7b7"
          strokeWidth="1.75"
          strokeOpacity="0.4"
        />

        {/* WorldCore Sanctuary Beacon */}
        <polygon
          points="300,64 352,102 352,190 300,214 248,190 248,102"
          fill="#062820"
          stroke="#6ee7b7"
          strokeWidth="3"
        />
        <polygon
          points="300,84 334,110 334,174 300,194 266,174 266,110"
          fill="url(#personalCoreGlow)"
        />
        <rect x="286" y="128" width="28" height="22" rx="3" fill="#041916" stroke="#ecfdf5" strokeWidth="2.5" />
        <rect x="296" y="136" width="8" height="8" fill="#fde047" />

        {/* Horizon Platform */}
        <rect x="0" y="222" width="600" height="4" fill="#34d399" opacity="0.85" />
        <rect x="0" y="226" width="600" height="94" fill="#031311" opacity="0.92" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-3 pt-2">
        <div className="min-w-0">
          <span className="alteria-font-art text-base sm:text-xl tracking-wider text-[#ecfdf5] drop-shadow-[0_2px_8px_rgba(52,211,153,0.5)] block truncate">
            PERSONAL WORLD
          </span>
          {ownedWorldName && (
            <span className="font-pixel text-[10px] sm:text-xs text-[#6ee7b7] tracking-widest block truncate mt-0.5">
              {ownedWorldName}
            </span>
          )}
        </div>
        <span
          data-testid="mode-my-world-enter-btn"
          className="px-3 py-1 rounded-[8px] bg-[#10b981]/25 border border-[#34d399] font-pixel text-[11px] sm:text-xs text-[#6ee7b7] group-hover:bg-[#34d399] group-hover:text-[#031a14] transition-colors shrink-0"
        >
          ENTER →
        </span>
      </div>
    </button>
  );
};

export const ModeSelection: React.FC<ModeSelectionProps> = ({
  playerName,
  role,
  level,
  gems,
  ownedWorldName = null,
  connected,
  announcements,
  toastMessage,
  onManageAnnouncement,
  onReconnectNow,
  onEnterWorld,
  onOpenLeaderboard,
  onSignOut,
}) => {
  const isAdmin = canManageAnnouncements(role);
  const orientation = useViewportOrientation();

  // Bottom Navigation Dock state: Play & Explore | News Feed | My Profile
  const [hubCategory, setHubCategory] = useState<'play' | 'news' | 'account'>('play');

  // Full-scale Announcement Modal state when pressing a banner in News Feed
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<string | null>(null);
  const selectedAnnouncement =
    announcements.find((a) => a.id === selectedAnnouncementId) ?? null;

  // Pointer-drag list state for News Feed banner list
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const dragStateRef = React.useRef<{
    isDown: boolean;
    startY: number;
    scrollTop: number;
    moved: boolean;
  }>({
    isDown: false,
    startY: 0,
    scrollTop: 0,
    moved: false,
  });

  // Lazy-loaded Admin Announcement Studio modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<GameAnnouncement | null>(null);

  const openCreateEditor = () => {
    setEditingAnnouncement(null);
    setEditorOpen(true);
  };

  const openEditEditor = (ann: GameAnnouncement) => {
    setEditingAnnouncement(ann);
    setEditorOpen(true);
  };

  const handleListPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = listRef.current;
    if (!el) return;
    dragStateRef.current = {
      isDown: true,
      startY: e.clientY,
      scrollTop: el.scrollTop,
      moved: false,
    };
  };

  const handleListPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    const el = listRef.current;
    if (!st.isDown || !el) return;
    const dy = e.clientY - st.startY;
    if (Math.abs(dy) > 6) {
      st.moved = true;
      el.scrollTop = st.scrollTop - dy;
    }
  };

  const handleListPointerUpOrCancel = () => {
    dragStateRef.current.isDown = false;
  };

  return (
    <div className="fixed inset-0 z-20 h-dvh max-h-dvh overflow-hidden flex flex-col items-center justify-between px-2.5 sm:px-6 py-2.5 sm:py-4">
      <div className="pointer-events-auto flex flex-col gap-2.5 sm:gap-3 w-full max-w-[780px] h-full max-h-[860px] min-h-0 mx-auto">
        {toastMessage && (
          <div
            role="status"
            className="shrink-0 alteria-window px-3 py-1.5 text-xs font-pixel text-[#7dd3fc] border-[#38bdf8]/75 truncate"
          >
            {toastMessage}
          </div>
        )}

        {/* 1. MAIN ACTIVE SCREEN PANEL */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {hubCategory === 'play' && (
            <section
              key="play"
              data-testid="hub-panel-play"
              aria-label="Play & Explore"
              className="hud-subview-enter flex-1 min-h-0 alteria-window alteria-login-box p-3 sm:p-5 flex flex-col gap-3 sm:gap-4 overflow-hidden"
            >
              {onOpenLeaderboard && (
                <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-[#254973]/60">
                  <div className="min-w-0">
                    <span className="font-pixel text-[11px] sm:text-xs text-[#96b7d8] truncate block">
                      {playerName} · Lv.{formatHudNumber(level)}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="hub-fishing-leaderboard-btn"
                    onClick={onOpenLeaderboard}
                    className="alteria-utility-btn min-h-[38px] px-3 py-1.5 text-xs font-pixel flex items-center gap-2 whitespace-nowrap shrink-0 !border-[#38bdf8]/65 hover:!border-[#7dd3fc]"
                  >
                    <FisherPointIcon size={18} title="Fisher Points (Fp)" />
                    <span>Fishing Leaderboard</span>
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 w-full flex-1 min-h-0 items-stretch">
                <NexusWorldGraphicBox onEnter={() => onEnterWorld('NEXUS')} />
                <PersonalWorldGraphicBox
                  ownedWorldName={ownedWorldName}
                  onEnter={() => onEnterWorld(ownedWorldName || 'NEXUS')}
                />
              </div>
            </section>
          )}

          {hubCategory === 'news' && (
            <section
              key="news"
              data-testid="hub-news-feed"
              aria-label="News Feed"
              className="hud-subview-enter flex-1 min-h-0 alteria-window flex flex-col overflow-hidden"
            >
              <div className="alteria-window-header px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                <h2 className="ui-pixel-heading text-sm sm:text-base truncate">
                  News Feed
                </h2>

                {isAdmin && (
                  <button
                    type="button"
                    data-testid="admin-new-announcement-btn"
                    onClick={() => (editorOpen ? setEditorOpen(false) : openCreateEditor())}
                    className="pixel-btn pixel-btn-gold !px-3 !py-1.5 !text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Sparkles size={13} className="shrink-0" />
                    <span>Announcement Studio</span>
                  </button>
                )}
              </div>

              <div
                ref={listRef}
                data-testid="hub-announcements-list"
                onPointerDown={handleListPointerDown}
                onPointerMove={handleListPointerMove}
                onPointerUp={handleListPointerUpOrCancel}
                onPointerCancel={handleListPointerUpOrCancel}
                onPointerLeave={handleListPointerUpOrCancel}
                className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3 select-none cursor-grab active:cursor-grabbing"
              >
                {announcements.length === 0 ? (
                  <div className="text-center py-8 text-xs text-[#96b7d8] font-pixel">
                    No server announcements posted yet.
                  </div>
                ) : (
                  announcements.map((ann) => {
                    const style = ACCENT_STYLES[ann.accent] ?? ACCENT_STYLES.cyan;
                    return (
                      <button
                        key={ann.id}
                        type="button"
                        data-testid={`hub-announcement-banner-${ann.id}`}
                        onClick={() => {
                          if (dragStateRef.current.moved) {
                            dragStateRef.current.moved = false;
                            return;
                          }
                          setSelectedAnnouncementId(ann.id);
                        }}
                        className={`shrink-0 w-full text-left rounded-[10px] border-2 bg-[#07102a]/92 p-2.5 sm:p-3.5 flex flex-col gap-2 transition-all hover:brightness-110 cursor-pointer ${style.border}`}
                      >
                        <PromoBannerArtwork
                          preset={ann.bannerPreset === 'none' ? 'cosmic_update' : ann.bannerPreset}
                          bannerImageUrl={ann.bannerImageUrl}
                          caption={ann.bannerCaption}
                          title={ann.title || 'Announcement'}
                        />
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <span className="alteria-font-art text-xs sm:text-base text-[#ecf6ff] leading-snug truncate">
                            {ann.title || 'Untitled Server Announcement'}
                          </span>
                          <span className="font-pixel text-[9px] sm:text-[10px] text-[#7dd3fc] shrink-0">
                            OPEN →
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {hubCategory === 'account' && (
            <section
              key="account"
              data-testid="hub-panel-account"
              aria-label="My Profile"
              className="hud-subview-enter flex-1 min-h-0 alteria-window flex flex-col overflow-hidden"
            >
              <div className="alteria-window-header px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h2 className="ui-pixel-heading text-sm sm:text-base">My Profile</h2>
                  <p className="text-[11px] text-[#96b7d8]">
                    Explorer identity, server uplink, and session controls
                  </p>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-3.5">
                <div className="alteria-well p-3.5 sm:p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="text-[11px] text-[#96b7d8]">Explorer</div>
                    <div className="font-pixel text-sm text-[#ecf6ff] mt-0.5 truncate">
                      {playerName}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#96b7d8]">Role</div>
                    <div
                      className={`font-pixel text-sm mt-0.5 capitalize ${
                        isAdmin ? 'text-[#f5b942]' : 'text-[#7dd3fc]'
                      }`}
                    >
                      {role}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#96b7d8]">Level</div>
                    <div className="font-mono-num text-sm font-bold text-[#ecf6ff] mt-0.5">
                      Lv.{formatHudNumber(level)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#96b7d8]">Gem Balance</div>
                    <div className="inline-flex items-center gap-1 font-mono-num text-sm font-bold text-[#ecf6ff] mt-0.5">
                      <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
                      <AnimatedCurrencyValue value={gems} testId="hub-account-gem-ticker" />
                    </div>
                  </div>
                </div>

                <div className="alteria-well p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#ecf6ff]">Server Connection</div>
                    <div className="text-[11px] text-[#96b7d8] mt-0.5">
                      {connected
                        ? 'Live WebSocket uplink active and synchronized.'
                        : 'Disconnected from game servers. Retry to restore uplink.'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-pixel ${
                        connected ? 'text-[#34d399]' : 'text-[#f87171]'
                      }`}
                    >
                      {connected ? 'Connected' : 'Reconnecting'}
                    </span>
                    <button
                      type="button"
                      onClick={onReconnectNow}
                      className="alteria-utility-btn !px-3 !py-1.5 !text-xs flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh Link</span>
                    </button>
                  </div>
                </div>

                {isAdmin && (
                  <div className="alteria-well p-3.5 sm:p-4 border-[#f5b942]/45 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Shield className="w-5 h-5 text-[#f5b942] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-[#fef3c7]">
                          Administrator Broadcast Studio
                        </div>
                        <div className="text-[11px] text-[#96b7d8]">
                          Publish, pin, edit, or clone Main Hub server announcements.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateEditor}
                      className="pixel-btn pixel-btn-gold !px-3 !py-2 !text-xs flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Open Studio</span>
                    </button>
                  </div>
                )}

                <div className="mt-auto pt-2 border-t border-[#36628f]/40 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHubCategory('play')}
                    className="alteria-utility-btn min-h-[42px] px-4 text-xs"
                  >
                    Back to Play &amp; Explore
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="pixel-btn pixel-btn-danger min-h-[42px] px-4 text-xs flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* 2. BOTTOM NAVIGATION DOCK: Play & Explore | News Feed | My Profile */}
        <nav
          data-testid="hub-category-dock"
          aria-label="Main Hub Categories"
          className="shrink-0 alteria-window p-1.5 grid grid-cols-3 gap-1.5"
        >
          <button
            type="button"
            data-testid="hub-tab-play"
            onClick={() => setHubCategory('play')}
            className={`min-h-[46px] px-2.5 sm:px-3 py-2 rounded-[8px] border text-xs sm:text-sm font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              hubCategory === 'play'
                ? 'bg-[#0ea5e9]/25 border-[#38bdf8] text-[#ecf6ff] shadow-[inset_0_1px_0_rgba(186,230,253,0.35),0_0_14px_rgba(56,189,248,0.22)]'
                : 'bg-[#060c1a]/60 border-[#36628f]/45 text-[#96b7d8] hover:text-[#ecf6ff] hover:border-[#5aa3dc]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>Play &amp; Explore</span>
          </button>

          <button
            type="button"
            data-testid="hub-tab-news"
            onClick={() => setHubCategory('news')}
            className={`min-h-[46px] px-2.5 sm:px-3 py-2 rounded-[8px] border text-xs sm:text-sm font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              hubCategory === 'news'
                ? 'bg-[#0ea5e9]/25 border-[#38bdf8] text-[#ecf6ff] shadow-[inset_0_1px_0_rgba(186,230,253,0.35),0_0_14px_rgba(56,189,248,0.22)]'
                : 'bg-[#060c1a]/60 border-[#36628f]/45 text-[#96b7d8] hover:text-[#ecf6ff] hover:border-[#5aa3dc]'
            }`}
          >
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>News Feed</span>
          </button>

          <button
            type="button"
            data-testid="hub-tab-account"
            onClick={() => setHubCategory('account')}
            className={`min-h-[46px] px-2.5 sm:px-3 py-2 rounded-[8px] border text-xs sm:text-sm font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              hubCategory === 'account'
                ? 'bg-[#0ea5e9]/25 border-[#38bdf8] text-[#ecf6ff] shadow-[inset_0_1px_0_rgba(186,230,253,0.35),0_0_14px_rgba(56,189,248,0.22)]'
                : 'bg-[#060c1a]/60 border-[#36628f]/45 text-[#96b7d8] hover:text-[#ecf6ff] hover:border-[#5aa3dc]'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>My Profile</span>
          </button>
        </nav>
      </div>

      {/* Full-Scale Announcement Overlay Modal when an Announcement Banner is pressed */}
      {selectedAnnouncement && (
        <div
          data-testid="hub-announcement-fullscreen-modal"
          className="fixed inset-3 sm:inset-6 z-40 pointer-events-auto alteria-window flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(2,6,23,0.92)]"
        >
          <div className="alteria-window-header px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
            <span className="ui-pixel-heading text-xs sm:text-sm truncate">
              {selectedAnnouncement.title || 'Announcement Details'}
            </span>
            <button
              type="button"
              data-testid="hub-announcement-fullscreen-close"
              onClick={() => setSelectedAnnouncementId(null)}
              className="pixel-btn pixel-btn-danger !px-3 !py-1 !text-xs font-bold shrink-0"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 flex flex-col">
            <AnnouncementCardView
              ann={selectedAnnouncement}
              isAdmin={isAdmin}
              showAdminActions={isAdmin}
              onPin={() =>
                onManageAnnouncement({ action: 'toggle_pin', id: selectedAnnouncement.id })
              }
              onEdit={() => {
                setSelectedAnnouncementId(null);
                openEditEditor(selectedAnnouncement);
              }}
              onDelete={() => {
                onManageAnnouncement({ action: 'delete', id: selectedAnnouncement.id });
                setSelectedAnnouncementId(null);
              }}
              onEnterWorld={(w) => {
                setSelectedAnnouncementId(null);
                onEnterWorld(w);
              }}
            />
          </div>
        </div>
      )}

      {/* Lazy-Loaded Admin Announcement Studio Modal */}
      {isAdmin && editorOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-40 bg-[#04091a]/80 backdrop-blur-xs flex items-center justify-center">
              <div className="alteria-window alteria-trim-admin px-5 py-3 text-xs font-pixel text-[#fef3c7]">
                Loading Announcement Studio...
              </div>
            </div>
          }
        >
          <AnnouncementStudioModal
            key={editingAnnouncement?.id ?? 'new'}
            orientation={orientation}
            playerName={playerName || 'Admin'}
            announcements={announcements}
            initialEditAnnouncement={editingAnnouncement}
            onManageAnnouncement={onManageAnnouncement}
            onEnterWorld={onEnterWorld}
            onClose={() => {
              setEditorOpen(false);
              setEditingAnnouncement(null);
            }}
            renderPreviewCard={(draft, testId) => (
              <AnnouncementCardView
                ann={draft}
                onEnterWorld={onEnterWorld}
                testId={testId}
              />
            )}
          />
        </Suspense>
      )}
    </div>
  );
};
