import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** The "Convert Lead" screen (Account + Contact + Opportunity). */
export class LeadConvertPage extends BasePage {
  readonly opportunityName: Locator;
  readonly convertButton: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.opportunityName = page.getByRole('textbox', { name: 'Opportunity Name' });
    this.convertButton = page.getByRole('button', { name: 'Convert', exact: true });
    this.successMessage = page.getByText('Your lead has been converted');
  }

  /** Account and Contact default to "Create New"; only the opportunity name is set explicitly. */
  async convert(opportunityName: string): Promise<void> {
    await expect(this.opportunityName).toBeVisible({ timeout: 45_000 });
    await this.opportunityName.fill(opportunityName);
    await this.convertButton.click();
    await expect(this.successMessage).toBeVisible({ timeout: 45_000 });
  }
}
