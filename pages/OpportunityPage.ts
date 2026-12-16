import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class OpportunityPage extends BasePage {
  readonly markStageButton: Locator;
  readonly closedStageDialog: Locator;

  constructor(page: Page) {
    super(page);
    this.markStageButton = page.getByRole('button', { name: /Mark (Stage as Complete|as Current Stage)/ });
    this.closedStageDialog = page.getByRole('dialog');
  }

  async goto(id: string): Promise<void> {
    await this.open(`/lightning/r/Opportunity/${id}/view`);
    await expect(this.stageStep('Prospecting')).toBeVisible({ timeout: 45_000 });
  }

  /** A step in the Path component (accessible role "option"). */
  stageStep(name: string): Locator {
    return this.page.getByRole('option', { name });
  }

  /** Selects an open stage in the Path and marks it as the current one. */
  async moveToStage(stage: string): Promise<void> {
    await this.stageStep(stage).click();
    await this.markStageButton.click();
  }

  /** Closes the opportunity: select the "Closed" step, pick the outcome in the dialog and save. */
  async closeAs(outcome: 'Closed Won' | 'Closed Lost'): Promise<void> {
    await this.stageStep('Closed').click();
    await this.page.getByRole('button', { name: 'Select Closed Stage' }).click();
    await expect(this.closedStageDialog).toBeVisible();
    await this.closedStageDialog.getByRole('combobox', { name: 'Stage' }).click();
    await this.page.getByRole('option', { name: outcome, exact: true }).click();
    await this.closedStageDialog.getByRole('button', { name: /^(Done|Save)$/ }).click();
    await expect(this.closedStageDialog).toBeHidden();
  }
}
