import ExcelJS from 'exceljs'
import { filter, grouped, ledger, totals } from '../services/ledger.js'
const selected = async query => filter((await ledger()).rows, query)
export async function summary(req, res) {
  const rows = await selected(req.query)
  res.json({ ...totals(rows),
    donors: grouped(rows, 'CASH_IN', 'donorName'), villages: grouped(rows, 'CASH_IN', 'villageName'),
    donations: grouped(rows, 'CASH_IN', 'cashInType'), categories: grouped(rows, 'CASH_OUT', 'expenseCategory'), rows })
}
export async function transactions(req, res) { res.json(await selected(req.query)) }
export async function excel(req, res) {
  const rows = await selected(req.query)
  const workbook = new ExcelJS.Workbook()
  const marathi = req.query.lang === 'mr'
  const labels = (en, mr) => marathi ? mr : en
  const sheet = workbook.addWorksheet(labels('Transactions', 'व्यवहार'), { views: [{ state: 'frozen', ySplit: 1 }] })
  const headers = labels(['Date','Transaction Type','Donor Name / Paid To','Village','Donation Type','Expense Category','Payment Method','Cash In','Cash Out','Running Balance','Remark'],
    ['दिनांक','व्यवहार प्रकार','देणगीदार / रक्कम दिली','गाव','देणगी प्रकार','खर्च वर्ग','पेमेंट पद्धत','जमा','खर्च','चालू शिल्लक','शेरा'])
  sheet.columns = headers.map((header, i) => ({ header, width: [14,17,28,20,18,23,18,16,16,20,36][i] }))
  sheet.getRow(1).font = { bold: true, color: { argb: 'FF2C201B' } }
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF7900' } }
  sheet.getColumn(1).numFmt = 'dd-mm-yyyy'
  const currency = '"₹"#,##0.00;[Red]-"₹"#,##0.00'
  for (const col of [8, 9, 10]) sheet.getColumn(col).numFmt = currency
  const categories = labels(['Cement','Sand','Bricks','Steel','Labour','Transportation','Electrical Work','Plumbing','Construction Material','Other'],
    ['सिमेंट','वाळू','विटा','स्टील','मजुरी','वाहतूक','विद्युत काम','प्लंबिंग','बांधकाम साहित्य','इतर'])
  const categoryKeys = ['CEMENT','SAND','BRICKS','STEEL','LABOUR','TRANSPORT','ELECTRICAL','PLUMBING','MATERIAL','OTHER']
  for (const row of rows) {
    const incoming = row.transactionType === 'CASH_IN'
    sheet.addRow([row.date, incoming ? labels('Cash In','जमा') : labels('Cash Out','खर्च'), row.donorName || row.paidTo, row.villageName,
      incoming ? (row.cashInType === 'DENAGI' ? labels('Donation','देणगी') : labels('Contribution','वर्गणी')) : '',
      categories[categoryKeys.indexOf(row.expenseCategory)] || '', row.paymentMethod === 'CASH' ? labels('Cash','रोख') : 'GPay',
      incoming ? row.amount : null, incoming ? null : row.amount, row.balance, row.remark])
  }
  sheet.autoFilter = { from: 'A1', to: 'K1' }
  const overview = workbook.addWorksheet(labels('Summary','सारांश'))
  overview.columns = [{ width: 28 }, { width: 20, style: { numFmt: currency } }]
  const sums = totals(rows)
  overview.addRows([[labels('Summary','सारांश')], [labels('Total Cash In','एकूण जमा'), sums.income], [labels('Total Cash Out','एकूण खर्च'), sums.expenses],
    [labels('Net Balance','निव्वळ शिल्लक'), sums.net]])
  overview.getRow(1).font = { bold: true }
  res.attachment('temple-transactions.xlsx')
  await workbook.xlsx.write(res)
  res.end()
}
