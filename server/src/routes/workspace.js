import { Router } from 'express'
import { Project, Component, Dependency, Analysis } from '../models/index.js'
import { found, ensure, respond } from '../middleware/errors.js'
import * as input from '../validators/input.js'
import * as service from '../services/projects.js'
import { dashboard } from '../services/dashboard.js'
import { normalizeName, limits } from '../../../shared/domain.js'
const { parse } = input
const { scope, touch, graph, cyclesOf } = service
export const workspace = Router()
// Routes share a boundary for ownership, id validation, sequencing and responses.
function route(method, path, handler) {
  workspace[method](path, async (req, res) => {
    const owner = req.user._id
    const id = req.params.id && parse(input.id, req.params.id)
    const data = await service.serial(owner, async () => {
      const p = path.startsWith('/projects/:id') ? await service.findProject(owner, id) : null
      return handler({ owner, id, p, body: req.body })
    })
    respond(res, data, method === 'post' ? 201 : 200)
  })
}
route('get', '/dashboard', ({ owner }) => dashboard(owner))
route('get', '/projects', ({ owner }) => service.projectList(owner))
route('post', '/projects', ({ owner, body }) =>
  Project.create({ owner, ...parse(input.project, body) }),
)
route('post', '/projects/import', ({ owner, body }) => service.importProject(owner, body))
route('post', '/projects/sample', async ({ owner, body }) =>
  service.importProject(owner, await service.sampleFile(parse(input.sample, body ?? {}).kind)),
)
route('get', '/projects/:id', ({ p }) => p)
route('put', '/projects/:id', ({ owner, id, body }) =>
  Project.findOneAndUpdate({ owner, _id: id }, parse(input.project, body), {
    returnDocument: 'after',
    runValidators: true,
  }),
)
route('delete', '/projects/:id', async ({ p }) => {
  await service.removeProject(p)
  return { deleted: true }
})
route('get', '/projects/:id/export', async ({ p }) => service.exportProject(await graph(p)))
route('get', '/projects/:id/graph', async ({ p }) => {
  const g = await graph(p)
  return { ...g, cycles: cyclesOf(g) }
})
route('get', '/projects/:id/cycles', async ({ p }) => cyclesOf(await graph(p)))
route('get', '/projects/:id/components', ({ p }) => Component.find(scope(p)).lean())
function fields(body) {
  const data = parse(input.component, body)
  return { ...data, key: normalizeName(data.name) }
}
route('post', '/projects/:id/components', async ({ p, body }) => {
  ensure((await Component.countDocuments(scope(p))) < limits.nodes, 400, 'Component limit reached.')
  const item = await Component.create({ ...scope(p), ...fields(body) })
  await touch(p)
  return Component.findById(item._id).lean()
})
route('put', '/components/:id', async ({ owner, id, body }) => {
  const item = found(
    await Component.findOneAndUpdate({ owner, _id: id }, fields(body), {
      returnDocument: 'after',
      runValidators: true,
    }),
  )
  await touch({ _id: item.project, owner })
  return item
})
route('delete', '/components/:id', async ({ owner, id }) => {
  const node = found(await Component.findOne({ owner, _id: id }))
  await Dependency.deleteMany({
    owner,
    project: node.project,
    $or: [{ source: id }, { target: id }],
  })
  await Component.deleteOne({ _id: id, owner })
  await touch({ _id: node.project, owner })
  return { deleted: true }
})
route('get', '/projects/:id/dependencies', ({ p }) => Dependency.find(scope(p)).lean())
route('post', '/projects/:id/dependencies', async ({ p, body }) => {
  const d = parse(input.dependency, body)
  ensure(d.source !== d.target, 400, 'A component cannot depend on itself.')
  ensure(
    (await Dependency.countDocuments(scope(p))) < limits.edges,
    400,
    'Dependency limit reached.',
  )
  ensure(
    (await Component.countDocuments({ ...scope(p), _id: { $in: [d.source, d.target] } })) === 2,
    400,
    'Both endpoints must belong to this project.',
  )
  const edge = await Dependency.create({ ...scope(p), ...d })
  await touch(p)
  const cycles = cyclesOf(await graph(p))
  return {
    ...edge.toObject(),
    circular: cycles.some((g) => g.members.includes(d.source) && g.members.includes(d.target)),
  }
})
route('delete', '/dependencies/:id', async ({ owner, id }) => {
  const edge = found(await Dependency.findOneAndDelete({ _id: id, owner }))
  await touch({ _id: edge.project, owner })
  return { deleted: true }
})
route('post', '/projects/:id/analyze', ({ p, body }) =>
  service.analyze(p, parse(input.analysis, body).componentId),
)
route('get', '/projects/:id/analyses', ({ p }) =>
  Analysis.find(scope(p), '-snapshot').sort({ createdAt: -1 }).lean(),
)
route('get', '/analyses/:id', async ({ owner, id }) =>
  found(await Analysis.findOne({ _id: id, owner }).lean()),
)
route('delete', '/analyses/:id', async ({ owner, id }) => {
  found(await Analysis.findOneAndDelete({ _id: id, owner }))
  return { deleted: true }
})
