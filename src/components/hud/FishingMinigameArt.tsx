import React from 'react';

export const ConsoleCornerPlate: React.FC<{
  corner: 'tl' | 'tr' | 'bl' | 'br';
  tone?: 'slate' | 'cyan' | 'gold' | 'emerald' | 'amber' | 'purple';
  className?: string;
}> = ({ corner, tone = 'gold', className = '' }) => {
  const rotate =
    corner === 'tl' ? 0 : corner === 'tr' ? 90 : corner === 'br' ? 180 : 270;
  const stroke =
    tone === 'slate'
      ? '#94a3b8'
      : tone === 'emerald'
        ? '#34d399'
        : tone === 'purple'
          ? '#c084fc'
          : tone === 'amber'
            ? '#fbbf24'
            : tone === 'cyan'
              ? '#38bdf8'
              : '#f5b942';
  const rivet =
    tone === 'slate'
      ? '#e2e8f0'
      : tone === 'emerald'
        ? '#d1fae5'
        : tone === 'purple'
          ? '#f3e8ff'
          : tone === 'amber'
            ? '#fef08a'
            : tone === 'cyan'
              ? '#e0f2fe'
              : '#fde68a';

  return (
    <svg
      viewBox="0 0 14 14"
      width={14}
      height={14}
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <path d="M1 12V3L3 1H12" fill="none" stroke={stroke} strokeWidth={2} />
      <rect x="2" y="2" width="3" height="3" fill={rivet} />
    </svg>
  );
};

