'use client';

import { ClientSDK } from '@sitecore-marketplace-sdk/client';
import type { ApplicationContext } from '@sitecore-marketplace-sdk/client';
import { XMC } from '@sitecore-marketplace-sdk/xmc';
import { customAuthEnabled, getUserToken, resolveScope } from './userAuth';

/** Runs one Authoring GraphQL operation and returns its `data`; throws with the GraphQL error messages. */
export type Gql = <T = Record<string, unknown>>(query: string, variables?: Record<string, unknown>) => Promise<T>;

export type Environment = { contextId: string; name: string };

export type Connection = {
  mode: 'marketplace' | 'dev';
  /** Whose rights the calls run with: 'user' = custom authorization (the signed-in user), 'app' = built-in authorization or dev (an admin client). */
  auth: 'user' | 'app';
  environments: Environment[];
  user?: { name?: string; email?: string };
  /** A GraphQL runner bound to one environment (its preview context id: authoring reads and writes master). */
  gqlFor: (contextId: string) => Gql;
};

const inIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin parent: we are framed
  }
};

/** The GraphQL response inside whatever envelope the host returns ({ data, error } of the request, or the body itself). */
function unwrap(res: unknown): { data?: Record<string, unknown>; errors?: { message?: string }[] } {
  const r = res as Record<string, unknown> | undefined;
  if (r?.error) throw new Error(typeof r.error === 'string' ? r.error : JSON.stringify(r.error).slice(0, 300));
  const inner = r?.data as Record<string, unknown> | undefined;
  if (inner && ('data' in inner || 'errors' in inner)) return inner as never;
  return (r ?? {}) as never;
}

function gqlResult<T>(body: { data?: Record<string, unknown>; errors?: { message?: string }[] }): T {
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).filter(Boolean).join('; ') || 'GraphQL error');
  if (!body.data) throw new Error('Sitecore returned no data.');
  return body.data as T;
}

let marketplace: Promise<Connection> | null = null;

async function connectMarketplace(): Promise<Connection> {
  const client = await ClientSDK.init({ target: window.parent, modules: [XMC] });
  const ctx = (await client.query('application.context')).data as ApplicationContext | undefined;
  const access = ctx?.resourceAccess ?? ctx?.resources ?? [];
  const environments: Environment[] = access
    .filter((r) => r?.context?.preview)
    .map((r) => ({ contextId: r.context.preview, name: r.tenantDisplayName || r.tenantName || r.tenantId }));
  let user: Connection['user'];
  try {
    const u = (await client.query('host.user')).data as { name?: string; email?: string } | undefined;
    user = u ? { name: u.name, email: u.email } : undefined;
  } catch {
    user = undefined;
  }
  if (customAuthEnabled()) {
    // Custom authorization: every call runs as the signed-in user (their roles and item security).
    const scope = resolveScope(ctx as never);
    if (!scope) throw new Error('NO_AUTH_SCOPE');
    await getUserToken(scope); // signs in (redirect) before the app loads anything
    return {
      mode: 'marketplace',
      auth: 'user',
      environments,
      user,
      gqlFor: (contextId) => async (query, variables) => {
        const token = await getUserToken(scope);
        const r = await fetch('/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ contextId, query, variables: variables ?? {} }),
        });
        const body = await r.json().catch(() => ({}));
        if (r.status === 401) throw new Error('Your Sitecore session has expired. Reload the app to sign in again.');
        if (!r.ok && !body?.errors) throw new Error(body?.error || `HTTP ${r.status}`);
        return gqlResult(body);
      },
    };
  }
  return {
    mode: 'marketplace',
    auth: 'app',
    environments,
    user,
    gqlFor: (contextId) => async (query, variables) => {
      const res = await client.mutate('xmc.authoring.graphql', {
        params: { query: { sitecoreContextId: contextId }, body: { query, variables: variables ?? {} } },
      });
      return gqlResult(unwrap(res));
    },
  };
}

function connectDev(): Connection {
  return {
    mode: 'dev',
    auth: 'app',
    environments: [{ contextId: 'dev', name: 'Local development' }],
    gqlFor: () => async (query, variables) => {
      const r = await fetch('/api/dev-graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: variables ?? {} }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok && !body?.errors) throw new Error(body?.error || `HTTP ${r.status}`);
      return gqlResult(body);
    },
  };
}

/**
 * Connects to Sitecore. Inside Cloud Portal (framed): the Marketplace SDK. Opened directly on localhost: the dev route,
 * when the server has RR_DEV_DIRECT=true; otherwise an error that tells the user to open the app from Cloud Portal.
 */
export async function connect(): Promise<Connection> {
  if (inIframe()) {
    marketplace ??= connectMarketplace().catch((e) => {
      marketplace = null;
      throw e;
    });
    return marketplace;
  }
  const probe = await fetch('/api/dev-graphql').then((r) => r.json()).catch(() => ({ enabled: false }));
  if (probe?.enabled) return connectDev();
  throw new Error('NOT_IN_PORTAL');
}
