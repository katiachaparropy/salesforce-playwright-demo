import { test, expect } from '../../fixtures/test-fixtures';

test.describe('Lead form validation', () => {
  test('shows required-field errors and does not save an empty lead @smoke', async ({ leadPage, page }) => {
    await leadPage.openNewLeadForm();
    await leadPage.saveButton.click();

    // Last Name and Company are required on Lead.
    await expect(leadPage.requiredFieldErrors).toHaveCount(2);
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

  test('rejects a malformed email address', async ({ leadPage, prefix }) => {
    await leadPage.openNewLeadForm();
    await leadPage.fillForm({ lastName: `${prefix} Lead`, company: `${prefix} Co`, email: 'not-an-email' });
    await leadPage.saveButton.click();

    await expect(leadPage.dialog.getByText(/Email: invalid email address/i)).toBeVisible();
  });
});
