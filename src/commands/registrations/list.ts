import { Command } from 'commander'
import { getAllYearRegistrationsOp } from '../../api/index.js'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'

interface ListOptions {
  company?: string
  fiscalYear?: string
  json?: boolean
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--fiscal-year <xid>', 'fiscal year ID (required, see mr fiscal-years list)')
    .option('--json', 'print the raw JSON response instead of a formatted listing')
}

export function formatOpeningBalances(values: { accountNumber: string; accountName: string; amount: string }[]): string[] {
  if (values.length === 0) return []
  return ['Opening balances', ...values.map((v) => `    ${v.accountNumber} ${v.accountName}  ${v.amount}`)]
}

export async function list(options: ListOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.fiscalYear) fail(cmd, '--fiscal-year <xid> is required. Run mr fiscal-years list to find it.')
  const fiscalYearXid = parseInt(options.fiscalYear!, 10)
  if (isNaN(fiscalYearXid)) fail(cmd, `Invalid fiscal year ID: ${options.fiscalYear}`)

  const client = getClient()
  const data = await getAllYearRegistrationsOp
    .execute({ companyXid, fiscalYearXid }, client)
    .catch((e) => apiError(cmd, 'Failed to retrieve registrations.', e))

  if (options.json) {
    console.log(JSON.stringify(data, null, 2))
    return
  }

  for (const line of formatOpeningBalances(data.financeAccountPrimoValues ?? [])) console.log(line)

  const registrations = data.bookedRegistrations ?? []
  if (registrations.length === 0) {
    console.log('No booked registrations found.')
    return
  }
  for (const r of registrations) {
    const files = r.filesAttached.length > 0 ? `  [files: ${r.filesAttached.map((f) => f.xid).join(', ')}]` : ''
    console.log(`#${r.registrationId}  ${r.description}${files}`)
    for (const l of r.debitCreditLines) {
      const vat = l.vatCode ? `  ${l.vatCode}` : ''
      console.log(`    ${l.bookDate}  ${l.accountNumber} ${l.accountName}  ${l.amount}${vat}`)
    }
  }
}
