import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'

export const accountsArea = createArea({
  name: 'accounts',
  description: 'Chart of accounts (finance accounts)',
  info: 'The accounts area lists the chart of accounts (kontoplan) for a company. Use it to find the accountNumber and default VAT code for registration lines.',
  subcommands: [
    {
      name: 'list',
      description: 'List finance accounts',
      info: `Lists the chart of accounts for the given company: account number, name, default VAT code, group and placement
(RESULTS, ASSETS, LIABILITIES or DISTRIBUTIONS).

Use --search to filter by account number, name or group, e.g. --search husleje.
The account number is what mr registrations create expects as accountNumber in each line.`,
      setup: listSetup,
      action: list,
    },
  ],
})
