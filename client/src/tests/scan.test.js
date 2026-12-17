import { it, expect } from 'vitest'
import { references, scan } from '../utils/scan'
function file(name, code) {
  return { name, size: code.length, text: async () => code }
}
it('finds JSX imports, re-exports and static require without executing code', () => {
  expect(
    references(
      "throw Error();import X from './x';export * from './y';require('./z'); const n=<X/>",
    ).specifiers.sort(),
  ).toEqual(['./x', './y', './z'])
})
it('resolves directory indexes and ignores repeats', async () => {
  const result = await scan([
    file('root/web/home.jsx', "import x from '../api';require('../api/index.js')"),
    file('root/api/index.js', 'export default 1'),
  ])
  expect(result.dependencies).toEqual([{ source: 'f0', target: 'f1', type: 'Module import' }])
})
it('reports dynamic calls, non-relative imports, missed links and self links', async () => {
  const x = await scan([
    file('a.js', "import 'react'; require('./a');import('./b');require(s);require('./missing')"),
  ])
  expect(x.dynamic).toBe(2)
  expect(x.external).toBe(1)
  expect(x.diagnostics).toHaveLength(2)
  expect(x.dependencies).toHaveLength(0)
})
it('aborts on syntax errors and a duplicate filename', async () => {
  await expect(scan([file('bad.js', 'const =')])).rejects.toThrow('Cannot parse')
  await expect(scan([file('A.js', ''), file('a.js', '')])).rejects.toThrow('overlap')
})
