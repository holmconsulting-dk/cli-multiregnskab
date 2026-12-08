import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listBankAccountsOp = {
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/bankAccounts/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export const getBankBalancesOp = {
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/bankBalances/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export const getBankPostingsOp = {
  execute: async (
    input: { companyXid: number; bankAccountXid: number; fromDate?: string; toDate?: string },
    client: ApiClient
  ) => {
    const { data, error, response } = await client.GET('/bankPostings/{companyXid}/{bankAccountXid}', {
      params: {
        path: { companyXid: input.companyXid, bankAccountXid: input.bankAccountXid },
        query: {
          ...(input.fromDate && { fromDateIncl: input.fromDate }),
          ...(input.toDate && { toDateIncl: input.toDate }),
        },
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
