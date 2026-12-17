import { z } from 'zod'
import { types, relations, levels, limits, normalizeName } from '../../../shared/domain.js'
import { ensure } from '../middleware/errors.js'
const label = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\p{Cc}\p{Cf}]+$/u, 'Use a visible name.')
  .refine((s) => normalizeName(s).length > 0, 'Name is required.')
const text = (n) => z.string().trim().max(n).default('')
export const id = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, 'Invalid identifier.')
  .toLowerCase()
const password = z
  .string()
  .min(8)
  .refine((s) => Buffer.byteLength(s) <= 72, 'Use at most 72 UTF-8 bytes.')
export const login = z.strictObject({
  email: z.string().trim().max(254).email().toLowerCase(),
  password,
})
export const register = login.extend({ name: label })
export const project = z.strictObject({
  name: label,
  description: text(800),
  stack: text(200),
  github: text(300).refine(
    (s) => !s || /^https:\/\/github\.com\/[a-z\d_.-]+\/[a-z\d_.-]+\/?$/i.test(s),
    'Use https://github.com/owner/repository',
  ),
})
export const component = z.strictObject({
  name: label,
  type: z.enum(types),
  description: text(600),
  technology: text(120),
  filePath: text(300),
  criticality: z.enum(levels),
})
export const dependency = z.strictObject({ source: id, target: id, type: z.enum(relations) })
export const analysis = z.strictObject({ componentId: id })
export const sample = z.strictObject({
  kind: z.enum(['ecommerce', 'circular']).default('ecommerce'),
})
const alias = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, 'Invalid alias.')
const file = z.strictObject({
  project,
  components: z.array(component.extend({ alias })).max(limits.nodes),
  dependencies: z.array(dependency.extend({ source: alias, target: alias })).max(limits.edges),
})
export function parse(schema, value) {
  const result = schema.safeParse(value)
  if (!result.success) {
    const issue = result.error.issues[0]
    ensure(false, 400, (issue.path.join('.') || 'Request') + ' — ' + issue.message)
  }
  return result.data
}
export function validateFile(value) {
  const input = parse(file, value)
  const aliases = new Set(),
    names = new Set(),
    pairs = new Set()
  for (const c of input.components) {
    const key = normalizeName(c.name)
    ensure(!aliases.has(c.alias) && !names.has(key), 400, 'Duplicate alias or component name.')
    aliases.add(c.alias)
    names.add(key)
  }
  for (const d of input.dependencies) {
    const key = d.source + '>' + d.target
    ensure(aliases.has(d.source) && aliases.has(d.target), 400, 'Unknown component alias.')
    ensure(d.source !== d.target && !pairs.has(key), 400, 'Self-reference or duplicate dependency.')
    pairs.add(key)
  }
  return input
}
