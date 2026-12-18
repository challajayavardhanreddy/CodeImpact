import { beforeAll, afterAll, it, expect, describe } from 'vitest'
import request from 'supertest'
import { isolatedApp } from './database.js'
import { User, Analysis, Dependency, Component } from '../src/models/index.js'
import { randomUUID } from 'node:crypto'
import { sampleFile } from '../src/services/projects.js'
let db, app, a, b, p, q, left, right, foreign, edge, report
const details = { name: 'Alice', email: 'alice@example.test', password: randomUUID() }
const { email, password } = details
const node = (name) => ({ name, criticality: 'High', type: 'API' })
const link = (source, target) => ({ source, target, type: 'API call' })
const call = (agent, method, path, body, status = 200) =>
  agent[method]('/api' + path)
    .set('X-CodeImpact', '1')
    .send(body)
    .expect(status)
    .then((res) => res.body.data)
const create = (path, body, code = 201) => call(a, 'post', path, body, code)
beforeAll(async () => {
  db = await isolatedApp()
  app = db.app
  a = request.agent(app)
  b = request.agent(app)
  await call(b, 'post', '/auth/register', { ...details, email: 'bob@example.test' }, 201)
}, 180000)
afterAll(async () => {
  await db?.close()
})
describe.sequential('isolated user workflow', () => {
  it('returns a health response', async () => request(app).get('/api/health').expect(200))
  it('denies anonymous reads', async () => request(app).get('/api/projects').expect(401))
  it('rejects missing CSRF headers and foreign origins', async () => {
    await request(app).post('/api/auth/login').send({ email, password }).expect(403)
    await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example')
      .set('X-CodeImpact', '1')
      .send({ email, password })
      .expect(403)
  })
  it('registers with an HTTP-only cookie and stores a hash', async () => {
    const r = await a.post('/api/auth/register').set('X-CodeImpact', '1').send(details).expect(201)
    expect(r.headers['set-cookie'][0]).toContain('HttpOnly')
    expect(r.body.data).not.toHaveProperty('passwordHash')
    expect((await User.findOne({ email }).select('+passwordHash')).passwordHash).not.toBe(password)
  })
  it('rejects duplicate normalized email', async () =>
    create('/auth/register', { ...details, email: email.toUpperCase() }, 409))
  it('logs out and invalidates browser access', async () => {
    await create('/auth/logout', {}, 200)
    await a.get('/api/auth/me').expect(401)
  })
  it('rejects invalid credentials', async () =>
    create('/auth/login', { email, password: randomUUID() }, 401))
  it('rejects operator objects', async () =>
    create('/auth/login', { email: { $ne: null }, password }, 400))
  it('logs in and persists the session', async () => {
    await create('/auth/login', { email, password }, 200)
    expect((await call(a, 'get', '/auth/me')).name).toBe('Alice')
  })
  it('validates IDs and fields', async () => {
    await create('/projects', { name: '  ' }, 400)
    await a.get('/api/projects/bad').expect(400)
    await create('/projects', { name: 'name', github: 'javascript:alert(1)' }, 400)
  })
  it('creates, reads, lists and edits projects', async () => {
    p = '/projects/' + (await create('/projects', { name: 'First' }))._id
    q = '/projects/' + (await create('/projects', { name: 'Second' }))._id
    expect((await call(a, 'get', '/projects')).length).toBe(2)
    expect((await call(a, 'put', p, { name: 'Updated' })).name).toBe('Updated')
    expect((await call(a, 'get', p)).name).toBe('Updated')
  })
  it('adds and edits components', async () => {
    left = (await create(p + '/components', node('Portal')))._id
    right = (await create(p + '/components', node('Billing')))._id
    foreign = (await create(q + '/components', node('Billing')))._id
    expect((await call(a, 'put', '/components/' + left, node('Store Front'))).name).toBe(
      'Store Front',
    )
    expect(await call(a, 'get', p + '/components')).toHaveLength(2)
  })
  it('blocks normalized duplicates and empty labels', async () => {
    await create(p + '/components', node('  STORE   front '), 409)
    await create(p + '/components', node(' '), 400)
  })
  it('creates a dependency', async () => {
    edge = (await create(p + '/dependencies', link(left, right)))._id
    expect(await call(a, 'get', p + '/dependencies')).toHaveLength(1)
  })
  it('blocks duplicate pairs even with another type', async () =>
    create(p + '/dependencies', { ...link(left, right), type: 'Other' }, 409))
  it('blocks self-dependencies', async () => create(p + '/dependencies', link(left, left), 400))
  it('blocks cross-project and missing endpoints', async () => {
    await create(p + '/dependencies', link(left, foreign), 400)
    await create(q + '/dependencies', link(foreign, 'f'.repeat(24)), 400)
  })
  it('generates and lists a report', async () => {
    report = await create(p + '/analyze', { componentId: right })
    expect(report.affected).toBe(1)
    expect(report.snapshot.result.affected[0].path).toEqual([right, left])
    const list = await call(a, 'get', p + '/analyses')
    expect(list[0]._id).toBe(report._id)
    expect(list[0]).not.toHaveProperty('snapshot')
    await create(p + '/analyze', { componentId: foreign }, 400)
  })
  it('enforces owner scope on every resource type', async () => {
    for (const path of [p, p + '/graph', p + '/analyses', p + '/export', '/analyses/' + report._id])
      await call(b, 'get', path, undefined, 404)
    for (const path of [
      p,
      '/components/' + left,
      '/dependencies/' + edge,
      '/analyses/' + report._id,
    ])
      await call(b, 'delete', path, undefined, 404)
    await call(b, 'post', p + '/components', node('Bob'), 404)
    await call(b, 'put', '/components/' + left, node('Change'), 404)
    expect((await call(b, 'get', '/dashboard')).counts.projects).toBe(0)
  })
  it('warns about a new cycle and allows deletion of a dependency', async () => {
    const reverse = await create(p + '/dependencies', link(right, left))
    expect(reverse.circular).toBe(true)
    expect(await call(a, 'get', p + '/cycles')).toHaveLength(1)
    await call(a, 'delete', '/dependencies/' + reverse._id)
    expect(await call(a, 'get', p + '/cycles')).toHaveLength(0)
  })
  it('preserves the original snapshot after a rename and component deletion', async () => {
    await call(a, 'put', '/components/' + right, node('Payments'))
    await call(a, 'delete', '/components/' + left)
    expect(await call(a, 'get', p + '/dependencies')).toHaveLength(0)
    expect((await call(a, 'get', '/analyses/' + report._id)).snapshot).toEqual(report.snapshot)
  })
  it('rejects malformed and oversized JSON', async () => {
    await a.post('/api/projects/import').set('X-CodeImpact', '1').type('json').send('{').expect(400)
    await create('/projects/import', { name: 'a'.repeat(1048576) }, 413)
  })
  it('validates imports before writing', async () => {
    const file = await sampleFile('ecommerce')
    for (const change of [
      (f) => delete f.project.name,
      (f) => f.components.push(f.components[0]),
      (f) => (f.components[0].criticality = 'urgent'),
      (f) => (f.components[0].type = 'bad'),
      (f) => (f.dependencies[0].source = 'missing'),
      (f) => (f.components = Array(251).fill(f.components[0])),
    ]) {
      const f = structuredClone(file)
      change(f)
      await create('/projects/import', f, 400)
    }
    expect(await call(a, 'get', '/projects')).toHaveLength(2)
  })
  it('round-trips sample data using aliases and aggregates stored data', async () => {
    const sample = await create('/projects/sample', { kind: 'circular' })
    const file = await call(a, 'get', '/projects/' + sample._id + '/export')
    const imported = await create('/projects/import', file)
    expect((await call(a, 'get', '/projects/' + imported._id + '/graph')).cycles).toHaveLength(2)
    const d = await call(a, 'get', '/dashboard')
    expect(d.counts).toMatchObject({ cycles: 4, components: 16, dependencies: 16 })
    expect(d.activity.at(-1).value).toBe(1)
  })
  it('removes an individual report', async () => {
    const r = await create(p + '/analyze', { componentId: right })
    await call(a, 'delete', '/analyses/' + r._id)
    await a.get('/api/analyses/' + r._id).expect(404)
  })
  it('removes all project children on delete', async () => {
    const extra = await create(p + '/components', node('Extra'))
    await create(p + '/dependencies', link(extra._id, right))
    await call(a, 'delete', p)
    for (const Model of [Component, Dependency, Analysis])
      expect(await Model.countDocuments({ project: report.project })).toBe(0)
    await a.get('/api' + p).expect(404)
  })
})
it('rejects a tampered session cookie', async () => {
  await request(app).get('/api/auth/me').set('Cookie', 'codeimpact=not.a.token').expect(401)
})

