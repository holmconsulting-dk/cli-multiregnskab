import { createArea } from '../../lib/area.js'
import { setup as createSetup, create } from './create.js'
import { setup as unitsOfMeasureSetup, unitsOfMeasure } from './units-of-measure.js'
import { setup as attachSetup, attachFile } from './attach-file.js'
import { setup as listSetup, list } from './list.js'
import { createInvoiceOp, addFileToInvoiceOp } from '../../api/index.js'

export const invoicesArea = createArea({
  name: 'invoices',
  description: 'Manage invoices',
  info: 'The invoices area provides commands for listing and creating invoices, offers, and credit notes in Multiregnskab.',
  subcommands: [
    {
      name: 'list',
      description: 'List invoices, offers, and credit notes (BETA)',
      info: `Lists invoices, offers and credit notes for a company, drafts included: ID, date, type, customer and title. BETA access in the API.

CLI usage:
  mr invoices list --company <xid> [--fiscal-year <xid>]

Without --fiscal-year the server uses the current (or last) fiscal year. Find fiscal year IDs with "mr fiscal-years list".
An empty list can also mean that the company has no BETA access.`,
      setup: listSetup,
      action: list,
    },
    {
      name: 'create',
      description: 'Create a new invoice, offer, or credit note',
      info: createInvoiceOp.info,
      setup: createSetup,
      action: create,
    },
    {
      name: 'attach-file',
      description: 'Attach a file to a draft invoice',
      info: `${addFileToInvoiceOp.info}

CLI usage:
  mr invoices attach-file --company <xid> --invoice <xid> --file <path>

The content type is inferred from the file extension.`,
      setup: attachSetup,
      action: attachFile,
    },
    {
      name: 'units-of-measure',
      description: 'List available units of measure',
      info: 'Lists all units of measure available for invoice lines, e.g. EA (each), hours, litres. Use --lang to get names in Danish (DA) or English (EN).',
      setup: unitsOfMeasureSetup,
      action: unitsOfMeasure,
    },
  ],
})
