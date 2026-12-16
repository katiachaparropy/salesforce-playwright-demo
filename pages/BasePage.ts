import { Locator, Page, expect } from '@playwright/test';

export abstract class BasePage {
  readonly spinner: Locator;

  constructor(protected readonly page: Page) {
    this.spinner = page.locator('lightning-spinner, .slds-spinner_container');
  }

  /** Navigates relative to the current origin: after frontdoor login the app lives on *.lightning.force.com. */
  async open(path: string): Promise<void> {
    await this.page.goto(new URL(path, this.page.url()).toString());
  }

  /** Lightning is a single-page app: wait for the spinner to go away instead of sleeping. */
  async waitForIdle(): Promise<void> {
    await expect(this.spinner).toHaveCount(0, { timeout: 30_000 });
  }

  /** Extracts the 15/18-char record id from a /lightning/r/<Object>/<id>/view URL. */
  recordIdFromUrl(): string {
    const match = this.page.url().match(/\/lightning\/r\/(?:[A-Za-z_]+\/)?([a-zA-Z0-9]{15,18})\//);
    if (!match) throw new Error(`No record id in URL: ${this.page.url()}`);
    return match[1];
  }
}
