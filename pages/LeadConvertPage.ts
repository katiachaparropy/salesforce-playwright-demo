import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { describeScreen } from '../utils/diagnostics';

/** The "Convert Lead" screen (Account + Contact + Opportunity). */
export class LeadConvertPage extends BasePage {
  readonly opportunityName: Locator;
  readonly convertButton: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.opportunityName = page.getByRole('textbox', { name: 'Opportunity Name' });
    this.convertButton = page.getByRole('button', { name: 'Convert', exact: true }).last();
    this.successMessage = page.getByText('Your lead has been converted');
  }

  /** Account and Contact default to "Create New"; only the opportunity name is set explicitly. */
  async convert(opportunityName: string): Promise<void> {
    // The Opportunity section is a collapsed accordion; open it to reach its fields.
    if (!(await this.opportunityName.isVisible())) {
      await this.page.getByRole('button', { name: 'Opportunity', exact: true }).click();
    }
    try {
      await expect(this.opportunityName).toBeVisible({ timeout: 30_000 });
    } catch {
      throw new Error(`Convert screen did not show "Opportunity Name". Screen: ${await describeScreen(this.page)}`);
    }
    await this.opportunityName.fill(opportunityName);
    await this.convertButton.click();
    try {
      await expect(this.successMessage).toBeVisible({ timeout: 45_000 });
    } catch {
      throw new Error(`Conversion success message not found. Screen: ${await describeScreen(this.page)}`);
    }
  }
}
