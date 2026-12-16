/** Builders for record payloads. Every name starts with the per-test prefix so cleanup can find it. */
export const buildLead = (prefix: string, overrides: Record<string, unknown> = {}) => ({
  FirstName: 'Ana',
  LastName: `${prefix} Lead`,
  Company: `${prefix} Co`,
  Email: 'ana.lead@example.com',
  Phone: '555-0100',
  Status: 'Open - Not Contacted',
  ...overrides,
});

export const buildAccount = (prefix: string, overrides: Record<string, unknown> = {}) => ({
  Name: `${prefix} Account`,
  Industry: 'Technology',
  Phone: '555-0101',
  ...overrides,
});

export const buildContact = (prefix: string, accountId: string, overrides: Record<string, unknown> = {}) => ({
  FirstName: 'Luis',
  LastName: `${prefix} Contact`,
  Email: 'luis.contact@example.com',
  AccountId: accountId,
  ...overrides,
});

export const buildOpportunity = (prefix: string, accountId: string, overrides: Record<string, unknown> = {}) => ({
  Name: `${prefix} Opp`,
  AccountId: accountId,
  StageName: 'Prospecting',
  CloseDate: futureDate(30),
  Amount: 12000,
  ...overrides,
});

/** ISO date (YYYY-MM-DD) `days` from today. */
export function futureDate(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Open stages of the standard sales process, in order, ending at the closed-won stage. */
export const OPPORTUNITY_STAGES = [
  'Prospecting',
  'Qualification',
  'Needs Analysis',
  'Value Proposition',
  'Id. Decision Makers',
  'Perception Analysis',
  'Proposal/Price Quote',
  'Negotiation/Review',
] as const;
export const CLOSED_WON = 'Closed Won';