// Activity 3: Codex recreated these two tests from the developer's CodeZero screenshots.
describe('dependency creation permissions', () => {
  async function registerAgent(name) {
    const agent = request.agent(app)
    const account = { name, email: randomUUID() + '@example.test', password: randomUUID() }
    await call(agent, 'post', '/auth/register', account, 201)
    return agent
  }

  it('cross-user dependency creation is prevented', async () => {
    const alice = await registerAgent('Alice')
    const bob = await registerAgent('Bob')
    const project = await call(alice, 'post', '/projects', { name: 'Alice project' }, 201)
    const base = '/projects/' + project._id
    const portal = await call(alice, 'post', base + '/components', node('Portal'), 201)
    const billing = await call(alice, 'post', base + '/components', node('Billing'), 201)
    const path = base + '/dependencies'
    const body = link(portal._id, billing._id)
    const before = await call(alice, 'get', base + '/graph')

    await call(bob, 'post', path, body, 404)
    expect(await Dependency.countDocuments({ project: project._id })).toBe(0)
    expect(await call(alice, 'get', base + '/graph')).toEqual(before)

    const created = await call(alice, 'post', path, body, 201)
    expect(created).toMatchObject(body)
    const stored = await Dependency.find({ project: project._id }).lean()
    expect(stored).toHaveLength(1)
    expect(String(stored[0]._id)).toBe(created._id)
    expect(String(stored[0].owner)).toBe(project.owner)
    expect(String(stored[0].source)).toBe(portal._id)
    expect(String(stored[0].target)).toBe(billing._id)
  })

  it('dependency creation in a nonexistent project returns 404', async () => {
    const user = await registerAgent('Casey')
    const missingProject = '5'.repeat(24)
    const path = '/projects/' + missingProject + '/dependencies'
    const body = link('6'.repeat(24), '7'.repeat(24))
    const before = await Dependency.countDocuments()

    await call(user, 'post', path, body, 404)
    expect(await Dependency.countDocuments({ project: missingProject })).toBe(0)
    expect(await Dependency.countDocuments()).toBe(before)
  })
})
