import { test, expect } from 'bun:test'
import { invoiceRows } from './list.js'

const base = {
  companyXid: 1,
  invoiceXid: 10,
  customerXid: 5,
  creditNote: false,
  offer: false,
  linesHaveProductId: false,
  linesHaveNumberAndPriceEach: false,
  reverseCharge: false,
  lines: [],
}

test('invoiceRows shows type and customer name', () => {
  const rows = invoiceRows(
    [
      { ...base, date: '2026-01-31', title: 'January' },
      { ...base, offer: true },
      { ...base, creditNote: true, customerXid: 6 },
    ],
    new Map([[5, 'Acme ApS']])
  )
  expect(rows[0]).toEqual(['10', '2026-01-31', 'Invoice', 'Acme ApS', 'January'])
  expect(rows[1]).toEqual(['10', '-', 'Offer', 'Acme ApS', ''])
  expect(rows[2]![2]).toBe('Credit note')
  expect(rows[2]![3]).toBe('6')
})
