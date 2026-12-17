export const types = [
  'Frontend',
  'Backend',
  'API',
  'Database',
  'Authentication',
  'Microservice',
  'External service',
  'Library',
  'Utility',
  'Other',
]
export const relations = [
  'API call',
  'Database access',
  'Module import',
  'Service communication',
  'Authentication',
  'External integration',
  'Other',
]
export const levels = ['Low', 'Medium', 'High', 'Critical']
export const limits = { nodes: 250, edges: 1000, bytes: 1024 * 1024 }
export function normalizeName(value) {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
}
