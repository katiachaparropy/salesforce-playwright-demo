import { test } from '@playwright/test';
import { requireEnv } from '../../utils/env';

// TEMPORARY diagnostic: which scopes does the Client Credentials flow actually grant? (never prints the token)
for (const scope of [undefined, 'api web full', 'web', 'full']) {
  test(`probe scope=${scope ?? '(none)'}`, async ({ playwright }) => {
    const ctx = await playwright.request.newContext();
    const res = await ctx.post(`${requireEnv('SF_INSTANCE_URL')}/services/oauth2/token`, {
      form: {
        grant_type: 'client_credentials',
        client_id: requireEnv('SF_CLIENT_ID'),
        client_secret: requireEnv('SF_CLIENT_SECRET'),
        ...(scope ? { scope } : {}),
      },
    });
    const body = await res.json();
    throw new Error(`PROBE scope=${scope ?? '(none)'} -> HTTP ${res.status()} granted="${body.scope ?? ''}" error="${body.error ?? ''}" desc="${body.error_description ?? ''}"`);
  });
}
