import client from 'lib/sitecore-client';
import { siteRootPath } from 'lib/rr-locations-server';

/**
 * Local advisories (site Data/Local Advisories, template Project/RotoRooter/Components/Local Advisory): short,
 * governed messages a branch publishes for its own area (a freeze watch, a water heater offer, hard-water advice).
 * Each one points at one or more Location Pages (Location: a Treelist; older items hold a single id) and lists the
 * Keywords it applies to. FLO shows the ones
 * for the visitor's location that fit their question. Effective From / To, when set, limit when it shows.
 */

export type LocalAdvisory = { headline: string; message: string; link?: { href: string; text?: string } };

type Place = { id: string; city: string; state: string };
type Row = { places: Place[]; keywords: string[]; from?: number; to?: number } & LocalAdvisory;

const QUERY = /* GraphQL */ `
  query RRLocalAdvisories($path: String!, $language: String!) {
    item(path: $path, language: $language) {
      children(first: 50) {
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

const TTL = 60 * 1000;

/** Item ids compared without braces, dashes or case. */
const normId = (v: unknown): string => (typeof v === 'string' ? v.replace(/[{}-]/g, '').toLowerCase() : '');
const cache = new Map<string, { at: number; rows: Row[] }>();

/** Sitecore datetime "20261222T000000Z" (or ISO) → epoch ms; empty or the 0001 min date → undefined. */
const when = (v: unknown): number | undefined => {
  if (typeof v !== 'string' || !v || v.startsWith('0001')) return undefined;
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : Date.parse(v);
  return Number.isNaN(t) ? undefined : t;
};

async function rows(site: string, language: string): Promise<Row[]> {
  const key = `${site}|${language}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  const root = await siteRootPath(site);
  if (!root) return [];
  type Child = { fields?: { name?: string; jsonValue?: Record<string, unknown> | null }[] };
  const data = await client.getData<{ item?: { children?: { results?: Child[] } } }>(QUERY, {
    path: `${root}/Data/Local Advisories`,
    language,
  });
  const out: Row[] = [];
  for (const child of data?.item?.children?.results ?? []) {
    const by = new Map((child.fields ?? []).map((f) => [f.name ?? '', f.jsonValue ?? null]));
    const text = (n: string) => {
      const v = by.get(n)?.value;
      return typeof v === 'string' ? v.trim() : '';
    };
    // Treelist: an array of location items; a value written while the field was a Droptree: one item.
    type Ref = { id?: string; fields?: Record<string, { value?: string }> };
    const raw = by.get('Location') as Ref | Ref[] | null;
    const places: Place[] = (Array.isArray(raw) ? raw : raw ? [raw] : [])
      .map((loc) => ({ id: normId(loc?.id), city: (loc?.fields?.City?.value || '').toLowerCase(), state: (loc?.fields?.State?.value || '').toLowerCase() }))
      .filter((p) => p.city || p.id);
    const linkVal = (by.get('Link')?.value ?? {}) as { href?: string; url?: string; text?: string };
    const href = linkVal.href || linkVal.url || '';
    const row: Row = {
      headline: text('Headline'),
      message: text('Message'),
      link: href ? { href, text: linkVal.text || undefined } : undefined,
      places,
      keywords: text('Keywords').toLowerCase().split(/[,;]+/).map((k) => k.trim()).filter(Boolean),
      from: when(by.get('Effective From')?.value),
      to: when(by.get('Effective To')?.value),
    };
    if (row.headline && row.places.length) out.push(row);
  }
  cache.set(key, { at: Date.now(), rows: out });
  return out;
}

/** The advisories for one location that fit the question, best match first (none when nothing fits). */
export async function advisoriesFor(
  city: string,
  state: string,
  question: string,
  site: string,
  language: string,
  max = 2
): Promise<LocalAdvisory[]> {
  const q = ` ${question.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ')} `;
  const now = Date.now();
  const all = await rows(site, language).catch(() => [] as Row[]);
  return all
    .filter((r) => r.places.some((p) => p.city === city.toLowerCase() && (!state || !p.state || p.state === state.toLowerCase())))
    .filter((r) => (!r.from || r.from <= now) && (!r.to || r.to >= now))
    .map((r) => ({ r, score: r.keywords.filter((k) => q.includes(` ${k}`)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ r }) => ({ headline: r.headline, message: r.message, link: r.link }));
}

/**
 * The advisories that point at one Location Page (by its item id), current ones only (Effective From / To), in
 * Data/Local Advisories order. No keyword match: LocationAdvisories shows every advisory set for the location.
 */
export async function advisoriesForPage(pageId: string, site: string, language: string): Promise<LocalAdvisory[]> {
  const id = normId(pageId);
  if (!id) return [];
  const now = Date.now();
  const all = await rows(site, language).catch(() => [] as Row[]);
  return all
    .filter((r) => r.places.some((p) => p.id === id))
    .filter((r) => (!r.from || r.from <= now) && (!r.to || r.to >= now))
    .map((r) => ({ headline: r.headline, message: r.message, link: r.link }));
}
