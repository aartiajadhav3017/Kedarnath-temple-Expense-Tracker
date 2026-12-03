import express from 'express'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { api } from './routes/api.js'
import { connect } from './config/database.js'


const app = express()
const dist = fileURLToPath(new URL('../frontend/dist/', import.meta.url))
app.disable('x-powered-by')
app.use(express.json({ limit: '3mb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (['POST', 'PUT'].includes(req.method) && (!req.body || Array.isArray(req.body))) {
    return res.status(400).json({ error: 'INVALID_INPUT' })
  }
  next()
}, api)
if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist))
  app.get('/{*path}', (req, res) => res.sendFile(join(dist, 'index.html')))
}
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.name === 'ValidationError' || err.type === 'entity.parse.failed') return res.status(400).json({ error: 'INVALID_INPUT' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'INVALID_IMAGE' })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'SERVER_ERROR' })
})
try {
  await connect()
  app.listen(Number(process.env.PORT || 3001), process.env.HOST || '127.0.0.1', () => console.log('Shree Kedarnath Mahakali Mandir Jirnodhar API is ready.'))
} catch (err) {
  console.error(err.message)
  process.exit(1)
}
