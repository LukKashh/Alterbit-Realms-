import React, { useRef, useState } from 'react';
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
import type { UserRole } from '../game/network.ts';
import { RedGemIcon } from './RedGemIcon.tsx';

interface ModeSelectionProps {
  playerName: string;
  role: UserRole;
  level: number;
  gems: number;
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

      {/* Dedicated Left Cosmic Hex Crest (never clipped on narrow mobile portrait) */}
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
            <span key={idx} className="font-bold text-[#fde047] drop-shadow-[0_1px_4px_rgba(250,204,21,0.35)]">
              {span.text}
            </span>
          );
        case 'cyan':
          return (
            <span key={idx} className="font-bold text-[#67e8f9] drop-shadow-[0_1px_4px_rgba(56,189,248,0.35)]">
              {span.text}
            </span>
          );
        case 'emerald':
          return (
            <span key={idx} className="font-bold text-[#6ee7b7] drop-shadow-[0_1px_4px_rgba(52,211,153,0.35)]">
              {span.text}
            </span>
          );
        case 'ruby':
          return (
            <span key={idx} className="font-bold text-[#fca5a5] drop-shadow-[0_1px_4px_rgba(248,113,113,0.35)]">
              {span.text}
            </span>
          );
        default:
          return <React.Fragment key={idx}>{span.text}</React.Fragment>;
      }
    })}
  </>
);

const ModeArtwork: React.FC<{ modeId: (typeof MODES)[number]['id'] }> = () => {
  return (
    <div
      className="relative w-full h-12 sm:h-18 rounded-[8px] border-2 border-[#38bdf8]/55 bg-[#060c22] overflow-hidden mb-1 sm:mb-2 shadow-[inset_0_1px_0_rgba(165,243,252,0.22),0_4px_14px_rgba(2,6,23,0.65)] flex items-center gap-2.5 sm:gap-3.5 px-2.5 sm:px-4"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 600 96"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="hubSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#060c22" />
            <stop offset="55%" stopColor="#0d1b42" />
            <stop offset="100%" stopColor="#141e4e" />
          </linearGradient>
        </defs>

        <rect width="600" height="96" fill="url(#hubSkyGrad)" />

        <ellipse
          cx="310"
          cy="56"
          rx="268"
          ry="24"
          transform="rotate(-4 310 56)"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.75"
          strokeOpacity="0.35"
        />

        <rect x="24" y="10" width="4" height="4" fill="#a5f3fc" />
        <rect x="168" y="10" width="5" height="5" fill="#c084fc" />
        <rect x="536" y="14" width="4" height="4" fill="#fde047" />

        <rect y="80" width="600" height="3" fill="#38bdf8" opacity="0.85" />
        <rect y="83" width="600" height="13" fill="#09112b" />
      </svg>

      {/* Dedicated Left Cosmic Hex Crest */}
      <svg
        viewBox="0 0 68 64"
        className="relative z-10 w-9 h-9 sm:w-13 sm:h-13 shrink-0 pb-0.5"
      >
        <defs>
          <linearGradient id="hubBannerCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <ellipse
          cx="34"
          cy="32"
          rx="30"
          ry="11"
          transform="rotate(-20 34 32)"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeOpacity="0.72"
        />
        <polygon
          points="34,5 56,18 56,46 34,59 12,46 12,18"
          fill="#0b1330"
          stroke="#7dd3fc"
          strokeWidth="3"
        />
        <polygon
          points="34,14 46,43 39,43 34,31 29,43 22,43"
          fill="url(#hubBannerCoreGrad)"
        />
        <rect x="28" y="36" width="12" height="4" fill="#e0f2fe" />
      </svg>

      <div className="relative z-10 pb-0.5 flex flex-col justify-center min-w-0 flex-1">
        <span className="alteria-font-art text-xs sm:text-lg leading-tight truncate block">
          NEXUS REALMS
        </span>
        <span className="alteria-subtitle-art text-[8px] sm:text-[10px] mt-0.5 truncate block">
          WORLDCORE SANCTUARY &amp; MULTIPLAYER HUB
        </span>
      </div>
    </div>
  );
};

