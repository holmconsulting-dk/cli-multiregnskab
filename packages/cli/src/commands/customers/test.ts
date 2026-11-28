import { Command } from 'commander'
import { testCustomerOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'

interface TestOptions {
  company?: string
  name?: string
  cvr?: string
  address1?: string
  zip?: string
  city?: string
  country?: string
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--name <name>', 'customer name (required)')
    .option('--cvr <identifier>', 'company identifier, e.g. CVR number — lets the server look up the address')
    .option('--address1 <address>', 'address line 1')
    .option('--zip <code>', 'zip/postal code')
    .option('--city <city>', 'city')
    .option('--country <code>', 'country code (default DK)')
}

export async function test(options: TestOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.name) fail(cmd, '--name <name> is required')

  const client = getClient()
  const data = await testCustomerOp
    .execute(
      {
        companyXid,
        customerName: options.name!,
        companyIdentifier: options.cvr,
        address1: options.address1,
        zipCode: options.zip,
        city: options.city,
        countryCode: options.country,
      },
      client
    )
    .catch((e) => apiError(cmd, 'Failed to test customer.', e))

  console.log(JSON.stringify(data, null, 2))
}
