import { test, expect } from 'bun:test'
import { listFiscalYearsOp } from './fiscal-years.js'
import { listFinanceAccountsOp } from './accounts.js'
import { listVatCodesOp } from './vat-codes.js'
import { listSalesOp } from './sales.js'
import { getAllYearRegistrationsOp } from './registrations.js'
import { testCustomerOp } from './customers.js'
import { addFileToInvoiceOp, createInvoiceOp } from './invoices.js'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

type Call = { method: string; path: string; init: any }

function recordingClient(data: unknown, calls: Call[] = []): ApiClient {
  const handler = (method: string) => async (path: string, init: any) => {
    calls.push({ method, path, init })
    return { data, error: undefined, response: { ok: true, status: 200 } }
  }
  return { GET: handler('GET'), POST: handler('POST'), PUT: handler('PUT') } as unknown as ApiClient
}

function errorClient(): ApiClient {
  const fail = async () => ({ data: undefined, error: { msg: 'nope' }, response: { ok: false, status: 400 } })
  return { GET: fail, POST: fail, PUT: fail } as unknown as ApiClient
}

test('listFiscalYearsOp calls /fiscalYears/{companyXid}', async () => {
  const calls: Call[] = []
  const result = await listFiscalYearsOp.execute({ companyXid: 7 }, recordingClient({ fiscalYears: [] }, calls))
  expect(result.fiscalYears).toEqual([])
  expect(calls[0].path).toBe('/fiscalYears/{companyXid}')
  expect(calls[0].init.params.path).toEqual({ companyXid: 7 })
})

test('listFinanceAccountsOp calls /financeAccounts/{companyXid}', async () => {
  const calls: Call[] = []
  await listFinanceAccountsOp.execute({ companyXid: 7 }, recordingClient({ financeAccountList: [] }, calls))
  expect(calls[0].path).toBe('/financeAccounts/{companyXid}')
})

test('listSalesOp calls /sales/{companyXid}', async () => {
  const calls: Call[] = []
  await listSalesOp.execute({ companyXid: 7 }, recordingClient({ sales: [] }, calls))
  expect(calls[0].path).toBe('/sales/{companyXid}')
})

test('getAllYearRegistrationsOp passes both path params', async () => {
  const calls: Call[] = []
  await getAllYearRegistrationsOp.execute({ companyXid: 7, fiscalYearXid: 9 }, recordingClient({ bookedRegistrations: [] }, calls))
  expect(calls[0].path).toBe('/registrations/allyear/{companyXid}/{fiscalYearXid}')
  expect(calls[0].init.params.path).toEqual({ companyXid: 7, fiscalYearXid: 9 })
})

test('new read ops throw ApiOperationError on failure', async () => {
  await expect(listFiscalYearsOp.execute({ companyXid: 1 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
  await expect(listFinanceAccountsOp.execute({ companyXid: 1 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
  await expect(listSalesOp.execute({ companyXid: 1 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
  await expect(getAllYearRegistrationsOp.execute({ companyXid: 1, fiscalYearXid: 2 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
})

test('testCustomerOp posts xid 0 with defaults for required fields', async () => {
  const calls: Call[] = []
  const result = await testCustomerOp.execute(
    { companyXid: 7, customerName: 'Acme', companyIdentifier: '12345678' },
    recordingClient({ address1: 'Industrivej 1' }, calls)
  )
  expect(result.address1).toBe('Industrivej 1')
  expect(calls[0].path).toBe('/customers/test')
  expect(calls[0].init.body).toMatchObject({
    companyXid: 7,
    xid: 0,
    customerName: 'Acme',
    companyIdentifier: '12345678',
    countryCode: 'DK',
    currencyCode: 'DKK',
    languageCode: 'DA',
  })
})

test('addFileToInvoiceOp PUTs the file to the invoice', async () => {
  const calls: Call[] = []
  const result = await addFileToInvoiceOp.execute(
    { companyXid: 7, invoiceXid: 8, fileBodyBase64: 'AAAA', contentType: 'application/pdf', fileName: 'a.pdf' },
    recordingClient(undefined, calls)
  )
  expect(result).toEqual({ ok: true })
  expect(calls[0].method).toBe('PUT')
  expect(calls[0].path).toBe('/invoice/{companyXid}/{invoiceXid}/attached')
  expect(calls[0].init.params.path).toEqual({ companyXid: 7, invoiceXid: 8 })
  expect(calls[0].init.body).toEqual({ fileBodyBase64: 'AAAA', contentType: 'application/pdf', fileName: 'a.pdf' })
})

test('addFileToInvoiceOp throws ApiOperationError on failure', async () => {
  await expect(
    addFileToInvoiceOp.execute({ companyXid: 1, invoiceXid: 2, fileBodyBase64: 'A', contentType: 'x/y', fileName: 'f' }, errorClient())
  ).rejects.toBeInstanceOf(ApiOperationError)
})

test('createInvoiceOp forwards discountPct on lines', async () => {
  const calls: Call[] = []
  await createInvoiceOp.execute(
    {
      companyXid: 1,
      customerXid: 2,
      date: '2026-01-31',
      title: 'Test',
      lines: [{ lineText: 'x', amount: '90', productTypeXid: 3, priceEach: '100', numberOfUnits: '1', discountPct: '10' }],
    },
    recordingClient({ xid: 5 }, calls)
  )
  expect(calls[0].init.body.lines[0].discountPct).toBe('10')
})

test('listVatCodesOp calls /vatCodes/{companyXid}', async () => {
  const calls: Call[] = []
  const result = await listVatCodesOp.execute({ companyXid: 7 }, recordingClient({ codes: [{ code: 'DKI25', nameDa: 'Køb 25%', nameEn: 'Buy 25%' }] }, calls))
  expect(result.codes[0].code).toBe('DKI25')
  expect(calls[0].path).toBe('/vatCodes/{companyXid}')
  expect(calls[0].init.params.path).toEqual({ companyXid: 7 })
})

test('listVatCodesOp throws ApiOperationError on error', async () => {
  await expect(listVatCodesOp.execute({ companyXid: 1 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
})
