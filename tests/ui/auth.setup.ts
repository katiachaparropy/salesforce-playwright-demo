import { test as setup, expect } from '@playwright/test';
import { requireEnv } from '../../utils/env';

const authFile = 'playwright/.auth/user.json';

/**
 * Logs in once through the Salesforce login page and saves the session (cookies) for all UI tests.
 * The automation user must be exempt from MFA (permission "Waive Multi-Factor Authentication for Exempt Users").
 */
setup('log in and save session', async ({ page }) => {
  await page.goto(`${requireEnv('SF_INSTANCE_URL')}/`);
  await page.getByLabel('Username').fill(requireEnv('SF_USERNAME'));
  await page.getByLabel('Password').fill(requireEnv('SF_PASSWORD'));
  await page.getByRole('button', { name: 'Log In' }).click();

  const home = page.waitForURL(/lightning\.force\.com\/lightning\//, { timeout: 60_000 });
  try {
    await home;
  } catch {
    // Report where login stopped (title and path only; never the URL query).
    const here = new URL(page.url());
    throw new Error(`Login did not reach Lightning. Stopped at ${here.origin}${here.pathname} (title: "${await page.title()}"). ` +
      'A "Verify Your Identity" title means MFA or device activation was requested.');
  }
  await expect(page).toHaveURL(/lightning/);
  await page.context().storageState({ path: authFile });
});
