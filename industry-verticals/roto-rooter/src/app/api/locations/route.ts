import { NextRequest, NextResponse } from 'next/server';
import client from 'lib/sitecore-client';
import scConfig from 'sitecore.config';

/**
 * GET /api/locations?q=<ZIP, city or state>&site=<site>&locale=<locale>
 * Finds the Roto-Rooter location whose LocationDetails record (site Data/Location Details) serves the query:
 * a 5-digit ZIP listed in ZipCodes, a ZIP starting with a listed 3-digit prefix, the city name, or the state (when only
 * one location is in that state). Returns the record's city, state, phone, page and links, or 404.
 */

export const dynamic = 'force-dynamic';

type LinkJson = { value?: { href?: string; text?: string; url?: string } } | null;
type Rec = {
  city?: { value?: string };
  state?: { value?: string };
  zip?: { value?: string };
  phone?: { value?: string };
  heroTitle?: { value?: string };
  page?: { jsonValue?: LinkJson };
  booking?: { jsonValue?: LinkJson };
  promo?: { jsonValue?: LinkJson };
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
    const tokens = (r: Rec) => (r.zip?.value || '').split(/[\s,;]+/).filter(Boolean);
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
    const city = norm(r.city?.value || '');
    return city && q.includes(` ${city} `);
  });
  if (byCity) return byCity;
  const inState = records.filter((r) => {
    const st = (r.state?.value || '').toUpperCase();
    const name = STATES[st];
    return (st && q.includes(` ${st.toLowerCase()} `)) || (name && q.includes(` ${name} `));
  });
  return inState.length === 1 ? inState[0] : undefined;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const q = (req.nextUrl.searchParams.get('q') || '').slice(0, 100);
  const site = req.nextUrl.searchParams.get('site') || scConfig.defaultSite || '';
  const language = req.nextUrl.searchParams.get('locale') || scConfig.defaultLanguage || 'en';
  if (!q.trim() || !site) return NextResponse.json({ error: 'q and site are required' }, { status: 400 });
  try {
    const root = await client.getData<{ site?: { siteInfo?: { rootPath?: string } } }>(SITE_ROOT, { site });
    const rootPath = root?.site?.siteInfo?.rootPath;
    if (!rootPath) return NextResponse.json({ error: 'unknown site' }, { status: 404 });
    type Child = { fields?: { name?: string; jsonValue?: { value?: unknown } }[] };
    const data = await client.getData<{ item?: { children?: { results?: Child[] } } }>(LOCATIONS, {
      path: `${rootPath}/Data/Location Details`,
      language,
    });
    // Map each record's own fields to the Rec shape (text fields as { value }, links as { jsonValue }).
    const records: Rec[] = (data?.item?.children?.results ?? []).map((child) => {
      const by = new Map((child.fields ?? []).map((f) => [f.name ?? '', f.jsonValue ?? null]));
      const text = (n: string) => {
        const v = by.get(n)?.value;
        return typeof v === 'string' ? { value: v } : undefined;
      };
      const lnk = (n: string) => ({ jsonValue: (by.get(n) as LinkJson) ?? null });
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
    const rec = match(records, q);
    const page = link(rec?.page?.jsonValue);
    if (!rec || !page) return NextResponse.json({ found: false }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json(
      {
        city: rec.city?.value || '',
        state: rec.state?.value || '',
        phone: rec.phone?.value || '',
        page: page.href,
        booking: link(rec.booking?.jsonValue),
        heroTitle: rec.heroTitle?.value || undefined,
        promo: link(rec.promo?.jsonValue),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    console.error('[api/locations]', (e as Error).message);
    return NextResponse.json({ error: 'location lookup failed' }, { status: 502 });
  }
}
