import { Link } from 'react-router-dom'
import {
  FolderGit2,
  Boxes,
  GitFork,
  RefreshCw,
  TriangleAlert,
  ArrowRight,
  Activity,
  Network,
  ScanSearch,
  Upload,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  BarChart,
  Bar,
} from 'recharts'
import { useData } from '../context/Workspace'
import { Heading, Loading, Empty, palette, ReportLink } from '../components/UI'
import { NewProject, Sample } from './Projects'
import { projectPath } from '../utils/format'
const stats = [
  ['projects', 'Projects', FolderGit2],
  ['components', 'Components', Boxes],
  ['dependencies', 'Dependencies', GitFork],
  ['cycles', 'Circular groups', RefreshCw],
  ['highRisk', 'High + critical', TriangleAlert],
]
const axis = { fontSize: 11, fill: 'var(--muted)' },
  tooltip = {
    background: 'var(--panel)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--text)',
  }
export default function Dashboard() {
  const state = useData('/dashboard')
  if (!state.data) return <Loading state={state} />
  const { counts, activity, projects, recent, types, risk } = state.data
  const parts = types.map((t, i) => ({ ...t, fill: palette[i] })).filter((t) => t.value)
  const risks = risk.map((t, i) => ({
    ...t,
    fill: ['#37c9a1', '#eba952', '#ff865c', '#ed6487'][i],
  }))
  return (
    <>
      <Heading title="Dashboard" subtitle="An overview of your projects and change impact.">
        <Link className="btn" to="/transfer">
          <Upload />
          Import project
        </Link>
        <NewProject />
      </Heading>
      <div className="metrics">
        {stats.map(([key, name, Icon], i) => (
          <section key={key} className="panel">
            <div className="row">
              <span>{name}</span>
              <Icon
                size={18}
                color={[palette[0], palette[1], palette[2], palette[4], palette[6]][i]}
              />
            </div>
            <b>{counts[key]}</b>
          </section>
        ))}
      </div>
      {!projects.length ? (
        <section className="panel pad stack">
          <h2>Map your first project</h2>
          <p>
            Start with Storefront to explore 18 components, or load Dispatch network to investigate
            two dependency loops.
          </p>
          <div className="actions">
            <Sample />
            <Sample kind="circular" />
          </div>
        </section>
      ) : (
        <>
          <div className="charts">
            <section className="panel pad">
              <h3>
                <Activity />
                Analysis activity
              </h3>
              <small>Last 7 days · UTC</small>
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activity} margin={{ left: -28, right: 12, top: 15 }}>
                    <defs>
                      <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#8479ff" stopOpacity=".42" />
                        <stop offset="100%" stopColor="#8479ff" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="4 5" />
                    <XAxis
                      dataKey="name"
                      tickFormatter={(s) => s.slice(-2)}
                      tick={axis}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltip} />
                    <Area
                      type="monotone"
                      dataKey="value"
                      name="Analyses"
                      stroke="#9085ff"
                      strokeWidth={2.5}
                      fill="url(#fill)"
                      dot={{ r: 3, fill: '#9085ff', strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="panel pad">
              <h3>Component types</h3>
              <small>Across all projects</small>
              {parts.length ? (
                <div className="donut">
                  <div className="donut-total">
                    <PieChart width={130} height={150}>
                      <Pie
                        data={parts}
                        dataKey="value"
                        innerRadius={44}
                        outerRadius={60}
                        stroke="var(--panel)"
                        strokeWidth={3}
                        isAnimationActive={false}
                      />
                    </PieChart>
                    <b>{counts.components}</b>
                  </div>
                  <div className="keys">
                    {parts.map((t) => (
                      <div key={t.name}>
                        <i style={{ background: t.fill }} />
                        {t.name}
                        <b>{t.value}</b>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <Empty title="No components yet" />
              )}
            </section>
            <section className="panel pad">
              <h3>Risk distribution</h3>
              <small>All saved reports</small>
              {recent.length ? (
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={risks}
                      margin={{ top: 10, left: -6, right: 20 }}
                    >
                      <XAxis type="number" hide />
                      <YAxis
                        dataKey="name"
                        type="category"
                        tick={axis}
                        axisLine={false}
                        tickLine={false}
                        width={63}
                      />
                      <Bar
                        dataKey="value"
                        barSize={10}
                        radius={4}
                        label={{ position: 'right', fill: 'var(--text)', fontSize: 12 }}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty title="No reports yet" />
              )}
            </section>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="panel pad">
              <div className="row mb-3">
                <h2>Recent projects</h2>
                <Link className="accent flex gap-2 items-center" to="/projects">
                  View all <ArrowRight size={15} />
                </Link>
              </div>
              {projects.map((p) => (
                <div key={p._id} className="entry row">
                  <Link className="flex items-center gap-3 min-w-0" to={projectPath(p._id)}>
                    <span className="type">
                      <FolderGit2 size={18} />
                    </span>
                    <div className="min-w-0">
                      <strong className="truncate block">{p.name}</strong>
                      <small>
                        {p.components} components · {p.dependencies} links
                      </small>
                    </div>
                  </Link>
                  <div className="actions">
                    <Link
                      className="icon"
                      title="Open graph"
                      aria-label={'Graph for ' + p.name}
                      to={projectPath(p._id)}
                    >
                      <Network />
                    </Link>
                    <Link
                      className="icon"
                      title="Run impact analysis"
                      aria-label={'Analyze ' + p.name}
                      to={projectPath(p._id, 'analyze')}
                    >
                      <ScanSearch />
                    </Link>
                  </div>
                </div>
              ))}
            </section>
            <section className="panel pad">
              <h2 className="mb-3">Recent analyses</h2>
              {recent.length ? (
                recent.map((r) => <ReportLink report={r} key={r._id} />)
              ) : (
                <Empty title="Run your first impact analysis">
                  <Link className="accent" to={projectPath(projects[0]._id, 'analyze')}>
                    Choose a component
                  </Link>
                </Empty>
              )}
            </section>
          </div>
          <div className="actions mt-5">
            <Sample />
            <Sample kind="circular" />
          </div>
        </>
      )}
    </>
  )
}
