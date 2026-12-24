/** App settings (NEXT_PUBLIC_*: the app runs in the browser, inside the Cloud Portal iframe). */
const siteRoot = (process.env.NEXT_PUBLIC_RR_SITE_ROOT || '/sitecore/content/RotoRooter/rotorooter').replace(/\/+$/, '');

export const CONFIG = {
  siteRoot,
  /** Location pages: built on this page template, anywhere under <siteRoot>/Home. */
  locationTemplateId: process.env.NEXT_PUBLIC_RR_LOCATION_TEMPLATE_ID || '{4FDF4036-ED63-410D-B7C1-19210A52CCD2}',
  /** Offers: items on the Special Offer template in the offers folder. */
  offerTemplateId: process.env.NEXT_PUBLIC_RR_OFFER_TEMPLATE_ID || '{BFD23C08-59FD-4D83-8E5F-44B50DE0E1F2}',
  offersFolder: (process.env.NEXT_PUBLIC_RR_OFFERS_FOLDER || `${siteRoot}/Data/Special Offers`).replace(/\/+$/, ''),
  /** The Multilist field on a location page that lists the offers it carries. */
  offersField: process.env.NEXT_PUBLIC_RR_OFFERS_FIELD || 'SpecialOffers',
  /** Location Services and Location Programs items (Data/Location Services, Data/Location Programs). */
  offeringTemplateId: process.env.NEXT_PUBLIC_RR_OFFERING_TEMPLATE_ID || '{0B66AAAD-2D85-4C2B-96DA-6561757499C8}',
  /** Local Advisory items (Data/Local Advisories) and their Treelist of location pages. */
  advisoryTemplateId: process.env.NEXT_PUBLIC_RR_ADVISORY_TEMPLATE_ID || '{CB28D900-C9CF-4F7E-AFD1-74DE40B4EFE9}',
  advisoryLocationsField: process.env.NEXT_PUBLIC_RR_ADVISORY_LOCATIONS_FIELD || 'Location',
  publicSiteUrl: (process.env.NEXT_PUBLIC_RR_PUBLIC_SITE_URL || '').replace(/\/+$/, ''),
  publishTarget: process.env.NEXT_PUBLIC_RR_PUBLISH_TARGET || 'experienceedge',
  language: 'en',
  database: 'master',
};

/** "{4FDF4036-ED63-...}" or "4fdf4036ed63..." -> "4fdf4036ed63..." (how Authoring GraphQL returns ids). */
export const shortId = (id: string): string => String(id || '').replace(/[{}-]/g, '').toLowerCase();

/** Any id form -> "{4FDF4036-ED63-410D-B7C1-19210A52CCD2}" (how Sitecore stores references in field values). */
export const guid = (id: string): string => {
  const s = shortId(id).toUpperCase();
  return s.length === 32 ? `{${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}}` : id;
};

export const sameId = (a?: string, b?: string): boolean => !!a && !!b && shortId(a) === shortId(b);
