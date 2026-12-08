import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listVatCodesOp = {
  name: 'list_vat_codes',
  description: 'List the VAT codes for a company, e.g. DKI25 (purchase VAT 25%) and DKU25 (sales VAT 25%)',
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
  },
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/vatCodes/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
