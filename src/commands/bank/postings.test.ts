import { test, expect } from 'bun:test'
import { connectionWarning } from './postings.js'

test('connectionWarning shows the code and time', () => {
  const w = connectionWarning({ lastErrorCode: 'EXPIRED', lastErrorDateTime: '2026-03-31T15:26:53' })
  expect(w).toContain('EXPIRED at 2026-03-31T15:26:53')
})

test('connectionWarning shows the code without a time', () => {
  expect(connectionWarning({ lastErrorCode: 'REVOKED' })).toContain('REVOKED.')
})

test('connectionWarning is empty when there is no error or no status', () => {
  expect(connectionWarning({ lastErrorCode: null })).toBeUndefined()
  expect(connectionWarning(undefined)).toBeUndefined()
})
