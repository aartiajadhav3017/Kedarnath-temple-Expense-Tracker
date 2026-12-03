import ExcelJS from 'exceljs'
import { fileURLToPath } from 'node:url'
import { fail } from '../utils/input.js'

const reviewFile = fileURLToPath(new URL('../../private-ledger/cash-in-ledger-review.xlsx', import.meta.url))

export async function cashInDraft(req, res) {
  if (req.user.role !== 'admin') fail('FORBIDDEN', 403)
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.readFile(reviewFile)
  } catch (error) {
    if (error.code === 'ENOENT' || error.message === 'File not found: ' + reviewFile) return res.json([])
    throw error
  }
  const worksheet = workbook.getWorksheet('Cash In draft')
  const rows = []
  worksheet.eachRow((row, index) => {
    if (index === 1) return
    const value = column => row.getCell(column).value
    const date = value(7)
    rows.push({
      entry: value(1), name: value(4), village: value(5), type: value(6),
      date: date instanceof Date ? date.toISOString().slice(0, 10) : null,
      method: value(8), amount: value(9), status: value(12), note: value(13)
    })
  })
  res.json(rows)
}
