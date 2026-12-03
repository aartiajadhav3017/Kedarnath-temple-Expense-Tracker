import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'
import { existsSync } from 'node:fs'
import mongoose from 'mongoose'
import ExcelJS from 'exceljs'

test('authenticated MongoDB CRUD, concurrent balance protection, reports and export', { skip: !process.env.MONGO_TEST_URI, timeout: 90_000 }, async () => {
  const uri = new URL(process.env.MONGO_TEST_URI)
  assert.match(uri.pathname, /^\/temple_test_[a-z0-9_]+$/)
  uri.pathname += '_' + randomBytes(5).toString('hex')
  const probe = createServer()
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve))
  const { port } = probe.address()
  await new Promise(resolve => probe.close(resolve))
  const password = randomBytes(20).toString('hex')
  const child = spawn(process.execPath, [fileURLToPath(new URL('./server.js', import.meta.url))], {
    env: { ...process.env, MONGODB_URI: uri.href, JWT_SECRET: randomBytes(40).toString('hex'), HOST: '127.0.0.1',
      ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD: password, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  let logs = ''
  child.stderr.on('data', chunk => { logs += chunk })
  let token
  const request = (path, method = 'GET', body) => fetch('http://127.0.0.1:' + port + '/api' + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    ...(body && { body: JSON.stringify(body) })
  })
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Startup timed out. ' + logs)), 55000)
      child.stdout.on('data', data => { if (String(data).includes('API is ready')) { clearTimeout(timer); resolve() } })
      child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited ' + code + '. ' + logs)) })
    })
    if (existsSync(new URL('../frontend/dist/index.html', import.meta.url))) {
      const origin = 'http://127.0.0.1:' + port
      const page = await fetch(origin + '/transactions')
      assert.equal(page.status, 200)
      const html = await page.text()
      const script = html.match(/<script[^>]+src="([^"]+)"/)?.[1]
      assert.ok(script)
      assert.equal((await fetch(origin + script)).status, 200)
    }
    assert.equal((await request('/dashboard/summary')).status, 401)
    const login = await request('/auth/login','POST',{ email: 'admin@example.test', password })
    assert.equal(login.status, 200)
    token = (await login.json()).token
    assert.equal((await request('/auth/me')).status, 200)
    const qr = 'data:image/png;base64,AA=='
    assert.equal((await request('/settings','PUT',{ name: 'केदारनाथ महाकाली मंदिर', upi: 'temple@upi', cash: 20, gpay: 10, qr })).status, 200)
    assert.equal((await (await request('/settings')).json()).qr, qr)
    const income = { donorName: 'सीता', villageName: 'पुणे', amount: 100, cashInType: 'DENAGI', paymentMethod: 'CASH', date: '2026-12-01' }
    const invalidReceipt = await request('/transactions/cash-in','POST',{ ...income, receiptAmount: 50 })
    assert.equal(invalidReceipt.status, 400)
    assert.equal((await invalidReceipt.json()).error, 'RECEIPT_BELOW_PAID')
    const created = await request('/transactions/cash-in','POST',{ ...income, receiptAmount: 250 })
    assert.equal(created.status, 201)
    const item = await created.json()
    const expense = { paidTo: 'Vendor', expenseCategory: 'CEMENT', amount: 75, paymentMethod: 'CASH', date: '2026-12-02', billImage: qr }
    const results = await Promise.all([request('/transactions/cash-out','POST',expense), request('/transactions/cash-out','POST',expense)])
    assert.deepEqual(results.map(result => result.status).sort(), [201,409])
    const paid = await results.find(result => result.ok).json()
    assert.equal((await request('/transactions/cash-out','POST',{ ...expense, paymentMethod: 'GPAY' })).status, 409)
    assert.equal((await request('/transactions/' + item._id,'DELETE')).status, 409)
    assert.equal((await request('/transactions/' + item._id,'PUT',{ ...income, amount: 30 })).status, 409)
    assert.equal((await request('/transactions/' + item._id,'PUT',{ ...income, amount: 105 })).status, 200)
    assert.equal((await (await request('/transactions/' + paid._id)).json()).billImage, qr)
    const filtered = await (await request('/transactions?type=CASH_IN&search=' + encodeURIComponent('सीता'))).json()
    assert.equal(filtered.count, 1)
    assert.equal(filtered.rows[0].receiptAmount, 250)
    assert.equal(filtered.rows[0].amount, 105)
    assert.equal(filtered.balance, 60)
    const cashIn = await (await request('/transactions/cash-in?from=2026-12-02&to=2026-12-02')).json()
    assert.equal(cashIn.count, 0)
    assert.equal(cashIn.balance, 60)
    const cashOut = await (await request('/transactions/cash-out?from=2026-12-02&to=2026-12-02')).json()
    assert.equal(cashOut.count, 1)
    assert.equal(cashOut.balance, 60)
    const overview = await (await request('/dashboard/summary')).json()
    assert.equal(overview.balance, 60)
    assert.equal(overview.cash, 50)
    assert.equal(overview.gpay, 10)
    const report = await (await request('/reports/summary?from=2026-12-02&to=2026-12-02')).json()
    assert.equal(report.net, -75)
    assert.equal(report.rows[0].balance, 60)
    const exported = await request('/reports/excel?lang=mr&from=2026-12-02')
    assert.equal(exported.status, 200)
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(Buffer.from(await exported.arrayBuffer()))
    assert.equal(workbook.worksheets[0].getCell('B2').value, 'खर्च')
    assert.equal(workbook.worksheets[0].getCell('J2').value, 60)
    assert.equal((await request('/transactions/' + paid._id,'DELETE')).status, 204)
    assert.equal((await request('/transactions/' + item._id,'DELETE')).status, 204)
    const changed = await request('/auth/password','PUT',{ currentPassword: password, newPassword: password + 'new' })
    assert.equal(changed.status, 200)
    assert.equal((await request('/auth/me')).status, 401)
    token = (await changed.json()).token
    assert.equal((await request('/auth/me')).status, 200)
  } finally {
    child.kill()
    await mongoose.connect(uri.href, { serverSelectionTimeoutMS: 4000 })
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  }
})
