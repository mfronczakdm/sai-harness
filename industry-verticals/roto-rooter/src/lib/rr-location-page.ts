import { Field, ImageField, LinkField, RichTextField } from '@sitecore-content-sdk/nextjs';
import type { Page } from '@sitecore-content-sdk/nextjs';
import type { RRLink, RRLocation } from 'lib/rr-location';

/**
 * The Location Page template (Project/RotoRooter/Pages/Location Page): one page per branch, company-owned or franchise.
 * Every value a location page shows comes from these route fields; the LocationHero, LocationServices,
 * LocationPrograms and LocationInfo components (placed once on the template's standard values) read them.
 * Droplink and Multilist fields reach the app as the referenced items (id, name, fields).
 */

/** A referenced item as the layout service serialises a Droplink / Multilist value. */
export type RefItem = {
  id?: string;
  name?: string;
  displayName?: string;
  url?: string;
  fields?: Record<string, { value?: unknown } | undefined>;
};

export type LocationPageFields = {
  Title?: Field<string>;
  // Identification
  FranchiseId?: Field<string>;
  FranchiseNumber?: Field<string>;
  FranchiseName?: Field<string>;
  BranchNumber?: Field<number | string>;
  BranchType?: RefItem | null;
  FranchiseOwner?: Field<string>;
  Country?: RefItem | null;
  TimeZone?: RefItem | null;
  YearEstablished?: Field<number | string>;
  // Location
  City?: Field<string>;
  State?: Field<string>;
  ZipCodes?: Field<string>;
  Address?: Field<string>;
  Latitude?: Field<number | string>;
  Longitude?: Field<number | string>;
  ServiceAreasTitle?: Field<string>;
  Counties?: RichTextField;
  ServiceAreasLink?: LinkField;
  MapLink?: LinkField;
  Manager?: Field<string>;
  Description?: RichTextField;
  HeroImage?: ImageField;
  Disclaimer?: RichTextField;
  // Contact
  PrimaryPhone?: Field<string>;
  FranchiseEmail?: LinkField;
  FranchiseWebsite?: LinkField;
  BookingDestination?: LinkField;
  Open247?: Field<boolean | string>;
  Hours?: Field<string>;
  GoogleRating?: Field<number | string>;
  ReviewCount?: Field<number | string>;
  // Licensing
  LicenseInformation?: RichTextField;
  LicensedAndInsured?: Field<boolean | string>;
  // Services and programs: checkbox fields named by a catalogue item's Key (see catalogueKeys)
  SpecialOffers?: RefItem[] | null;
  // Home personalization
  HomeHeroTitle?: Field<string>;
  HomePromoLink?: LinkField;
  PlumbingMentionAllowed?: Field<boolean | string>;
} & Record<string, unknown>;

/** The service checkboxes, in display order; each matches a Location Services catalogue item's Key. */
export const SERVICE_KEYS = [
  'EmergencyPlumbing',
  'PlumbingAvailable',
  'DrainCleaningAvailable',
  'WaterHeaterServices',
  'WaterRestorationAvailable',
  'PipeRestoration',
  'CommercialPlumbing',
  'WaterSoftenerServices',
  'SepticServices',
] as const;

/** The program checkboxes; each matches a Location Programs catalogue item's Key. */
export const PROGRAM_KEYS = ['FinancingAvailable', 'PipeShieldAvailable', 'SeniorDiscounts', 'MilitaryDiscounts'] as const;

/**
 * The keys a services or programs section shows, in display order: the original keys first (their fixed order), then
 * every newer catalogue item in catalogue order. A service created later (catalogue item + a Checkbox field of the same
 * name on the Location Page template, e.g. from the Rooter Reach app) so shows up with no code change.
 */
export const catalogueKeys = (known: readonly string[], catalogue: { key?: { value?: string } | null }[]): string[] => [
  ...known,
  ...catalogue.map((c) => c.key?.value || '').filter((k) => k && !known.includes(k)),
];

/** The location page's own fields (route fields), or an empty record outside a route. */
export const routeFields = (page?: Page | null): LocationPageFields =>
  ((page?.layout?.sitecore?.route?.fields ?? {}) as LocationPageFields);

