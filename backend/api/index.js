// Vercel entry for the backend project: every request is routed here (see backend/vercel.json).
import { app } from '../app.js'
import { connect } from '../config/database.js'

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
