import { NextRequest, NextResponse } from 'next/server';
import scConfig from 'sitecore.config';
import { findLocation } from 'lib/rr-locations-server';

/**
 * GET /api/locations?q=<ZIP, city or state>&site=<site>&locale=<locale>
 * Finds the Roto-Rooter location whose Location Page (template Pages/Location Page, under Home) serves the query
 * (lib/rr-locations-server). Returns the record's city, state, phone, page and links, or 404.
 */

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const q = (req.nextUrl.searchParams.get('q') || '').slice(0, 100);
  const site = req.nextUrl.searchParams.get('site') || scConfig.defaultSite || '';
  const language = req.nextUrl.searchParams.get('locale') || scConfig.defaultLanguage || 'en';
  if (!q.trim() || !site) return NextResponse.json({ error: 'q and site are required' }, { status: 400 });
  try {
    const loc = await findLocation(q, site, language);
    if (!loc) return NextResponse.json({ found: false }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json(loc, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[api/locations]', (e as Error).message);
    return NextResponse.json({ error: 'location lookup failed' }, { status: 502 });
  }
}
