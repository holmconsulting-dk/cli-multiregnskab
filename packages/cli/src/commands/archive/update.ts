import { Command } from 'commander'
import { updateArchiveFileOp, ApiOperationError, AuthenticationError } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'

interface UpdateOptions {
  company?: string
  file?: string
  name?: string
  date?: string
  comment?: string
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--file <xid>', 'archive file ID (required)')
    .option('--name <name>', 'new user-friendly name')
    .option('--date <date>', 'new date, e.g. 2026-03-07')
    .option('--comment <text>', 'add a new comment to the file')
}

export async function update(options: UpdateOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.file) fail(cmd, '--file <xid> is required. Run mr archive list to find it.')
  const archiveFileXid = parseInt(options.file!, 10)
  if (isNaN(archiveFileXid)) fail(cmd, `Invalid archive file ID: ${options.file}`)
  if (!options.name && !options.date && !options.comment) fail(cmd, 'Give at least one of --name, --date, --comment.')

  const client = getClient()
  await updateArchiveFileOp
    .execute({ companyXid, archiveFileXid, friendlyFilename: options.name, date: options.date, comment: options.comment }, client)
    .catch((e) =>
      e instanceof ApiOperationError || e instanceof AuthenticationError
        ? apiError(cmd, 'Failed to update archive file.', e)
        : fail(cmd, e instanceof Error ? e.message : String(e))
    )

  console.log('Archive file updated.')
}
