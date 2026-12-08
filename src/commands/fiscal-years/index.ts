import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'

export const fiscalYearsArea = createArea({
  name: 'fiscal-years',
  description: 'Fiscal years',
  info: 'The fiscal-years area lists the fiscal years set up for a company.',
  subcommands: [
    {
      name: 'list',
      description: 'List fiscal years',
      info: `Lists all fiscal years for the given company, latest first, with ID, start date, end date and whether the year is closed for bookkeeping.
The ID is the --fiscal-year value for mr registrations list.`,
      setup: listSetup,
      action: list,
    },
  ],
})
