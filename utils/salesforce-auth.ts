import { APIRequestContext, expect } from '@playwright/test';
import { requireEnv } from './env';

export interface SalesforceSession {
  accessToken: string;
  instanceUrl: string;
  /** Space-separated OAuth scopes granted to the token (not a secret). */
  scope?: string;
}

/**
 * OAuth 2.0 Client Credentials flow against the External Client App "Playwright Tests".
 * No username/password and no MFA prompt: the token belongs to the app's "run as" user.
 */
export async function fetchSession(request: APIRequestContext): Promise<SalesforceSession> {
  const instanceUrl = requireEnv('SF_INSTANCE_URL');
  const res = await request.post(`${instanceUrl}/services/oauth2/token`, {
    form: {
      grant_type: 'client_credentials',
      client_id: requireEnv('SF_CLIENT_ID'),
      client_secret: requireEnv('SF_CLIENT_SECRET'),
    },
  });
  expect(res.ok(), `Token request failed (${res.status()}): ${await res.text()}`).toBeTruthy();
  const body = await res.json();
  return { accessToken: body.access_token, instanceUrl: body.instance_url ?? instanceUrl, scope: body.scope };
}

/** URL that turns an access token into a browser session and lands on `retPath`. */
export function frontdoorUrl(session: SalesforceSession, retPath: string): string {
  const sid = encodeURIComponent(session.accessToken);
  return `${session.instanceUrl}/secur/frontdoor.jsp?sid=${sid}&retURL=${encodeURIComponent(retPath)}`;
}
