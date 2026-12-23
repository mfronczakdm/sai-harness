/**
 * How each Location Page field is presented to a franchise or branch owner: a plain-language label, a hint, the editor
 * to use and how wide it is. Fields the template has but this file does not know still show, with a generic editor
 * picked from their Sitecore type, so a template change never hides a field.
 */
export type Control =
  | 'text'
  | 'textarea'
  | 'number'
  | 'integer'
  | 'toggle'
  | 'select'
  | 'multi'
  | 'offers'
  | 'link'
  | 'email'
  | 'website'
  | 'phone'
  | 'rich'
  | 'image'
  | 'hours'
  | 'zips'
  | 'state'
  | 'rating'
  | 'tile';

export type FieldSpec = {
  label: string;
  hint?: string;
  placeholder?: string;
  control?: Control;
  width?: 'full' | 'half' | 'third';
  /** Counted in the "profile complete" meter. */
  important?: boolean;
  /** Only shown to people who open "More details" (identifiers the owner rarely changes). */
  advanced?: boolean;
  min?: number;
  max?: number;
  /** For links: what kind of destination to offer first. */
  linkDefault?: 'internal' | 'external';
};

export type SectionSpec = { title: string; intro: string; icon: string; layout?: 'form' | 'tiles' };

export const SECTIONS: Record<string, SectionSpec> = {
  Identification: { title: 'Business', intro: 'Who runs this location and how it is identified.', icon: 'badge' },
  Location: { title: 'Location', intro: 'Where you are, the areas you serve and how your page introduces you.', icon: 'pin' },
  Contact: { title: 'Contact & hours', intro: 'How customers reach you, and when you are open.', icon: 'phone' },
  Licensing: { title: 'Licensing', intro: 'Licences and insurance shown on your page.', icon: 'shield' },
  Services: { title: 'Services', intro: 'Switch on every service this location offers. Your page lists only these.', icon: 'wrench', layout: 'tiles' },
  Programs: { title: 'Programs & offers', intro: 'Payment options, discounts and the coupons shown on your page.', icon: 'tag', layout: 'tiles' },
  'Home Personalization': {
    title: 'Home page',
    intro: 'What visitors who chose your location see on the Roto-Rooter home page.',
    icon: 'home',
  },
};

