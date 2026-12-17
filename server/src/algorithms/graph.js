import { scoreRisk, recommend } from './risk.js'

// A -> B means A consumes B. Reverse neighbors are callers.
export function adjacency(components, dependencies) {
  const forward = new Map(),
    reverse = new Map()
  for (const { _id } of components) {
    forward.set(_id, [])
    reverse.set(_id, [])
  }
  for (const { source, target } of dependencies) {
    if (!forward.has(source) || !forward.has(target)) throw Error('Dangling edge')
    forward.get(source).push(target)
    reverse.get(target).push(source)
  }
  return { forward, reverse }
}

// A path from the first internal neighbor back to start closes a real loop.
function cycleExample(group, forward) {
  const allowed = new Set(group),
    start = group[0]
  const next = forward.get(start).find((id) => allowed.has(id))
  const queue = [next],
    parent = new Map([[next, null]])
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]
    if (node === start) return [start, ...pathTo(node, parent)]
    for (const id of forward.get(node)) {
      if (!allowed.has(id) || parent.has(id)) continue
      parent.set(id, node)
      queue.push(id)
    }
  }
  throw Error('Invalid strongly connected group')
}

// Tarjan's DFS. A root pops exactly the members still on its stack.
export function findCycles(forward) {
  const index = new Map(),
    low = new Map(),
    active = new Set(),
    stack = [],
    groups = []
  function visit(v) {
    const time = index.size
    index.set(v, time)
    low.set(v, time)
    active.add(v)
    stack.push(v)
    for (const w of forward.get(v)) {
      if (!index.has(w)) {
        visit(w)
        low.set(v, Math.min(low.get(v), low.get(w)))
      } else if (active.has(w)) {
        low.set(v, Math.min(low.get(v), index.get(w)))
      }
    }
    if (low.get(v) !== index.get(v)) return
    const members = []
    while (stack.length) {
      const w = stack.pop()
      active.delete(w)
      members.push(w)
      if (w === v) break
    }
    if (members.length > 1 || forward.get(v).includes(v))
      groups.push({ members, path: cycleExample(members, forward) })
  }
  for (const v of forward.keys()) if (!index.has(v)) visit(v)
  return groups
}
function pathTo(id, parent) {
  const path = []
  while (id !== null) {
    path.push(id)
    id = parent.get(id)
  }
  return path.reverse()
}
export function impact(components, dependencies, selected) {
  const { forward, reverse } = adjacency(components, dependencies)
  if (!reverse.has(selected)) throw Error('Unknown component')
  const queue = [selected],
    distance = new Map([[selected, 0]]),
    parent = new Map([[selected, null]])
  // The distance map is the visited set. Mark on enqueue, not on dequeue.
  for (let head = 0; head < queue.length; head++) {
    const v = queue[head]
    for (const caller of reverse.get(v)) {
      if (distance.has(caller)) continue
      parent.set(caller, v)
      distance.set(caller, distance.get(v) + 1)
      queue.push(caller)
    }
  }
  const byId = new Map(components.map((c) => [c._id, c]))
  const affected = queue
    .slice(1)
    .map((id) => ({ id, distance: distance.get(id), path: pathTo(id, parent) }))
  const unaffected = components.filter((c) => !distance.has(c._id)).map((c) => c._id)
  const cycles = findCycles(forward)
  const involved = cycles.some((g) => g.members.some((id) => distance.has(id)))
  const others = components.length - 1
  const changed = byId.get(selected)
  const hits = affected.map((x) => byId.get(x.id))
  const maxDepth = affected.at(-1)?.distance || 0
  const risk = scoreRisk(hits, others, maxDepth, involved)
  return {
    selected,
    affected,
    unaffected,
    cycles,
    others,
    maxDepth,
    involved,
    percentage: others ? Number(((100 * hits.length) / others).toFixed(2)) : 0,
    critical: hits.filter((c) => c.criticality === 'Critical').map((c) => c._id),
    risk,
    recommendations: recommend([changed, ...hits], risk.level, involved, dependencies),
  }
}
