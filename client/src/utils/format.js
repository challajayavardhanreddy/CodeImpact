export const date = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const stamp = (value) =>
  date(value) +
  ' · ' +
  new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
export const matches = (q, ...fields) =>
  fields.join(' ').toLowerCase().includes(q.toLowerCase().trim())
export const projectPath = (id, tab = 'graph') => '/projects/' + id + '/' + tab
export function download(value, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  )
  a.download = name + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
