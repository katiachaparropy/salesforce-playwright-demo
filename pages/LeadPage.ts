import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface LeadFormData {
  firstName?: string;
  lastName?: string;
  company?: string;
  email?: string;
  phone?: string;
}

export class LeadPage extends BasePage {
  readonly dialog: Locator;
  /** Red "We hit a snag" popover shown when saving fails validation. */
  readonly errorBanner: Locator;
  readonly lastName: Locator;
  readonly firstName: Locator;
  readonly company: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly saveButton: Locator;
  readonly requiredFieldErrors: Locator;
  readonly convertButton: Locator;

  constructor(page: Page) {
    super(page);
    // When the red "We hit a snag" popover opens, Lightning marks the form modal aria-hidden, so role-based
    // queries (getByRole) can no longer see it. Locate it, and the fields we assert on after a failed save,
    // by attribute/label instead, which do not depend on the accessibility tree.
    this.dialog = page.locator('[role="dialog"][aria-label="New Lead"]');
    this.errorBanner = page.getByRole('dialog', { name: 'We hit a snag.' });
    this.lastName = this.dialog.getByRole('textbox', { name: 'Last Name' });
    this.firstName = this.dialog.getByRole('textbox', { name: 'First Name' });
    this.company = this.dialog.getByLabel('Company');
    this.email = this.dialog.getByLabel('Email', { exact: true });
    this.phone = this.dialog.getByRole('textbox', { name: 'Phone' });
    this.saveButton = this.dialog.getByRole('button', { name: 'Save', exact: true });
    this.requiredFieldErrors = this.dialog.getByText('Complete this field.');
    this.convertButton = page.getByRole('button', { name: 'Convert', exact: true });
  }

  async openNewLeadForm(): Promise<void> {
    await this.open('/lightning/o/Lead/new');
    await expect(this.lastName).toBeVisible({ timeout: 45_000 });
  }

  async fillForm(data: LeadFormData): Promise<void> {
    if (data.firstName !== undefined) await this.firstName.fill(data.firstName);
    if (data.lastName !== undefined) await this.lastName.fill(data.lastName);
    if (data.company !== undefined) await this.company.fill(data.company);
    if (data.email !== undefined) await this.email.fill(data.email);
    if (data.phone !== undefined) await this.phone.fill(data.phone);
  }

  /** Creates a lead through the UI and returns its record id once the record page has loaded. */
  async createLead(data: LeadFormData): Promise<string> {
    await this.openNewLeadForm();
    await this.fillForm(data);
    await this.saveButton.click();
    await this.page.waitForURL(/\/lightning\/r\/(?:Lead\/)?00Q[a-zA-Z0-9]{12,15}\/view/);
    return this.recordIdFromUrl();
  }

  /** Opens the Convert screen from the lead record page (button, or the overflow menu if it is collapsed). */
  async startConversion(): Promise<void> {
    await expect(this.convertButton.or(this.page.getByRole('button', { name: 'Show more actions' })).first()).toBeVisible();
    if (!(await this.convertButton.isVisible())) {
      await this.page.getByRole('button', { name: 'Show more actions' }).click();
      await this.page.getByRole('menuitem', { name: 'Convert' }).click();
    } else {
      await this.convertButton.click();
    }
  }
}
