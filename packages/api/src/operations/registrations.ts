import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const getAllYearRegistrationsOp = {
  name: 'get_all_year_registrations',
  description: 'Get all booked bookkeeping registrations for a fiscal year (pending suggestions are not included)',
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    fiscalYearXid: z.number().describe('Fiscal year ID — look it up with list_fiscal_years'),
  },
  execute: async (input: { companyXid: number; fiscalYearXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/registrations/allyear/{companyXid}/{fiscalYearXid}', {
      params: { path: { companyXid: input.companyXid, fiscalYearXid: input.fiscalYearXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