/** True for a ticked Checkbox field (boolean in the layout JSON, "1" in some editing payloads). */
export const isChecked = (f: unknown): boolean => {
  const v = (f as { value?: unknown } | undefined)?.value;
  return v === true || v === '1' || v === 1 || v === 'true';
};

/** A plain string or number field value as text. */
export const textOf = (f: unknown): string => {
  const v = (f as { value?: unknown } | undefined)?.value;
  return typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
};

/** A number field (Number / Integer), or undefined when empty. */
export const numberOf = (f: unknown): number | undefined => {
  const t = textOf(f);
  if (!t) return undefined;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

/** A field of a referenced item (Droplink / Multilist entry). */
export const refField = (item: RefItem | null | undefined, name: string): string => textOf(item?.fields?.[name]);

/** The href of a General Link field, or ''. */
export const hrefOf = (l?: LinkField): string => l?.value?.href || '';

/** True when the branch is a franchise (Branch Type lookup Code "franchise"). */
export const isFranchise = (f: LocationPageFields): boolean => refField(f.BranchType, 'Code').toLowerCase() === 'franchise';

/** "tel:" href for a phone number as written in the record. */
export const telHref = (phone: string): string => `tel:${phone.replace(/[^0-9+]/g, '')}`;

/** Google Maps embed URL from the coordinates, or else the street address. */
export const mapEmbedSrc = (f: LocationPageFields): string => {
  const lat = numberOf(f.Latitude);
  const lng = numberOf(f.Longitude);
  if (lat !== undefined && lng !== undefined) return `https://maps.google.com/maps?q=${lat},${lng}&z=12&output=embed`;
  const address = textOf(f.Address).replace(/\s*\n\s*/g, ', ');
  return address ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=12&output=embed` : '';
};

const toLink = (l?: LinkField): RRLink | undefined =>
  l?.value?.href ? { href: l.value.href, text: l.value.text || undefined } : undefined;

/** The page as the visitor's chosen location (lib/rr-location cookie); null without a city. */
export const asChosenLocation = (f: LocationPageFields, pagePath: string): RRLocation | null => {
  const city = textOf(f.City);
  if (!city || !pagePath) return null;
  return {
    city,
    state: textOf(f.State),
    phone: textOf(f.PrimaryPhone),
    page: pagePath,
    booking: toLink(f.BookingDestination),
    heroTitle: textOf(f.HomeHeroTitle) || undefined,
    promo: toLink(f.HomePromoLink),
  };
};

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/**
 * Whether the branch is open now, in its own time zone (Time Zone lookup Code, an IANA zone).
 * Hours lines read "Mon-Fri 7:00-18:00", "Sat 8:00-14:00" or "Sun Closed". Open 24/7 wins.
 * Returns undefined when the hours cannot be read.
 */
export function openNow(f: LocationPageFields, now = new Date()): boolean | undefined {
  if (isChecked(f.Open247)) return true;
  const zone = refField(f.TimeZone, 'Code') || 'America/New_York';
  let day: number;
  let minutes: number;
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(now)
      .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
    day = DAYS.indexOf((parts.weekday || '').slice(0, 3).toLowerCase());
    minutes = Number(parts.hour) * 60 + Number(parts.minute);
  } catch {
    return undefined;
  }
  const lines = textOf(f.Hours).split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length || day < 0) return undefined;
  for (const line of lines) {
    const m = line.toLowerCase().match(/^([a-z]{3})[a-z]*\s*(?:-\s*([a-z]{3})[a-z]*)?\s+(.+)$/);
    if (!m) continue;
    const from = DAYS.indexOf(m[1]);
    const to = m[2] ? DAYS.indexOf(m[2]) : from;
    if (from < 0 || to < 0) continue;
    const inRange = from <= to ? day >= from && day <= to : day >= from || day <= to;
    if (!inRange) continue;
    const t = m[3].match(/(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?/);
    if (!t) return false; // "Closed"
    const open = Number(t[1]) * 60 + Number(t[2] || 0);
    const close = Number(t[3]) * 60 + Number(t[4] || 0);
    return minutes >= open && minutes < close;
  }
  return false;
}
