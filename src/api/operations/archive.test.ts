import { test, expect } from 'bun:test'
import { listArchiveFilesOp, getArchiveFileOp, updateArchiveFileOp, deleteArchiveFileOp } from './archive.js'
import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

type Call = { method: string; path: string; init: any }

function recordingClient(data: unknown, calls: Call[] = []): ApiClient {
  const handler = (method: string) => async (path: string, init: any) => {
    calls.push({ method, path, init })
    return { data, error: undefined, response: { ok: true, status: 200 } }
  }
  return { GET: handler('GET'), PUT: handler('PUT'), DELETE: handler('DELETE') } as unknown as ApiClient
}

function errorClient(status = 400): ApiClient {
  const fail = async () => ({ data: undefined, error: { msg: 'nope' }, response: { ok: false, status } })
  return { GET: fail, PUT: fail, DELETE: fail } as unknown as ApiClient
}

test('listArchiveFilesOp sends maxLines 100 by default and optional filters', async () => {
  const calls: Call[] = []
  await listArchiveFilesOp.execute({ companyXid: 7 }, recordingClient({ archiveFilesList: [] }, calls))
  expect(calls[0].path).toBe('/archiveFiles')
  expect(calls[0].init.params.query).toEqual({ companyXid: 7, maxLines: 100 })

  await listArchiveFilesOp.execute(
    { companyXid: 7, maxLines: 5, folderXid: 3, continuationToken: 'abc' },
    recordingClient({ archiveFilesList: [] }, calls)
  )
  expect(calls[1].init.params.query).toEqual({ companyXid: 7, maxLines: 5, folderXid: 3, continuationToken: 'abc' })
})

test('getArchiveFileOp sends omitFileBody only when set', async () => {
  const calls: Call[] = []
  await getArchiveFileOp.execute({ companyXid: 7, archiveFileXid: 9 }, recordingClient({}, calls))
  expect(calls[0].path).toBe('/archiveFile')
  expect(calls[0].init.params.query).toEqual({ companyXid: 7, archiveFileXid: 9 })
  await getArchiveFileOp.execute({ companyXid: 7, archiveFileXid: 9, omitFileBody: true }, recordingClient({}, calls))
  expect(calls[1].init.params.query.omitFileBody).toBe(true)
})

test('updateArchiveFileOp sends both fields without a read when both are given', async () => {
  const calls: Call[] = []
  const result = await updateArchiveFileOp.execute(
    { companyXid: 7, archiveFileXid: 9, date: '2026-03-07', friendlyFilename: 'Receipt', comment: 'ok' },
    recordingClient(undefined, calls)
  )
  expect(result).toEqual({ ok: true })
  expect(calls).toHaveLength(1)
  expect(calls[0].method).toBe('PUT')
  expect(calls[0].init.body).toEqual({ date: '2026-03-07', friendlyFilename: 'Receipt', comment: 'ok' })
})

test('updateArchiveFileOp reads the current value for a missing field', async () => {
  const calls: Call[] = []
  const client = {
    GET: async (path: string, init: any) => {
      calls.push({ method: 'GET', path, init })
      return { data: { date: '2025-01-02', friendlyFilename: 'Old name' }, error: undefined, response: { ok: true, status: 200 } }
    },
    PUT: async (path: string, init: any) => {
      calls.push({ method: 'PUT', path, init })
      return { data: undefined, error: undefined, response: { ok: true, status: 200 } }
    },
  } as unknown as ApiClient
  await updateArchiveFileOp.execute({ companyXid: 7, archiveFileXid: 9, friendlyFilename: 'New name' }, client)
  expect(calls.map((c) => c.method)).toEqual(['GET', 'PUT'])
  expect(calls[0].init.params.query.omitFileBody).toBe(true)
  expect(calls[1].init.body).toEqual({ date: '2025-01-02', friendlyFilename: 'New name' })
})

test('updateArchiveFileOp rejects a bad date and an empty update', async () => {
  const client = recordingClient({})
  await expect(updateArchiveFileOp.execute({ companyXid: 1, archiveFileXid: 2, date: '07-03-2026' }, client)).rejects.toThrow('Invalid date')
  await expect(updateArchiveFileOp.execute({ companyXid: 1, archiveFileXid: 2 }, client)).rejects.toThrow('Nothing to update')
})

test('deleteArchiveFileOp calls DELETE and keeps the 409 status on the error', async () => {
  const calls: Call[] = []
  const result = await deleteArchiveFileOp.execute({ companyXid: 7, archiveFileXid: 9 }, recordingClient(undefined, calls))
  expect(result).toEqual({ ok: true })
  expect(calls[0].path).toBe('/archiveFile/{companyXid}/{archiveFileXid}')
  expect(calls[0].init.params.path).toEqual({ companyXid: 7, archiveFileXid: 9 })

  const err = await deleteArchiveFileOp.execute({ companyXid: 7, archiveFileXid: 9 }, errorClient(409)).catch((e) => e)
  expect(err).toBeInstanceOf(ApiOperationError)
  expect(err.response.status).toBe(409)
})

test('archive read ops throw ApiOperationError on failure', async () => {
  await expect(listArchiveFilesOp.execute({ companyXid: 1 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
  await expect(getArchiveFileOp.execute({ companyXid: 1, archiveFileXid: 2 }, errorClient())).rejects.toBeInstanceOf(ApiOperationError)
})
