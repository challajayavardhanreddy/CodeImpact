import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { it, expect } from 'vitest'
import request from 'supertest'
import { isolatedApp } from './database.js'
const read = (kind) =>
  JSON.parse(
    readFileSync(
      new URL('../../postman/CodeImpact.postman_' + kind + '.json', import.meta.url),
      'utf8',
    ),
  )
it('replays all collection requests and checks their saved IDs on isolated MongoDB', async () => {
  const db = await isolatedApp()
  try {
    const agent = request.agent(db.app)
    const vars = Object.fromEntries(read('environment').values.map((x) => [x.key, x.value]))
    expect(vars.password).toBe('')
    Object.assign(vars, {
      baseUrl: '/api',
      email: 'collection@example.test',
      password: randomUUID(),
    })
    const expand = (s) =>
      s.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        expect(vars[key]).toBeTruthy()
        return vars[key]
      })
    for (const item of read('collection').item) {
      const { method, url, header, body } = item.request
      const call = agent[method.toLowerCase()](expand(url.raw))
      for (const { key, value } of header) call.set(key, value)
      const response = await (body ? call.send(JSON.parse(expand(body.raw))) : call)
      const script = item.event[0].script.exec.join('\n')
      const expected = Number(script.match(/status\((\d+)\)/)[1])
      expect(response.status, item.name).toBe(expected)
      const key = script.match(/environment\.set\("(\w+)"/)?.[1]
      if (key) {
        expect(response.body.data._id).toMatch(/^[a-f0-9]{24}$/)
        vars[key] = response.body.data._id
      }
    }
  } finally {
    await db.close()
  }
}, 180000)
