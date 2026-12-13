import { test, expect } from 'bun:test'
import { createInvoiceOp } from './invoices.js'
import type { ApiClient } from './types.js'

function mockPostClient(data: unknown): ApiClient {
  return { POST: async () => ({ data, error: undefined }) } as unknown as ApiClient
}

function errorPostClient(error: unknown): ApiClient {
  return { POST: async () => ({ data: undefined, error }) } as unknown as ApiClient
}

const validLine = { lineText: 'Consulting', amount: '1000', productTypeXid: 10 }

const baseInput = {
  companyXid: 1,
  customerXid: 5,
  date: '2026-01-15',
  title: 'Test invoice',
  lines: [validLine],
}

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

test('createInvoiceOp returns xid on success', async () => {
  const result = await createInvoiceOp.execute(baseInput, mockPostClient({ xid: 99 }))
  expect(result).toEqual({ xid: 99 })
})

test('createInvoiceOp passes optional fields to API', async () => {
  let capturedBody: unknown
  const client: ApiClient = {
    POST: async (_url: unknown, opts: unknown) => {
      capturedBody = (opts as { body: unknown }).body
      return { data: { xid: 1 }, error: undefined }
    },
  } as unknown as ApiClient

  await createInvoiceOp.execute({ ...baseInput, title: 'My Invoice', creditNote: true }, client)

  const body = capturedBody as Record<string, unknown>
  expect(body.title).toBe('My Invoice')
  expect(body.creditNote).toBe(true)
})

// ---------------------------------------------------------------------------
// Date validation
// ---------------------------------------------------------------------------

test('createInvoiceOp throws on invalid date format', async () => {
  await expect(createInvoiceOp.execute({ ...baseInput, date: '15-01-2026' }, mockPostClient({ xid: 1 }))).rejects.toThrow('YYYY-MM-DD')
})

test('createInvoiceOp throws on non-date string', async () => {
  await expect(createInvoiceOp.execute({ ...baseInput, date: 'tomorrow' }, mockPostClient({ xid: 1 }))).rejects.toThrow('YYYY-MM-DD')
})

// ---------------------------------------------------------------------------
// Line validation
// ---------------------------------------------------------------------------

test('createInvoiceOp throws on empty lines array', async () => {
  await expect(createInvoiceOp.execute({ ...baseInput, lines: [] }, mockPostClient({ xid: 1 }))).rejects.toThrow('non-empty')
})

test('createInvoiceOp throws when line is missing lineText', async () => {
  const lines = [{ amount: '100', productTypeXid: 10 }] as never
  await expect(createInvoiceOp.execute({ ...baseInput, lines }, mockPostClient({ xid: 1 }))).rejects.toThrow('lineText')
})

test('createInvoiceOp throws when line is missing amount', async () => {
  const lines = [{ lineText: 'Test', productTypeXid: 10 }] as never
  await expect(createInvoiceOp.execute({ ...baseInput, lines }, mockPostClient({ xid: 1 }))).rejects.toThrow('amount')
})

test('createInvoiceOp throws when line is missing productTypeXid', async () => {
  const lines = [{ lineText: 'Test', amount: '100' }] as never
  await expect(createInvoiceOp.execute({ ...baseInput, lines }, mockPostClient({ xid: 1 }))).rejects.toThrow('productTypeXid')
})

test('createInvoiceOp throws with helpful hint when productXid present but productTypeXid missing', async () => {
  const lines = [{ lineText: 'Test', amount: '100', productXid: 999 }] as never
  await expect(createInvoiceOp.execute({ ...baseInput, lines }, mockPostClient({ xid: 1 }))).rejects.toThrow('productXid does not replace productTypeXid')
})

// ---------------------------------------------------------------------------
// API error
// ---------------------------------------------------------------------------

test('createInvoiceOp throws on API error', async () => {
  await expect(createInvoiceOp.execute(baseInput, errorPostClient({ code: 422 }))).rejects.toThrow()
})

// ---------------------------------------------------------------------------
// Decimal format (the backend reads Danish format)
// ---------------------------------------------------------------------------

function capturePostClient() {
  const calls: { body: { lines: Record<string, unknown>[] } }[] = []
  const client = {
    POST: async (_path: string, opts: { body: { lines: Record<string, unknown>[] } }) => {
      calls.push(opts)
      return { data: { xid: 1 }, error: undefined }
    },
  } as unknown as ApiClient
  return { client, calls }
}

test('createInvoiceOp converts dot decimals to comma decimals', async () => {
  const { client, calls } = capturePostClient()
  const line = { ...validLine, amount: '1234.50', numberOfUnits: '2.5', priceEach: 493.8 as unknown as string }
  await createInvoiceOp.execute({ ...baseInput, lines: [line] }, client)
  const sent = calls[0].body.lines[0]
  expect(sent.amount).toBe('1234,50')
  expect(sent.numberOfUnits).toBe('2,5')
  expect(sent.priceEach).toBe('493,8')
  expect(line.amount).toBe('1234.50')
})

test('createInvoiceOp keeps Danish format unchanged', async () => {
  const { client, calls } = capturePostClient()
  const line = { ...validLine, amount: '1.234,50', discountPct: '3,15' }
  await createInvoiceOp.execute({ ...baseInput, lines: [line] }, client)
  expect(calls[0].body.lines[0].amount).toBe('1.234,50')
  expect(calls[0].body.lines[0].discountPct).toBe('3,15')
})

test('createInvoiceOp rejects ambiguous dot amounts', async () => {
  const { client } = capturePostClient()
  await expect(
    createInvoiceOp.execute({ ...baseInput, lines: [{ ...validLine, amount: '1.234' }] }, client),
  ).rejects.toThrow('ambiguous')
})

// ---------------------------------------------------------------------------
// Title (required by the backend)
// ---------------------------------------------------------------------------

test('createInvoiceOp throws on a missing title without calling the backend', async () => {
  let called = false
  const client = { POST: async () => { called = true; return { data: { xid: 1 }, error: undefined } } } as unknown as ApiClient
  const input = { ...baseInput, title: undefined } as never
  await expect(createInvoiceOp.execute(input, client)).rejects.toThrow('title is required')
  expect(called).toBe(false)
})

test('createInvoiceOp throws on a blank title', async () => {
  await expect(createInvoiceOp.execute({ ...baseInput, title: '   ' }, mockPostClient({ xid: 1 }))).rejects.toThrow('title is required')
})

test('createInvoiceOp always sends the title', async () => {
  const { client, calls } = capturePostClient()
  await createInvoiceOp.execute(baseInput, client)
  expect((calls[0].body as unknown as { title: string }).title).toBe('Test invoice')
})

test('createInvoiceOp info warns about productXid without a product type', () => {
  expect(createInvoiceOp.info).toContain('no product type')
})
