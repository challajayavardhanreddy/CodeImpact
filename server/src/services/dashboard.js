import { Component, Dependency, Analysis } from '../models/index.js'
import { projectList, cyclesOf } from './projects.js'
import { types, levels } from '../../../shared/domain.js'
function series(keys, rows, key) {
  const counts = new Map(keys.map((k) => [k, 0]))
  for (const row of rows) counts.set(row[key], counts.get(row[key]) + 1)
  return Array.from(counts, ([name, value]) => ({ name, value }))
}
export async function dashboard(owner) {
  const [projects, components, dependencies, reports] = await Promise.all([
    projectList(owner),
    Component.find({ owner }, 'project type').lean(),
    Dependency.find({ owner }, 'project source target').lean(),
    Analysis.find({ owner }, '-snapshot').sort({ createdAt: -1 }).lean(),
  ])
  const graphs = new Map(projects.map((p) => [String(p._id), { components: [], dependencies: [] }]))
  for (const c of components) graphs.get(String(c.project))?.components.push({ _id: String(c._id) })
  for (const d of dependencies)
    graphs
      .get(String(d.project))
      ?.dependencies.push({ source: String(d.source), target: String(d.target) })
  let cycles = 0
  for (const g of graphs.values()) cycles += cyclesOf(g).length
  const activity = Array.from({ length: 7 }, (_, i) => ({
    name: new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10),
    value: 0,
  }))
  for (const a of reports) {
    const day = activity.find((d) => d.name === a.createdAt.toISOString().slice(0, 10))
    if (day) day.value++
  }
  return {
    counts: {
      projects: projects.length,
      components: components.length,
      dependencies: dependencies.length,
      cycles,
      highRisk: reports.filter((r) => ['High', 'Critical'].includes(r.level)).length,
    },
    projects: projects.slice(0, 5),
    recent: reports.slice(0, 5),
    types: series(types, components, 'type'),
    risk: series(levels, reports, 'level'),
    activity,
  }
}
