import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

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
  title?: string
  creditNote?: boolean
  offer?: boolean
  reverseCharge?: boolean
  linesHaveProductId?: boolean
  linesHaveNumberAndPriceEach?: boolean
}

const invoiceLineSchema = z.object({
  lineText: z.string().describe('Line description'),
  amount: z.string().describe('Line total amount (always required, even when priceEach × numberOfUnits covers it)'),
  productTypeXid: z.number().describe('Product type ID — look up valid product types for the company first. Note: productXid does not replace productTypeXid'),
  lineNote: z.string().optional().describe('Additional line note'),
  numberOfUnits: z.string().optional().describe('Number of units'),
  unitOfMeasureCode: z.string().optional().describe('Unit of measure code'),
  priceEach: z.string().optional().describe('Price per unit (before discount)'),
  discountPct: z.string().optional().describe('Optional line discount in percent, e.g. "3,15". Amount is numberOfUnits × priceEach reduced by this %'),
  productXid: z.number().optional().describe('Product ID'),
})

export const createInvoiceOp = {
  name: 'create_invoice',
  description: 'Create a new invoice or credit note for a customer',
  info: `Creates a new invoice (or offer/credit note) for a company in draft mode.

Required fields per line:
  lineText          Description of the line item
  amount            Total amount before VAT — ALWAYS required, even when priceEach and numberOfUnits are provided
  productTypeXid    Product type ID — look up valid product types for the company first

Optional fields per line:
  lineNote          Additional description
  numberOfUnits     Quantity (e.g. "1", "2", "2.5")
  unitOfMeasureCode Unit code (e.g. "DAY", "EA") — look up valid units of measure first
  priceEach         Price per unit (before discount) — also set amount to the line total
  discountPct       Discount in percent, e.g. "10" or "3,15". amount must be the total AFTER discount
  productXid        Rarely needed. Does NOT replace productTypeXid — both must be provided if used

Notes:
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
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    customerXid: z.number().describe('Customer ID'),
    date: z.string().describe('Invoice date in YYYY-MM-DD format'),
    lines: z.array(invoiceLineSchema).min(1).describe('Invoice lines — must be a non-empty array'),
    title: z.string().optional().describe('Invoice title'),
    creditNote: z.boolean().optional().describe('Create as credit note instead of invoice'),
    offer: z.boolean().optional().describe('Create as offer instead of invoice'),
    reverseCharge: z.boolean().optional().describe('Show reverse charge on the invoice'),
    linesHaveProductId: z.boolean().optional().describe('Show product ID column on invoice lines'),
    linesHaveNumberAndPriceEach: z.boolean().optional().describe('Show quantity and unit price columns on invoice lines'),
  },
  execute: async (input: CreateInvoiceInput, client: ApiClient) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new Error(`Invalid date format: ${input.date}. Expected YYYY-MM-DD.`)
    }
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new Error('lines must be a non-empty array')
    }
    for (let i = 0; i < input.lines.length; i++) {
      const line = input.lines[i]
      if (!line.lineText) throw new Error(`Line ${i}: missing required field "lineText"`)
      if (!line.amount) throw new Error(`Line ${i}: missing required field "amount"`)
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
        lines: input.lines.map((line, index) => ({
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
        ...(input.title && { title: input.title }),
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
  name: 'add_file_to_invoice',
  description: 'Attach a file to a draft invoice',
  info: `Attaches a file to an existing invoice. Only works while the invoice is still a draft
(invoices are created in draft mode by create_invoice).

Required:
  companyXid        Company ID
  invoiceXid        Invoice ID, as returned when the invoice was created
  fileBodyBase64    Base64-encoded file contents
  contentType       E.g. application/pdf, image/png
  fileName          File name, typically with a suffix such as .pdf or .png`,
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    invoiceXid: z.number().describe('Invoice ID (draft invoices only)'),
    fileBodyBase64: z.string().describe('Base64-encoded file contents'),
    contentType: z.string().max(150).describe("Content type, e.g. 'application/pdf'"),
    fileName: z.string().max(250).describe('File name, e.g. attachment.pdf'),
  },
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
