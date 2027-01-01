import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'


const AMOUNT_FIELDS = ['amount', 'numberOfUnits', 'priceEach', 'discountPct'] as const

/**
 * The backend reads numbers in Danish format: "1234.50" is stored as 123450.
 * Convert numbers and dot-decimal strings to a comma decimal. Reject strings
 * that are ambiguous.
 */
export function toDanishDecimal(value: unknown, field: string, lineIndex: number): string {
  const where = `Line ${lineIndex}: ${field}`
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${where} is not a valid number`)
    return String(value).replace('.', ',')
  }
  const s = String(value).trim()
  if (!s.includes('.')) return s
  if (/^-?\d+\.\d{1,2}$/.test(s)) return s.replace('.', ',')
  if (s.includes(',') && s.lastIndexOf(',') > s.lastIndexOf('.')) return s
  throw new Error(`${where} "${s}" is ambiguous. Use a comma as decimal separator, e.g. "1234,50".`)
}

export type InvoiceLine = {
  lineText: string
  amount: string
  productTypeXid: number
  lineNote?: string
  numberOfUnits?: string
  unitOfMeasureCode?: string
  priceEach?: string
  discountPct?: string
  productXid?: number
}

export type CreateInvoiceInput = {
  companyXid: number
  customerXid: number
  date: string
  lines: InvoiceLine[]
  title: string
  creditNote?: boolean
  offer?: boolean
  reverseCharge?: boolean
  linesHaveProductId?: boolean
  linesHaveNumberAndPriceEach?: boolean
}

export const createInvoiceOp = {
  info: `Creates a new invoice (or offer/credit note) for a company in draft mode.

Required fields on the invoice:
  title             Invoice title. The backend refuses an invoice without it.
  date              Invoice date. It must be in an open fiscal year. List fiscal years first.

Required fields per line:
  lineText          Description of the line item
  amount            Total amount before VAT — ALWAYS required, even when priceEach and numberOfUnits are provided
  productTypeXid    Product type ID — look up valid product types for the company first

Optional fields per line:
  lineNote          Additional description
  numberOfUnits     Quantity (e.g. "1", "2", "2,5")
  unitOfMeasureCode Unit code (e.g. "DAY", "EA") — look up valid units of measure first
  priceEach         Price per unit (before discount) — also set amount to the line total
  discountPct       Discount in percent, e.g. "10" or "3,15". amount must be the total AFTER discount
  productXid        Rarely needed. Does NOT replace productTypeXid — both must be provided if used.
                    The backend refuses a line with productXid when the product has no product type.
                    Use productXid only when the product has a product type in "mr products list".

Notes:
  - Numbers use a comma as decimal separator, e.g. "1234,50". The backend reads "1234.50" as 123450.
    The CLI converts JSON numbers and strings like "2.5" to "2,5", and rejects ambiguous strings like "1.234".
  - amount is always required on each line, even when priceEach × numberOfUnits fully defines it
  - productTypeXid is a number, not a string
  - linesHaveNumberAndPriceEach shows quantity and unit price columns on the printed invoice

Example lines:
[
  {
    "lineText": "Consulting",
    "amount": "5000",
    "productTypeXid": 987654
  },
  {
    "lineText": "Equipment rental",
    "numberOfUnits": "1",
    "unitOfMeasureCode": "DAY",
    "priceEach": "4000",
    "amount": "4000",
    "productTypeXid": 987655
  }
]`,
  execute: async (input: CreateInvoiceInput, client: ApiClient) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new Error(`Invalid date format: ${input.date}. Expected YYYY-MM-DD. The date must be in an open fiscal year.`)
    }
    if (!input.title || !input.title.trim()) {
      throw new Error('title is required and cannot be empty. The backend refuses an invoice without a title.')
    }
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new Error('lines must be a non-empty array')
    }
    const lines: InvoiceLine[] = []
    for (let i = 0; i < input.lines.length; i++) {
      const line = { ...input.lines[i] }
      lines.push(line)
      if (!line.lineText) throw new Error(`Line ${i}: missing required field "lineText"`)
      if (!line.amount) throw new Error(`Line ${i}: missing required field "amount"`)
      for (const f of AMOUNT_FIELDS) {
        if (line[f] !== undefined && line[f] !== null && line[f] !== '') {
          line[f] = toDanishDecimal(line[f], f, i)
        }
      }
      if (!line.productTypeXid) throw new Error(`Line ${i}: missing required field "productTypeXid". Note: productXid does not replace productTypeXid`)
    }
    const { data, error, response } = await client.POST('/invoices', {
      body: {
        companyXid: input.companyXid,
        invoiceXid: 0,
        customerXid: input.customerXid,
        date: input.date,
        creditNote: input.creditNote ?? false,
        offer: input.offer ?? false,
        reverseCharge: input.reverseCharge ?? false,
        linesHaveProductId: input.linesHaveProductId ?? false,
        linesHaveNumberAndPriceEach: input.linesHaveNumberAndPriceEach ?? false,
        lines: lines.map((line, index) => ({
          lineNo: index,
          lineText: line.lineText,
          amount: line.amount,
          productTypeXid: line.productTypeXid,
          ...(line.lineNote && { lineNote: line.lineNote }),
          ...(line.numberOfUnits && { numberOfUnits: line.numberOfUnits }),
          ...(line.unitOfMeasureCode && { unitOfMeasureCode: line.unitOfMeasureCode }),
          ...(line.priceEach && { priceEach: line.priceEach }),
          ...(line.discountPct && { discountPct: line.discountPct }),
          ...(line.productXid && { productXid: line.productXid }),
        })),
        title: input.title,
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return { xid: data.xid }
  },
}

export type AddFileToInvoiceInput = {
  companyXid: number
  invoiceXid: number
  fileBodyBase64: string
  contentType: string
  fileName: string
}

export const addFileToInvoiceOp = {
  info: `Attaches a file to an existing invoice. Only works while the invoice is still a draft
(invoices are created in draft mode by create_invoice).

Required:
  companyXid        Company ID
  invoiceXid        Invoice ID, as returned when the invoice was created
  fileBodyBase64    Base64-encoded file contents
  contentType       E.g. application/pdf, image/png
  fileName          File name, typically with a suffix such as .pdf or .png`,
  execute: async (input: AddFileToInvoiceInput, client: ApiClient) => {
    const { error, response } = await client.PUT('/invoice/{companyXid}/{invoiceXid}/attached', {
      params: { path: { companyXid: input.companyXid, invoiceXid: input.invoiceXid } },
      body: {
        fileBodyBase64: input.fileBodyBase64,
        contentType: input.contentType,
        fileName: input.fileName,
      },
    })
    if (error || !response?.ok) throw new ApiOperationError(JSON.stringify(error ?? `HTTP ${response?.status}`), error, response)
    return { ok: true as const }
  },
}

export const listInvoicesOp = {
  // The endpoint is BETA. Without fiscalYearXid the server uses the current (or last) fiscal year.
  execute: async (input: { companyXid: number; fiscalYearXid?: number }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/invoices/{companyXid}', {
      params: { path: { companyXid: input.companyXid }, query: { fiscalYearXid: input.fiscalYearXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
