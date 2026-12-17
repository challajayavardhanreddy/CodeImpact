import { settings } from './config/env.js'
import { connect } from './models/index.js'
import { createApp } from './app.js'
import mongoose from 'mongoose'
const config = settings()
try {
  await connect(config.MONGODB_URI)
  const server = createApp(config).listen(config.PORT, () =>
    console.log('CodeImpact API listening on port ' + config.PORT),
  )
  server.on('error', (err) => {
    console.error('Server failed:', err.code)
    process.exit(1)
  })
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, () =>
      server.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      }),
    )
} catch (err) {
  console.error('Database startup failed. Check MongoDB and server/.env.', err.name)
  process.exit(1)
}
