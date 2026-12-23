import { NextResponse, type NextRequest } from 'next/server';

/**
 * Local development only: lets the app run at http://localhost:3030 outside Cloud Portal by calling Authoring GraphQL
 * with an automation client (server side). Off unless LM_DEV_DIRECT=true, and it answers localhost requests only.
 * Inside Cloud Portal the app never calls this route: the Marketplace SDK authorises calls as the signed-in user.
 */
const enabled = () => process.env.LM_DEV_DIRECT === 'true';

const isLocal = (req: NextRequest) => {
  const host = (req.headers.get('host') || '').split(':')[0];
  return host === 'localhost' || host === '127.0.0.1';
};

let token: { value: string; expires: number } | null = null;

async function bearer(): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const auth = (process.env.SITECORE_AUTH_HOST || 'https://auth.sitecorecloud.io').replace(/\/+$/, '');
  const r = await fetch(`${auth}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.SITECORE_AUTOMATION_CLIENT_ID || '',
      client_secret: process.env.SITECORE_AUTOMATION_CLIENT_SECRET || '',
      grant_type: 'client_credentials',
      audience: 'https://api.sitecorecloud.io',
    }),
  });
  if (!r.ok) throw new Error(`token request failed: HTTP ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in?: number };
  token = { value: j.access_token, expires: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return token.value;
}

export async function GET(req: NextRequest) {
  return NextResponse.json({ enabled: enabled() && isLocal(req) });
}

export async function POST(req: NextRequest) {
  if (!enabled() || !isLocal(req)) return NextResponse.json({ error: 'Not available.' }, { status: 404 });
  const cm = (process.env.SITECORE_CM_HOST || '').replace(/\/+$/, '');
  if (!cm) return NextResponse.json({ error: 'SITECORE_CM_HOST is not set.' }, { status: 500 });
  try {
    const { query, variables } = await req.json();
    const r = await fetch(`${cm}/sitecore/api/authoring/graphql/v1/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await bearer()}` },
      body: JSON.stringify({ query, variables }),
    });
    const body = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
    return NextResponse.json(body, { status: r.ok ? 200 : r.status });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