export const FIELDS: Record<string, FieldSpec> = {
  // Identification
  FranchiseName: { label: 'Business name', hint: 'As customers know you, e.g. "Roto-Rooter Plumbing & Water Cleanup".', width: 'full', important: true },
  BranchType: { label: 'Ownership', hint: 'Company-owned branch or independently owned franchise.', width: 'half', important: true },
  FranchiseOwner: { label: 'Owner name', placeholder: 'e.g. Pat Morgan', width: 'half' },
  YearEstablished: { label: 'Year established', control: 'integer', placeholder: 'e.g. 1985', width: 'third', min: 1900, max: 2100 },
  Country: { label: 'Country', width: 'third', important: true },
  TimeZone: { label: 'Time zone', hint: 'Used to show "Open now" correctly.', width: 'third', important: true },
  FranchiseId: { label: 'Franchise ID', width: 'third', advanced: true },
  FranchiseNumber: { label: 'Franchise number', width: 'third', advanced: true },
  BranchNumber: { label: 'Branch number', control: 'integer', width: 'third', advanced: true },

  // Location
  City: { label: 'City', width: 'half', important: true },
  State: { label: 'State / province', control: 'state', width: 'half', important: true, placeholder: 'e.g. OH' },
  Address: { label: 'Street address', control: 'textarea', width: 'full', important: true, placeholder: 'Street\nCity, ST ZIP' },
  ZipCodes: { label: 'ZIP codes served', control: 'zips', hint: 'Type a ZIP code (or the first 3 digits) and press Enter.', width: 'full', important: true },
  Latitude: { label: 'Map pin: latitude', control: 'number', width: 'half', min: -90, max: 90 },
  Longitude: { label: 'Map pin: longitude', control: 'number', width: 'half', min: -180, max: 180 },
  Manager: { label: 'Branch manager', width: 'half', important: true },
  HeroImage: { label: 'Location photo', control: 'image', width: 'half' },
  Description: { label: 'About this location', control: 'rich', hint: 'A short welcome: who you are and what you do.', width: 'full', important: true },
  ServiceAreasTitle: { label: 'Service area heading', placeholder: 'e.g. SERVING THE ENTIRE METRO AREA, INCLUDING:', width: 'full' },
  Counties: { label: 'Counties served', control: 'rich', width: 'full' },
  ServiceAreasLink: { label: 'Service areas button', width: 'half', linkDefault: 'external' },
  MapLink: { label: 'Google Business Profile link', width: 'half', linkDefault: 'external' },
  Disclaimer: { label: 'Disclaimer', control: 'rich', hint: 'Small print shown at the bottom of your page (optional).', width: 'full' },

  // Contact
  PrimaryPhone: { label: 'Phone number', control: 'phone', width: 'half', important: true, placeholder: '555-555-0100' },
  FranchiseEmail: { label: 'Email address', control: 'email', width: 'half', important: true, placeholder: 'branch@example.com' },
  FranchiseWebsite: { label: 'Website', control: 'website', width: 'half', placeholder: 'https://' },
  BookingDestination: { label: 'Book online button', hint: 'Where "Schedule online" takes the customer.', width: 'half', important: true, linkDefault: 'internal' },
  Open247: { label: 'Open 24/7', hint: 'Shows "Open 24/7" instead of your office hours for emergencies.', control: 'toggle', width: 'full' },
  Hours: { label: 'Office hours', control: 'hours', width: 'full', important: true },
  GoogleRating: { label: 'Google rating', control: 'rating', width: 'half', min: 0, max: 5 },
  ReviewCount: { label: 'Number of Google reviews', control: 'integer', width: 'half', min: 0 },

  // Licensing
  LicensedAndInsured: { label: 'Licensed & insured', hint: 'Shows the "Licensed & insured" badge on your page.', control: 'toggle', width: 'full' },
  LicenseInformation: { label: 'Licence details', control: 'rich', hint: 'Licence numbers and issuing authorities.', width: 'full' },

  // Services
  PlumbingAvailable: { label: 'Plumbing', hint: 'Repairs, fixtures and installs', control: 'tile' },
  DrainCleaningAvailable: { label: 'Drain cleaning', hint: 'Clogs, sewer lines, camera inspection', control: 'tile' },
  WaterRestorationAvailable: { label: 'Water cleanup', hint: 'Flood, leak and water damage restoration', control: 'tile' },
  WaterHeaterServices: { label: 'Water heaters', hint: 'Repair and replacement, tank or tankless', control: 'tile' },
  WaterSoftenerServices: { label: 'Water softeners', hint: 'Softening and water treatment', control: 'tile' },
  CommercialPlumbing: { label: 'Commercial plumbing', hint: 'Restaurants, offices, property managers', control: 'tile' },
  EmergencyPlumbing: { label: 'Emergency service', hint: 'Nights, weekends and holidays', control: 'tile' },
  PipeRestoration: { label: 'Pipe restoration', hint: 'Trenchless lining and pipe repair', control: 'tile' },
  SepticServices: { label: 'Septic services', hint: 'Pumping, inspection and repair', control: 'tile' },

  // Programs
  FinancingAvailable: { label: 'Financing', hint: 'Monthly payment plans', control: 'tile' },
  PipeShieldAvailable: { label: 'PipeShield', hint: 'Protection plan', control: 'tile' },
  SeniorDiscounts: { label: 'Senior discount', hint: 'Discount for senior customers', control: 'tile' },
  MilitaryDiscounts: { label: 'Military discount', hint: 'Discount for military customers', control: 'tile' },
  SpecialOffers: { label: 'Coupons on your page', control: 'offers', width: 'full', hint: 'Pick the coupons this location honours.' },

  // Home personalization
  HomeHeroTitle: { label: 'Home page headline', hint: 'Replaces the national headline for visitors who chose your location.', width: 'full', important: true },
  HomePromoLink: { label: 'Home page promo button', hint: 'The offer button under the headline.', width: 'full', linkDefault: 'internal' },
  PlumbingMentionAllowed: {
    label: 'Mention plumbing on the home page',
    hint: 'Turn off if this location may not advertise plumbing on the home page.',
    control: 'toggle',
    width: 'full',
  },
};

/** "BookingDestination" -> "Booking destination" for fields this file does not describe. */
export const humanize = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

export function controlFor(name: string, type: string): Control {
  const own = FIELDS[name]?.control;
  if (own) return own;
  switch (type.toLowerCase()) {
    case 'checkbox':
      return 'toggle';
    case 'integer':
      return 'integer';
    case 'number':
      return 'number';
    case 'multi-line text':
      return 'textarea';
    case 'rich text':
      return 'rich';
    case 'droplink':
    case 'droplist':
      return 'select';
    case 'multilist':
    case 'treelist':
    case 'multilist with search':
    case 'treelistex':
      return 'multi';
    case 'general link':
    case 'general link with search':
      return 'link';
    case 'image':
      return 'image';
    default:
      return 'text';
  }
}

export const specFor = (name: string, title?: string): FieldSpec => FIELDS[name] ?? { label: title || humanize(name), width: 'half' };
