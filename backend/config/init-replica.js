import mongoose from 'mongoose'

const host = '127.0.0.1:27018'
try {
  await mongoose.connect('mongodb://' + host + '/admin?directConnection=true', { serverSelectionTimeoutMS: 6000 })
  const admin = mongoose.connection.db.admin()
  const hello = await admin.command({ hello: 1 })
  if (!hello.setName) {
    try { await admin.command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host }] } }) }
    catch (err) { if (err.codeName !== 'AlreadyInitialized') throw err }
  }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if ((await admin.command({ hello: 1 })).isWritablePrimary) break
    if (attempt === 39) throw new Error('MongoDB did not elect a primary.')
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  console.log('MongoDB replica set is ready on ' + host)
} finally {
  await mongoose.disconnect()
}
