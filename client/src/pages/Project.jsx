import { useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import {
  Network,
  Boxes,
  GitFork,
  ScanSearch,
  History,
  Plus,
  Trash2,
  Pencil,
  ArrowRight,
  ArrowUpRight,
  FolderKanban,
} from 'lucide-react'
import { useData, useWorkspace } from '../context/Workspace'
import { api } from '../api'
import {
  Badge,
  Confirm,
  Editor,
  Empty,
  Filter,
  Heading,
  Loading,
  ReportLink,
  SearchBox,
  TypeIcon,
} from '../components/UI'
import { MapView, Cycles } from '../components/MapView'
import { date, matches, projectPath } from '../utils/format'
import { types, levels, relations } from '../../../shared/domain.js'
import { ProjectActions, ExportButton } from './Projects'
import { Missing } from '../App'
const tabs = [
  ['graph', 'Graph', Network],
  ['components', 'Components', Boxes],
  ['dependencies', 'Dependencies', GitFork],
  ['analyze', 'Impact analysis', ScanSearch],
  ['history', 'History', History],
]
export function Records({ graph: g, kind, base, reload }) {
  const [edit, setEdit] = useState(null),
    [remove, setRemove] = useState(null)
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('')
  const nodes = kind === 'component'
  const names = new Map(g.components.map((c) => [c._id, c.name]))
  const data = nodes ? g.components : g.dependencies
  const rows = data.filter(
    (x) =>
      (!filter || x.type === filter) &&
      matches(
        query,
        x.name,
        x.type,
        x.technology,
        x.description,
        x.filePath,
        x.criticality,
        names.get(x.source),
        names.get(x.target),
      ),
  )
  return (
    <div className="stack">
      <div className="row">
        <div className="actions">
          <SearchBox
            label={'Search ' + (nodes ? 'components' : 'dependencies')}
            value={query}
            onChange={setQuery}
          />
          <Filter
            value={filter}
            onChange={setFilter}
            label="All types"
            options={nodes ? types : relations}
          />
        </div>
        {(nodes || g.components.length >= 2) && (
          <button className="primary" onClick={() => setEdit({})}>
            <Plus />
            Add {kind}
          </button>
        )}
      </div>
      {!nodes && <p>Source → Target means the source depends on the target.</p>}
      {rows.length ? (
        <section className="panel table-wrap">
          <table>
            <thead>
              <tr>
                {(nodes
                  ? ['Component', 'Technology', 'Criticality', 'Updated', 'Actions']
                  : ['Source', 'Depends on', 'Relationship', 'Actions']
                ).map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  {nodes ? (
                    <>
                      <td>
                        <div className="flex items-center gap-3">
                          <TypeIcon type={r.type} />
                          <div>
                            <strong>{r.name}</strong>
                            <small>{r.type}</small>
                          </div>
                        </div>
                        {(r.description || r.filePath) && (
                          <small className="mt-2">
                            {r.description} {r.filePath}
                          </small>
                        )}
                      </td>
                      <td>{r.technology || '—'}</td>
                      <td>
                        <Badge level={r.criticality} />
                      </td>
                      <td>{date(r.updatedAt)}</td>
                    </>
                  ) : (
                    <>
                      <td>
                        <strong>{names.get(r.source)}</strong>
                      </td>
                      <td>
                        <span className="flex gap-2 items-center">
                          <ArrowRight size={16} />
                          {names.get(r.target)}
                        </span>
                      </td>
                      <td>{r.type}</td>
                    </>
                  )}
                  <td>
                    <div className="actions">
                      {nodes && (
                        <button
                          className="icon"
                          aria-label={'Edit ' + r.name}
                          onClick={() => setEdit(r)}
                        >
                          <Pencil />
                        </button>
                      )}
                      <button
                        className="icon"
                        aria-label={
                          'Delete ' + (r.name || names.get(r.source) + ' to ' + names.get(r.target))
                        }
                        onClick={() =>
                          setRemove({
                            kind,
                            path: (nodes ? '/components/' : '/dependencies/') + r._id,
                            name: r.name || names.get(r.source) + ' → ' + names.get(r.target),
                            note: nodes
                              ? 'Its links will be removed. Existing reports will be preserved.'
                              : '',
                          })
                        }
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <Empty
          title={
            data.length ? 'No matches' : nodes ? 'Add a component to begin' : 'No dependencies yet'
          }
        >
          {!nodes && g.components.length < 2 && (
            <Link className="accent" to={base + '/components'}>
              Add at least two components
            </Link>
          )}
        </Empty>
      )}
      {!nodes && <Cycles graph={g} />}
      {edit && (
        <Editor
          kind={kind}
          base={base}
          initial={edit}
          nodes={g.components}
          close={() => setEdit(null)}
          done={reload}
        />
      )}
      {remove && <Confirm item={remove} close={() => setRemove(null)} done={reload} />}
    </div>
  )
}
function HistoryList({ base }) {
  const state = useData(base + '/analyses')
  const [q, setQ] = useState(''),
    [level, setLevel] = useState(''),
    [remove, setRemove] = useState(null)
  if (!state.data) return <Loading state={state} />
  const reports = state.data.filter(
    (r) => matches(q, r.componentName, r.level) && (!level || r.level === level),
  )
  return (
    <div className="stack">
      <div className="actions">
        <SearchBox value={q} onChange={setQ} label="Search reports" />
        <Filter label="All risk levels" options={levels} value={level} onChange={setLevel} />
      </div>
      <section className="panel pad">
        {reports.length ? (
          reports.map((r) => (
            <ReportLink key={r._id} report={r}>
              <button
                className="icon"
                aria-label={'Delete report for ' + r.componentName}
                onClick={() =>
                  setRemove({ name: r.componentName, kind: 'report', path: '/analyses/' + r._id })
                }
              >
                <Trash2 />
              </button>
            </ReportLink>
          ))
        ) : (
          <Empty title={state.data.length ? 'No matching reports' : 'No reports yet'}>
            <Link className="accent" to={base + '/analyze'}>
              Analyze a component
            </Link>
          </Empty>
        )}
      </section>
      {remove && <Confirm item={remove} close={() => setRemove(null)} done={state.reload} />}
    </div>
  )
}
export function Analyze({ base, nodes, selected, select }) {
  const navigate = useNavigate(),
    { toast } = useWorkspace()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function run() {
    setBusy(true)
    setError('')
    try {
      const r = await api(base + '/analyze', 'post', { componentId: selected })
      toast('Analysis saved to history.')
      navigate('/reports/' + r._id)
    } catch (e) {
      setBusy(false)
      setError(e.message)
    }
  }
  return (
    <section className="panel pad stack">
      <div className="row">
        <div>
          <h2>What are you changing?</h2>
          <p>Follow incoming links to find direct and indirect callers.</p>
        </div>
        <div className="actions">
          <select
            aria-label="Changed component"
            value={selected || ''}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Choose component</option>
            {nodes.map((n) => (
              <option key={n._id} value={n._id}>
                {n.name}
              </option>
            ))}
          </select>
          <button className="primary" disabled={!selected || busy} onClick={run}>
            <ScanSearch />
            {busy ? 'Analyzing…' : 'Analyze impact'}
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
export default function Project() {
  const { id, tab = 'graph' } = useParams(),
    navigate = useNavigate()
  const base = '/projects/' + id
  const state = useData(base + '/graph')
  const [choice, select] = useState(null)
  if (!tabs.some((t) => t[0] === tab)) return <Missing />
  if (!state.data) return <Loading state={state} />
  const g = state.data,
    p = g.project
  const selected = g.components.some((c) => c._id === choice) ? choice : null
  return (
    <>
      <Link className="crumb" to="/projects">
        <FolderKanban size={15} />
        Projects
      </Link>
      <Heading title={p.name} subtitle={p.description}>
        <ExportButton project={p} />
        <ProjectActions
          project={p}
          reload={state.reload}
          afterDelete={() => navigate('/projects')}
        />
      </Heading>
      <div className="actions meta">
        <span>
          {g.components.length} {g.components.length === 1 ? 'component' : 'components'}
        </span>
        <span>
          {g.dependencies.length} {g.dependencies.length === 1 ? 'dependency' : 'dependencies'}
        </span>
        <span>
          {g.cycles.length} circular {g.cycles.length === 1 ? 'group' : 'groups'}
        </span>
        {p.stack && <span>{p.stack}</span>}
        {p.github && (
          <a href={p.github} target="_blank" rel="noreferrer" className="accent flex items-center">
            GitHub <ArrowUpRight size={15} />
          </a>
        )}
      </div>
      <nav className="tabs">
        {tabs.map(([to, name, Icon]) => (
          <NavLink key={to} to={projectPath(id, to)} className={tab === to ? 'active' : ''}>
            <Icon />
            {name}
          </NavLink>
        ))}
      </nav>
      {['components', 'dependencies'].includes(tab) && (
        <Records
          key={tab}
          graph={g}
          kind={tab === 'components' ? 'component' : 'dependency'}
          base={base}
          reload={state.reload}
        />
      )}
      {tab === 'history' && <HistoryList base={base} />}
      {['graph', 'analyze'].includes(tab) &&
        (!g.components.length ? (
          <Empty title="Your map is empty">
            <Link className="btn primary" to={base + '/components'}>
              <Plus />
              Add components
            </Link>
          </Empty>
        ) : (
          <div className="stack">
            {tab === 'analyze' && (
              <Analyze nodes={g.components} base={base} selected={selected} select={select} />
            )}
            <MapView
              graph={g}
              selected={selected}
              select={select}
              analyze={tab === 'graph' ? () => navigate(base + '/analyze') : null}
            />
            <Cycles graph={g} />
          </div>
        ))}
    </>
  )
}
