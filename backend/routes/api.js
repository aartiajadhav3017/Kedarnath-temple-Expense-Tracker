import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as auth from '../controllers/auth.js'
import * as tx from '../controllers/transactions.js'
import * as settings from '../controllers/settings.js'
import * as reports from '../controllers/reports.js'
import { cashInDraft } from '../controllers/cash-in-draft.js'
import { authenticate } from '../middleware/auth.js'
import { dashboard, ledger } from '../services/ledger.js'
import { fail } from '../utils/input.js'

export const api = Router()
api.post('/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, handler: (req, res) => res.status(429).json({ error: 'RATE_LIMIT' }) }), auth.login)
api.use(authenticate)
api.get('/auth/me', auth.me)
api.put('/auth/password', auth.changePassword)
api.route('/transactions/cash-in').post(tx.create('CASH_IN')).get(tx.list('CASH_IN'))
api.route('/transactions/cash-out').post(tx.create('CASH_OUT')).get(tx.list('CASH_OUT'))
api.get('/transactions/cash-in/draft', cashInDraft)
api.get('/transactions', tx.list())
api.route('/transactions/:id').get(tx.detail).put(tx.update).delete(tx.remove)
api.get('/dashboard/summary', async (req, res) => res.json(dashboard(await ledger())))
api.get('/reports/summary', reports.summary)
api.get('/reports/transactions', reports.transactions)
api.get('/reports/excel', reports.excel)
api.get('/settings', settings.get)
api.put('/settings', (req, res, next) => {
  if (req.user.role !== 'admin') fail('FORBIDDEN', 403)
  next()
}, settings.put)
api.use(() => fail('NOT_FOUND', 404))
