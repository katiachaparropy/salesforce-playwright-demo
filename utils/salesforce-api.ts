import { APIRequestContext, APIResponse } from '@playwright/test';

export const API_VERSION = 'v62.0';

export class SalesforceApiError extends Error {
  constructor(readonly status: number, readonly body: unknown, action: string) {
    super(`${action} failed with HTTP ${status}: ${JSON.stringify(body)}`);
  }
}

type Fields = Record<string, unknown>;

/** Escapes a value for use inside a single-quoted SOQL string literal. */
export function soqlString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Thin wrapper over the Salesforce REST API.
 * `request` must already carry the Bearer token and the instance URL as baseURL.
 */
export class SalesforceApi {
  constructor(private readonly request: APIRequestContext) {}

  private base = `/services/data/${API_VERSION}`;

  /** Raw calls are exposed so negative tests can assert on status codes and error payloads. */
  createRaw(sobject: string, fields: Fields): Promise<APIResponse> {
    return this.request.post(`${this.base}/sobjects/${sobject}`, { data: fields });
  }
  getRaw(sobject: string, id: string): Promise<APIResponse> {
    return this.request.get(`${this.base}/sobjects/${sobject}/${id}`);
  }
  updateRaw(sobject: string, id: string, fields: Fields): Promise<APIResponse> {
    return this.request.patch(`${this.base}/sobjects/${sobject}/${id}`, { data: fields });
  }
  deleteRaw(sobject: string, id: string): Promise<APIResponse> {
    return this.request.delete(`${this.base}/sobjects/${sobject}/${id}`);
  }
  queryRaw(soql: string): Promise<APIResponse> {
    return this.request.get(`${this.base}/query`, { params: { q: soql } });
  }
  /** Like query, but also returns deleted and archived rows (REST requires /queryAll for ALL ROWS semantics). */
  queryAllRaw(soql: string): Promise<APIResponse> {
    return this.request.get(`${this.base}/queryAll`, { params: { q: soql } });
  }

  private async ensure(res: APIResponse, action: string): Promise<void> {
    if (!res.ok()) {
      const text = await res.text();
      let body: unknown = text;
      try { body = JSON.parse(text); } catch { /* keep raw text */ }
      throw new SalesforceApiError(res.status(), body, action);
    }
  }

  async create(sobject: string, fields: Fields): Promise<string> {
    const res = await this.createRaw(sobject, fields);
    await this.ensure(res, `Create ${sobject}`);
    return (await res.json()).id;
  }

  async get<T = Fields>(sobject: string, id: string): Promise<T & { Id: string }> {
    const res = await this.getRaw(sobject, id);
    await this.ensure(res, `Get ${sobject} ${id}`);
    return res.json();
  }

  async update(sobject: string, id: string, fields: Fields): Promise<void> {
    await this.ensure(await this.updateRaw(sobject, id, fields), `Update ${sobject} ${id}`);
  }

  async delete(sobject: string, id: string): Promise<void> {
    await this.ensure(await this.deleteRaw(sobject, id), `Delete ${sobject} ${id}`);
  }

  async query<T = Fields>(soql: string): Promise<{ totalSize: number; records: T[] }> {
    const res = await this.queryRaw(soql);
    await this.ensure(res, `Query "${soql}"`);
    return res.json();
  }
}
