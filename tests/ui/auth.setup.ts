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
  await page.locator('#username').fill(requireEnv('SF_USERNAME'));
  // Identifier-first login: the password field only appears after the username step. Classic login shows it already.
  if (!(await page.locator('#password').isVisible())) {
    await page.locator('#Login').click();
  }
  try {
    await page.locator('#password').fill(requireEnv('SF_PASSWORD'), { timeout: 20_000 });
  } catch {
    // Describe the screen we are on (no values, no URL query) so the failure is actionable.
    const here = new URL(page.url());
    const buttons = await page.getByRole('button').allInnerTexts();
    const links = await page.getByRole('link').allInnerTexts();
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(`Password step not reached. Stopped at ${here.origin}${here.pathname} (title: "${await page.title()}"). ` +
      `Buttons: ${JSON.stringify(buttons)}. Links: ${JSON.stringify(links.slice(0, 8))}. Text: "${body}"`);
  }
  await page.locator('#Login').click();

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
