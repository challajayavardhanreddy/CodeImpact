import { it, expect } from 'vitest'
import { adjacency, impact, findCycles } from '../src/algorithms/graph.js'
import { classify, scoreRisk } from '../src/algorithms/risk.js'
function graph(names, links = '') {
  return [
    [...names].map((_id) => ({ _id, name: _id, type: 'API', criticality: 'High' })),
    links
      .split(' ')
      .filter(Boolean)
      .map(([source, target]) => ({ source, target, type: 'API call' })),
  ]
}
const run = (names, links, start) => impact(...graph(names, links), start)
const loops = (names, links) => findCycles(adjacency(...graph(names, links)).forward)
it('follows callers only', () =>
  expect(run('ABC', 'AB BC', 'B').affected).toEqual([{ id: 'A', distance: 1, path: ['B', 'A'] }]))
it('finds indirect dependents', () => expect(run('ABC', 'AB BC', 'C').affected[1].distance).toBe(2))
it('matches the assessment example including its denominator', () => {
  const x = run('LDP AUON'.replace(' ', ''), 'LA DA PA AU OP NO', 'A')
  expect(x.affected.map((a) => a.id)).toEqual(['L', 'D', 'P', 'O', 'N'])
  expect(x.unaffected).toEqual(['U'])
  expect(x.percentage).toBe(83.33)
})
it('handles no callers', () => expect(run('AB', 'AB', 'A').affected).toEqual([]))
it('keeps disconnected nodes unaffected', () =>
  expect(run('ABCD', 'AB DC', 'B').unaffected).toEqual(['C', 'D']))
it('never counts the changed node in a loop', () =>
  expect(run('ABC', 'AB BC CA', 'A').affected.map((a) => a.id)).toEqual(['C', 'B']))
it('counts a diamond once', () => expect(run('ABCD', 'AB AC BD CD', 'D').affected).toHaveLength(3))
it('chooses shortest paths across multiple routes', () =>
  expect(run('ABCD', 'AB BC CD AD', 'D').affected.find((x) => x.id === 'A').path).toEqual([
    'D',
    'A',
  ]))
it('detects separate groups joined by a one-way edge', () =>
  expect(
    loops('ABCDE', 'AB BA BC CD DE EC')
      .map((g) => g.members.length)
      .sort(),
  ).toEqual([2, 3]))
it('returns real directed edges, even inside a branching group', () => {
  const edges = 'AB BC CA AD DA CE EC'
  const [g] = loops('ABCDE', edges)
  expect(g.members).toHaveLength(5)
  expect(g.path[0]).toEqual(g.path.at(-1))
  g.path.slice(1).forEach((v, i) => expect(edges.split(' ')).toContain(g.path[i] + v))
})
it('has no cycles in an empty graph', () => expect(loops('', '')).toEqual([]))
it('rejects missing selection', () => expect(() => run('', '', 'A')).toThrow())
it('scores a singleton safely', () =>
  expect(run('A', '', 'A')).toMatchObject({ percentage: 0, risk: { score: 0, level: 'Low' } }))
it('ignores unrelated cycles for scoring', () =>
  expect(run('ABC', 'BC CB', 'A').risk.factors.cycle).toBe(0))
it('adds cycle points for affected callers', () =>
  expect(run('ABC', 'AB BA BC', 'C').risk.factors.cycle).toBe(10))
it('calculates each factor', () =>
  expect(scoreRisk([{ criticality: 'High' }, { criticality: 'Low' }], 4, 2, true)).toMatchObject({
    score: 55,
    level: 'High',
    factors: { coverage: 20, criticality: 15, depth: 10, cycle: 10 },
  }))
it('caps depth and total', () =>
  expect(scoreRisk([{ criticality: 'Critical' }], 1, 8, true).score).toBe(100))
