import { test, expect } from '../../fixtures/test-fixtures';

test.describe('Lead form validation', () => {
  test('shows required-field errors and does not save an empty lead @smoke', async ({ leadPage, page }) => {
    await leadPage.openNewLeadForm();
    await leadPage.saveButton.click();

    // Last Name and Company are required on Lead.
    await expect(leadPage.requiredFieldErrors).toHaveCount(2);
    await expect(leadPage.errorBanner).toBeVisible();
    await expect(leadPage.dialog).toBeVisible();
    await expect(page).not.toHaveURL(/\/lightning\/r\/Lead\//);
  });

  test('requires Company when only Last Name is filled', async ({ leadPage, prefix }) => {
    await leadPage.openNewLeadForm();
    await leadPage.fillForm({ lastName: `${prefix} Lead` });
    await leadPage.saveButton.click();

    await expect(leadPage.requiredFieldErrors).toHaveCount(1);
    await expect(leadPage.company).toHaveAttribute('aria-invalid', 'true');
  });

  test('rejects a malformed email address', async ({ leadPage, page, prefix }) => {
    await leadPage.openNewLeadForm();
    await leadPage.fillForm({ lastName: `${prefix} Lead`, company: `${prefix} Co`, email: 'not-an-email' });
    await leadPage.saveButton.click();

    // Wording varies by release, so assert the behavior: the field is flagged and nothing is saved.
    await expect(leadPage.email).toHaveAttribute('aria-invalid', 'true');
    await expect(leadPage.dialog).toBeVisible();
    await expect(page).not.toHaveURL(/\/lightning\/r\//);
  });
});
