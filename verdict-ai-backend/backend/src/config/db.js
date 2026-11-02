import dns from 'node:dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])
import mongoose from 'mongoose'

// Defence in depth against NoSQL operator injection ({"email": {"$ne": null}} etc.):
// any $-operator found in a *filter value* is treated as a literal unless wrapped in mongoose.trusted().
mongoose.set('sanitizeFilter', true)

export default async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
    const { name, host } = mongoose.connection
    console.log(`MongoDB connected (db: "${name}", host: ${host})`)
    if (name === 'test') {
      console.warn(
        'WARNING: connected to the default "test" database. Add the database name to MONGO_URI, ' +
          'e.g. ...mongodb.net/verdictai'
      )
    }
  } catch (err) {
    console.error('MongoDB connection failed:', err.message)
    process.exit(1)
  }

  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'))
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'))

  const shutdown = async () => {
    await mongoose.connection.close().catch(() => {})
    process.exit(0)
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}