it.each([
  [0, 'Low'],
  [25, 'Low'],
  [25.01, 'Medium'],
  [50, 'Medium'],
  [50.01, 'High'],
  [75, 'High'],
  [75.01, 'Critical'],
  [100, 'Critical'],
])('classifies %s as %s', (n, level) => expect(classify(n)).toBe(level))
it('matches independent reachability on all 64 directed three-node graphs', () => {
  const names = 'ABC',
    possible = ['AB', 'AC', 'BA', 'BC', 'CA', 'CB']
  for (let mask = 0; mask < 64; mask++) {
    const edges = possible.filter((_, i) => mask & (1 << i))
    const links = edges.join(' ')
    const reach = new Set(edges)
    for (const k of names)
      for (const i of names)
        for (const j of names) {
          if (reach.has(i + k) && reach.has(k + j)) reach.add(i + j)
        }
    const groups = loops(names, links)
    for (const x of names) {
      const result = run(names, links, x)
      expect(result.affected.map((o) => o.id).sort()).toEqual(
        [...names].filter((y) => x !== y && reach.has(y + x)),
      )
      const cycle = groups.find((g) => g.members.includes(x))
      expect(cycle?.members.slice().sort() || []).toEqual(
        [...names].filter((y) => reach.has(x + y) && reach.has(y + x)),
      )
      for (const { path } of result.affected) {
        path.slice(1).forEach((id, i) => expect(edges).toContain(id + path[i]))
      }
    }
  }
})

it('handles deep dependency chain of 250 components', () => {
  const nodes = Array.from({ length: 250 }, (_, i) => ({
    _id: 'node-' + i,
    name: 'Component ' + i,
    type: 'API',
    criticality: 'High',
  }))
  // Each component uses its successor. Changing the last one reaches every caller.
  const edges = nodes.slice(1).map((next, i) => ({
    source: nodes[i]._id,
    target: next._id,
    type: 'API call',
  }))
  const propagation = nodes.map((node) => node._id).reverse()
  const result = impact(nodes, edges, propagation[0])

  expect(result.affected).toHaveLength(249)
  expect(result.unaffected).toEqual([])
  expect(result.maxDepth).toBe(249)
  expect(result.percentage).toBe(100)
  expect(result.risk.factors.depth).toBe(20)
  for (const [i, caller] of result.affected.entries()) {
    const distance = i + 1
    expect(caller.id).toBe(propagation[distance])
    expect(caller.distance).toBe(distance)
    expect(caller.path).toEqual(propagation.slice(0, distance + 1))
  }
})

it('detects two disconnected circular dependency groups', () => {
  const [nodes, edges] = graph('ABCD', 'AB BA CD DC')
  const fromA = impact(nodes, edges, 'A')
  const fromC = impact(nodes, edges, 'C')
  const groups = fromA.cycles.map((group) => [...group.members].sort().join('')).sort()

  expect(groups).toEqual(['AB', 'CD'])
  expect(fromA.affected).toEqual([{ id: 'B', distance: 1, path: ['A', 'B'] }])
  expect([...fromA.unaffected].sort()).toEqual(['C', 'D'])
  expect(fromC.affected).toEqual([{ id: 'D', distance: 1, path: ['C', 'D'] }])
  expect([...fromC.unaffected].sort()).toEqual(['A', 'B'])
})

it('previously completed SCC does not interfere with remaining group', () => {
  // D→E→D forms first SCC, then A→B→A and A→C→A forms second SCC {A,B,C}
  const groups = loops('DEABC', 'AB BA AC CA CD DE ED')
  expect(groups).toHaveLength(2)
  const sccNames = groups.map((g) => [...g.members].sort().join('')).sort()
  expect(sccNames).toEqual(['ABC', 'DE'])
})

it('detects self-loop at algorithm level', () => {
  const groups = loops('A', 'AA')
  expect(groups).toHaveLength(1)
  expect(groups[0].members).toEqual(['A'])
  expect(groups[0].path).toEqual(['A', 'A'])
})

it('removing a cycle-forming edge breaks that cycle only', () => {
  // Two SCCs: {A,B,C} and {D,E} connected by C→D
  const groupsBefore = loops('ABCDE', 'AB BA AC CA CD DE ED')
  expect(groupsBefore).toHaveLength(2)
  const beforeNames = groupsBefore.map((g) => [...g.members].sort().join('')).sort()
  expect(beforeNames).toEqual(['ABC', 'DE'])

  // Remove ED edge - {D,E} cycle breaks, only {A,B,C} remains
  const groupsAfter = loops('ABCDE', 'AB BA AC CA CD DE')
  expect(groupsAfter).toHaveLength(1)
  expect([...groupsAfter[0].members].sort().join('')).toEqual('ABC')
})