import { Command } from 'commander'
import { readFileSync, existsSync } from 'fs'
import { basename } from 'path'
import { addFileToInvoiceOp } from '@holmconsulting-dk/multiregnskab-api'
import { getClient } from '../../lib/client.js'
import { setupCompanyOption, parseCompanyXid } from '../../lib/company.js'
import { fail, apiError } from '../../lib/error.js'
import { inferContentType } from '../registrations/upload-file.js'

interface AttachOptions {
  company?: string
  invoice?: string
  file?: string
}

export function setup(cmd: Command) {
  setupCompanyOption(cmd)
  cmd
    .option('--invoice <xid>', 'invoice ID, as printed by mr invoices create (required)')
    .option('--file <path>', 'path to the file to attach (required)')
}

export async function attachFile(options: AttachOptions, cmd: Command) {
  const companyXid = parseCompanyXid(options, cmd)
  if (!options.invoice) fail(cmd, '--invoice <xid> is required')
  if (!options.file) fail(cmd, '--file <path> is required')
  const invoiceXid = parseInt(options.invoice!, 10)
  if (isNaN(invoiceXid)) fail(cmd, `Invalid invoice ID: ${options.invoice}`)
  if (!existsSync(options.file!)) fail(cmd, `File not found: ${options.file}`)

  const client = getClient()
  await addFileToInvoiceOp
    .execute(
      {
        companyXid,
        invoiceXid,
        fileBodyBase64: readFileSync(options.file!).toString('base64'),
        contentType: inferContentType(options.file!),
        fileName: basename(options.file!),
      },
      client
    )
    .catch((e) => apiError(cmd, `Failed to attach file: ${options.file}`, e))

  console.log('File attached to invoice.')
}
