import { test, expect } from '../../fixtures/test-fixtures';
import { API_VERSION } from '../../utils/salesforce-api';
import { requireEnv } from '../../utils/env';

test.describe('Authentication (OAuth 2.0 Client Credentials)', () => {
  test('issues a bearer token without any login screen @smoke', async ({ session }) => {
    expect(session.accessToken).toBeTruthy();
    expect(session.instanceUrl).toMatch(/^https:\/\//);
  });

  test('the token can call the REST API @smoke', async ({ sfRequest }) => {
    const res = await sfRequest.get(`/services/data/${API_VERSION}/limits`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toHaveProperty('DailyApiRequests');
  });

  test('rejects a wrong client secret', async ({ playwright }) => {
    const anonymous = await playwright.request.newContext();
    const res = await anonymous.post(`${requireEnv('SF_INSTANCE_URL')}/services/oauth2/token`, {
      form: { grant_type: 'client_credentials', client_id: requireEnv('SF_CLIENT_ID'), client_secret: 'definitely-wrong' },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBe('invalid_client');
    await anonymous.dispose();
  });

  test('rejects an invalid access token', async ({ playwright }) => {
    const ctx = await playwright.request.newContext({
      baseURL: requireEnv('SF_INSTANCE_URL'),
      extraHTTPHeaders: { Authorization: 'Bearer invalid-token' },
    });
    const res = await ctx.get(`/services/data/${API_VERSION}/limits`);
    expect(res.status()).toBe(401);
    expect((await res.json())[0].errorCode).toBe('INVALID_SESSION_ID');
    await ctx.dispose();
  });
});
