import { JSX } from 'react';

/**
 * Decoration drawn in code (R26): a flat illustration per article topic, used on the Tips & How-To cards and the
 * article header. The live site's card photos are lazy-loaded and were not captured, so the demo draws these instead.
 */

type Art = { bg: string; draw: JSX.Element };

const NAVY = '#2a1768';
const RED = '#da291c';
const SKY = '#e8f1fb';
const WATER = '#4a90d9';

const ART: Record<string, Art> = {
  drains: {
    bg: SKY,
    draw: (
      <>
        <ellipse cx="100" cy="70" rx="46" ry="16" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <ellipse cx="100" cy="70" rx="18" ry="6" fill={NAVY} />
        <path d="M100 76 v34 q0 14 14 14 h30" fill="none" stroke={NAVY} strokeWidth="10" strokeLinecap="round" />
        <circle cx="72" cy="44" r="5" fill={WATER} />
        <circle cx="128" cy="38" r="4" fill={WATER} />
        <path d="M150 116 l14 8 -14 8" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  toilets: {
    bg: '#eef3f8',
    draw: (
      <>
        <rect x="70" y="26" width="60" height="34" rx="6" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <path d="M60 66 h80 q0 34 -30 42 v16 h-20 v-16 q-30 -8 -30 -42 z" fill="#fff" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="100" cy="72" rx="28" ry="7" fill={WATER} opacity="0.6" />
        <rect x="126" y="34" width="12" height="5" rx="2" fill={RED} />
      </>
    ),
  },
  showerheads: {
    bg: SKY,
    draw: (
      <>
        <path d="M40 30 h50 q14 0 14 14 v6" fill="none" stroke={NAVY} strokeWidth="8" strokeLinecap="round" />
        <path d="M84 50 h40 l-6 14 h-28 z" fill={NAVY} />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={92 + i * 6} y1="72" x2={86 + i * 8} y2="118" stroke={WATER} strokeWidth="3" strokeLinecap="round" strokeDasharray="6 7" />
        ))}
      </>
    ),
  },
  sinks: {
    bg: '#eef3f8',
    draw: (
      <>
        <path d="M44 70 h112 q-6 40 -56 40 q-50 0 -56 -40 z" fill="#fff" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
        <path d="M100 70 v-32 q0 -10 12 -10 h14" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
        <circle cx="100" cy="92" r="9" fill="none" stroke={RED} strokeWidth="4" />
        <circle cx="100" cy="92" r="3" fill={RED} />
      </>
    ),
  },
  pipes: {
    bg: SKY,
    draw: (
      <>
        <path d="M30 50 h70 q14 0 14 14 v30 q0 14 14 14 h42" fill="none" stroke={NAVY} strokeWidth="14" strokeLinecap="round" />
        <rect x="88" y="40" width="10" height="20" fill={RED} />
        <rect x="104" y="80" width="20" height="10" fill={RED} />
        <path d="M150 120 q4 8 0 12 q-4 -4 0 -12" fill={WATER} />
      </>
    ),
  },
  'sump pumps': {
    bg: '#e6eef7',
    draw: (
      <>
        <rect x="52" y="60" width="96" height="60" rx="4" fill={WATER} opacity="0.35" stroke={NAVY} strokeWidth="4" />
        <rect x="84" y="78" width="32" height="36" rx="4" fill={NAVY} />
        <path d="M100 78 v-48 h40" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
        <circle cx="128" cy="90" r="6" fill="#fff" stroke={RED} strokeWidth="3" />
      </>
    ),
  },
  'garbage disposal': {
    bg: '#eef3f8',
    draw: (
      <>
        <rect x="66" y="30" width="68" height="20" rx="4" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <rect x="72" y="50" width="56" height="62" rx="10" fill={NAVY} />
        <circle cx="100" cy="80" r="14" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M100 66 v28 M86 80 h28" stroke="#fff" strokeWidth="3" />
        <circle cx="122" cy="102" r="4" fill={RED} />
      </>
    ),
  },
  'water leaking': {
    bg: SKY,
    draw: (
      <>
        <rect x="30" y="26" width="140" height="16" fill={NAVY} />
        <path d="M86 42 q8 10 0 18 q-8 -8 0 -18 z" fill={WATER} />
        <path d="M110 58 q9 12 0 22 q-9 -10 0 -22 z" fill={WATER} />
        <path d="M96 92 q10 14 0 26 q-10 -12 0 -26 z" fill={WATER} />
        <ellipse cx="100" cy="124" rx="36" ry="6" fill={WATER} opacity="0.4" />
        <path d="M60 42 l6 10 -6 6" fill="none" stroke={RED} strokeWidth="3" />
      </>
    ),
  },
  'frozen pipes': {
    bg: '#e3eefb',
    draw: (
      <>
        <path d="M26 58 h78 q14 0 14 14 v26 q0 14 14 14 h44" fill="none" stroke={NAVY} strokeWidth="14" strokeLinecap="round" />
        <path d="M70 51 l-5 14 M80 51 l4 12 M124 104 l10 4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M60 66 l-4 9 3 -2 2 8" fill="none" stroke={RED} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g stroke={WATER} strokeWidth="3" strokeLinecap="round">
          <path d="M150 26 v28 M138 33 l24 14 M138 47 l24 -14" />
          <path d="M150 30 l-4 -4 M150 30 l4 -4 M150 50 l-4 4 M150 50 l4 4" />
        </g>
        <path d="M118 120 q4 7 0 11 q-4 -4 0 -11 z" fill={WATER} />
      </>
    ),
  },
  'water heaters': {
    bg: '#fdf0ee',
    draw: (
      <>
        <path d="M82 24 v-10 M118 24 v-10" stroke={NAVY} strokeWidth="6" strokeLinecap="round" />
        <rect x="70" y="22" width="60" height="96" rx="14" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <rect x="70" y="40" width="60" height="5" fill={NAVY} opacity="0.15" />
        <circle cx="100" cy="66" r="11" fill="none" stroke={NAVY} strokeWidth="3" />
        <path d="M100 66 l6 -6" stroke={RED} strokeWidth="3" strokeLinecap="round" />
        <rect x="88" y="96" width="24" height="14" rx="3" fill={NAVY} />
        <path d="M100 108 q-6 -6 0 -12 q6 6 0 12 z" fill={RED} />
        <path d="M150 50 q6 -8 0 -16 M160 56 q6 -8 0 -16" fill="none" stroke={RED} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <rect x="74" y="118" width="8" height="10" fill={NAVY} />
        <rect x="118" y="118" width="8" height="10" fill={NAVY} />
      </>
    ),
  },
};

export const topicKey = (topic?: string): string => {
  const t = (topic || '').toLowerCase();
  return ART[t] ? t : 'drains';
};

export const TopicArt = ({ topic, className }: { topic?: string; className?: string }): JSX.Element => {
  const art = ART[topicKey(topic)];
  return (
    <svg
      className={`rr-topic-art ${className || ''}`}
      viewBox="0 0 200 150"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={topic || 'Plumbing tips'}
    >
      <rect width="200" height="150" fill={art.bg} />
      {art.draw}
    </svg>
  );
};
