/** App settings (NEXT_PUBLIC_*: the app runs in the browser, inside the Cloud Portal iframe). */
export const CONFIG = {
  siteRoot: (process.env.NEXT_PUBLIC_LM_SITE_ROOT || '/sitecore/content/RotoRooter/rotorooter').replace(/\/+$/, ''),
  templateId: process.env.NEXT_PUBLIC_LM_TEMPLATE_ID || '{4FDF4036-ED63-410D-B7C1-19210A52CCD2}',
  publicSiteUrl: (process.env.NEXT_PUBLIC_LM_PUBLIC_SITE_URL || '').replace(/\/+$/, ''),
  publishTarget: process.env.NEXT_PUBLIC_LM_PUBLISH_TARGET || 'experienceedge',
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
