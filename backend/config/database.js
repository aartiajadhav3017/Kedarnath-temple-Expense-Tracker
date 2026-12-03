import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, TempleSettings, defaultTempleName } from '../models/index.js'
import { password } from '../controllers/auth.js'

export async function connect() {
  const { MONGODB_URI, MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  const uri = MONGODB_URI?.trim() || MONGO_URI?.trim()
  if (!uri) throw new Error('Set MONGODB_URI or MONGO_URI to your MongoDB connection string.')
  if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('Set a JWT_SECRET of at least 32 characters.')
  if (/:(?:<[^>]+>|%3c[^%]+%3e)@/i.test(uri)) {
    throw new Error('Replace the password placeholder in your MongoDB URI with your database user password.')
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    ...(!/^mongodb(?:\+srv)?:\/\/[^/?]+\/[^?]+/.test(uri) && { dbName: 'temple_expenses' })
  })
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
  const atlas = mongoose.connection.getClient().options.srvHost?.endsWith('.mongodb.net')
  console.log(atlas ? 'MongoDB Atlas connected.' : 'MongoDB connected.')
}
