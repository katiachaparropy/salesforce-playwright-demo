import { test, expect } from '../../fixtures/test-fixtures';
import { soqlString } from '../../utils/salesforce-api';
import { buildAccount, buildContact, buildOpportunity } from '../../test-data/records';

test.describe('SOQL queries', () => {
  test('filters, sorts and counts records created by this test @smoke', async ({ sf, prefix }) => {
    await sf.create('Account', buildAccount(prefix, { Name: `${prefix} B`, Industry: 'Finance', NumberOfEmployees: 50 }));
    await sf.create('Account', buildAccount(prefix, { Name: `${prefix} A`, Industry: 'Technology', NumberOfEmployees: 500 }));
    await sf.create('Account', buildAccount(prefix, { Name: `${prefix} C`, Industry: 'Technology', NumberOfEmployees: 5 }));
    const like = `'${soqlString(prefix)}%'`;

    const all = await sf.query<{ Name: string }>(`SELECT Name FROM Account WHERE Name LIKE ${like} ORDER BY Name ASC`);
    expect(all.totalSize).toBe(3);
    expect(all.records.map((r) => r.Name)).toEqual([`${prefix} A`, `${prefix} B`, `${prefix} C`]);

    const tech = await sf.query(`SELECT Id FROM Account WHERE Name LIKE ${like} AND Industry = 'Technology' AND NumberOfEmployees > 10`);
    expect(tech.totalSize).toBe(1);

    const agg = await sf.query<{ Industry: string; total: number }>(
      `SELECT Industry, COUNT(Id) total FROM Account WHERE Name LIKE ${like} GROUP BY Industry ORDER BY Industry`,
    );
    expect(agg.records.map((r) => [r.Industry, r.total])).toEqual([['Finance', 1], ['Technology', 2]]);
  });

  test('relationship queries return parent and child data', async ({ sf, prefix }) => {
    const accountId = await sf.create('Account', buildAccount(prefix));
    await sf.create('Contact', buildContact(prefix, accountId));
    await sf.create('Opportunity', buildOpportunity(prefix, accountId));

    const child = await sf.query<{ LastName: string; Account: { Name: string } }>(
      `SELECT LastName, Account.Name FROM Contact WHERE AccountId = '${accountId}'`,
    );
    expect(child.records).toHaveLength(1);
    expect(child.records[0].Account.Name).toBe(`${prefix} Account`);

    const parent = await sf.query<{ Contacts: { totalSize: number }; Opportunities: { totalSize: number } }>(
      `SELECT Name, (SELECT Id FROM Contacts), (SELECT Id FROM Opportunities) FROM Account WHERE Id = '${accountId}'`,
    );
    expect(parent.records[0].Contacts.totalSize).toBe(1);
    expect(parent.records[0].Opportunities.totalSize).toBe(1);
  });

  test('a deleted record no longer appears in query results', async ({ sf, prefix }) => {
    const id = await sf.create('Account', buildAccount(prefix));
    expect((await sf.query(`SELECT Id FROM Account WHERE Id = '${id}'`)).totalSize).toBe(1);

    await sf.delete('Account', id);
    expect((await sf.query(`SELECT Id FROM Account WHERE Id = '${id}'`)).totalSize).toBe(0);
    // ...but it is in the recycle bin until it is purged.
    const all = await sf.queryAllRaw(`SELECT Id, IsDeleted FROM Account WHERE Id = '${id}'`);
    expect(all.status(), await all.text()).toBe(200);
    expect((await all.json()).records).toMatchObject([{ Id: id, IsDeleted: true }]);
  });

  test('rejects malformed SOQL', async ({ sf }) => {
    const res = await sf.queryRaw('SELECT Nope FROM Account');
    expect(res.status()).toBe(400);
    expect((await res.json())[0].errorCode).toBe('INVALID_FIELD');
  });
});
