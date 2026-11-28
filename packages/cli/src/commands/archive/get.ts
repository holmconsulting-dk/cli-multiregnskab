import { Command } from 'commander'
import { writeFileSync } from 'fs'
import { getArchiveFileOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'

interface GetOptions {
  company?: string
  file?: string
  out?: string
  json?: boolean
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--file <xid>', 'archive file ID (required)')
    .option('--out <path>', 'save the file content to this path')
    .option('--json', 'print metadata as JSON (file content is not included)')
}

export async function get(options: GetOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.file) fail(cmd, '--file <xid> is required. Run mr archive list to find it.')
  const archiveFileXid = parseInt(options.file!, 10)
  if (isNaN(archiveFileXid)) fail(cmd, `Invalid archive file ID: ${options.file}`)

  const client = getClient()
  const data = await getArchiveFileOp
    .execute({ companyXid, archiveFileXid, omitFileBody: !options.out }, client)
    .catch((e) => apiError(cmd, 'Failed to retrieve archive file.', e))

  if (options.out) {
    if (!data.fileBodyBase64) fail(cmd, 'The server returned no file content.')
    writeFileSync(options.out, Buffer.from(data.fileBodyBase64, 'base64'))
    console.log(`Saved ${data.fileName} to ${options.out}`)
  }

  const { fileBodyBase64: _body, ...meta } = data
  if (options.json) {
    console.log(JSON.stringify(meta, null, 2))
    return
  }
  console.log(`ID:            ${data.archiveFileXid}`)
  console.log(`File name:     ${data.fileName}`)
  console.log(`Friendly name: ${data.friendlyFilename}`)
  console.log(`Content type:  ${data.contentType}`)
  console.log(`Date:          ${data.date}`)
  for (const c of data.comments ?? []) {
    console.log(`Comment:       ${c.dateTime} ${c.userName}: ${c.comment}`)
  }
  if (data.plainText) {
    console.log()
    console.log('Text content:')
    console.log(data.plainText)
  }
}
