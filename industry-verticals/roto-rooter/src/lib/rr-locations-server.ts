import client from 'lib/sitecore-client';

/**
 * Server-side lookup of a Roto-Rooter location (site Data/Location Details records in Sitecore): a 5-digit ZIP listed
 * in ZipCodes, a ZIP starting with a listed 3-digit prefix, the city name, or the state (when only one location is in
 * that state). Used by /api/locations (ZIP search) and /api/flo (the FLO assistant).
 */

type LinkJson = { value?: { href?: string; text?: string; url?: string } } | null;
type Rec = {
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  heroTitle?: string;
  page?: LinkJson;
  booking?: LinkJson;
  promo?: LinkJson;
};

export type FoundLocation = {
  city: string;
  state: string;
  phone: string;
  page: string;
  booking?: { href: string; text?: string };
  heroTitle?: string;
  promo?: { href: string; text?: string };
};

const SITE_ROOT = /* GraphQL */ `
  query RRSiteRoot($site: String!) {
    site {
      siteInfo(site: $site) {
        rootPath
      }
    }
  }
`;

const LOCATIONS = /* GraphQL */ `
  query RRLocations($path: String!, $language: String!) {
    item(path: $path, language: $language) {
      children(first: 20) {
        results {
          fields(ownFields: true) {
            name
            jsonValue
          }
        }
      }
    }
  }
`;

const STATES: Record<string, string> = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california', CO: 'colorado', CT: 'connecticut',
  DE: 'delaware', FL: 'florida', GA: 'georgia', HI: 'hawaii', ID: 'idaho', IL: 'illinois', IN: 'indiana', IA: 'iowa',
  KS: 'kansas', KY: 'kentucky', LA: 'louisiana', ME: 'maine', MD: 'maryland', MA: 'massachusetts', MI: 'michigan',
  MN: 'minnesota', MS: 'mississippi', MO: 'missouri', MT: 'montana', NE: 'nebraska', NV: 'nevada', NH: 'new hampshire',
  NJ: 'new jersey', NM: 'new mexico', NY: 'new york', NC: 'north carolina', ND: 'north dakota', OH: 'ohio',
  OK: 'oklahoma', OR: 'oregon', PA: 'pennsylvania', RI: 'rhode island', SC: 'south carolina', SD: 'south dakota',
  TN: 'tennessee', TX: 'texas', UT: 'utah', VT: 'vermont', VA: 'virginia', WA: 'washington', WV: 'west virginia',
  WI: 'wisconsin', WY: 'wyoming', DC: 'district of columbia',
};

const link = (j?: LinkJson) => {
  const v = j?.value;
  const href = v?.href || v?.url || '';
  return href ? { href, text: v?.text || undefined } : undefined;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

function match(records: Rec[], query: string): Rec | undefined {
  const zip = query.match(/\b\d{5}\b/)?.[0];
  if (zip) {
    const tokens = (r: Rec) => (r.zip || '').split(/[\s,;]+/).filter(Boolean);
    return (
      records.find((r) => tokens(r).includes(zip)) ??
      records
        .map((r) => ({ r, best: Math.max(0, ...tokens(r).filter((t) => t.length < 5 && zip.startsWith(t)).map((t) => t.length)) }))
        .filter((x) => x.best > 0)
        .sort((a, b) => b.best - a.best)[0]?.r
    );
  }
  const q = ` ${norm(query)} `;
  const byCity = records.find((r) => {
    const city = norm(r.city || '');
    return city && q.includes(` ${city} `);
  });
  if (byCity) return byCity;
  const inState = records.filter((r) => {
    const st = (r.state || '').toUpperCase();
    const name = STATES[st];
    return (st && q.includes(` ${st.toLowerCase()} `)) || (name && q.includes(` ${name} `));
  });
  return inState.length === 1 ? inState[0] : undefined;
}

/** The site's root item path (e.g. /sitecore/content/<collection>/<site>). */
export async function siteRootPath(site: string): Promise<string | undefined> {
  const root = await client.getData<{ site?: { siteInfo?: { rootPath?: string } } }>(SITE_ROOT, { site });
  return root?.site?.siteInfo?.rootPath || undefined;
}

/** The location serving a ZIP / city / state query, or null. Throws when Sitecore cannot be reached. */
export async function findLocation(query: string, site: string, language: string): Promise<FoundLocation | null> {
  const rootPath = await siteRootPath(site);
  if (!rootPath) return null;
  type Child = { fields?: { name?: string; jsonValue?: { value?: unknown } }[] };
  const data = await client.getData<{ item?: { children?: { results?: Child[] } } }>(LOCATIONS, {
    path: `${rootPath}/Data/Location Details`,
    language,
  });
  const records: Rec[] = (data?.item?.children?.results ?? []).map((child) => {
    const by = new Map((child.fields ?? []).map((f) => [f.name ?? '', f.jsonValue ?? null]));
    const text = (n: string) => {
      const v = by.get(n)?.value;
      return typeof v === 'string' ? v : undefined;
    };
    const lnk = (n: string) => (by.get(n) as LinkJson) ?? null;
    return {
      city: text('City'),
      state: text('State'),
      zip: text('ZipCodes'),
      phone: text('Phone'),
      heroTitle: text('HomeHeroTitle'),
      page: lnk('LocationPage'),
      booking: lnk('BookingDestination'),
      promo: lnk('HomePromoLink'),
    };
  });
  const rec = match(records, query);
  const page = link(rec?.page);
  if (!rec || !page) return null;
  return {
    city: rec.city || '',
    state: rec.state || '',
    phone: rec.phone || '',
    page: page.href,
    booking: link(rec.booking),
    heroTitle: rec.heroTitle || undefined,
    promo: link(rec.promo),
  };
}
