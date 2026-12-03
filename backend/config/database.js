import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, TempleSettings, defaultTempleName } from '../models/index.js'
import { password } from '../controllers/auth.js'

export async function connect() {
  const { MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32) throw new Error('Set MONGODB_URI and a JWT_SECRET of at least 32 characters.')
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
  const topology = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!topology.setName && topology.msg !== 'isdbgrid') throw new Error('Use a MongoDB replica set or sharded cluster for ledger transactions.')
  await User.init()
  await TempleSettings.updateOne({ _id: 'temple' }, { $setOnInsert: { name: defaultTempleName } }, { upsert: true })
  await TempleSettings.updateOne({ _id: 'temple', name: 'Temple Expense Tracker' }, { $set: { name: defaultTempleName } })
  if (!await User.exists({ role: 'admin' })) {
    const email = ADMIN_EMAIL?.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Set ADMIN_EMAIL for the first administrator.')
    await User.updateOne({ email }, { $setOnInsert: { name: 'Admin', role: 'admin', passwordHash: await bcrypt.hash(password(ADMIN_PASSWORD), 12) } },
      { upsert: true, runValidators: true })
  }
}