export const FishRarityCrestSvg: React.FC<{
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
}> = ({ rarity }) => {
  const colors: Record<
    'common' | 'uncommon' | 'rare' | 'epic' | 'legendary',
    { outer: string; fill: string; core: string }
  > = {
    common: { outer: '#e2e8f0', fill: '#94a3b8', core: '#f8fafc' },
    uncommon: { outer: '#a7f3d0', fill: '#10b981', core: '#ecfdf5' },
    rare: { outer: '#bae6fd', fill: '#38bdf8', core: '#f0f9ff' },
    epic: { outer: '#e9d5ff', fill: '#a855f7', core: '#faf5ff' },
    legendary: { outer: '#fef08a', fill: '#f59e0b', core: '#fffbeb' },
  };
  const c = colors[rarity] ?? colors.common;

  if (rarity === 'legendary') {
    return (
      <svg viewBox="0 0 14 14" width={12} height={12} aria-hidden="true" className="shrink-0">
        <path
          d="M7 1L8.9 4.8L13 5.4L10 8.3L10.7 12.5L7 10.5L3.3 12.5L4 8.3L1 5.4L5.1 4.8Z"
          fill={c.fill}
          stroke={c.outer}
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
        <circle cx="7" cy="7" r="1.6" fill={c.core} />
      </svg>
    );
  }
  if (rarity === 'epic') {
    return (
      <svg viewBox="0 0 14 14" width={12} height={12} aria-hidden="true" className="shrink-0">
        <polygon
          points="7,1 12.5,5.5 10.5,12.5 3.5,12.5 1.5,5.5"
          fill={c.fill}
          stroke={c.outer}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <polygon points="7,3.5 9.5,6.8 7,10.2 4.5,6.8" fill={c.core} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 14 14" width={12} height={12} aria-hidden="true" className="shrink-0">
      <polygon
        points="7,1.2 12.5,7 7,12.8 1.5,7"
        fill={c.fill}
        stroke={c.outer}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <rect x="5.8" y="5.8" width="2.4" height="2.4" fill={c.core} />
    </svg>
  );
};

export const StatusTelemetryEmblem: React.FC<{
  mode: 'land' | 'surge' | 'locked' | 'drifting';
}> = ({ mode }) => {
  if (mode === 'land') {
    return (
      <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" className="shrink-0">
        <path
          d="M8 1.5L10.1 5.6L14.5 6.3L11.2 9.4L12 14L8 11.8L4 14L4.8 9.4L1.5 6.3L5.9 5.6Z"
          fill="#4ade80"
          stroke="#dcfce7"
          strokeWidth={1.2}
        />
      </svg>
    );
  }
  if (mode === 'surge') {
    return (
      <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" className="shrink-0">
        <path
          d="M9.5 1.5L3.5 9H8L6.5 14.5L12.5 7H8L9.5 1.5Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth={1}
        />
      </svg>
    );
  }
  if (mode === 'locked') {
    return (
      <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" className="shrink-0">
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="#34d399" strokeWidth={1.5} />
        <path d="M8 1.5V4.5M8 11.5V14.5M1.5 8H4.5M11.5 8H14.5" stroke="#a7f3d0" strokeWidth={1.5} />
        <circle cx="8" cy="8" r="2" fill="#6ee7b7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" className="shrink-0">
      <path d="M2 8H14" stroke="#f87171" strokeWidth={1.5} strokeDasharray="2 2" />
      <path d="M5 5L2 8L5 11M11 5L14 8L11 11" fill="none" stroke="#fca5a5" strokeWidth={1.5} />
    </svg>
  );
};

/**
 * Custom Optical Sonar Capture Bracket artwork rendered inside the 60fps-driven targetZoneRef.
 * Features left & right caliper jaws, top/bottom alignment teeth, and center laser crosshair.
 */
export const SonarCaptureBracketArt: React.FC<{
  overlapping: boolean;
  surgeActive: boolean;
}> = ({ overlapping, surgeActive }) => {
  const jawColor = overlapping ? '#bbf7d0' : surgeActive ? '#fde047' : '#7dd3fc';
  const beamColor = overlapping ? '#4ade80' : '#38bdf8';

  return (
    <div className="relative w-full h-full pointer-events-none">
      {/* Left Caliper Jaw */}
      <svg
        viewBox="0 0 10 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        shapeRendering="crispEdges"
        className="absolute inset-y-0 left-0 w-2.5 h-full"
      >
        <path d="M9 2H2V38H9" fill="none" stroke={jawColor} strokeWidth={2.4} />
        <rect x="0" y="16" width="3" height="8" fill="#fef08a" />
      </svg>

      {/* Right Caliper Jaw */}
      <svg
        viewBox="0 0 10 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        shapeRendering="crispEdges"
        className="absolute inset-y-0 right-0 w-2.5 h-full"
      >
        <path d="M1 2H8V38H1" fill="none" stroke={jawColor} strokeWidth={2.4} />
        <rect x="7" y="16" width="3" height="8" fill="#fef08a" />
      </svg>

      {/* Top & Bottom Center Alignment Triangles */}
      <svg
        viewBox="0 0 12 8"
        width={12}
        height={8}
        aria-hidden="true"
        className="absolute -top-0.5 left-1/2 -translate-x-1/2"
      >
        <polygon points="1,1 11,1 6,7" fill={jawColor} />
      </svg>
      <svg
        viewBox="0 0 12 8"
        width={12}
        height={8}
        aria-hidden="true"
        className="absolute -bottom-0.5 left-1/2 -translate-x-1/2"
      >
        <polygon points="1,7 11,7 6,1" fill={jawColor} />
      </svg>

      {/* Center Vertical Optical Lock Hairline */}
      <span
        className="absolute inset-y-2 left-1/2 -translate-x-1/2 w-[2px] rounded-full opacity-75"
        style={{ backgroundColor: beamColor }}
      />
    </div>
  );
};

export const SteeringPaddleSvg: React.FC<{
  direction: 'left' | 'right';
}> = ({ direction }) => (
  <svg
    viewBox="0 0 36 36"
    width={34}
    height={34}
    aria-hidden="true"
    className="shrink-0 drop-shadow-[0_2px_3px_rgba(2,8,20,0.85)]"
    style={direction === 'right' ? { transform: 'scaleX(-1)' } : undefined}
  >
    {/* Subtle secondary guide chevron */}
    <path
      d="M27 8L19 18L27 28"
      fill="none"
      stroke="#38bdf8"
      strokeOpacity={0.55}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Primary beveled nautical paddle arrow */}
    <path
      d="M21 6L8 18L21 30L23.5 27.2L14 18L23.5 8.8Z"
      fill="#ecf6ff"
      stroke="#082f49"
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
    {/* Golden inner directional highlight */}
    <path d="M18.5 11.5L11.8 18L18.5 24.5" fill="none" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export const PhaseBobberCancelSvg: React.FC = () => (
  <svg viewBox="0 0 28 28" width={26} height={26} aria-hidden="true" className="shrink-0">
    {/* Ripples */}
    <path d="M4 21C8 23.5 20 23.5 24 21" fill="none" stroke="#38bdf8" strokeWidth={2} strokeLinecap="round" />
    {/* Line */}
    <path d="M14 2V7" stroke="#bae6fd" strokeWidth={1.5} strokeLinecap="round" />
    {/* Bobber top red dome */}
    <path d="M8 14C8 9.8 10.7 7 14 7C17.3 7 20 9.8 20 14H8Z" fill="#ef4444" stroke="#091529" strokeWidth={1.5} />
    {/* Bobber bottom ivory */}
    <path d="M8 14H20C20 17.8 17.3 20.5 14 20.5C10.7 20.5 8 17.8 8 14Z" fill="#f8fafc" stroke="#091529" strokeWidth={1.5} />
    {/* Specular dot */}
    <circle cx="11.5" cy="10.8" r="1.4" fill="#fecaca" />
  </svg>
);

export const PhaseHookStrikeSvg: React.FC = () => (
  <svg viewBox="0 0 32 32" width={30} height={30} aria-hidden="true" className="shrink-0">
    {/* Bite strike shockwaves */}
    <path d="M4 10L8 12M4 18L8 17M28 10L24 12M28 18L24 17" stroke="#fef08a" strokeWidth={2} strokeLinecap="round" />
    {/* Line eye & shank */}
    <circle cx="17" cy="6" r="2.5" fill="none" stroke="#fef08a" strokeWidth={2.2} />
    <path
      d="M17 8.5V20.5C17 24.5 13.5 26.5 10.5 25.5C7.8 24.6 7.5 21 9.5 18.5L12.5 20"
      fill="none"
      stroke="#ffffff"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M9.5 18.5L13.5 19.5" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export const PhaseLandNetSvg: React.FC = () => (
  <svg viewBox="0 0 32 32" width={30} height={30} aria-hidden="true" className="shrink-0">
    {/* Glowing sparkle rays */}
    <path d="M16 2V5M26 6L24 8M6 6L8 8" stroke="#fef08a" strokeWidth={2} strokeLinecap="round" />
    {/* Net hoop & handle */}
    <ellipse cx="16" cy="12" rx="9" ry="4.5" fill="#064e3b" fillOpacity={0.55} stroke="#fde047" strokeWidth={2.2} />
    <path
      d="M7.5 13L11.5 25.5C12 26.8 20 26.8 20.5 25.5L24.5 13"
      fill="#10b981"
      fillOpacity={0.35}
      stroke="#d1fae5"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <path d="M11 16L21 21M21 16L11 21" stroke="#a7f3d0" strokeWidth={1.2} />
    {/* Handle */}
    <path d="M24.5 12L29 24" stroke="#f59e0b" strokeWidth={2.8} strokeLinecap="round" />
  </svg>
);

export const ModalCloseXSvg: React.FC = () => (
  <svg viewBox="0 0 14 14" width={13} height={13} aria-hidden="true" shapeRendering="crispEdges">
    <path d="M3 3L11 11M11 3L3 11" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="square" />
  </svg>
);

export const FishSizeEmblemSvg: React.FC<{
  sizeTier?: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | null;
}> = ({ sizeTier }) => {
  const tier =
    sizeTier === 'tiny' ||
    sizeTier === 'small' ||
    sizeTier === 'medium' ||
    sizeTier === 'large' ||
    sizeTier === 'huge'
      ? sizeTier
      : 'medium';

  const palette: Record<
    'tiny' | 'small' | 'medium' | 'large' | 'huge',
    {
      code: 'XS' | 'S' | 'M' | 'L' | 'XL';
      fill: string;
      stroke: string;
      accent: string;
      badgeBg: string;
      textColor: string;
      scale: number;
    }
  > = {
    tiny: {
      code: 'XS',
      fill: '#94a3b8',
      stroke: '#e2e8f0',
      accent: '#cbd5e1',
      badgeBg: '#0f172a',
      textColor: '#e2e8f0',
      scale: 0.56,
    },
    small: {
      code: 'S',
      fill: '#38bdf8',
      stroke: '#e0f2fe',
      accent: '#7dd3fc',
      badgeBg: '#082f49',
      textColor: '#bae6fd',
      scale: 0.68,
    },
    medium: {
      code: 'M',
      fill: '#34d399',
      stroke: '#d1fae5',
      accent: '#6ee7b7',
      badgeBg: '#064e3b',
      textColor: '#a7f3d0',
      scale: 0.78,
    },
    large: {
      code: 'L',
      fill: '#f5b942',
      stroke: '#fef08a',
      accent: '#fde047',
      badgeBg: '#451a03',
      textColor: '#fef08a',
      scale: 0.88,
    },
    huge: {
      code: 'XL',
      fill: '#f472b6',
      stroke: '#fce7f3',
      accent: '#fde047',
      badgeBg: '#500724',
      textColor: '#fde047',
      scale: 0.96,
    },
  };
  const cfg = palette[tier];

  return (
    <svg viewBox="0 0 28 28" width={28} height={28} aria-hidden="true" className="shrink-0">
      {/* Upper Zone: Scaled Fish Silhouette (XS -> XL) */}
      <g transform={`translate(14 8) scale(${cfg.scale}) translate(-14 -11)`}>
        {tier === 'huge' && (
          <path
            d="M10.5 5.5L12.5 2.6L14 4.8L15.5 2.6L17.5 5.5Z"
            fill="#fde047"
            stroke="#78350f"
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
        )}
        {(tier === 'large' || tier === 'huge') && (
          <path
            d="M11 6.8L14.5 4.2L17 7.2Z"
            fill={cfg.accent}
            stroke={cfg.stroke}
            strokeWidth={0.7}
            strokeLinejoin="round"
          />
        )}
        {/* Tail fin */}
        <path
          d="M7.5 11L3.5 7.4L4.7 11L3.5 14.6Z"
          fill={cfg.accent}
          stroke={cfg.stroke}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        {/* Main body */}
        <path
          d="M6.8 11C8.8 7.5 13 6.5 17.5 7.4C20.5 8 22.8 9.6 24 11C22.8 12.4 20.5 14 17.5 14.6C13 15.5 8.8 14.5 6.8 11Z"
          fill={cfg.fill}
          stroke={cfg.stroke}
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
        {/* Eye */}
        <circle cx="19.6" cy="10.4" r="1.05" fill="#04111f" />
        <circle cx="19.9" cy="10.1" r="0.35" fill="#ffffff" />
      </g>

      {/* Lower Zone: Integrated Framed Bold Pixel Size Code Badge (XS / S / M / L / XL) */}
      <rect
        x={2}
        y={15}
        width={24}
        height={11.5}
        rx={2.5}
        fill={cfg.badgeBg}
        stroke={cfg.accent}
        strokeWidth={1.1}
      />
      <rect
        x={3.2}
        y={16.1}
        width={21.6}
        height={1.4}
        rx={0.6}
        fill={cfg.stroke}
        fillOpacity={0.28}
      />
      <text
        x="14"
        y="23.5"
        textAnchor="middle"
        fill={cfg.textColor}
        fontSize="8.5"
        fontWeight="900"
        fontFamily="monospace"
        letterSpacing="0.4"
      >
        {cfg.code}
      </text>
    </svg>
  );
};
