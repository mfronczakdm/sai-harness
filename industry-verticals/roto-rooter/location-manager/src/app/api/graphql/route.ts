import { NextResponse } from 'next/server';
import { experimental_createXMCClient } from '@sitecore-marketplace-sdk/xmc';

/**
 * Custom authorization: runs one Authoring GraphQL operation AS THE SIGNED-IN USER.
 * The browser sends the user's Sitecore token (Auth0, see src/lib/userAuth.ts) as a bearer token; this route passes it
 * to the Marketplace SDK's experimental XMC client, so Sitecore applies that user's roles and item security.
 * The route holds no secret of its own: without a user token it refuses.
 */
export async function POST(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (!token) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { contextId?: string; query?: string; variables?: Record<string, unknown> }
    | null;
  if (!body?.contextId || !body.query) return NextResponse.json({ error: 'contextId and query are required.' }, { status: 400 });

  try {
    const xmc = await experimental_createXMCClient({ getAccessToken: async () => token });
    const res = (await xmc.authoring.graphql({
      query: { sitecoreContextId: body.contextId },
      body: { query: body.query, variables: body.variables ?? {} },
    })) as { data?: unknown; error?: unknown; response?: Response };
    const status = res.response?.status ?? (res.error ? 502 : 200);
    if (res.error && !res.data) {
      const msg = typeof res.error === 'string' ? res.error : JSON.stringify(res.error).slice(0, 400);
      return NextResponse.json({ error: msg }, { status: status >= 400 ? status : 502 });
    }
    return NextResponse.json(res.data ?? {}, { status: status >= 400 ? status : 200 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
