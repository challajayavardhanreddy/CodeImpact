import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import { HttpError, ensure, respond } from '../middleware/errors.js'
import { parse, login, register } from '../validators/input.js'
export function authentication(config) {
  const router = Router()
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { message: 'Too many attempts. Try again in 15 minutes.' } },
  })
  const secure = config.NODE_ENV === 'production'
  const cookie = { httpOnly: true, secure, sameSite: 'lax', path: '/' }
  const name = secure ? '__Host-codeimpact' : 'codeimpact'
  const seconds = config.SESSION_HOURS * 3600
  const publicUser = ({ _id, name, email, createdAt }) => ({ _id, name, email, createdAt })
  function grant(res, user, status) {
    const token = jwt.sign({ sub: String(user._id) }, config.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: seconds,
      issuer: 'codeimpact',
    })
    res.cookie(name, token, { ...cookie, maxAge: seconds * 1000 })
    return respond(res, publicUser(user), status)
  }
  router.post('/auth/register', limit, async (req, res) => {
    const { name, email, password } = parse(register, req.body)
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) })
    grant(res, user, 201)
  })
  router.post('/auth/login', limit, async (req, res) => {
    const { email, password } = parse(login, req.body)
    const user = await User.findOne({ email }).select('+passwordHash')
    ensure(
      user && (await bcrypt.compare(password, user.passwordHash)),
      401,
      'Invalid email or password.',
    )
    grant(res, user, 200)
  })
  router.post('/auth/logout', (_req, res) => {
    res.clearCookie(name, cookie)
    respond(res, { signedOut: true })
  })
  router.use(async (req, _res, next) => {
    let payload
    try {
      payload = jwt.verify(req.cookies[name], config.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'codeimpact',
      })
    } catch {
      throw new HttpError(401, 'Sign in to continue. Your session may have expired.')
    }
    req.user = await User.findById(payload.sub).lean()
    ensure(req.user, 401, 'Sign in to continue.')
    next()
  })
  router.get('/auth/me', (req, res) => respond(res, publicUser(req.user)))
  return router
}
