import { Command } from 'commander'
import { listFiscalYearsOp } from '@holmconsulting-dk/multiregnskab-api'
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
  const data = await listFiscalYearsOp.execute({ companyXid }, client).catch((e) => apiError(cmd, 'Failed to retrieve fiscal years.', e))

  const years = data.fiscalYears ?? []
  if (years.length === 0) {
    console.log('No fiscal years found.')
    return
  }
  printTable(
    ['ID', 'Start', 'End', 'Closed'],
    years.map((y) => [String(y.xid), y.startDate, y.endDate, y.closed ? 'yes' : 'no'])
  )
}
