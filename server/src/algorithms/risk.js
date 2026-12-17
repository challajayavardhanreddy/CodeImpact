import { levels } from '../../../shared/domain.js'
export function classify(score) {
  return score <= 25 ? 'Low' : score <= 50 ? 'Medium' : score <= 75 ? 'High' : 'Critical'
}
const round = (n) => Number(n.toFixed(2))
export function scoreRisk(hits, others, depth, involved) {
  const weight = hits.reduce((sum, c) => sum + levels.indexOf(c.criticality) + 1, 0)
  const raw = {
    coverage: others ? (40 * hits.length) / others : 0,
    criticality: hits.length ? (30 * weight) / (4 * hits.length) : 0,
    depth: Math.min(depth * 5, 20),
    cycle: involved ? 10 : 0,
  }
  const score = round(
    Math.min(
      100,
      Math.max(
        0,
        Object.values(raw).reduce((a, b) => a + b, 0),
      ),
    ),
  )
  const factors = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, round(v)]))
  return { score, level: classify(score), weight, factors }
}
export function recommend(scope, level, involved, edges) {
  const ids = new Set(scope.map((c) => c._id))
  const kinds = new Set(scope.map((c) => c.type))
  const links = new Set(
    edges.filter((e) => ids.has(e.source) || ids.has(e.target)).map((e) => e.type),
  )
  const steps = ['Run unit tests for ' + scope[0].name + ' and verify its public contract.']
  if (kinds.has('Frontend'))
    steps.push('Regression-test affected screens, including empty and failure states.')
  if (kinds.has('API') || links.has('API call'))
    steps.push('Check API request validation, response fields and error codes against callers.')
  if (kinds.has('Authentication') || links.has('Authentication'))
    steps.push('Exercise login, expired sessions and access control.')
  if (kinds.has('Database') || links.has('Database access'))
    steps.push('Verify database connectivity, queries and migration compatibility.')
  if (kinds.has('Microservice') || kinds.has('Backend') || links.has('Service communication'))
    steps.push('Integration-test service boundaries, retries and timeouts.')
  if (kinds.has('External service') || links.has('External integration'))
    steps.push('Test third-party integrations using a sandbox or stub.')
  if (links.has('Module import'))
    steps.push('Build every importing module and verify named exports.')
  if (involved)
    steps.push(
      'Review the highlighted loop. Extract a shared interface or move orchestration outside the group.',
    )
  if (['High', 'Critical'].includes(level))
    steps.push('Use a staged release and monitor errors before expanding traffic.')
  if (level === 'Critical' || scope.some((c) => c.criticality === 'Critical'))
    steps.push('Rehearse a rollback and confirm recovery for critical components.')
  return steps
}
