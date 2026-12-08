import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'

export const vatCodesArea = createArea({
  name: 'vat-codes',
  description: 'VAT codes',
  info: 'The vat-codes area lists the VAT codes (momskoder) for a company. Use it to find a valid vatCode for registration lines.',
  subcommands: [
    {
      name: 'list',
      description: 'List VAT codes',
      info: `Lists the VAT codes for the given company: code, Danish name and English name.
Examples: DKI25 is Danish 25% purchase VAT (indgående moms / købsmoms), DKU25 is Danish 25% sales VAT (udgående moms / salgsmoms).

Use --search to filter by code or name, e.g. --search DKI.
Each finance account has a default VAT code (see mr accounts list). Use this list to check or override it.`,
      setup: listSetup,
      action: list,
    },
  ],
})
