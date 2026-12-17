import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileCode2, ScanSearch } from 'lucide-react'
import { useWorkspace } from '../context/Workspace'
import { scan } from '../utils/scan'
import { projectPath } from '../utils/format'
import { api } from '../api'
import { MapView } from './MapView'
export default function Scanner() {
  const { toast } = useWorkspace(),
    navigate = useNavigate()
  const [preview, setPreview] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [focus, setFocus] = useState(null),
    [name, setName] = useState('Module map')
  async function inspect(e) {
    const files = Array.from(e.target.files)
    e.target.value = ''
    setBusy(true)
    setPreview(null)
    setError('')
    setFocus(null)
    try {
      const result = await scan(files)
      setPreview({
        ...result,
        graph: {
          components: result.components.map((c) => ({ ...c, _id: c.alias })),
          dependencies: result.dependencies.map((d, i) => ({ ...d, _id: String(i) })),
          cycles: [],
        },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    setBusy(true)
    setError('')
    try {
      const { components, dependencies } = preview
      const p = await api('/projects/import', 'post', {
        project: { name, stack: 'JavaScript' },
        components,
        dependencies,
      })
      toast('Module map imported.')
      navigate(projectPath(p._id))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <section className="panel pad stack mt-5">
      <h2>
        <FileCode2 />
        Scan local JavaScript
      </h2>
      <p>
        Choose a source folder to preserve nested paths, or choose files from one directory. The
        browser parses JS and JSX locally. Only names, paths and graph metadata are sent when you
        import. Review them first.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        <label>
          Source folder
          <input type="file" webkitdirectory="" multiple disabled={busy} onChange={inspect} />
        </label>
        <label>
          Individual files
          <input type="file" accept=".js,.jsx" multiple disabled={busy} onChange={inspect} />
        </label>
      </div>
      <small>
        Up to 250 files, 512 KiB each and 5 MiB total. Relative static imports, re-exports and
        string require calls only. All components start at Medium criticality.
      </small>
      {busy && <p role="status">Processing…</p>}
      {error && <p role="alert">{error}</p>}
      {preview && (
        <>
          <div className="row">
            <h3>
              <ScanSearch />
              Preview · {preview.components.length} files · {preview.dependencies.length}{' '}
              {preview.dependencies.length === 1 ? 'link' : 'links'}
            </h3>
            <div className="actions">
              <label>
                Project name
                <input maxLength="80" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="primary" onClick={save} disabled={busy || !name.trim()}>
                Import module map
              </button>
            </div>
          </div>
          <p>
            {preview.external} package or alias references skipped · {preview.dynamic} dynamic
            references skipped · {preview.diagnostics.length} unresolved or self references. Cycle
            analysis runs after import.
          </p>
          {preview.diagnostics.length > 0 && (
            <details>
              <summary>Review unresolved references</summary>
              {preview.diagnostics.map((d, i) => (
                <small key={i}>{d}</small>
              ))}
            </details>
          )}
          <MapView graph={preview.graph} selected={focus} select={setFocus} />
        </>
      )}
    </section>
  )
}
