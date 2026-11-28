import { Command } from 'commander'
import { listSalesOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { apiError } from '../../lib/error.js'
import { printTable } from '../../lib/table.js'

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
}

export async function list(options: { company?: string }, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  const client = getClient()
  const data = await listSalesOp.execute({ companyXid }, client).catch((e) => apiError(cmd, 'Failed to retrieve sales.', e))

  const sales = data.sales ?? []
  if (sales.length === 0) {
    console.log('No sales found.')
    return
  }
  printTable(
    ['ID', 'Type', 'Amount', 'Customer'],
    sales.map((s) => [String(s.xid), s.salesType, s.amount, s.customerName ?? ''])
  )
}
