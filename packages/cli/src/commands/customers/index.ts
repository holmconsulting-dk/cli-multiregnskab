import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'
import { setup as createSetup, create } from './create.js'
import { setup as testSetup, test } from './test.js'
import { createCustomerOp, testCustomerOp } from '@holmconsulting-dk/multiregnskab-api'

export const customersArea = createArea({
  name: 'customers',
  description: 'Manage customers',
  info: 'The customers area provides commands for listing and managing customers in Multiregnskab.',
  subcommands: [
    {
      name: 'list',
      description: 'List customers',
      info: 'Lists all customers for the given company. Optionally filter by customer name or number.',
      setup: listSetup,
      action: list,
    },
    {
      name: 'create',
      description: 'Create a new customer',
      info: createCustomerOp.info,
      setup: createSetup,
      action: create,
    },
    {
      name: 'test',
      description: 'Get suggestions for customer data without creating it',
      info: `${testCustomerOp.info}

Required:
  --company <xid>   Company ID
  --name <name>     Customer name

Example:
  mr customers test --company 123 --name "Acme ApS" --cvr 12345678`,
      setup: testSetup,
      action: test,
    },
  ],
})
