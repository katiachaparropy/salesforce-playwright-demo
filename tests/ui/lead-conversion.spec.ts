import { test, expect } from '../../fixtures/test-fixtures';

interface ConvertedLead {
  IsConverted: boolean;
  ConvertedAccountId: string;
  ConvertedContactId: string;
  ConvertedOpportunityId: string;
}

test.describe('Lead conversion', () => {
  test('creates a lead and converts it into Account + Contact + Opportunity @smoke', async ({
    leadPage, leadConvertPage, sf, prefix,
  }) => {
    const lead = { firstName: 'Ana', lastName: `${prefix} Lead`, company: `${prefix} Co`, email: 'ana.lead@example.com', phone: '555-0100' };
    const oppName = `${prefix} Opp`;

    const leadId = await leadPage.createLead(lead);
    expect(await sf.get('Lead', leadId)).toMatchObject({
      FirstName: lead.firstName, LastName: lead.lastName, Company: lead.company, Email: lead.email, IsConverted: false,
    });

    await leadPage.startConversion();
    await leadConvertPage.convert(oppName);

    // The converted records must carry the lead's data.
    const converted = await sf.get<ConvertedLead>('Lead', leadId);
    expect(converted.IsConverted).toBe(true);
    expect(converted.ConvertedAccountId).toBeTruthy();

    expect(await sf.get('Account', converted.ConvertedAccountId)).toMatchObject({ Name: lead.company });
    expect(await sf.get('Contact', converted.ConvertedContactId)).toMatchObject({
      FirstName: lead.firstName, LastName: lead.lastName, Email: lead.email, AccountId: converted.ConvertedAccountId,
    });
    expect(await sf.get('Opportunity', converted.ConvertedOpportunityId)).toMatchObject({
      Name: oppName, AccountId: converted.ConvertedAccountId, IsClosed: false,
    });
  });
});
