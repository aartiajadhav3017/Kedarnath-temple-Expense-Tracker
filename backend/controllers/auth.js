import bcrypt from 'bcryptjs'
import { User } from '../models/index.js'
import { token, publicUser } from '../middleware/auth.js'
import { fail, str } from '../utils/input.js'

export function password(value) {
  if (typeof value !== 'string' || value.length < 12 || Buffer.byteLength(value) > 72) fail('INVALID_PASSWORD')
  return value
}
export async function login(req, res) {
  const email = str(req.body.email).toLowerCase()
  const candidate = req.body.password
  if (typeof candidate !== 'string' || Buffer.byteLength(candidate) > 72) fail('BAD_LOGIN', 401)
  const user = await User.findOne({ email })
  if (!user || !await bcrypt.compare(candidate, user.passwordHash)) fail('BAD_LOGIN', 401)
  res.json({ user: publicUser(user), token: token(user) })
}
export function me(req, res) { res.json(publicUser(req.user)) }
export async function changePassword(req, res) {
  const next = password(req.body.newPassword)
  const current = req.body.currentPassword
  if (typeof current !== 'string' || Buffer.byteLength(current) > 72 || !await bcrypt.compare(current, req.user.passwordHash)) fail('BAD_LOGIN', 401)
  const user = await User.findOneAndUpdate({ _id: req.user._id, tokenVersion: req.user.tokenVersion },
    { $set: { passwordHash: await bcrypt.hash(next, 12) }, $inc: { tokenVersion: 1 } }, { new: true })
  if (!user) fail('UNAUTHORIZED', 401)
  res.json({ user: publicUser(user), token: token(user) })
}
