import type { ApiClient, RegistrableOperation } from './types.js'
import { listCompaniesOp } from './companies.js'
import { listCustomersOp, createCustomerOp, testCustomerOp } from './customers.js'
import { listBankAccountsOp, getBankBalancesOp, getBankPostingsOp } from './bank.js'
import { listProductsOp, listProductTypesOp, listUnitsOfMeasureOp } from './products.js'
import { createInvoiceOp, addFileToInvoiceOp } from './invoices.js'
import { listFiscalYearsOp } from './fiscal-years.js'
import { listFinanceAccountsOp } from './accounts.js'
import { listVatCodesOp } from './vat-codes.js'
import { listSalesOp } from './sales.js'
import { listArchiveFilesOp, getArchiveFileOp, updateArchiveFileOp, deleteArchiveFileOp } from './archive.js'
import { getAllYearRegistrationsOp } from './registrations.js'

const allOps = [
  listCompaniesOp,
  listCustomersOp,
  createCustomerOp,
  listBankAccountsOp,
  getBankBalancesOp,
  getBankPostingsOp,
  listProductsOp,
  listProductTypesOp,
  listUnitsOfMeasureOp,
  createInvoiceOp,
  addFileToInvoiceOp,
  testCustomerOp,
  listFiscalYearsOp,
  listFinanceAccountsOp,
  listVatCodesOp,
  listSalesOp,
  getAllYearRegistrationsOp,
  listArchiveFilesOp,
  getArchiveFileOp,
  updateArchiveFileOp,
  deleteArchiveFileOp,
]

export function createOperations(client: ApiClient): RegistrableOperation[] {
  return allOps.map((op) => ({
    name: op.name,
    description: op.description,
    info: (op as { info?: string }).info,
    inputSchema: op.inputSchema as RegistrableOperation['inputSchema'],
    execute: (input: Record<string, unknown>) => op.execute(input as never, client),
  }))
}

export { listCompaniesOp } from './companies.js'
export { listCustomersOp, createCustomerOp, testCustomerOp } from './customers.js'
export type { CreateCustomerInput, TestCustomerInput } from './customers.js'
export { listBankAccountsOp, getBankBalancesOp, getBankPostingsOp } from './bank.js'
export { listProductsOp, listProductTypesOp, listUnitsOfMeasureOp } from './products.js'
export { createInvoiceOp, addFileToInvoiceOp } from './invoices.js'
export type { CreateInvoiceInput, InvoiceLine, AddFileToInvoiceInput } from './invoices.js'
export { listFiscalYearsOp } from './fiscal-years.js'
export { listFinanceAccountsOp } from './accounts.js'
export { listVatCodesOp } from './vat-codes.js'
export { listSalesOp } from './sales.js'
export { getAllYearRegistrationsOp } from './registrations.js'
export { listArchiveFilesOp, getArchiveFileOp, updateArchiveFileOp, deleteArchiveFileOp } from './archive.js'
export type { UpdateArchiveFileInput } from './archive.js'
export { ApiOperationError } from './types.js'
export type { ApiClient, RegistrableOperation } from './types.js'
