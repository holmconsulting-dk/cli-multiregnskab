import { Command } from 'commander'
import { deleteArchiveFileOp, ApiOperationError } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'

interface DeleteOptions {
  company?: string
  file?: string
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd.option('--file <xid>', 'archive file ID (required)')
}

export async function del(options: DeleteOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.file) fail(cmd, '--file <xid> is required. Run mr archive list to find it.')
  const archiveFileXid = parseInt(options.file!, 10)
  if (isNaN(archiveFileXid)) fail(cmd, `Invalid archive file ID: ${options.file}`)

  const client = getClient()
  await deleteArchiveFileOp.execute({ companyXid, archiveFileXid }, client).catch((e) => {
    if (e instanceof ApiOperationError && e.response?.status === 409) {
      console.error('The file is delete-protected (for example, a registration uses it). It is not deleted.')
      process.exit(1)
    }
    if (e instanceof ApiOperationError && e.response?.status === 404) {
      console.error('Archive file not found.')
      process.exit(1)
    }
    return apiError(cmd, 'Failed to delete archive file.', e)
  })

  console.log('Archive file deleted.')
}
