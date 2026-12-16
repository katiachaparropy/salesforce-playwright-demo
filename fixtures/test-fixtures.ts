import { test as base, APIRequestContext, expect } from '@playwright/test';
import { SalesforceApi } from '../utils/salesforce-api';
import { fetchSession, frontdoorUrl, SalesforceSession } from '../utils/salesforce-auth';
import { cleanupByPrefix, uniquePrefix } from '../utils/test-data';
import { LeadPage } from '../pages/LeadPage';
import { LeadConvertPage } from '../pages/LeadConvertPage';
import { OpportunityPage } from '../pages/OpportunityPage';

type TestFixtures = {
  /** Unique "QA-<timestamp>-<rand>" prefix; every record the test creates must start with it. Swept after the test. */
  prefix: string;
  leadPage: LeadPage;
  leadConvertPage: LeadConvertPage;
  opportunityPage: OpportunityPage;
};

type WorkerFixtures = {
  /** OAuth 2.0 Client Credentials token, fetched once per worker. */
  session: SalesforceSession;
  /** Authenticated REST client bound to the session. */
  sf: SalesforceApi;
  sfRequest: APIRequestContext;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  session: [
    async ({ playwright }, use) => {
      const anonymous = await playwright.request.newContext();
      const session = await fetchSession(anonymous);
      await anonymous.dispose();
      await use(session);
    },
    { scope: 'worker' },
  ],

  sfRequest: [
    async ({ playwright, session }, use) => {
      const ctx = await playwright.request.newContext({
        baseURL: session.instanceUrl,
        extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}`, Accept: 'application/json' },
      });
      await use(ctx);
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],

  sf: [async ({ sfRequest }, use) => use(new SalesforceApi(sfRequest)), { scope: 'worker' }],

  prefix: async ({ sf }, use) => {
    const prefix = uniquePrefix();
    await use(prefix);
    const problems = await cleanupByPrefix(sf, prefix);
    expect(problems, `Cleanup left records behind for ${prefix}`).toEqual([]);
  },

  // UI: skip the login screen by exchanging the access token for a browser session (frontdoor.jsp).
  page: async ({ page, session }, use) => {
    await page.goto(frontdoorUrl(session, '/lightning/page/home'));
    try {
      await page.waitForURL(/lightning\.force\.com\/lightning\//, { timeout: 20_000 });
    } catch {
      // Report where frontdoor ended up (path only: the URL query may carry the session id).
      const here = new URL(page.url());
      throw new Error(`frontdoor login did not reach Lightning. Stuck at ${here.origin}${here.pathname} (title: "${await page.title()}"). Token scopes: "${session.scope ?? 'unknown'}"`);
    }
    await use(page);
  },

  leadPage: async ({ page }, use) => use(new LeadPage(page)),
  leadConvertPage: async ({ page }, use) => use(new LeadConvertPage(page)),
  opportunityPage: async ({ page }, use) => use(new OpportunityPage(page)),
});

export { expect } from '@playwright/test';
