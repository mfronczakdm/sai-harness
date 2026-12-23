import { JSX } from 'react';

/**
 * Decoration for the Location Page components (R26: icons are code, not content): one line icon per service /
 * program catalogue Key, plus stars, check, clock and shield. Stroke icons use currentColor.
 */

const P = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const ICONS: Record<string, JSX.Element> = {
  // wrench
  PlumbingAvailable: <path {...P} d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.1-.4-.4-2.1z" />,
  // drain: swirl into a grate
  DrainCleaningAvailable: (
    <g {...P}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5a4.5 4.5 0 1 0 4.5 4.5M12 10a2 2 0 1 0 2 2" />
    </g>
  ),
  // water drops
  WaterRestorationAvailable: (
    <g {...P}>
      <path d="M9 3.5s-4.5 5-4.5 8a4.5 4.5 0 0 0 9 0c0-3-4.5-8-4.5-8z" />
      <path d="M17 11s-2.5 2.8-2.5 4.5a2.5 2.5 0 0 0 5 0C19.5 13.8 17 11 17 11z" />
    </g>
  ),
  // water heater tank with flame
  WaterHeaterServices: (
    <g {...P}>
      <rect x="6" y="3" width="12" height="18" rx="3" />
      <path d="M12 9.5s-2 2-2 3.6a2 2 0 0 0 4 0c0-1.6-2-3.6-2-3.6zM9 18h6" />
    </g>
  ),
  // softener: drop with sparkle
  WaterSoftenerServices: (
    <g {...P}>
      <path d="M11 3.5s-5.5 6-5.5 9.5a5.5 5.5 0 0 0 11 0c0-3.5-5.5-9.5-5.5-9.5z" />
      <path d="M19 3v4M17 5h4" />
    </g>
  ),
  // commercial building
  CommercialPlumbing: (
    <g {...P}>
      <path d="M4 21V5l8-2v18M12 8l8 2v11M3 21h18" />
      <path d="M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2" />
    </g>
  ),
  // emergency: clock with bolt
  EmergencyPlumbing: (
    <g {...P}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M13 6.5 9.5 12.5H12l-1 5 3.5-6H12z" />
    </g>
  ),
  // pipe elbow
  PipeRestoration: <path {...P} d="M3 7h9a4 4 0 0 1 4 4v10M3 11h9v10M3 5v8M14 21h4" />,
  // septic tank
  SepticServices: (
    <g {...P}>
      <rect x="3" y="9" width="18" height="10" rx="4" />
      <path d="M8 9V6h3v3M15 9V5M3 14h18" />
    </g>
  ),
  // programs
  FinancingAvailable: (
    <g {...P}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </g>
  ),
  PipeShieldAvailable: (
    <g {...P}>
      <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </g>
  ),
  SeniorDiscounts: (
    <g {...P}>
      <path d="M20.5 13.5 13.5 20.5a1.5 1.5 0 0 1-2.1 0L3.5 12.6V3.5h9.1l7.9 7.9a1.5 1.5 0 0 1 0 2.1z" />
      <circle cx="8" cy="8" r="1.4" />
    </g>
  ),
  MilitaryDiscounts: (
    <g {...P}>
      <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
    </g>
  ),
};

export const LocationIcon = ({ name, size = 40 }: { name: string; size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    {ICONS[name] ?? ICONS.PlumbingAvailable}
  </svg>
);

/** Five stars filled to the rating (0–5). */
export const Stars = ({ rating }: { rating: number }): JSX.Element => {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  const row = (fill: string) =>
    Array.from({ length: 5 }, (_, i) => (
      <path
        key={i}
        transform={`translate(${i * 24} 0)`}
        fill={fill}
        d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"
      />
    ));
  return (
    <span className="rr-stars" aria-hidden="true">
      <svg viewBox="0 0 120 24" width="100" height="20">
        <defs>
          <clipPath id={`rr-stars-${Math.round(pct)}`}>
            <rect width={(120 * pct) / 100} height="24" />
          </clipPath>
        </defs>
        <g opacity="0.25">{row('currentColor')}</g>
        <g clipPath={`url(#rr-stars-${Math.round(pct)})`}>{row('currentColor')}</g>
      </svg>
    </span>
  );
};

export const CheckIcon = ({ size = 18 }: { size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <path {...P} strokeWidth={2.4} d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const ClockIcon = ({ size = 18 }: { size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <g {...P}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </g>
  </svg>
);

export const PhoneIcon = ({ size = 20 }: { size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z"
    />
  </svg>
);

export const ShieldIcon = ({ size = 56 }: { size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">{ICONS.PipeShieldAvailable}</svg>
);
