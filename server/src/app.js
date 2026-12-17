import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { workspace } from './routes/workspace.js'
import { authentication } from './routes/auth.js'
import { ensure, respond, HttpError, errorHandler } from './middleware/errors.js'
export function createApp(config) {
  const app = express()
  app.use(helmet())
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const origin = req.get('origin')
    ensure(!origin || origin === config.CLIENT_ORIGIN, 403, 'Origin not allowed.')
    next()
  })
  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CodeImpact'],
    }),
  )
  // Browsers cannot submit this custom header cross-origin without preflight.
  app.use((req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method))
      ensure(req.get('X-CodeImpact') === '1', 403, 'Missing request verification header.')
    next()
  })
  app.use(express.json({ limit: '1mb' }), cookieParser())
  app.get('/api/health', (_req, res) => respond(res, { status: 'ok' }))
  app.use('/api', authentication(config), workspace)
  app.use(() => {
    throw new HttpError(404, 'Route not found.')
  })
  app.use(errorHandler)
  return app
}
