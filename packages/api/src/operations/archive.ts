import { z } from 'zod'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

export const listArchiveFilesOp = {
  name: 'list_archive_files',
  description: 'List files in the document archive of a company',
  info: `Lists files in the document archive: ID, date, name and last update time.
The list can be partial. When the server returns a continuationToken, pass it in the next call to get the next page.`,
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    maxLines: z.number().int().min(1).optional().describe('Maximum number of files to return (default 100)'),
    folderXid: z.number().optional().describe('Only list files in this folder'),
    continuationToken: z.string().optional().describe('Token from a previous call, to get the next page'),
  },
  execute: async (
    input: { companyXid: number; maxLines?: number; folderXid?: number; continuationToken?: string },
    client: ApiClient
  ) => {
    const { data, error, response } = await client.GET('/archiveFiles', {
      params: {
        query: {
          companyXid: input.companyXid,
          maxLines: input.maxLines ?? 100,
          ...(input.folderXid !== undefined && { folderXid: input.folderXid }),
          ...(input.continuationToken && { continuationToken: input.continuationToken }),
        },
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export const getArchiveFileOp = {
  name: 'get_archive_file',
  description: 'Get one archive file: metadata, comments and (optionally) the file content as base64',
  info: `Gets one file from the document archive. The archive file ID comes from list_archive_files,
or from the filesAttached list of a booked registration.
Set omitFileBody to true to get metadata only. The file content is base64 in fileBodyBase64.`,
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    archiveFileXid: z.number().describe('Archive file ID'),
    omitFileBody: z.boolean().optional().describe('Set to true to omit the file content (metadata only)'),
  },
  execute: async (input: { companyXid: number; archiveFileXid: number; omitFileBody?: boolean }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/archiveFile', {
      params: {
        query: {
          companyXid: input.companyXid,
          archiveFileXid: input.archiveFileXid,
          ...(input.omitFileBody !== undefined && { omitFileBody: input.omitFileBody }),
        },
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}

export type UpdateArchiveFileInput = {
  companyXid: number
  archiveFileXid: number
  date?: string
  friendlyFilename?: string
  comment?: string
}

export const updateArchiveFileOp = {
  name: 'update_archive_file',
  description: 'Update the date, name or comment of an archive file (the file content cannot change)',
  info: `Updates an archive file. The API requires both date and friendlyFilename.
If you give only one of them, the current value of the other is read first and sent again.
comment adds a new comment to the file. It does not replace earlier comments.`,
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    archiveFileXid: z.number().describe('Archive file ID'),
    date: z.string().optional().describe('New date, YYYY-MM-DD'),
    friendlyFilename: z.string().optional().describe('New user-friendly name'),
    comment: z.string().optional().describe('New comment to add to the file'),
  },
  execute: async (input: UpdateArchiveFileInput, client: ApiClient) => {
    if (input.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new Error(`Invalid date format: ${input.date}. Expected YYYY-MM-DD.`)
    }
    if (input.date === undefined && input.friendlyFilename === undefined && input.comment === undefined) {
      throw new Error('Nothing to update. Give at least one of: date, friendlyFilename, comment.')
    }

    let date = input.date
    let friendlyFilename = input.friendlyFilename
    if (date === undefined || friendlyFilename === undefined) {
      const current = await getArchiveFileOp.execute(
        { companyXid: input.companyXid, archiveFileXid: input.archiveFileXid, omitFileBody: true },
        client
      )
      date = date ?? current.date
      friendlyFilename = friendlyFilename ?? current.friendlyFilename
    }

    const { error, response } = await client.PUT('/archiveFile/{companyXid}/{archiveFileXid}', {
      params: { path: { companyXid: input.companyXid, archiveFileXid: input.archiveFileXid } },
      body: { date, friendlyFilename, ...(input.comment && { comment: input.comment }) },
    })
    if (error || !response?.ok) throw new ApiOperationError(JSON.stringify(error ?? `HTTP ${response?.status}`), error, response)
    return { ok: true as const }
  },
}

export const deleteArchiveFileOp = {
  name: 'delete_archive_file',
  description: 'Delete an archive file. Fails with HTTP 409 when the file is delete-protected (for example used by a registration)',
  inputSchema: {
    companyXid: z.number().describe('Company ID'),
    archiveFileXid: z.number().describe('Archive file ID'),
  },
  execute: async (input: { companyXid: number; archiveFileXid: number }, client: ApiClient) => {
    const { error, response } = await client.DELETE('/archiveFile/{companyXid}/{archiveFileXid}', {
      params: { path: { companyXid: input.companyXid, archiveFileXid: input.archiveFileXid } },
    })
    if (error || !response?.ok) throw new ApiOperationError(JSON.stringify(error ?? `HTTP ${response?.status}`), error, response)
    return { ok: true as const }
  },
}
