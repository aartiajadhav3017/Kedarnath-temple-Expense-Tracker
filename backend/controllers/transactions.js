import { Transaction } from '../models/index.js'
import { date, day, fail, image, money, str } from '../utils/input.js'
import { filter, ledger, mutate } from '../services/ledger.js'

function fields(body, transactionType, existingReceipt) {
  const common = { date: date(body.date ?? day()), amount: money(body.amount, 0.01),
    paymentMethod: str(body.paymentMethod), remark: str(body.remark ?? '') }
  if (transactionType === 'CASH_IN') {
    const receipt = body.receiptAmount === undefined ? existingReceipt : body.receiptAmount
    const receiptAmount = receipt == null || receipt === '' ? undefined : money(receipt, 0.01)
    if (receiptAmount !== undefined && common.amount > receiptAmount) fail('RECEIPT_BELOW_PAID')
    return { ...common, receiptAmount, donorName: str(body.donorName), villageName: str(body.villageName), cashInType: str(body.cashInType) }
  }
  return { ...common, paidTo: str(body.paidTo), description: str(body.description ?? ''),
    expenseCategory: str(body.expenseCategory), ...(body.billImage !== undefined && { billImage: image(body.billImage) }) }
}
async function find(id, session) {
  if (!/^[a-f\d]{24}$/i.test(id)) fail('NOT_FOUND', 404)
  const row = await Transaction.findById(id).session(session)
  if (!row) fail('NOT_FOUND', 404)
  return row
}
export function create(type) {
  return async (req, res) => {
    const data = fields(req.body, type)
    const row = await mutate(async session => {
      const document = new Transaction({ ...data, transactionType: type, createdBy: req.user._id })
      return document.save({ session })
    })
    res.status(201).json(row)
  }
}
export function list(type) {
  return async (req, res) => {
    const { rows: allRows, balance } = await ledger()
    const rows = filter(allRows, { ...req.query, type: type || req.query.type })
    if (req.query.sort !== 'oldest') rows.reverse()
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10))
    const page = Math.max(1, parseInt(req.query.page) || 1)
    res.json({ rows: rows.slice((page - 1) * limit, page * limit), count: rows.length, balance })
  }
}
export async function detail(req, res) { res.json(await find(req.params.id)) }
export async function update(req, res) {
  const row = await mutate(async session => {
    const document = await find(req.params.id, session)
    document.set({ ...fields(req.body, document.transactionType, document.receiptAmount), updatedBy: req.user._id })
    return document.save({ session })
  })
  res.json(row)
}
export async function remove(req, res) {
  await mutate(async session => {
    const document = await find(req.params.id, session)
    await document.deleteOne({ session })
  })
  res.sendStatus(204)
}
