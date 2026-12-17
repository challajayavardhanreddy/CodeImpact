import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Download, Printer, History, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react'
import { useData } from '../context/Workspace'
import { MapView, Cycles } from '../components/MapView'
import { Badge, Heading, Loading } from '../components/UI'
import { projectPath, download, stamp } from '../utils/format'
export function Results({ report: r }) {
  const [focus, setFocus] = useState(null)
  const { snapshot: g } = r,
    { result: x } = g
  const byId = new Map(g.components.map((c) => [c._id, c]))
  const name = (id) => byId.get(id).name
  const direct = x.affected.filter((a) => a.distance === 1),
    indirect = x.affected.filter((a) => a.distance > 1)
  const factors = [
    ['coverage', 'Coverage', 40, x.affected.length + ' of ' + x.others + ' other components'],
    [
      'criticality',
      'Criticality',
      30,
      x.risk.weight + ' of ' + 4 * x.affected.length + ' possible weight points',
    ],
    ['depth', 'Depth', 20, x.maxDepth + ' hops at 5 points per hop, capped at 20'],
    [
      'cycle',
      'Cycles',
      10,
      x.involved ? 'Selected or affected node in a loop' : 'No relevant loop',
    ],
  ]
  return (
    <>
      <Link className="crumb" to={projectPath(r.project, 'history')}>
        <History size={16} />
        Analysis history
      </Link>
      <Heading
        title={r.componentName}
        subtitle={g.project.name + ' · ' + stamp(r.createdAt) + ' · Saved report'}
      >
        <button onClick={() => download(r, 'impact-' + r._id)}>
          <Download />
          Export report
        </button>
        <button className="primary" onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
      </Heading>
      <div className="stack report">
        <div className="summary panel pad">
          <div className="risk">
            <h3>
              <ShieldCheck />
              Impact risk
            </h3>
            <div className="flex gap-3 items-center">
              <b>
                {r.score}
                <small> / 100</small>
              </b>
              <Badge level={r.level} />
            </div>
            <p>
              Heuristic estimate of potential impact. This score does not measure failure
              probability.
            </p>
          </div>
          <div className="factors">
            {factors.map(([key, label, max, why]) => (
              <div key={key}>
                <div className="row">
                  <strong>{label}</strong>
                  <b>
                    {x.risk.factors[key]} / {max}
                  </b>
                </div>
                <progress value={x.risk.factors[key]} max={max} />
                <small>{why}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="metrics">
          {[
            ['Affected', r.affected + ' / ' + x.others],
            ['Coverage', x.percentage + '%'],
            ['Direct', direct.length],
            ['Indirect', indirect.length],
            ['Critical affected', x.critical.length],
          ].map(([key, value]) => (
            <section className="panel" key={key}>
              <span>{key}</span>
              <b>{value}</b>
            </section>
          ))}
        </div>
        <div className="noprint">
          <MapView graph={g} selected={focus} select={setFocus} />
        </div>
        <Cycles graph={g} />
        <section className="panel pad stack">
          <h2>Impact paths</h2>
          <p>
            Paths start at the changed component and follow callers, opposite to the dependency
            arrows.
          </p>
          {[
            [direct, 'Direct'],
            [indirect, 'Indirect'],
          ].map(([rows, title]) => (
            <div key={title}>
              <h3>
                {title} · {rows.length}
              </h3>
              {rows.map((a) => (
                <div key={a.id} className="entry row">
                  <div className="min-w-0">
                    <strong>
                      {name(a.id)} &nbsp; <Badge level={byId.get(a.id).criticality} />
                    </strong>
                    <div className="path">
                      {a.path.map((id, i) => (
                        <span key={id}>
                          {i > 0 && <ArrowRight size={13} />}
                          {name(id)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <small>
                    {a.distance} {a.distance === 1 ? 'hop' : 'hops'}
                  </small>
                </div>
              ))}
            </div>
          ))}
          <div>
            <h3>Unaffected · {x.unaffected.length}</h3>
            <p>{x.unaffected.map(name).join(', ') || 'None'}</p>
          </div>
        </section>
        <section className="panel pad stack">
          <h2>Recommended checks</h2>
          {x.recommendations.map((s) => (
            <div key={s} className="flex items-start gap-3">
              <CheckCircle2 size={17} color="var(--green)" />
              {s}
            </div>
          ))}
        </section>
      </div>
    </>
  )
}
export default function Report() {
  const { id } = useParams(),
    state = useData('/analyses/' + id)
  return state.data ? <Results report={state.data} /> : <Loading state={state} />
}
