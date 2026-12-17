import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  FolderGit2,
  Download,
  Upload,
  Pencil,
  Trash2,
  Boxes,
  Network,
  ArrowUpRight,
  FileJson,
  RefreshCw,
} from 'lucide-react'
import { useWorkspace, useData } from '../context/Workspace'
import { api } from '../api'
import { Editor, Confirm, Heading, SearchBox, Loading, Empty } from '../components/UI'
import { download, matches, date, projectPath } from '../utils/format'
import template from '../../../sample-data/sample-import-template.json'
import { limits } from '../../../shared/domain.js'
const Scanner = lazy(() => import('../components/Scanner'))
export function Sample({ kind = 'ecommerce' }) {
  const navigate = useNavigate(),
    { toast } = useWorkspace()
  const [busy, setBusy] = useState(false)
  async function load() {
    setBusy(true)
    try {
      const p = await api('/projects/sample', 'post', { kind })
      toast('Sample project added.')
      navigate(projectPath(p._id))
    } catch (e) {
      toast(e.message)
      setBusy(false)
    }
  }
  return (
    <button disabled={busy} onClick={load}>
      {kind === 'circular' ? <RefreshCw /> : <Boxes />}
      {busy ? 'Loading…' : kind === 'circular' ? 'Load cycle sample' : 'Load sample project'}
    </button>
  )
}
export function NewProject() {
  const [show, setShow] = useState(false),
    navigate = useNavigate()
  return (
    <>
      <button className="primary" onClick={() => setShow(true)}>
        <Plus />
        New project
      </button>
      {show && (
        <Editor
          kind="project"
          close={() => setShow(false)}
          done={(p) => navigate(projectPath(p._id))}
        />
      )}
    </>
  )
}
export function ProjectActions({ project: p, reload, afterDelete }) {
  const [action, set] = useState('')
  return (
    <>
      <button
        className="icon"
        aria-label={'Edit ' + p.name}
        title="Edit project"
        onClick={() => set('edit')}
      >
        <Pencil />
      </button>
      <button
        className="icon"
        title="Delete project"
        aria-label={'Delete ' + p.name}
        onClick={() => set('delete')}
      >
        <Trash2 />
      </button>
      {action === 'edit' && (
        <Editor initial={p} kind="project" close={() => set('')} done={reload} />
      )}
      {action === 'delete' && (
        <Confirm
          item={{
            name: p.name,
            kind: 'project',
            path: '/projects/' + p._id,
            note: 'All components, dependencies and saved reports will be removed.',
          }}
          close={() => set('')}
          done={afterDelete}
        />
      )}
    </>
  )
}
export function Projects() {
  const state = useData('/projects')
  const [q, setQ] = useState('')
  if (!state.data) return <Loading state={state} />
  const list = state.data.filter((p) => matches(q, p.name, p.description, p.stack))
  return (
    <>
      <Heading title="Projects" subtitle="Manage your software architecture maps.">
        <Link className="btn" to="/transfer">
          <Upload />
          Import
        </Link>
        <NewProject />
      </Heading>
      <div className="row mb-5">
        <SearchBox label="Search projects" value={q} onChange={setQ} />
        <div className="actions">
          <Sample />
          <Sample kind="circular" />
        </div>
      </div>
      {!list.length ? (
        <Empty title={q ? 'No matching projects' : 'Create a project or load a sample'} />
      ) : (
        <div className="cards">
          {list.map((p) => (
            <article key={p._id} className="panel pad stack">
              <div className="row">
                <span className="type">
                  <FolderGit2 />
                </span>
                <div className="actions">
                  <ProjectActions project={p} reload={state.reload} afterDelete={state.reload} />
                </div>
              </div>
              <div>
                <Link className="project-title" to={projectPath(p._id)}>
                  {p.name}
                  <ArrowUpRight size={17} />
                </Link>
                <p>{p.description || 'No description'}</p>
              </div>
              {p.stack && <small>{p.stack}</small>}
              <div className="row mt-auto pt-2">
                <span>{p.components} components</span>
                <span>{p.dependencies} links</span>
                <span>{p.analyses} reports</span>
              </div>
              <div className="line" />
              <div className="row">
                <small>Updated {date(p.updatedAt)}</small>
                <Link className="accent flex items-center gap-2" to={projectPath(p._id)}>
                  <Network size={15} />
                  Open graph
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
export function ExportButton({ project }) {
  const { toast } = useWorkspace()
  async function save() {
    try {
      download(await api('/projects/' + project._id + '/export'), project.name)
      toast('Project JSON exported.')
    } catch (e) {
      toast(e.message)
    }
  }
  return (
    <button onClick={save}>
      <Download />
      Export JSON
    </button>
  )
}
export function Transfer() {
  const state = useData('/projects'),
    navigate = useNavigate(),
    { toast } = useWorkspace()
  const [file, setFile] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!file || file.size > limits.bytes) return setError('Select a JSON file up to 1 MiB.')
    setBusy(true)
    try {
      const json = JSON.parse(await file.text())
      const project = await api('/projects/import', 'post', json)
      toast('Project imported.')
      navigate(projectPath(project._id))
    } catch (err) {
      setError(err instanceof SyntaxError ? 'The file contains invalid JSON.' : err.message)
      setBusy(false)
    }
  }
  return (
    <>
      <Heading title="Import & export" subtitle="Move project maps between workspaces." />
      <div className="grid gap-5 xl:grid-cols-2 items-start">
        <form onSubmit={submit} className="panel pad stack">
          <h2>
            <Upload />
            Import project
          </h2>
          <p>
            Use a unique alias for each component. Each dependency points from a source alias to a
            target alias. Imports create a new project.
          </p>
          <button type="button" onClick={() => download(template, 'sample-import-template')}>
            <FileJson />
            Download template
          </button>
          <label>
            Project JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </label>
          <small>Up to 1 MiB, 250 components and 1,000 dependencies.</small>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy || !file}>
            {busy ? 'Importing…' : 'Import project'}
          </button>
        </form>
        <section className="panel pad stack">
          <h2>
            <Download />
            Export project
          </h2>
          <p>
            Includes the current components and dependencies. Export individual reports from
            History.
          </p>
          {!state.data ? (
            <Loading state={state} />
          ) : state.data.length ? (
            state.data.map((p) => (
              <div className="row entry" key={p._id}>
                <strong>{p.name}</strong>
                <ExportButton project={p} />
              </div>
            ))
          ) : (
            <Empty title="No projects to export" />
          )}
        </section>
      </div>
      <Suspense fallback={<p>Loading source scanner…</p>}>
        <Scanner />
      </Suspense>
    </>
  )
}
