import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
for (const app of ['client', 'server']) {
  const file = app + '/.env'
  if (existsSync(file)) {
    console.log('Kept ' + file)
    continue
  }
  const template = readFileSync(file + '.example', 'utf8')
  writeFileSync(
    file,
    template.replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(48).toString('hex')),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Created ' + file)
}
