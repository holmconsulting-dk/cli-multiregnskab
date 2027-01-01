import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'

export const salesArea = createArea({
  name: 'sales',
  description: 'Sales (DEPRECATED)',
  info: 'DEPRECATED: the Multi-Regnskab API will remove sales. At this point a "sale" means a created MobilePay QR-code.',
  subcommands: [
    {
      name: 'list',
      description: 'List sales (DEPRECATED)',
      info: 'Lists sales for the given company: ID, type (MOBILEPAY_QRCODE or INVOICE), amount and customer. DEPRECATED: the API will remove it.',
      setup: listSetup,
      action: list,
    },
  ],
})
