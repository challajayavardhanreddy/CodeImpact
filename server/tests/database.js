import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { connect } from '../src/models/index.js'
import mongoose from 'mongoose'
import { randomBytes } from 'node:crypto'
import { createApp } from '../src/app.js'

// Deliberately ignore application credentials and MONGODB_URI.
export async function isolatedApp(origin = 'http://localhost:5173') {
  const db = await MongoMemoryServer.create({
    binary: { version: '7.0.24' },
    instance: {
      dbName: 'codeimpact_test',
      args: process.platform === 'win32' ? [] : ['--nounixsocket'],
    },
  })
  try {
    await connect(db.getUri('codeimpact_test'))
  } catch (e) {
    await db.stop()
    throw e
  }
  return {
    app: createApp({
      NODE_ENV: 'test',
      SESSION_HOURS: 1,
      CLIENT_ORIGIN: origin,
      JWT_SECRET: randomBytes(40).toString('hex'),
    }),
    close: async () => {
      await mongoose.disconnect()
      await db.stop()
    },
  }
}
