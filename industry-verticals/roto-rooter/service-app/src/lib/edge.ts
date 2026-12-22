/**
 * Server only (reads SITECORE_EDGE_CONTEXT_ID): import it from server components and route handlers, never from a
 * 'use client' file.
 *
 * SitecoreAI Experience Edge: the ONLY way this app gets content from SitecoreAI. One GraphQL endpoint, one context id,
 * no Sitecore SDK. With a live context id, only PUBLISHED items come back: an alert or offer an editor has not
 * approved and published never reaches the technician.
 *
 * Content lives under <site>/Data/Service App (Field Alerts, Offers, Procedures, Talk Tracks), with templates under
 * /sitecore/templates/Project/RotoRooter/Service App. Images are Content Hub public links held in Sitecore Image fields.
 */

const EDGE_URL = 'https://edge-platform.sitecorecloud.io/v1/content/api/graphql/v1';
export const SITE_ROOT = process.env.SITECORE_SITE_ROOT || '/sitecore/content/RotoRooter/rotorooter';
export const SERVICE_ROOT = `${SITE_ROOT}/Data/Service App`;
export const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://roto-rooter-coral.vercel.app').replace(/\/+$/, '');
export const EDGE_MODE = (process.env.SITECORE_EDGE_MODE || 'live').toLowerCase() === 'preview' ? 'preview' : 'live';

export type Img = { src: string; alt: string; width?: number; height?: number } | null;
export type Link = { href: string; text: string; external: boolean } | null;
export type Governance = { itemId: string; itemName: string; template: string; updated: string | null; path: string };

export type FieldAlert = Governance & {
  headline: string; severity: 'Critical' | 'Warning' | 'Advisory' | 'Info'; summary: string; body: string; action: string;
  regions: string[]; serviceTypes: string[]; equipmentModels: string[]; from: string | null; to: string | null;
  requiresAck: boolean; image: Img;
};
export type WebPromo = { itemId: string; name: string; title: string; text: string; image: Img } | null;
export type Offer = Governance & {
  headline: string; code: string; value: string; description: string; eligibility: string; disclaimer: string;
  expires: string | null; serviceTypes: string[]; image: Img; webPromo: WebPromo; customerLink: Link;
};
export type Procedure = Governance & {
  headline: string; serviceType: string; summary: string; steps: string; safety: string; minutes: number | null;
  parts: { code: string; name: string }[]; image: Img; video: Link; customerArticle: Link;
};
export type TalkTrack = Governance & {
  topic: string; signalPaths: string[]; signalKeywords: string[]; insight: string; opening: string; points: string;
  avoid: string; offerId: string | null;
};
export type GovernedContent = {
  alerts: FieldAlert[]; offers: Offer[]; procedures: Procedure[]; talkTracks: TalkTrack[];
  fetchedAt: string; mode: 'live' | 'preview'; error?: string;
};

type RawField = { name: string; jsonValue: unknown };
type RawItem = { id: string; name: string; path?: string; updated?: { value?: string } | null; template?: { name?: string }; fields: RawField[] };

const FOLDER_QUERY = `query ServiceFolder($path: String!, $language: String!) {
  item(path: $path, language: $language) {
    children(first: 20) {
      results {
        id
        name
        path
        updated: field(name: "__Updated") { value }
        template { name }
        fields(ownFields: true) { name jsonValue }
      }
    }
  }
}`;

