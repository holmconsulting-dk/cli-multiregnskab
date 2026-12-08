import { createArea } from '../../lib/area.js'
import { setup as listSetup, list } from './list.js'
import { setup as getSetup, get } from './get.js'
import { setup as updateSetup, update } from './update.js'
import { setup as deleteSetup, del } from './delete.js'

export const archiveArea = createArea({
  name: 'archive',
  description: 'Document archive (receipts and other files)',
  info: `The archive area works with the document archive of a company. A booked registration lists the IDs of its
attached files. Use those IDs with mr archive get to read the file.

Typical flow:
  1. mr registrations list --company <xid> --fiscal-year <xid>   -> shows file IDs per registration
  2. mr archive get --company <xid> --file <xid> --out receipt.pdf`,
  subcommands: [
    {
      name: 'list',
      description: 'List files in the archive',
      info: `Lists files in the document archive: ID, date, name and last update time.

Required:
  --company <xid>   Company ID

Optional:
  --max <n>         Maximum number of files (default 100)
  --folder <xid>    Only list files in this folder
  --token <token>   Continuation token from a previous listing. When more files exist, the listing prints the token.`,
      setup: listSetup,
      action: list,
    },
    {
      name: 'get',
      description: 'Show one archive file, or save its content',
      info: `Shows metadata, comments and text content of one archive file.

Required:
  --company <xid>   Company ID
  --file <xid>      Archive file ID

Optional:
  --out <path>      Save the file content to this path. Without --out, the content is not downloaded.
  --json            Print metadata as JSON (the file content is not included)`,
      setup: getSetup,
      action: get,
    },
    {
      name: 'update',
      description: 'Change the name, date or comment of an archive file',
      info: `Changes metadata of an archive file. The file content cannot change.

Required:
  --company <xid>   Company ID
  --file <xid>      Archive file ID
  and at least one of:
  --name <name>     New user-friendly name
  --date <date>     New date, e.g. 2026-03-07
  --comment <text>  Add a new comment. Earlier comments stay.

The API needs both name and date. If you give only one, the CLI reads the current value of the other and sends it again.`,
      setup: updateSetup,
      action: update,
    },
    {
      name: 'delete',
      description: 'Delete an archive file',
      info: `Deletes an archive file. This cannot be undone.

Required:
  --company <xid>   Company ID
  --file <xid>      Archive file ID

The server refuses (HTTP 409) when the file is delete-protected, for example when a registration uses it.`,
      setup: deleteSetup,
      action: del,
    },
  ],
})
