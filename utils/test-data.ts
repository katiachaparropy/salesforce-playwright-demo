import { SalesforceApi, soqlString } from './salesforce-api';

/** Unique, sortable prefix per test, e.g. "QA-1765850000000-k3f9". Makes parallel and repeated runs collision-free. */
export function uniquePrefix(): string {
  return `QA-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Deletes every record whose name starts with `prefix`, children first.
 * Sweeping by prefix also removes records created through the UI (e.g. by a lead conversion),
 * whose ids the test never saw.
 */
export async function cleanupByPrefix(api: SalesforceApi, prefix: string): Promise<string[]> {
  const like = `'${soqlString(prefix)}%'`;
  const targets: Array<[string, string]> = [
    ['Opportunity', `SELECT Id FROM Opportunity WHERE Name LIKE ${like}`],
    ['Contact', `SELECT Id FROM Contact WHERE LastName LIKE ${like}`],
    ['Account', `SELECT Id FROM Account WHERE Name LIKE ${like}`],
    ['Lead', `SELECT Id FROM Lead WHERE LastName LIKE ${like} OR Company LIKE ${like}`],
  ];
  const problems: string[] = [];
  for (const [sobject, soql] of targets) {
    const { records } = await api.query<{ Id: string }>(soql);
    for (const { Id } of records) {
      const res = await api.deleteRaw(sobject, Id);
      // 404 = already deleted (e.g. removed by a cascade); anything else is worth reporting.
      if (!res.ok() && res.status() !== 404) problems.push(`${sobject} ${Id}: HTTP ${res.status()} ${await res.text()}`);
    }
  }
  return problems;
}
