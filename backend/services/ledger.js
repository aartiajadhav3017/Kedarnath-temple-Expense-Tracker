import mongoose from 'mongoose'
import { TempleSettings, Transaction } from '../models/index.js'
import { fail, day, date } from '../utils/input.js'

export const cents = amount => Math.round(amount * 100)
export function calculate(records, settings, check = false) {
  const balance = { CASH: cents(settings.cash), GPAY: cents(settings.gpay) }
  const rows = records.map(row => {
    const method = row.paymentMethod
    balance[method] += cents(row.amount) * (row.transactionType === 'CASH_IN' ? 1 : -1)
    if (check && balance[method] < 0) fail(method === 'CASH' ? 'INSUFFICIENT_CASH' : 'INSUFFICIENT_GPAY', 409)
    return { ...row, balance: (balance.CASH + balance.GPAY) / 100 }
  })
  return { rows, cash: balance.CASH / 100, gpay: balance.GPAY / 100, balance: (balance.CASH + balance.GPAY) / 100 }
}
export const totals = rows => {
  const sums = { CASH_IN: { CASH: 0, GPAY: 0 }, CASH_OUT: { CASH: 0, GPAY: 0 } }
  for (const row of rows) sums[row.transactionType][row.paymentMethod] += cents(row.amount)
  const inCash = sums.CASH_IN.CASH, inGpay = sums.CASH_IN.GPAY, outCash = sums.CASH_OUT.CASH, outGpay = sums.CASH_OUT.GPAY
  return { inCash: inCash / 100, inGpay: inGpay / 100, outCash: outCash / 100, outGpay: outGpay / 100,
    income: (inCash + inGpay) / 100, expenses: (outCash + outGpay) / 100, net: (inCash + inGpay - outCash - outGpay) / 100 }
}
const records = session => Transaction.find().select('-billImage').sort({ date: 1, createdAt: 1, _id: 1 }).session(session).lean()
export async function ledger() {
  return mongoose.connection.transaction(async session => {
    const settings = await TempleSettings.findById('temple').session(session).lean()
    return calculate(await records(session), settings)
  }, { readConcern: { level: 'snapshot' } })
}
export async function mutate(work) {
  return mongoose.connection.transaction(async session => {
    const settings = await TempleSettings.findOneAndUpdate({ _id: 'temple' }, { $inc: { revision: 1 } }, { session, new: true })
    const result = await work(session, settings)
    calculate(await records(session), settings, true)
    return result
  })
}
export function filter(rows, query) {
  const from = query.from ? date(query.from).toISOString().slice(0, 10) : ''
  const to = query.to ? date(query.to).toISOString().slice(0, 10) : ''
  if (from && to && from > to) fail('INVALID_RANGE')
  const search = String(query.search || '').trim().toLowerCase()
  return rows.filter(row => {
    const key = row.date.toISOString().slice(0, 10)
    return (!from || key >= from) && (!to || key <= to) &&
      (!query.type || row.transactionType === query.type) &&
      (!query.method || row.paymentMethod === query.method) &&
      (!search || [row.donorName, row.paidTo, row.description, row.villageName].some(value => value?.toLowerCase().includes(search)))
  })
}
export function dashboard(result) {
  const today = day()
  const months = Array.from({ length: 6 }, (_, index) => {
    const month = date(today)
    month.setUTCDate(1)
    month.setUTCMonth(month.getUTCMonth() - 5 + index)
    const key = month.toISOString().slice(0, 7)
    return { month: key, ...totals(result.rows.filter(row => row.date.toISOString().startsWith(key))) }
  })
  return { ...totals(result.rows), cash: result.cash, gpay: result.gpay, balance: result.balance,
    today: totals(result.rows.filter(row => row.date.toISOString().startsWith(today))),
    months, recent: result.rows.slice(-5).reverse() }
}
export function grouped(rows, type, field) {
  const values = new Map()
  for (const row of rows) {
    if (row.transactionType !== type) continue
    const label = row[field]
    values.set(label, (values.get(label) || 0) + cents(row.amount))
  }
  return [...values].map(([label, amount]) => ({ label, amount: amount / 100 })).sort((a, b) => b.amount - a.amount)
}
