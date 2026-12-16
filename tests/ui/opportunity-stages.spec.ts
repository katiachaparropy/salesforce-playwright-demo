import { test, expect } from '../../fixtures/test-fixtures';
import { buildAccount, buildOpportunity, CLOSED_WON, OPPORTUNITY_STAGES } from '../../test-data/records';

test.describe('Opportunity stages', () => {
  test('moves an opportunity through every stage until Closed Won @smoke', async ({ opportunityPage, sf, prefix }) => {
    const accountId = await sf.create('Account', buildAccount(prefix));
    const oppId = await sf.create('Opportunity', buildOpportunity(prefix, accountId));
    const stageOf = async () => (await sf.get<{ StageName: string }>('Opportunity', oppId)).StageName;

    await opportunityPage.goto(oppId);

    for (const stage of OPPORTUNITY_STAGES.slice(1)) {
      await opportunityPage.moveToStage(stage);
      await expect.poll(stageOf, { message: `stage should become ${stage}` }).toBe(stage);
    }

    await opportunityPage.closeAs('Closed Won');
    await expect.poll(stageOf).toBe(CLOSED_WON);
    expect(await sf.get('Opportunity', oppId)).toMatchObject({ IsClosed: true, IsWon: true, Probability: 100 });
  });
});
