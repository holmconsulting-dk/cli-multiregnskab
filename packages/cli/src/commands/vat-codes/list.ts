import { Command } from 'commander'
import { listVatCodesOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { apiError } from '../../lib/error.js'
import { printTable } from '../../lib/table.js'

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd.option('--search <text>', 'filter by code or name')
}

export async function list(options: { company?: string; search?: string }, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  const client = getClient()
  const data = await listVatCodesOp.execute({ companyXid }, client).catch((e) => apiError(cmd, 'Failed to retrieve VAT codes.', e))

  let codes = data.codes
  if (options.search) {
    const term = options.search.toLowerCase()
    codes = codes.filter((c) => [c.code, c.nameDa, c.nameEn].some((v) => v.toLowerCase().includes(term)))
  }
  if (codes.length === 0) {
    console.log('No VAT codes found.')
    return
  }
  printTable(
    ['Code', 'Name (da)', 'Name (en)'],
    codes.map((c) => [c.code, c.nameDa, c.nameEn])
  )
}
