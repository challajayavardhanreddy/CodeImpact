import { parse } from '@babel/parser'
import { limits, normalizeName } from '../../../shared/domain.js'

// Read syntax only. Never evaluate, import or run a selected file.
export function references(code) {
  const tree = parse(code, { sourceType: 'unambiguous', plugins: ['jsx'], attachComment: false })
  const specifiers = new Set()
  let dynamic = 0
  const pending = [tree.program]
  while (pending.length) {
    const item = pending.pop()
    if (!item || typeof item !== 'object') continue
    if (Array.isArray(item)) {
      for (const child of item) pending.push(child)
      continue
    }
    if (!item.type) continue
    if (
      ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(item.type) &&
      item.source
    )
      specifiers.add(item.source.value)
    if (
      item.type === 'CallExpression' &&
      item.callee.type === 'Identifier' &&
      item.callee.name === 'require'
    ) {
      if (item.arguments.length === 1 && item.arguments[0].type === 'StringLiteral')
        specifiers.add(item.arguments[0].value)
      else dynamic++
    }
    if (
      item.type === 'ImportExpression' ||
      (item.type === 'CallExpression' && item.callee.type === 'Import')
    )
      dynamic++
    for (const key of Object.keys(item)) if (key !== 'loc') pending.push(item[key])
  }
  return { specifiers: [...specifiers], dynamic }
}
function resolve(from, spec, files) {
  const parts = from.split('/').slice(0, -1)
  for (const part of spec.split('/')) {
    if (part === '.' || !part) continue
    if (part === '..') {
      if (!parts.length) return null
      parts.pop()
    } else parts.push(part)
  }
  const path = parts.join('/')
  for (const ext of ['', '.js', '.jsx', '/index.js', '/index.jsx']) {
    if (files.has(path + ext)) return files.get(path + ext)
  }
}
export async function scan(selection) {
  const files = Array.from(selection)
    .map((file) => ({ file, path: file.webkitRelativePath || file.name }))
    .filter(
      ({ path }) =>
        /\.(js|jsx)$/i.test(path) &&
        !/(^|\/)(node_modules|dist|build|coverage|\.git|\.next)\//.test(path),
    )
  if (!files.length || files.length > limits.nodes)
    throw Error('Select between 1 and 250 JavaScript or JSX files.')
  if (
    files.some((f) => f.file.size > 524288) ||
    files.reduce((n, f) => n + f.file.size, 0) > 5 * 1024 * 1024
  )
    throw Error('Use up to 512 KiB per source file and 5 MiB in total.')
  const names = new Set()
  const components = files.map(({ path }, i) => {
    if (path.length > 300) throw Error('Choose a folder with paths of 300 characters or fewer.')
    const name = path.length <= 80 ? path : 'file-' + (i + 1) + '-' + path.slice(-65)
    if (names.has(normalizeName(name)))
      throw Error('File names overlap. Choose a common folder to preserve paths.')
    names.add(normalizeName(name))
    return {
      alias: 'f' + i,
      name,
      filePath: path,
      type: /\.jsx$/i.test(path) ? 'Frontend' : 'Library',
      technology: 'JavaScript',
      criticality: 'Medium',
    }
  })
  const aliases = new Map(components.map((c) => [c.filePath, c.alias]))
  const diagnostics = [],
    dependencies = [],
    seen = new Set()
  let external = 0,
    dynamic = 0
  for (const { path, file } of files) {
    let result
    try {
      result = references(await file.text())
    } catch {
      throw Error('Cannot parse ' + path + '. Select supported JavaScript or JSX files.')
    }
    dynamic += result.dynamic
    for (const spec of result.specifiers) {
      if (!spec.startsWith('./') && !spec.startsWith('../')) {
        external++
        continue
      }
      const source = aliases.get(path),
        target = resolve(path, spec, aliases)
      if (!target || source === target) {
        diagnostics.push(
          path + ' → ' + spec + (source === target ? ' (self-reference)' : ' (unresolved)'),
        )
        continue
      }
      if (seen.has(source + '>' + target)) continue
      seen.add(source + '>' + target)
      dependencies.push({ source, target, type: 'Module import' })
      if (dependencies.length > limits.edges)
        throw Error('More than 1,000 links found. Select a smaller folder.')
    }
  }
  return { components, dependencies, diagnostics, external, dynamic }
}