async function edge<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const ctx = process.env.SITECORE_EDGE_CONTEXT_ID;
  if (!ctx) throw new Error('SITECORE_EDGE_CONTEXT_ID is not set');
  const res = await fetch(`${EDGE_URL}?sitecoreContextId=${encodeURIComponent(ctx)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store', // a publish shows up on the next refresh: that is the demo moment
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: T; errors?: { message: string }[] };
  if (!res.ok || json.errors?.length) throw new Error(`Edge ${res.status}: ${json.errors?.[0]?.message ?? 'request failed'}`);
  return json.data as T;
}

async function folder(name: string): Promise<RawItem[]> {
  const data = await edge<{ item: { children: { results: RawItem[] } } | null }>(FOLDER_QUERY, {
    path: `${SERVICE_ROOT}/${name}`,
    language: 'en',
  });
  return data?.item?.children?.results ?? [];
}

/* ------------------------------------------------------------------------------------------------ field readers */

const fieldMap = (it: RawItem) => new Map(it.fields.map((f) => [f.name, f.jsonValue as Record<string, unknown> | null]));
const str = (v: unknown): string => {
  const x = (v as { value?: unknown } | null)?.value;
  return typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '';
};
const lines = (s: string) => s.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);
const lower = (s: string) => lines(s).map((x) => x.toLowerCase());

/** Sitecore date/datetime ("20261220T000000Z") → ISO, or null for an empty or min date. */
export function sitecoreDate(v: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(v || '');
  if (!m || m[1] === '0001') return null;
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
}

const image = (v: unknown): Img => {
  const x = (v as { value?: { src?: string; alt?: string; width?: string | number; height?: string | number } } | null)?.value;
  if (!x?.src) return null;
  return { src: x.src, alt: x.alt || '', width: Number(x.width) || undefined, height: Number(x.height) || undefined };
};

const link = (v: unknown): Link => {
  const x = (v as { value?: { href?: string; text?: string; linktype?: string; url?: string } } | null)?.value;
  const href = x?.href || x?.url || '';
  if (!href) return null;
  const external = /^https?:\/\//i.test(href);
  return { href: external ? href : `${PUBLIC_SITE_URL}${href.startsWith('/') ? '' : '/'}${href}`, text: x?.text || href, external };
};

const governance = (it: RawItem): Governance => ({
  itemId: it.id,
  itemName: it.name,
  template: it.template?.name || '',
  updated: sitecoreDate(it.updated?.value || ''),
  path: it.path || '',
});

const SEVERITIES = ['Critical', 'Warning', 'Advisory', 'Info'] as const;

function toAlert(it: RawItem): FieldAlert {
  const f = fieldMap(it);
  const sev = SEVERITIES.find((s) => s.toLowerCase() === str(f.get('Severity')).trim().toLowerCase()) ?? 'Info';
  return {
    ...governance(it),
    headline: str(f.get('Headline')) || it.name,
    severity: sev,
    summary: str(f.get('Summary')),
    body: str(f.get('Body')),
    action: str(f.get('Action Required')),
    regions: lines(str(f.get('Regions'))),
    serviceTypes: lower(str(f.get('Service Types'))),
    equipmentModels: lines(str(f.get('Equipment Models'))),
    from: sitecoreDate(str(f.get('Effective From'))),
    to: sitecoreDate(str(f.get('Effective To'))),
    requiresAck: str(f.get('Requires Acknowledgement')) === '1',
    image: image(f.get('Image')),
  };
}

function toPromo(v: unknown): WebPromo {
  const x = v as { id?: string; name?: string; fields?: Record<string, unknown> } | null;
  if (!x?.id) return null;
  const fl = x.fields || {};
  return { itemId: x.id, name: x.name || '', title: str(fl.Title), text: str(fl.Text), image: image(fl.Image) };
}

function toOffer(it: RawItem): Offer {
  const f = fieldMap(it);
  return {
    ...governance(it),
    headline: str(f.get('Headline')) || it.name,
    code: str(f.get('Offer Code')),
    value: str(f.get('Value')),
    description: str(f.get('Description')),
    eligibility: str(f.get('Eligibility')),
    disclaimer: str(f.get('Legal Disclaimer')),
    expires: sitecoreDate(str(f.get('Expires'))),
    serviceTypes: lower(str(f.get('Service Types'))),
    image: image(f.get('Image')),
    webPromo: toPromo(f.get('Web Promo')),
    customerLink: link(f.get('Customer Link')),
  };
}

function toProcedure(it: RawItem): Procedure {
  const f = fieldMap(it);
  const parts = str(f.get('Required Parts')).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const [code, ...rest] = l.split(/\s+/);
    return { code, name: rest.join(' ') };
  });
  const minutes = Number(str(f.get('Estimated Minutes')));
  return {
    ...governance(it),
    headline: str(f.get('Headline')) || it.name,
    serviceType: str(f.get('Service Type')).trim().toLowerCase(),
    summary: str(f.get('Summary')),
    steps: str(f.get('Steps')),
    safety: str(f.get('Safety Notes')),
    minutes: Number.isFinite(minutes) && minutes > 0 ? minutes : null,
    parts,
    image: image(f.get('Image')),
    video: link(f.get('Video')),
    customerArticle: link(f.get('Customer Article')),
  };
}

function toTalkTrack(it: RawItem): TalkTrack {
  const f = fieldMap(it);
  const offer = f.get('Recommended Offer') as { id?: string } | null;
  return {
    ...governance(it),
    topic: str(f.get('Topic')) || it.name,
    signalPaths: lower(str(f.get('Signal Paths'))),
    signalKeywords: lower(str(f.get('Signal Keywords'))),
    insight: str(f.get('Insight')),
    opening: str(f.get('Opening Line')),
    points: str(f.get('Talking Points')),
    avoid: str(f.get('Avoid Saying')),
    offerId: offer?.id ? offer.id.replace(/[{}-]/g, '').toUpperCase() : null,
  };
}

export const normId = (id: string) => id.replace(/[{}-]/g, '').toUpperCase();

/* ---------------------------------------------------------------------------------------------------- loaders */

/** Everything governed the app shows, in one round of (parallel) Edge calls. Never throws: errors come back in `error`. */
export async function governedContent(): Promise<GovernedContent> {
  const fetchedAt = new Date().toISOString();
  try {
    const [a, o, p, t] = await Promise.all([folder('Field Alerts'), folder('Offers'), folder('Procedures'), folder('Talk Tracks')]);
    return {
      alerts: a.map(toAlert),
      offers: o.map(toOffer),
      procedures: p.map(toProcedure),
      talkTracks: t.map(toTalkTrack),
      fetchedAt,
      mode: EDGE_MODE,
    };
  } catch (e) {
    return { alerts: [], offers: [], procedures: [], talkTracks: [], fetchedAt, mode: EDGE_MODE, error: (e as Error).message };
  }
}

/** Alerts in force now that apply to a job (region, service type, equipment); `all` = every alert in force. */
export function alertsFor(
  alerts: FieldAlert[],
  job?: { city?: string; state?: string; serviceType?: string; equipmentModels?: string[] },
  now = new Date()
): FieldAlert[] {
  const t = now.getTime();
  const rank = { Critical: 0, Warning: 1, Advisory: 2, Info: 3 } as const;
  return alerts
    .filter((a) => (!a.from || Date.parse(a.from) <= t) && (!a.to || Date.parse(a.to) >= t))
    .filter((a) => {
      if (!job) return true;
      const region = a.regions.length === 0 || a.regions.some((r) => /^all$/i.test(r) || (job.city && r.toLowerCase().includes(job.city.toLowerCase())));
      const service = a.serviceTypes.length === 0 || !job.serviceType || a.serviceTypes.includes(job.serviceType);
      const equipment = a.equipmentModels.length === 0 ||
        (job.equipmentModels ?? []).some((m) => a.equipmentModels.some((x) => m.toLowerCase().includes(x.toLowerCase())));
      // An equipment alert applies when the equipment matches, whatever the job's service type.
      return a.equipmentModels.length ? equipment && region : region && service;
    })
    .sort((x, y) => rank[x.severity] - rank[y.severity]);
}

export const offerById = (offers: Offer[], id: string | null) => (id ? offers.find((o) => normId(o.itemId) === normId(id)) ?? null : null);

export function offersInForce(offers: Offer[], now = new Date()) {
  return offers.filter((o) => !o.expires || Date.parse(o.expires) >= now.getTime());
}
