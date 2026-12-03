import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import { fail } from '../utils/input.js'
export const publicUser = ({ name, email, role }) => ({ name, email, role })
export function token(user) {
  return jwt.sign({ version: user.tokenVersion }, process.env.JWT_SECRET, { subject: String(user._id), algorithm: 'HS256', expiresIn: '8h' })
}
export async function authenticate(req, res, next) {
  let payload
  try { payload = jwt.verify(req.headers.authorization?.split(/^Bearer /)[1], process.env.JWT_SECRET, { algorithms: ['HS256'] }) }
  catch { fail('UNAUTHORIZED', 401) }
  req.user = await User.findById(payload.sub)
  if (!req.user || req.user.tokenVersion !== payload.version) fail('UNAUTHORIZED', 401)
  next()
}
