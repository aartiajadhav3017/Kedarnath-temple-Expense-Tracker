// Vercel entry: every /api/* request is routed here (see vercel.json).
import { app } from '../backend/app.js'
import { connect } from '../backend/config/database.js'

let ready
export default async function handler(req, res) {
  try {
    await (ready ??= connect().catch(err => { ready = undefined; throw err }))
  } catch (err) {
    console.error(err.message)
    return res.status(500).json({ error: 'SERVER_ERROR' })
  }
  return app(req, res)
}
