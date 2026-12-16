import { APIRequestContext, expect } from '@playwright/test';
import { createSign } from 'crypto';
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

const b64url = (input: string | Buffer): string => Buffer.from(input).toString('base64url');

/**
 * OAuth 2.0 JWT Bearer flow: the test signs a short-lived JWT with its private key and exchanges it for a token.
 * No password, no MFA prompt. Unlike Client Credentials, the token carries the app's `web`/`full` scopes,
 * so it can open the Lightning UI through frontdoor.jsp.
 */
export async function fetchJwtSession(request: APIRequestContext): Promise<SalesforceSession> {
  const instanceUrl = requireEnv('SF_INSTANCE_URL');
  // Salesforce accepts the My Domain URL or the generic login host as audience/endpoint; try both if one is rejected.
  const endpoints = [instanceUrl, 'https://login.salesforce.com'];
  const failures: string[] = [];

  for (const endpoint of endpoints) {
    const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = b64url(JSON.stringify({
      iss: requireEnv('SF_CLIENT_ID'),
      sub: requireEnv('SF_USERNAME'),
      aud: endpoint,
      exp: Math.floor(Date.now() / 1000) + 180,
    }));
    const signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(requireEnv('SF_JWT_PRIVATE_KEY'));
    const res = await request.post(`${endpoint}/services/oauth2/token`, {
      form: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${b64url(signature)}` },
    });
    if (res.ok()) {
      const body = await res.json();
      return { accessToken: body.access_token, instanceUrl: body.instance_url ?? instanceUrl, scope: body.scope };
    }
    failures.push(`${new URL(endpoint).host} -> HTTP ${res.status()} ${await res.text()}`);
  }
  throw new Error(`JWT token request failed: ${failures.join(' | ')}`);
}

/** URL that turns an access token into a browser session and lands on `retPath`. */
export function frontdoorUrl(session: SalesforceSession, retPath: string): string {
  const sid = encodeURIComponent(session.accessToken);
  return `${session.instanceUrl}/secur/frontdoor.jsp?sid=${sid}&retURL=${encodeURIComponent(retPath)}`;
}
