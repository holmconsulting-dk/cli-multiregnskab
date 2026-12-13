import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listProductsOp = {
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/products/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export const listProductTypesOp = {
  execute: async (input: { companyXid: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/productTypes/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export const listUnitsOfMeasureOp = {
  execute: async (input: { language: 'DA' | 'EN' | 'da' | 'en' }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/unitsOfMeasure/{language}', {
      // The backend accepts only lower case: 'EN' returns Danish names.
      params: { path: { language: input.language.toLowerCase() } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