export const ModeSelection: React.FC<ModeSelectionProps> = ({
  playerName,
  role,
  level,
  gems,
  connected,
  announcements,
  toastMessage,
  onManageAnnouncement,
  onReconnectNow,
  onEnterWorld,
  onSignOut,
}) => {
  const isAdmin = canManageAnnouncements(role);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('promo');
  const [accent, setAccent] = useState<AnnouncementThemeAccent>('gold');
  const [pinned, setPinned] = useState(true);
  const [bannerPreset, setBannerPreset] = useState<AnnouncementBannerPreset>('gem_promo');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerCaption, setBannerCaption] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaWorldName, setCtaWorldName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreateEditor = () => {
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
    setEditorOpen(true);
  };

  const openEditEditor = (ann: GameAnnouncement) => {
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
    setEditorOpen(true);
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
    setEditorOpen(false);
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-20 h-dvh max-h-dvh overflow-hidden flex flex-col items-center justify-center px-2.5 sm:px-6 py-2 sm:py-3">
      <div className="flex flex-col items-center justify-between sm:justify-center gap-1.5 sm:gap-2.5 w-full max-w-[660px] h-full max-h-[840px] min-h-0 mx-auto">
        {/* Futuristic Sci-Fi Alteria Header & Pixel Cosmic Crest (Matches 1st Login Screen) */}
        <svg
          viewBox="0 0 560 112"
          className="shrink-0 w-full max-w-[235px] sm:max-w-[390px] h-auto drop-shadow-[0_4px_14px_rgba(56,189,248,0.32)]"
          role="img"
          aria-label="Alteria Realms Hub"
        >
          <defs>
            <linearGradient id="hubCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
            <linearGradient id="hubTextGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="55%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>

          <g transform="translate(16, 14)">
            <ellipse
              cx="40"
              cy="40"
              rx="35"
              ry="13"
              transform="rotate(-22 40 40)"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              strokeOpacity="0.72"
            />
            <polygon
              points="40,8 66,23 66,57 40,72 14,57 14,23"
              fill="#0b1330"
              stroke="#7dd3fc"
              strokeWidth="3.5"
            />
            <polygon
              points="40,18 55,54 46,54 40,39 34,54 25,54"
              fill="url(#hubCoreGrad)"
            />
            <rect x="33" y="45" width="14" height="5" fill="#e0f2fe" />
            <rect x="6" y="16" width="4" height="4" fill="#a5f3fc" />
            <rect x="70" y="18" width="5" height="5" fill="#c084fc" />
            <rect x="64" y="64" width="4" height="4" fill="#fde047" />
          </g>

          <text
            x="108"
            y="61"
            fill="url(#hubTextGrad)"
            stroke="#060c22"
            strokeWidth="9"
            paintOrder="stroke fill"
            fontFamily="'Silkscreen', 'Pixelify Sans', monospace"
            fontWeight="700"
            fontSize="50"
            letterSpacing="4"
          >
            ALTERIA
          </text>
          <text
            x="110"
            y="88"
            fill="#a5f3fc"
            stroke="#060c22"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="800"
            fontSize="12.5"
            letterSpacing="2.4"
          >
            ALTERIA REALMS · MAIN GAME HUB
          </text>
        </svg>

        <main className="pointer-events-auto mx-auto w-full flex-1 min-h-0 alteria-login-box p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3 overflow-hidden">
          {/* 1. Top Header Strip + Explorer Status */}
          <header className="shrink-0 flex flex-col gap-1 sm:gap-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-pixel uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#7dd3fc] truncate">
                ALTERIA REALMS · UPLINK READY
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] sm:text-[11px] font-pixel tracking-wide ${
                    connected ? 'text-[#67e8f9]' : 'text-[#fca5a5]'
                  }`}
                >
                  {connected ? 'Connected' : 'Reconnecting'}
                </span>
                {!connected && (
                  <button
                    type="button"
                    onClick={onReconnectNow}
                    className="alteria-utility-btn px-2 py-0.5 text-[10px] whitespace-nowrap"
                  >
                    Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="alteria-utility-btn px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] !border-[#f87171]/60 !text-[#fecaca] hover:!border-[#fda4af] hover:!text-white whitespace-nowrap"
                >
                  Sign Out
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <h1 className="alteria-font-art text-sm sm:text-xl leading-tight truncate">
                Choose Your Realm
              </h1>
              <div className="alteria-subpanel px-2 py-1 sm:px-3 sm:py-1.5 flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs shrink-0">
                <div className="flex items-center gap-1">
                  <span className="font-pixel text-[#f0f9ff] tracking-wide truncate max-w-[92px] sm:max-w-none">
                    {playerName}
                  </span>
                  {isAdmin && (
                    <span className="font-pixel text-[9px] sm:text-[10px] text-[#fde047] uppercase tracking-wider">
                      · Admin
                    </span>
                  )}
                  <span aria-hidden="true" className="text-[#38bdf8]">·</span>
                  <span className="font-pixel text-[#a5f3fc]">Lv.{formatHudNumber(level)}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#e0f2fe]">
                  <RedGemIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>{formatHudNumber(gems)}</span>
                </span>
              </div>
            </div>
            {toastMessage && (
              <div
                role="status"
                className="rounded-[7px] border border-[#38bdf8]/75 bg-[#082046]/90 px-2.5 py-1 text-[11px] font-pixel text-[#67e8f9] shadow-[0_0_12px_rgba(56,189,248,0.28)] truncate"
              >
                {toastMessage}
              </div>
            )}
          </header>

          {/* 2. Middle Section: Live Server Main Game Announcements & Promotional Feed */}
          <section
            data-testid="hub-news-feed"
            aria-label="Main Game Announcements"
            className="flex-1 min-h-0 alteria-subpanel p-2 sm:p-3.5 flex flex-col gap-1.5 sm:gap-2.5 border-[#38bdf8]/50 overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between gap-1.5 border-b border-[#38bdf8]/25 pb-1.5 sm:pb-2">
              <div className="min-w-0">
                <span className="text-[9px] sm:text-[10px] font-pixel uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#7dd3fc] block truncate">
                  LIVE SERVER BROADCAST · {announcements.length}{' '}
                  {announcements.length === 1 ? 'POST' : 'POSTS'}
                </span>
                <h2 className="alteria-font-art text-xs sm:text-base mt-0.5 truncate">
                  <span className="sm:hidden">Announcements &amp; Promos</span>
                  <span className="hidden sm:inline">Main Game Announcements &amp; Promotions</span>
                </h2>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  data-testid="admin-new-announcement-btn"
                  onClick={() => (editorOpen ? setEditorOpen(false) : openCreateEditor())}
                  className="alteria-utility-btn px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs !border-[#facc15]/70 !text-[#fde047] hover:!border-[#fef08a] whitespace-nowrap shrink-0"
                >
                  {editorOpen ? (
                    'Close Studio'
                  ) : (
                    <>
                      <span className="sm:hidden">+ New Promo</span>
                      <span className="hidden sm:inline">+ New Promo / Announcement</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Scrollable Middle Feed & Admin Promotional Studio Container */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-2 sm:gap-2.5">
              {/* Admin-Only Promotional & Announcement Editor Studio */}
              {isAdmin && editorOpen && (
                <form
                  data-testid="admin-announcement-editor"
                  onSubmit={handleSaveAnnouncement}
                  className="shrink-0 rounded-[9px] border-2 border-[#facc15]/60 bg-[#08112c]/95 p-2.5 sm:p-3.5 flex flex-col gap-2 sm:gap-2.5 shadow-[0_0_24px_rgba(250,204,21,0.16)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[11px] sm:text-xs text-[#fde047] uppercase tracking-wider truncate">
                      {editingId ? 'Edit Server Announcement / Promo' : 'Create Server Announcement / Promo'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-pixel text-[#bae6fd] cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        data-testid="announcement-pin-checkbox"
                        checked={pinned}
                        onChange={(e) => setPinned(e.target.checked)}
                        className="accent-[#38bdf8]"
                      />
                      <span>Pin to Top</span>
                    </label>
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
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
                        className="alteria-input px-2 py-1 text-xs font-semibold"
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
                        className="alteria-input px-2 py-1 text-xs font-semibold"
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
                        onChange={(e) => setBannerPreset(e.target.value as AnnouncementBannerPreset)}
                        className="alteria-input px-2 py-1 text-xs font-semibold"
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

                  {/* Image Banner URL / Upload + Banner Caption */}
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
                      />
                    </label>
                  </div>

                  {/* Rich Text Formatting Toolbar */}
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
                          onClick={() => insertFormatSnippet('[cyan]', '[/cyan]', 'Cyan Highlight')}
                          className="alteria-utility-btn px-1.5 py-0.5 text-[10px] !text-[#67e8f9]"
                        >
                          Cyan
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatSnippet('[emerald]', '[/emerald]', 'Emerald Perk')}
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
                          onClick={() => insertFormatSnippet('\n> ', '', 'Promotional callout banner')}
                          className="alteria-utility-btn px-1.5 py-0.5 text-[10px]"
                        >
                          ❝ Callout
                        </button>
                      </div>
                    </div>
                    <textarea
                      ref={bodyRef}
                      data-testid="announcement-body-input"
                      rows={3}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Use ## Headings, **Bold**, [gold]Gold Promo[/gold], [cyan]Cyan[/cyan], - Bullet points, and > Callouts..."
                      className="alteria-input px-2.5 py-1.5 text-xs font-medium leading-relaxed resize-y"
                    />
                  </div>

                  {/* Optional Promotional CTA World Jump */}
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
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
                        className="alteria-input px-2.5 py-1 text-xs font-semibold"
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

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditorOpen(false);
                        setEditingId(null);
                      }}
                      className="alteria-utility-btn px-2.5 py-1 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-testid="admin-save-announcement-btn"
                      className="alteria-cta-btn px-3.5 py-1 text-xs whitespace-nowrap"
                    >
                      {editingId ? 'Save Changes Live' : 'Publish Announcement Live'}
                    </button>
                  </div>
                </form>
              )}

              {announcements.length === 0 ? (
                <div className="text-center py-4 text-xs text-[#94a3b8] font-pixel">
                  No server announcements posted yet.
                </div>
              ) : (
                announcements.map((ann) => {
                  const style = ACCENT_STYLES[ann.accent] ?? ACCENT_STYLES.cyan;
                  const blocks = parseAnnouncementRichBlocks(ann.body);
                  const dateLabel = new Date(ann.updatedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <article
                      key={ann.id}
                      data-testid={`announcement-card-${ann.id}`}
                      className={`shrink-0 rounded-[10px] border-2 bg-[#07102a]/90 p-2.5 sm:p-3 flex flex-col gap-1.5 transition-all ${style.border}`}
                    >
                      {/* Top Meta & Admin Edit/Pin/Delete Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] sm:text-[10px] font-pixel tracking-[0.12em]">
                        <div className="flex flex-wrap items-center gap-1 min-w-0">
                          <span className={style.kicker}>{CATEGORY_LABELS[ann.category]}</span>
                          {ann.pinned && (
                            <>
                              <span aria-hidden="true" className="text-[#64748b]">·</span>
                              <span className="text-[#fde047]">PINNED</span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[#64748b]">·</span>
                          <span className="text-[#94a3b8]">
                            BY {ann.authorName.toUpperCase()} · {dateLabel.toUpperCase()}
                          </span>
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              data-testid={`admin-pin-announcement-${ann.id}`}
                              onClick={() =>
                                onManageAnnouncement({ action: 'toggle_pin', id: ann.id })
                              }
                              className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px]"
                            >
                              {ann.pinned ? 'Unpin' : 'Pin'}
                            </button>
                            <button
                              type="button"
                              data-testid={`admin-edit-announcement-${ann.id}`}
                              onClick={() => openEditEditor(ann)}
                              className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              data-testid={`admin-delete-announcement-${ann.id}`}
                              onClick={() =>
                                onManageAnnouncement({ action: 'delete', id: ann.id })
                              }
                              className="alteria-utility-btn px-1.5 py-0.5 text-[9px] sm:text-[10px] !border-[#f87171]/60 !text-[#fecaca]"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Promotional Image or Cosmic SVG Banner */}
                      <PromoBannerArtwork
                        preset={ann.bannerPreset}
                        bannerImageUrl={ann.bannerImageUrl}
                        caption={ann.bannerCaption}
                        title={ann.title}
                      />

                      {/* Outlined Display Font Headline & Subtitle */}
                      <div>
                        <h3 className="alteria-font-art text-xs sm:text-base leading-snug">
                          {ann.title}
                        </h3>
                        {ann.subtitle && (
                          <p className="alteria-subtitle-art text-[9px] sm:text-[11px] mt-0.5">
                            {ann.subtitle}
                          </p>
                        )}
                      </div>

                      {/* Formatted Promotional Body */}
                      <div className="flex flex-col gap-1 text-[11px] sm:text-xs text-[#e0f2fe] leading-snug sm:leading-relaxed">
                        {blocks.map((block, bIdx) => {
                          if (block.type === 'divider') {
                            return (
                              <hr
                                key={bIdx}
                                className="border-0 border-t border-[#38bdf8]/25 my-0.5"
                              />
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
                              <h5
                                key={bIdx}
                                className="font-pixel text-[11px] text-[#a5f3fc] tracking-wide"
                              >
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
                })
              )}
            </div>
          </section>

          {/* 3. Bottom Section: Mode Launch Card */}
          <section className="shrink-0 flex flex-col gap-1 sm:gap-1.5">
            {MODES.map((mode) => (
              <div
                key={mode.id}
                data-testid={`mode-${mode.id}`}
                onClick={() => onEnterWorld(mode.worldName)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEnterWorld(mode.worldName);
                  }
                }}
                className="alteria-subpanel p-2 sm:p-3 text-left transition-all duration-150 hover:border-[#7dd3fc] hover:shadow-[0_0_20px_rgba(56,189,248,0.25)] cursor-pointer flex flex-col justify-between gap-1.5 sm:gap-2"
              >
                <div>
                  <ModeArtwork modeId={mode.id} />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="alteria-font-art text-xs sm:text-base block">
                      {mode.title}
                    </span>
                    <span className="text-[10px] sm:text-xs font-semibold text-[#bae6fd] truncate">
                      {mode.detail}
                    </span>
                  </div>
                  <span className="mt-0.5 block text-[11px] sm:text-sm font-semibold text-[#e0f2fe] truncate">
                    {mode.subtitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEnterWorld(mode.worldName);
                  }}
                  className="alteria-cta-btn w-full py-1.5 sm:py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  Enter Mode →
                </button>
              </div>
            ))}

            <p className="text-center text-[9px] sm:text-[11px] text-[#94a3b8] truncate">
              <span className="sm:hidden">
                Shared account across all modes · 50×40 WorldCore sanctuaries.
              </span>
              <span className="hidden sm:inline">
                Your account is shared across all modes · Personal realms are 50×40 WorldCore-locked sanctuaries.
              </span>
            </p>
          </section>
        </main>
      </div>
    </div>
  );
};
