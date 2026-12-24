import client from 'lib/sitecore-client';

/**
 * Server-side lookup of a Roto-Rooter location (the site's Location Page items anywhere below Home, template
 * Project/RotoRooter/Pages/Location Page, e.g. Home/locations/us/midwest/chicago): a 5-digit ZIP listed in ZipCodes,
 * a ZIP starting with a listed 3-digit prefix, a Canadian postal code starting with a listed prefix (M, L8, V1V ...),
 * the city name, or the state / province (when only one location is in it). Used by /api/locations (ZIP search) and
 * /api/flo (the FLO assistant).
 */

type LinkJson = { value?: { href?: string; text?: string; url?: string } } | null;
type Rec = {
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  heroTitle?: string;
  page?: string;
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

/** The Location Page template (Project/RotoRooter/Pages/Location Page). */
export const LOCATION_PAGE_TEMPLATE = '4FDF4036-ED63-410D-B7C1-19210A52CCD2';

// The tree is walked one level at a time: the children of an item in pages of 10, with only the fields the search
// needs (Edge rejects a children query with every own field of 100 items, "Query is too complex to execute").
// Location pages are leaves; any other item with children (region folders such as locations/us/midwest) is walked.
const CHILDREN = /* GraphQL */ `
  query RRLocations($path: String!, $language: String!, $after: String) {
    item(path: $path, language: $language) {
      children(first: 10, after: $after) {
        pageInfo {
          hasNext
          endCursor
        }
        results {
          name
          path
          hasChildren
          template {
            id
          }
          city: field(name: "City") { value }
          state: field(name: "State") { value }
          zip: field(name: "ZipCodes") { value }
          phone: field(name: "PrimaryPhone") { value }
          heroTitle: field(name: "HomeHeroTitle") { value }
          booking: field(name: "BookingDestination") { jsonValue }
          promo: field(name: "HomePromoLink") { jsonValue }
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
  AB: 'alberta', BC: 'british columbia', MB: 'manitoba', NB: 'new brunswick', NL: 'newfoundland', NS: 'nova scotia',
  ON: 'ontario', PE: 'prince edward island', QC: 'quebec', SK: 'saskatchewan',
};

const link = (j?: LinkJson) => {
  const v = j?.value;
  const href = v?.href || v?.url || '';
  return href ? { href, text: v?.text || undefined } : undefined;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

function match(records: Rec[], query: string): Rec | undefined {
  // A US ZIP, or a Canadian postal code (A1A 1A1, or its first three characters), compared without the space.
  const postal = query.match(/\b[A-Za-z]\d[A-Za-z](?:\s?\d[A-Za-z]\d)?\b/)?.[0];
  const zip = query.match(/\b\d{5}\b/)?.[0] ?? postal?.replace(/\s+/g, '').toUpperCase();
  if (zip) {
    const tokens = (r: Rec) => (r.zip || '').toUpperCase().split(/[\s,;]+/).filter(Boolean);
    return (
      records.find((r) => tokens(r).includes(zip)) ??
      records
        .map((r) => ({ r, best: Math.max(0, ...tokens(r).filter((t) => t.length < zip.length && zip.startsWith(t)).map((t) => t.length)) }))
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

type Val = { value?: string } | null;
type Child = {
  name?: string;
  path?: string;
  hasChildren?: boolean;
  template?: { id?: string } | null;
  city?: Val;
  state?: Val;
  zip?: Val;
  phone?: Val;
  heroTitle?: Val;
  booking?: { jsonValue?: LinkJson } | null;
  promo?: { jsonValue?: LinkJson } | null;
};
type ChildPage = { item?: { children?: { pageInfo?: { hasNext?: boolean; endCursor?: string }; results?: Child[] } } };

const sameId = (a?: string, b?: string) =>
  !!a && !!b && a.replace(/[{}-]/g, '').toLowerCase() === b.replace(/[{}-]/g, '').toLowerCase();

// The records change rarely and one FLO answer may run several lookups: keep them a minute per site and language.
const TTL = 60 * 1000;
const MAX_REQUESTS = 200;
const cache = new Map<string, { at: number; records: Rec[] }>();

/** Every Location Page below Home, with its page URL path (its item path below Home, e.g. /locations/us/midwest/chicago). */
async function loadRecords(rootPath: string, language: string): Promise<Rec[]> {
  const key = `${rootPath}|${language}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.records;
  const home = `${rootPath}/Home`;
  const records: Rec[] = [];
  const queue: { path: string; depth: number }[] = [{ path: home, depth: 0 }];
  let requests = 0;
  while (queue.length && requests < MAX_REQUESTS) {
    const { path, depth } = queue.shift()!;
    let after: string | undefined;
    while (requests < MAX_REQUESTS) {
      requests++;
      const data = await client.getData<ChildPage>(CHILDREN, { path, language, after });
      const c = data?.item?.children;
      for (const child of c?.results ?? []) {
        if (sameId(child.template?.id, LOCATION_PAGE_TEMPLATE)) {
          const below = child.path && child.path.toLowerCase().startsWith(`${home.toLowerCase()}/`) ? child.path.slice(home.length) : '';
          records.push({
            city: child.city?.value || undefined,
            state: child.state?.value || undefined,
            zip: child.zip?.value || undefined,
            phone: child.phone?.value || undefined,
            heroTitle: child.heroTitle?.value || undefined,
            page: below ? below.toLowerCase().replace(/ /g, '-') : child.name ? `/${child.name}` : undefined,
            booking: child.booking?.jsonValue ?? null,
            promo: child.promo?.jsonValue ?? null,
          });
        } else if (child.hasChildren && child.path && depth < 6) {
          queue.push({ path: child.path, depth: depth + 1 });
        }
      }
      if (!c?.pageInfo?.hasNext || !c.pageInfo.endCursor) break;
      after = c.pageInfo.endCursor;
    }
  }
  cache.set(key, { at: Date.now(), records });
  return records;
}

/** The location serving a ZIP / postal code / city / state query, or null. Throws when Sitecore cannot be reached. */
export async function findLocation(query: string, site: string, language: string): Promise<FoundLocation | null> {
  const rootPath = await siteRootPath(site);
  if (!rootPath) return null;
  const rec = match(await loadRecords(rootPath, language), query);
  const page = rec?.page;
  if (!rec || !page) return null;
  return {
    city: rec.city || '',
    state: rec.state || '',
    phone: rec.phone || '',
    page,
    booking: link(rec.booking),
    heroTitle: rec.heroTitle || undefined,
    promo: link(rec.promo),
  };
}
