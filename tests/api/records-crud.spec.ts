import { test, expect } from '../../fixtures/test-fixtures';
import { buildAccount, buildContact, buildLead, buildOpportunity } from '../../test-data/records';

test.describe('Records CRUD via REST API', () => {
  test('Account: create, read, update, delete @smoke', async ({ sf, prefix }) => {
    const payload = buildAccount(prefix);
    const id = await sf.create('Account', payload);
    expect(id).toMatch(/^001/);

    expect(await sf.get('Account', id)).toMatchObject(payload);

    await sf.update('Account', id, { Phone: '555-0199', Industry: 'Finance' });
    expect(await sf.get('Account', id)).toMatchObject({ Name: payload.Name, Phone: '555-0199', Industry: 'Finance' });

    await sf.delete('Account', id);
    const res = await sf.getRaw('Account', id);
    expect(res.status()).toBe(404);
    expect((await res.json())[0].errorCode).toBe('NOT_FOUND');
  });

  test('Lead: create, read, update', async ({ sf, prefix }) => {
    const id = await sf.create('Lead', buildLead(prefix));
    expect(await sf.get('Lead', id)).toMatchObject({ Company: `${prefix} Co`, IsConverted: false });

    await sf.update('Lead', id, { Status: 'Working - Contacted' });
    expect(await sf.get('Lead', id)).toMatchObject({ Status: 'Working - Contacted' });
  });

  test('Contact and Opportunity are linked to their Account', async ({ sf, prefix }) => {
    const accountId = await sf.create('Account', buildAccount(prefix));
    const contactId = await sf.create('Contact', buildContact(prefix, accountId));
    const oppId = await sf.create('Opportunity', buildOpportunity(prefix, accountId));

    expect(await sf.get('Contact', contactId)).toMatchObject({ AccountId: accountId });
    expect(await sf.get('Opportunity', oppId)).toMatchObject({ AccountId: accountId, StageName: 'Prospecting', Amount: 12000 });
  });

  test('rejects a Lead without required fields', async ({ sf, prefix }) => {
    const res = await sf.createRaw('Lead', { FirstName: prefix });
    expect(res.status()).toBe(400);
    const errors: Array<{ errorCode: string; fields: string[] }> = await res.json();
    expect(errors[0].errorCode).toBe('REQUIRED_FIELD_MISSING');
    expect(errors[0].fields).toEqual(expect.arrayContaining(['LastName', 'Company']));
  });

  test('rejects an unknown field', async ({ sf, prefix }) => {
    const res = await sf.createRaw('Account', { Name: `${prefix} Account`, NotAField__c: 'x' });
    expect(res.status()).toBe(400);
    expect((await res.json())[0].errorCode).toBe('INVALID_FIELD');
  });

  test('rejects an invalid picklist value', async ({ sf, prefix }) => {
    const res = await sf.createRaw('Opportunity', { ...buildOpportunity(prefix, ''), AccountId: undefined, StageName: 'Not A Stage' });
    const body = await res.json();
    expect(res.status(), JSON.stringify(body)).toBe(400);
    expect(['INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST', 'FIELD_INTEGRITY_EXCEPTION'], JSON.stringify(body)).toContain(body[0].errorCode);
  });
});
