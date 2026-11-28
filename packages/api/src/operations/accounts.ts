import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listFinanceAccountsOp = {
  name: 'list_finance_accounts',
  description: 'List the chart of accounts (kontoplan) for a company, including default VAT code per account',
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
  },
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/financeAccounts/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
