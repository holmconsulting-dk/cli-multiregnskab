import { test, expect } from 'bun:test'
import { normalizeLineAmounts } from './create.js'

test('normalizeLineAmounts converts dot decimals to comma decimals', () => {
  const out = normalizeLineAmounts([
    { accountNumber: '3010', amount: '1234.50' },
    { accountNumber: '1010', amount: '-1234.50' },
  ])
  expect(out.map((l) => l.amount)).toEqual(['1234,50', '-1234,50'])
})

test('normalizeLineAmounts accepts JSON numbers', () => {
  const out = normalizeLineAmounts([{ accountNumber: '3010', amount: -12.5 as unknown as string }])
  expect(out[0].amount).toBe('-12,5')
})

test('normalizeLineAmounts keeps Danish format unchanged', () => {
  const out = normalizeLineAmounts([{ accountNumber: '3010', amount: '1.234,50' }, { accountNumber: '1010', amount: '-100,00' }])
  expect(out.map((l) => l.amount)).toEqual(['1.234,50', '-100,00'])
})

test('normalizeLineAmounts rejects ambiguous dot amounts', () => {
  expect(() => normalizeLineAmounts([{ accountNumber: '3010', amount: '1.234' }])).toThrow('ambiguous')
})

test('normalizeLineAmounts does not change the input', () => {
  const input = [{ accountNumber: '3010', amount: '1234.50' }]
  normalizeLineAmounts(input)
  expect(input[0].amount).toBe('1234.50')
})
