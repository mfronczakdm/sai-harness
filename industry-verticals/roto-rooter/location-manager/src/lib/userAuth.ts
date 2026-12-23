'use client';

import { createAuth0Client, type Auth0Client } from '@auth0/auth0-spa-js';

/**
 * Custom authorization (Auth0, provided by Sitecore): signs the Cloud Portal user in and returns THEIR Sitecore token,
 * so Authoring calls run as that user and Sitecore item security applies. Same parameters as the Marketplace SDK
 * quick start with custom auth (organization_id, tenant_id, product_codes = mkp_<app id>).
 *
 * Turned on by NEXT_PUBLIC_AUTH0_CLIENT_ID + NEXT_PUBLIC_SITECORE_APP_ID (the SPA client credentials and the app id
 * from App studio). Without them the app keeps the built-in authorization (an admin app client: no item security).
 */
export const AUTH = {
  domain: (process.env.NEXT_PUBLIC_AUTH0_DOMAIN || 'https://auth.sitecorecloud.io').replace(/^https?:\/\//, '').replace(/\/$/, ''),
  clientId: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || '',
  audience: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || 'https://api-webapp.sitecorecloud.io',
  scope: process.env.NEXT_PUBLIC_AUTH0_SCOPE || 'openid profile email offline_access',
  appId: process.env.NEXT_PUBLIC_SITECORE_APP_ID || '',
  baseUrl: process.env.NEXT_PUBLIC_APP_BASE_URL || '',
};

export const customAuthEnabled = (): boolean => Boolean(AUTH.clientId && AUTH.appId);

export type AuthScope = { organizationId: string; tenantId: string };

const SCOPE_KEY = 'lm.authScope';
const RETURN_KEY = 'lm.returnHash';

/** Org and Marketplace app tenant: from the app context, else the launch URL, else the last sign-in (after the redirect back). */
export function resolveScope(ctx: { organizationId?: string; MarketplaceAppTenantId?: string; marketplaceAppTenantId?: string } | undefined): AuthScope | null {
  const url = new URLSearchParams(window.location.search);
  let saved: Partial<AuthScope> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(SCOPE_KEY) || '{}');
  } catch {
    saved = {};
  }
  const organizationId = ctx?.organizationId || url.get('organizationId') || saved.organizationId || '';
  const tenantId = ctx?.MarketplaceAppTenantId || ctx?.marketplaceAppTenantId || url.get('marketplaceAppTenantId') || saved.tenantId || '';
  if (!organizationId || !tenantId) return null;
  sessionStorage.setItem(SCOPE_KEY, JSON.stringify({ organizationId, tenantId }));
  return { organizationId, tenantId };
}

let client: Promise<Auth0Client> | null = null;

function auth0(scope: AuthScope): Promise<Auth0Client> {
  client ??= createAuth0Client({
    domain: AUTH.domain,
    clientId: AUTH.clientId,
    cacheLocation: 'localstorage',
    useRefreshTokens: true,
    authorizationParams: {
      audience: AUTH.audience,
      scope: AUTH.scope,
      redirect_uri: AUTH.baseUrl || window.location.origin,
      organization_id: scope.organizationId,
      tenant_id: scope.tenantId,
      product_codes: `mkp_${AUTH.appId}`,
    },
  });
  return client;
}

/**
 * Returns the user's access token. Handles the redirect back from Auth0 (code + state in the URL); when there is no
 * session yet, redirects to the Sitecore sign-in and never resolves (the page reloads on return).
 */
export async function getUserToken(scope: AuthScope): Promise<string> {
  const a = await auth0(scope);
  // One session per organization: a token from another org would answer 401 here.
  const last = localStorage.getItem('lm.authOrg');
  if (last && last !== scope.organizationId) await a.logout({ openUrl: false });
  localStorage.setItem('lm.authOrg', scope.organizationId);
  const params = new URLSearchParams(window.location.search);
  if (params.has('code') && params.has('state')) {
    await a.handleRedirectCallback();
    const back = sessionStorage.getItem(RETURN_KEY) || '';
    sessionStorage.removeItem(RETURN_KEY);
    window.history.replaceState({}, document.title, window.location.pathname + back);
  }
  const extra = { organization_id: scope.organizationId, tenant_id: scope.tenantId };
  try {
    const token = await a.getTokenSilently({ authorizationParams: extra });
    if (!token) throw Object.assign(new Error('No token'), { error: 'login_required' });
    return token;
  } catch (e) {
    const code = (e as { error?: string }).error;
    if (code === 'login_required' || code === 'consent_required' || code === 'missing_refresh_token' || code === 'invalid_grant') {
      sessionStorage.setItem(RETURN_KEY, window.location.hash);
      await a.loginWithRedirect({ authorizationParams: extra });
      return new Promise<string>(() => {}); // navigating away
    }
    throw e;
  }
}

/** Forget the session (for example after a 401 in another organization). */
export async function signOutLocal(scope: AuthScope): Promise<void> {
  const a = await auth0(scope);
  await a.logout({ openUrl: false });
}
