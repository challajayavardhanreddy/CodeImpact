import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  X,
  Search,
  Box,
  Database,
  Globe,
  Braces,
  Blocks,
  Workflow,
  Monitor,
  KeyRound,
  Server,
  Wrench,
  Inbox,
  ArrowRight,
  LoaderCircle,
} from 'lucide-react'
import { api } from '../api'
import { useWorkspace } from '../context/Workspace'
import { types, levels, relations } from '../../../shared/domain.js'
import { stamp } from '../utils/format'
export const palette = [
  '#8b86ff',
  '#44bdd7',
  '#57a0ff',
  '#36c9a4',
  '#efac54',
  '#d28bff',
  '#f17b9a',
  '#5ed2ec',
  '#c4db70',
  '#899bb8',
]
const icons = [Monitor, Server, Braces, Database, KeyRound, Workflow, Globe, Blocks, Wrench, Box]
export function TypeIcon({ type }) {
  const i = types.indexOf(type),
    Icon = icons[i] || Box
  return (
    <span className="type" style={{ '--accent': palette[i] || palette[0] }}>
      <Icon size={18} />
    </span>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <img src="/mark.svg" width="32" alt="" />
      CodeImpact
    </span>
  )
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <Inbox size={27} />
      <strong>{title}</strong>
      {children}
    </div>
  )
}
export function Loading({ state }) {
  return state.error ? (
    <div className="empty">
      <p role="alert">{state.error}</p>
      <button onClick={state.reload}>Retry</button>
    </div>
  ) : (
    <div role="status" className="empty">
      <LoaderCircle className="animate-spin" />
      Loading…
    </div>
  )
}
export function Badge({ level }) {
  return <span className={'badge ' + level}>{level}</span>
}
export function Heading({ title, subtitle, children }) {
  return (
    <header className="row heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  )
}
export function SearchBox({ value, onChange, label }) {
  return (
    <label className="search">
      <Search size={16} />
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function Filter({ label, options, value, onChange }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}
export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" className="icon" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
const fields = {
  project: [
    ['name', 'Project name'],
    ['description', 'Description', 'area'],
    ['stack', 'Technology stack'],
    ['github', 'GitHub URL', 'url'],
  ],
  component: [
    ['name', 'Component name'],
    ['type', 'Component type', types],
    ['criticality', 'Criticality', levels],
    ['technology', 'Technology'],
    ['filePath', 'File path'],
    ['description', 'Description', 'area'],
  ],
}
export function Editor({ kind, initial = {}, nodes = [], base, close, done }) {
  const { toast } = useWorkspace()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const editing = !!initial._id
  const title = (editing ? 'Edit ' : kind === 'project' ? 'Create ' : 'Add ') + kind
  const list = fields[kind] || [
    ['source', 'Source component', nodes],
    ['target', 'Target component', nodes],
    ['type', 'Dependency type', relations],
  ]
  async function save(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    if (!data.name?.trim() && kind !== 'dependency') return setError('Enter a name.')
    if (kind === 'dependency' && data.source === data.target)
      return setError('Select two different components.')
    setBusy(true)
    setError('')
    try {
      const path = editing
        ? '/' + kind + 's/' + initial._id
        : kind === 'project'
          ? '/projects'
          : base + (kind === 'component' ? '/components' : '/dependencies')
      const item = await api(path, editing ? 'put' : 'post', data)
      toast(
        item.circular
          ? 'Dependency added. A circular group was detected.'
          : editing
            ? 'Changes saved.'
            : kind[0].toUpperCase() + kind.slice(1) + ' created.',
      )
      close()
      done(item)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={title} close={close}>
      <form onSubmit={save} className="stack">
        {kind === 'dependency' && <p>Source → Target means the source depends on the target.</p>}
        {list.map(([name, label, type]) => (
          <label key={name}>
            {label}
            {Array.isArray(type) ? (
              <select
                aria-label={label}
                name={name}
                required
                defaultValue={
                  initial[name] ||
                  (type === nodes ? '' : name === 'criticality' ? 'Medium' : type[0])
                }
              >
                {type === nodes && (
                  <option value="" disabled>
                    Choose component
                  </option>
                )}
                {type.map((x) => (
                  <option key={x._id || x} value={x._id || x}>
                    {x.name || x}
                  </option>
                ))}
              </select>
            ) : type === 'area' ? (
              <textarea
                name={name}
                rows="3"
                maxLength={kind === 'project' ? 800 : 600}
                defaultValue={initial[name]}
              />
            ) : (
              <input
                name={name}
                required={name === 'name'}
                maxLength={name === 'name' ? 80 : 300}
                type={type || 'text'}
                defaultValue={initial[name]}
              />
            )}
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        <div className="actions end">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : title}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function Confirm({ item, close, done }) {
  const { toast } = useWorkspace()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function remove() {
    setBusy(true)
    try {
      await api(item.path, 'delete')
      toast('Deleted successfully.')
      close()
      done()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={'Delete ' + item.kind + '?'} close={close}>
      <div className="stack">
        <p>
          <strong>{item.name}</strong> will be deleted. {item.note} This action cannot be undone.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="actions end">
          <button onClick={close}>Cancel</button>
          <button className="danger" disabled={busy} onClick={remove}>
            Delete {item.kind}
          </button>
        </div>
      </div>
    </Modal>
  )
}
export function ReportLink({ report: r, children }) {
  return (
    <div className="row entry">
      <Link to={'/reports/' + r._id} className="grow flex items-center gap-3 min-w-0">
        <div className="grow min-w-0">
          <strong className="truncate block">{r.componentName}</strong>
          <small>
            {stamp(r.createdAt)} · {r.affected} affected
          </small>
        </div>
        <Badge level={r.level} />
        <b>{r.score}</b>
        <ArrowRight size={16} />
      </Link>
      {children}
    </div>
  )
}
