import { Command } from 'commander'
import { listFinanceAccountsOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { apiError } from '../../lib/error.js'
import { printTable } from '../../lib/table.js'

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd.option('--search <text>', 'filter by account number, name or group name')
}

export async function list(options: { company?: string; search?: string }, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  const client = getClient()
  const data = await listFinanceAccountsOp.execute({ companyXid }, client).catch((e) => apiError(cmd, 'Failed to retrieve finance accounts.', e))

  let accounts = data.financeAccountList
  if (options.search) {
    const term = options.search.toLowerCase()
    accounts = accounts.filter((a) => [a.accountNumber, a.accountName, a.groupName].some((v) => v.toLowerCase().includes(term)))
  }
  if (accounts.length === 0) {
    console.log('No finance accounts found.')
    return
  }
  printTable(
    ['Account', 'Name', 'VAT', 'Group', 'Placement'],
    accounts.map((a) => [a.accountNumber, a.accountName, a.vatCode, a.groupName, a.groupPlacement])
  )
}
