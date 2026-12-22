import { NextRequest, NextResponse } from 'next/server';
import { activityFor, addEvent, clearLive, STORE_MODE } from '@/lib/events';
import { governedContent, type TalkTrack } from '@/lib/edge';
import { interestsFrom } from '@/lib/insights';

/**
 * Customer activity events.
 *   POST   { customer, type, path?, title?, text? }   from the public website (CORS: EVENTS_ALLOWED_ORIGINS)
 *   GET    ?customer=frank-thomas[&interests=1]        seeded + live events (and the governed interests they point to)
 *   DELETE ?customer=frank-thomas                      clear the live events (reset between demos)
 */

export const dynamic = 'force-dynamic';

const allowed = () => (process.env.EVENTS_ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean);

function cors(req: NextRequest) {
  const origin = req.headers.get('origin') || '';
  const list = allowed();
  const ok = list.includes('*') || list.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin || '*' : list[0] || '',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cors(req) });
}

export async function POST(req: NextRequest) {
  const headers = cors(req);
  let body: Record<string, unknown> = {};
  try {
    // sendBeacon posts text/plain; fetch posts JSON. Both carry a JSON body.
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400, headers });
  }
  const ev = await addEvent(body).catch(() => null);
  if (!ev) return NextResponse.json({ error: 'invalid event' }, { status: 400, headers });
  return NextResponse.json({ ok: true, id: ev.id, store: STORE_MODE }, { headers });
}

// Talk Track rules change rarely; a short cache keeps the 8-second polling light on Edge.
let tracksCache: { at: number; tracks: TalkTrack[] } | null = null;
async function talkTracks() {
  if (tracksCache && Date.now() - tracksCache.at < 20_000) return tracksCache.tracks;
  const c = await governedContent();
  if (!c.error) tracksCache = { at: Date.now(), tracks: c.talkTracks };
  return c.talkTracks;
}

export async function GET(req: NextRequest) {
  const headers = cors(req);
  const customer = (req.nextUrl.searchParams.get('customer') || '').toLowerCase();
  if (!customer) return NextResponse.json({ error: 'customer is required' }, { status: 400, headers });
  const events = await activityFor(customer);
  if (!req.nextUrl.searchParams.get('interests')) return NextResponse.json({ events, store: STORE_MODE }, { headers });
  const interests = interestsFrom(events, await talkTracks()).map((i) => ({
    topic: i.track.topic, insight: i.track.insight, opening: i.track.opening, points: i.track.points, avoid: i.track.avoid,
    strength: i.strength, score: i.score, evidenceIds: i.evidence.map((e) => e.id), updated: i.track.updated, offerId: i.track.offerId,
  }));
  return NextResponse.json({ events, interests, store: STORE_MODE }, { headers });
}

export async function DELETE(req: NextRequest) {
  const headers = cors(req);
  const customer = (req.nextUrl.searchParams.get('customer') || '').toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(customer)) return NextResponse.json({ error: 'customer is required' }, { status: 400, headers });
  await clearLive(customer);
  return NextResponse.json({ ok: true }, { headers });
}
