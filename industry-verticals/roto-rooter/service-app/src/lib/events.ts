/**
 * Digital activity: what a customer did with SitecoreAI-delivered experiences (pages viewed, FLO questions, offers
 * clicked, online booking). Server only.
 *
 * Two sources, merged:
 *  - SEEDED history (below), so the briefing is rich from the first demo click. Sample data.
 *  - LIVE events posted by the public website (POST /api/events) while the SE browses it as the customer
 *    (rotorooter site: ?demoAs=frank-thomas). Stored in Upstash Redis / Vercel KV when configured (REST API, no
 *    dependency), else in this server's memory (enough for `npm run dev`).
 */

export type ActivityType = 'page_view' | 'flo_question' | 'offer_click' | 'link_click' | 'booking' | 'search';
export type ActivityEvent = {
  id: string; customer: string; type: ActivityType; at: string; path?: string; title?: string; text?: string;
  channel: 'web' | 'flo' | 'email' | 'app'; source: 'seed' | 'live';
};

const KEY = (c: string) => `rr:activity:${c}`;
const MAX = 200;

const ago = (days: number, hours = 0) => new Date(Date.now() - (days * 24 + hours) * 3600_000).toISOString();

function seed(customer: string): ActivityEvent[] {
  const mk = (i: number, e: Omit<ActivityEvent, 'id' | 'customer' | 'source'>): ActivityEvent => ({ id: `seed-${customer}-${i}`, customer, source: 'seed', ...e });
  if (customer === 'frank-thomas') {
    return [
      mk(1, { type: 'page_view', at: ago(9, 3), path: '/cincinnati', title: 'Plumber in Cincinnati, OH', channel: 'web' }),
      mk(2, { type: 'page_view', at: ago(6, 5), path: '/frozen-pipes', title: 'Frozen & Burst Pipe Repair', channel: 'web' }),
      mk(3, { type: 'offer_click', at: ago(6, 5), path: '/frozen-pipes', title: 'Deep-Freeze Savings', text: 'VIEW COUPONS', channel: 'web' }),
      mk(10, { type: 'page_view', at: ago(4, 6), path: '/blog/water-heater-runs-out-of-hot-water', title: 'Why Your Water Heater Runs Out of Hot Water So Quickly', channel: 'web' }),
      mk(11, { type: 'page_view', at: ago(4, 5), path: '/blog/common-water-heater-problems', title: 'Common Water Heater Problems and How to Fix Them', channel: 'web' }),
      mk(4, { type: 'flo_question', at: ago(3, 2), text: 'How long do gas water heaters usually last?', channel: 'flo' }),
      mk(12, { type: 'page_view', at: ago(3, 2), path: '/blog/when-to-replace-a-water-heater', title: 'When to Replace a Water Heater', channel: 'web' }),
      mk(13, { type: 'page_view', at: ago(3, 1), path: '/blog/tankless-vs-tank-water-heaters', title: 'Tankless vs. Conventional Water Heaters', channel: 'web' }),
      mk(5, { type: 'flo_question', at: ago(3, 2), text: 'Is it worth repairing a 13 year old water heater or should I replace it? Is tankless better?', channel: 'flo' }),
      mk(6, { type: 'page_view', at: ago(3, 1), path: '/plumbing', title: 'Plumbing Services', channel: 'web' }),
      mk(7, { type: 'flo_question', at: ago(1, 14), text: 'Do you offer financing for a new water heater?', channel: 'flo' }),
      mk(8, { type: 'link_click', at: ago(1, 14), path: 'https://www.rotorooter.com/financing/', title: 'Financing options', channel: 'flo' }),
      mk(9, { type: 'booking', at: ago(0, 13), path: '/cincinnati', title: 'Scheduled online: no hot water', text: 'Pilot light will not stay lit', channel: 'web' }),
    ];
  }
  if (customer === 'dana-whitfield') {
    return [
      mk(1, { type: 'page_view', at: ago(12), path: '/blog/how-to-unclog-a-kitchen-sink', title: 'How to Unclog a Kitchen Sink', channel: 'web' }),
      mk(2, { type: 'page_view', at: ago(4), path: '/blog/how-to-clean-a-garbage-disposal', title: 'How to Clean a Garbage Disposal', channel: 'web' }),
      mk(3, { type: 'flo_question', at: ago(4), text: 'Why does my kitchen sink keep clogging?', channel: 'flo' }),
    ];
  }
  return [];
}

/* ---------------------------------------------------------------------------------------------------- storage */

const redisUrl = () => (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
const redisToken = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
export const STORE_MODE = redisUrl() && redisToken() ? 'redis' : 'memory';

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const res = await fetch(redisUrl(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${redisToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const j = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!res.ok || j.error) throw new Error(`Redis: ${j.error || res.status}`);
  return j.result;
}

const g = globalThis as unknown as { __rrActivity?: Map<string, ActivityEvent[]> };
const memory = (g.__rrActivity ??= new Map());

const TYPES: ActivityType[] = ['page_view', 'flo_question', 'offer_click', 'link_click', 'booking', 'search'];
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : undefined);

/** Validates and stores one event from the website. Returns the stored event, or null when it is not acceptable. */
export async function addEvent(raw: Record<string, unknown>): Promise<ActivityEvent | null> {
  const customer = String(raw.customer || '').toLowerCase();
  const type = raw.type as ActivityType;
  if (!/^[a-z0-9-]{2,40}$/.test(customer) || !TYPES.includes(type)) return null;
  const ev: ActivityEvent = {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    customer, type, at: new Date().toISOString(),
    path: clip(raw.path, 300), title: clip(raw.title, 200), text: clip(raw.text, 500),
    channel: type === 'flo_question' ? 'flo' : 'web', source: 'live',
  };
  if (STORE_MODE === 'redis') {
    await redis(['LPUSH', KEY(customer), JSON.stringify(ev)]);
    await redis(['LTRIM', KEY(customer), 0, MAX - 1]);
  } else {
    memory.set(customer, [ev, ...(memory.get(customer) ?? [])].slice(0, MAX));
  }
  return ev;
}

export async function liveEvents(customer: string): Promise<ActivityEvent[]> {
  if (STORE_MODE === 'redis') {
    try {
      const rows = ((await redis(['LRANGE', KEY(customer), 0, MAX - 1])) as string[]) ?? [];
      return rows.map((r) => JSON.parse(r) as ActivityEvent);
    } catch {
      return [];
    }
  }
  return memory.get(customer) ?? [];
}

export async function clearLive(customer: string) {
  if (STORE_MODE === 'redis') await redis(['DEL', KEY(customer)]);
  else memory.delete(customer);
}

/** Seeded + live events for a customer, newest first. */
export async function activityFor(customer: string | null): Promise<ActivityEvent[]> {
  if (!customer) return [];
  const all = [...(await liveEvents(customer)), ...seed(customer)];
  return all.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
