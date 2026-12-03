import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, filter, totals } from './services/ledger.js'
import { date } from './utils/input.js'
const row = (type, method, amount, day) => ({ transactionType: type, paymentMethod: method, amount, date: date(day) })

test('opening balances, paise and filtered running balances', () => {
  const data = calculate([
    row('CASH_IN','CASH',0.1,'2026-12-01'),
    row('CASH_IN','GPAY',0.2,'2026-12-01'),
    row('CASH_OUT','CASH',0.33,'2026-12-02')
  ], { cash: 0.23, gpay: 0 }, true)
  assert.equal(data.cash, 0)
  assert.equal(data.gpay, 0.2)
  assert.equal(data.balance, 0.2)
  const range = filter(data.rows, { from: '2026-12-02', to: '2026-12-02' })
  assert.equal(range[0].balance, 0.2)
  assert.equal(totals(range).net, -0.33)
})
test('later income or another payment method cannot fund an earlier expense', () => {
  const rows = [row('CASH_IN','GPAY',50,'2026-12-01'), row('CASH_OUT','CASH',10,'2026-12-01'), row('CASH_IN','CASH',20,'2026-12-02')]
  assert.throws(() => calculate(rows, { cash: 0, gpay: 0 }, true), /INSUFFICIENT_CASH/)
  assert.throws(() => filter(rows, { from: '2026-12-02', to: '2026-12-01' }), /INVALID_RANGE/)
  assert.throws(() => date('2026-02-30'), /INVALID_DATE/)
})
