import 'dotenv/config'
import { z } from 'zod'
const config = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\/.+/),
  JWT_SECRET: z.string().trim().min(32),
  SESSION_HOURS: z.coerce.number().int().min(1).max(168).default(8),
  CLIENT_ORIGIN: z.string().refine((s) => {
    try {
      return new URL(s).origin === s && /^https?:\/\//.test(s)
    } catch {
      return false
    }
  }),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})
export function settings() {
  const result = config.safeParse(process.env)
  if (!result.success)
    throw Error(
      'Check server/.env settings for ' +
        result.error.issues.map((x) => x.path.join('.')).join(', '),
    )
  if (result.data.NODE_ENV === 'production' && !result.data.CLIENT_ORIGIN.startsWith('https://'))
    throw Error('Use HTTPS for CLIENT_ORIGIN in production')
  return result.data
}
