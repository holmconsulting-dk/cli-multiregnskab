import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listFiscalYearsOp = {
  name: 'list_fiscal_years',
  description: 'List fiscal years for a company, latest first — provides the fiscalYearXid used by all-year bookkeeping',
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
  },
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/fiscalYears/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
