import { Command } from 'commander'
import { listInvoicesOp, listCustomersOp } from '../../api/index.js'
import type { components } from '../../api/types.js'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { apiError, fail } from '../../lib/error.js'
import { printTable } from '../../lib/table.js'

type Invoice = components['schemas']['Invoice']

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd.option('--fiscal-year <xid>', 'fiscal year ID (default: current or last; see mr fiscal-years list)')
}

export function invoiceRows(invoices: Invoice[], customerNames: Map<number, string>): string[][] {
  return invoices.map((i) => [
    String(i.invoiceXid),
    i.date ?? '-',
    i.creditNote ? 'Credit note' : i.offer ? 'Offer' : 'Invoice',
    customerNames.get(i.customerXid) ?? String(i.customerXid),
    i.title ?? '',
  ])
}

export async function list(options: { company?: string; fiscalYear?: string }, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  let fiscalYearXid: number | undefined
  if (options.fiscalYear !== undefined) {
    fiscalYearXid = parseInt(options.fiscalYear, 10)
    if (isNaN(fiscalYearXid)) fail(cmd, `Invalid fiscal year ID: ${options.fiscalYear}`)
  }
  const client = getClient()

  const data = await listInvoicesOp
    .execute({ companyXid, fiscalYearXid }, client)
    .catch((e) => apiError(cmd, 'Failed to retrieve invoices.', e))

  const invoices = data.invoices ?? []
  if (invoices.length === 0) {
    console.log('No invoices found.')
    return
  }

  const { customers } = await listCustomersOp
    .execute({ companyXid }, client)
    .catch((e) => apiError(cmd, 'Failed to retrieve customers.', e))
  const names = new Map(customers.map((c) => [c.xid, c.customerName]))

  printTable(['ID', 'Date', 'Type', 'Customer', 'Title'], invoiceRows(invoices, names))
}
