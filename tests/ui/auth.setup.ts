import { test as setup, expect } from '@playwright/test';
import { authenticator } from 'otplib';
import { requireEnv } from '../../utils/env';

const authFile = 'playwright/.auth/user.json';

/**
 * Logs in once through the Salesforce login page and saves the session (cookies) for all UI tests.
 * If Salesforce asks for MFA, the 6-digit TOTP code is generated from SF_MFA_SECRET (authenticator app secret key).
 */
setup('log in and save session', async ({ page }) => {
  await page.goto(`${requireEnv('SF_INSTANCE_URL')}/`);
  await page.getByLabel('Username').fill(requireEnv('SF_USERNAME'));
  await page.getByLabel('Password').fill(requireEnv('SF_PASSWORD'));
  await page.getByRole('button', { name: 'Log In' }).click();

  // Two possible outcomes: straight to Lightning, or an MFA code prompt.
  const lightning = page.waitForURL(/lightning\.force\.com\/lightning\//, { timeout: 60_000 }).then(() => 'home' as const);
  const codeInput = page.getByLabel('Verification Code');
  const mfa = codeInput.waitFor({ state: 'visible', timeout: 60_000 }).then(() => 'mfa' as const);
  const outcome = await Promise.race([lightning, mfa]).catch(async () => {
    const here = new URL(page.url());
    throw new Error(`Login stopped at ${here.origin}${here.pathname} (title: "${await page.title()}"): neither Lightning nor an MFA prompt appeared.`);
  });

  if (outcome === 'mfa') {
    if (!process.env.SF_MFA_SECRET) {
      throw new Error('Salesforce asked for a verification code but SF_MFA_SECRET is not set.');
    }
    await codeInput.fill(authenticator.generate(requireEnv('SF_MFA_SECRET').replace(/\s+/g, '')));
    await page.getByRole('button', { name: 'Verify' }).click();
    await page.waitForURL(/lightning\.force\.com\/lightning\//, { timeout: 60_000 }).catch(async () => {
      const here = new URL(page.url());
      throw new Error(`MFA code was not accepted. Stopped at ${here.origin}${here.pathname} (title: "${await page.title()}"). ` +
        'A "Verify Your Identity" email code (new IP) is different from MFA: add a trusted IP range or use a different approach.');
    });
  }
  await expect(page).toHaveURL(/lightning/);
  await page.context().storageState({ path: authFile });
});
