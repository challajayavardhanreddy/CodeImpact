import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Link, Navigate, Route, Routes, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  FolderKanban,
  ArrowRightLeft,
  UserRound,
  LogOut,
  Sun,
  Moon,
  Menu,
  ChevronRight,
  PanelLeft,
  Network,
} from 'lucide-react'
import { api } from './api'
import { useWorkspace } from './context/Workspace'
import { Brand, Heading, Loading } from './components/UI'
import { Auth } from './pages/Auth'
import { Projects, Transfer } from './pages/Projects'
import { date } from './utils/format'
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Project = lazy(() => import('./pages/Project'))
const Report = lazy(() => import('./pages/Report'))
const links = [
  ['/', 'Dashboard', LayoutDashboard],
  ['/projects', 'Projects', FolderKanban],
  ['/transfer', 'Import & export', ArrowRightLeft],
  ['/profile', 'Profile', UserRound],
]
function Shell() {
  const { user, setUser, toast } = useWorkspace()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light')
  useEffect(() => {
    document.documentElement.classList.toggle('light', light)
    localStorage.setItem('theme', light ? 'light' : 'dark')
  }, [light])
  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])
  if (!user) return <Navigate to="/login" replace />
  const label = location.pathname.startsWith('/reports/')
    ? 'Analysis report'
    : links.find(([path]) => path !== '/' && location.pathname.startsWith(path))?.[1] || 'Dashboard'
  async function logout() {
    try {
      await api('/auth/logout', 'post')
      setUser(null)
    } catch (e) {
      toast(e.message)
    }
  }
  return (
    <div className="shell">
      {open && <button aria-label="Close menu" className="scrim" onClick={() => setOpen(false)} />}
      <aside className={open ? 'open' : ''}>
        <Link to="/" onClick={() => setOpen(false)}>
          <Brand />
        </Link>
        <span className="eyebrow">Workspace</span>
        <nav>
          {links.map(([to, name, Icon]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>
              <Icon />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <Link to="/profile" className="flex gap-3 items-center min-w-0">
            <span className="avatar">{user.name[0].toUpperCase()}</span>
            <div className="truncate">
              <strong>{user.name}</strong>
              <small className="truncate">{user.email}</small>
            </div>
          </Link>
          <button className="icon" title="Sign out" aria-label="Sign out" onClick={logout}>
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar row">
          <div className="flex items-center gap-3">
            <button className="mobile icon" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu />
            </button>
            <PanelLeft className="desktop" size={17} />
            <span className="desktop">Workspace</span>
            <ChevronRight className="desktop" size={14} />
            <strong>{label}</strong>
          </div>
          <button
            aria-label="Switch theme"
            title="Switch theme"
            className="icon"
            onClick={() => setLight(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
        </div>
        <main>
          <Suspense fallback={<Loading state={{}} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
function Profile() {
  const { user } = useWorkspace()
  return (
    <>
      <Heading title="Profile" subtitle="Your personal workspace" />
      <section className="panel pad stack max-w-xl">
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <small>Joined {date(user.createdAt)}</small>
        <div className="line" />
        <h3>
          <Network /> Private projects
        </h3>
        <p>
          Projects and saved reports are linked to your account. Sign out when you finish on a
          shared computer.
        </p>
      </section>
    </>
  )
}
export function Missing() {
  return (
    <div className="empty">
      <h1>404</h1>
      <p>We couldn’t find this page.</p>
      <Link className="btn primary" to="/">
        Go to dashboard
      </Link>
    </div>
  )
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth />} />
      <Route path="/register" element={<Auth register />} />
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id/:tab?" element={<Project />} />
        <Route path="reports/:id" element={<Report />} />
        <Route path="transfer" element={<Transfer />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Missing />} />
    </Routes>
  )
}
