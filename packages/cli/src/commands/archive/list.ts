import { Command } from 'commander'
import { listArchiveFilesOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'
import { printTable } from '../../lib/table.js'

interface ListOptions {
  company?: string
  max?: string
  folder?: string
  token?: string
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--max <n>', 'maximum number of files to list (default 100)')
    .option('--folder <xid>', 'only list files in this folder')
    .option('--token <token>', 'continuation token from a previous listing, to get the next page')
}

function parseIntOption(cmd: Command, flag: string, value: string | undefined): number | undefined {
  if (value === undefined) return undefined
  const n = parseInt(value, 10)
  if (isNaN(n)) fail(cmd, `Invalid value for ${flag}: ${value}`)
  return n
}

export async function list(options: ListOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  const maxLines = parseIntOption(cmd, '--max', options.max)
  const folderXid = parseIntOption(cmd, '--folder', options.folder)
  if (maxLines !== undefined && maxLines < 1) fail(cmd, '--max must be 1 or more')

  const client = getClient()
  const data = await listArchiveFilesOp
    .execute({ companyXid, maxLines, folderXid, continuationToken: options.token }, client)
    .catch((e) => apiError(cmd, 'Failed to retrieve archive files.', e))

  const files = data.archiveFilesList
  if (files.length === 0) {
    console.log('No archive files found.')
    return
  }
  printTable(
    ['ID', 'Date', 'Name', 'Updated'],
    files.map((f) => [String(f.xid), f.date ?? '', f.name ?? '', f.timestampLastUpdate ?? ''])
  )
  if (data.continuationToken) {
    console.log()
    console.log(`More files exist. Next page: --token ${data.continuationToken}`)
  }
}
