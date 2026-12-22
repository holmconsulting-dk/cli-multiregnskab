import { test, expect } from 'bun:test'
import { formatOpeningBalances } from './list.js'

test('formatOpeningBalances lists each account', () => {
  expect(formatOpeningBalances([{ accountNumber: '3020', accountName: 'Husleje', amount: '9.999,99' }])).toEqual([
    'Opening balances',
    '    3020 Husleje  9.999,99',
  ])
})

test('formatOpeningBalances prints nothing for no values', () => {
  expect(formatOpeningBalances([])).toEqual([])
})
