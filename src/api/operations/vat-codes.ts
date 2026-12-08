import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listVatCodesOp = {
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/vatCodes/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
