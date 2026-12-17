import { readFile } from 'node:fs/promises'
import { Project, Component, Dependency, Analysis } from '../models/index.js'
import { validateFile } from '../validators/input.js'
import { normalizeName } from '../../../shared/domain.js'
import { adjacency, findCycles, impact } from '../algorithms/graph.js'
import { ensure, found } from '../middleware/errors.js'

// Serialize one user's operations in this single Node process. This also
// prevents a new edge slipping between component validation and deletion.
const queues = new Map()
export async function serial(owner, task) {
  const key = String(owner)
  const previous = queues.get(key) || Promise.resolve()
  const current = previous.catch(() => {}).then(task)
  queues.set(key, current)
  try {
    return await current
  } finally {
    if (queues.get(key) === current) queues.delete(key)
  }
}
export const scope = (p) => ({ owner: p.owner, project: p._id })
export async function removeProject(p) {
  const filter = scope(p)
  await Dependency.deleteMany(filter)
  await Component.deleteMany(filter)
  await Analysis.deleteMany(filter)
  await Project.deleteOne({ _id: p._id, owner: p.owner })
}
export function touch(p) {
  return Project.updateOne({ _id: p._id, owner: p.owner }, { $set: { updatedAt: new Date() } })
}
export const findProject = async (owner, _id) => found(await Project.findOne({ _id, owner }).lean())
export const cyclesOf = ({ components, dependencies }) =>
  findCycles(adjacency(components, dependencies).forward)
export async function graph(p) {
  const [components, dependencies] = await Promise.all([
    Component.find(scope(p)).sort({ _id: 1 }).lean(),
    Dependency.find(scope(p)).sort({ _id: 1 }).lean(),
  ])
  // One string representation for graph keys, independent of driver identity.
  return JSON.parse(JSON.stringify({ project: p, components, dependencies }))
}
export async function importProject(owner, body) {
  const file = validateFile(body)
  const p = await Project.create({ ...file.project, owner })
  try {
    const nodes = await Component.insertMany(
      file.components.map(({ alias: _alias, ...c }) => ({
        ...scope(p),
        ...c,
        key: normalizeName(c.name),
      })),
    )
    const ids = new Map(nodes.map((item, i) => [file.components[i].alias, item._id]))
    await Dependency.insertMany(
      file.dependencies.map((d) => ({
        ...scope(p),
        type: d.type,
        source: ids.get(d.source),
        target: ids.get(d.target),
      })),
    )
    return p
  } catch (error) {
    await removeProject(p)
    throw error
  }
}
export async function sampleFile(kind) {
  const file = new URL(
    '../../../sample-data/' +
      (kind === 'circular' ? 'circular-dependency' : 'ecommerce') +
      '-project.json',
    import.meta.url,
  )
  return JSON.parse(await readFile(file, 'utf8'))
}
export function exportProject({ project, components, dependencies }) {
  const { name, description, stack, github } = project
  return {
    project: { name, description, stack, github },
    components: components.map(
      ({ _id, name, type, description, technology, filePath, criticality }) => ({
        alias: _id,
        name,
        type,
        description,
        technology,
        filePath,
        criticality,
      }),
    ),
    dependencies: dependencies.map(({ source, target, type }) => ({ source, target, type })),
  }
}
export async function analyze(p, componentId) {
  const view = await graph(p)
  const selected = view.components.find((c) => c._id === componentId)
  ensure(selected, 400, 'Choose a component from this project.')
  const result = impact(view.components, view.dependencies, componentId)
  return Analysis.create({
    ...scope(p),
    componentName: selected.name,
    score: result.risk.score,
    level: result.risk.level,
    affected: result.affected.length,
    snapshot: { ...view, result },
  })
}
export async function projectList(owner) {
  const projects = await Project.find({ owner }).sort({ updatedAt: -1 }).lean()
  const totals = await Promise.all(
    [Component, Dependency, Analysis].map(async (model) => {
      const docs = await model.aggregate([
        { $match: { owner } },
        { $group: { _id: '$project', count: { $sum: 1 } } },
      ])
      return new Map(docs.map((x) => [String(x._id), x.count]))
    }),
  )
  return projects.map((p) => {
    const [components, dependencies, analyses] = totals.map((t) => t.get(String(p._id)) || 0)
    return { ...p, components, dependencies, analyses }
  })
}
