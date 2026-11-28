import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'

export const salesArea = createArea({
  name: 'sales',
  description: 'Sales (BETA)',
  info: 'The sales area is BETA in the Multi-Regnskab API. At this point a "sale" means a created MobilePay QR-code.',
  subcommands: [
    {
      name: 'list',
      description: 'List sales',
      info: 'Lists sales for the given company: ID, type (MOBILEPAY_QRCODE or INVOICE), amount and customer. BETA — behaviour may change.',
      setup: listSetup,
      action: list,
    },
  ],
})
