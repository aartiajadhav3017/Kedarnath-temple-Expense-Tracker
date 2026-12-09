// Same Express app as server.js, without app.listen, so Vercel can run it (see api/index.mjs).
import express from 'express'
import { api } from './routes/api.js'

export const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(express.json({ limit: '3mb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (['POST', 'PUT'].includes(req.method) && (!req.body || Array.isArray(req.body))) {
    return res.status(400).json({ error: 'INVALID_INPUT' })
  }
  next()
}, api)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.name === 'ValidationError' || err.type === 'entity.parse.failed') return res.status(400).json({ error: 'INVALID_INPUT' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'INVALID_IMAGE' })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'SERVER_ERROR' })
})
