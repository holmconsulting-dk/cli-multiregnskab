import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const getAllYearRegistrationsOp = {
  execute: async (input: { companyXid: number; fiscalYearXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/registrations/allyear/{companyXid}/{fiscalYearXid}', {
      params: { path: { companyXid: input.companyXid, fiscalYearXid: input.fiscalYearXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
