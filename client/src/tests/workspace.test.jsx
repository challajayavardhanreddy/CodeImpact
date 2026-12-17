import { it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Auth } from '../pages/Auth'
import { NewProject, Projects } from '../pages/Projects'
import { Analyze, Records } from '../pages/Project'
import { Results } from '../pages/Report'
import Dashboard from '../pages/Dashboard'
import { api } from '../api'
import { impact } from '../../../server/src/algorithms/graph.js'
vi.mock('../api', () => ({ api: vi.fn() }))
vi.mock('../context/Workspace', async (importOriginal) => ({
  ...(await importOriginal()),
  useWorkspace: () => ({ user: null, toast: vi.fn(), setUser: vi.fn() }),
}))
vi.mock('../components/MapView', () => ({ MapView: () => null, Cycles: () => null }))
const renderPage = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)
const click = (name) => userEvent.click(screen.getByRole('button', { name }))
const save = () => userEvent.click(within(screen.getByRole('dialog')).getAllByRole('button').at(-1))
const components = [
  { _id: 'a', name: 'Home', type: 'Frontend', criticality: 'Low' },
  { _id: 'b', name: 'Auth', type: 'API', criticality: 'High' },
]
const dependencies = [{ source: 'a', target: 'b', type: 'API call' }]
const graph = { components, dependencies: [] }
it('catches invalid email before sending a login', async () => {
  renderPage(<Auth />)
  await click('Sign in')
  expect(screen.getByRole('alert')).toHaveTextContent('valid email')
  expect(api).not.toHaveBeenCalled()
})
it('requires at least eight characters', async () => {
  renderPage(<Auth />)
  await userEvent.type(screen.getByLabelText('Email address'), 'a@example.org')
  await click('Sign in')
  expect(screen.getByRole('alert')).toHaveTextContent('8 characters')
})
it('renders empty dashboard metrics and sample choices', async () => {
  api.mockResolvedValueOnce({
    counts: { projects: 0, components: 0, dependencies: 0, cycles: 0, highRisk: 0 },
    types: [],
    risk: [],
    recent: [],
    projects: [],
    activity: [],
  })
  renderPage(<Dashboard />)
  expect(await screen.findByText('Map your first project')).toBeVisible()
  expect(screen.getAllByText('0')).toHaveLength(5)
  expect(api).toHaveBeenCalledWith('/dashboard')
})
it('shows a retryable request error', async () => {
  api.mockRejectedValueOnce(new Error('Offline'))
  api.mockResolvedValueOnce([])
  renderPage(<Projects />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
  await click('Retry')
  expect(await screen.findByText('Create a project or load a sample')).toBeVisible()
})
it('creates a project with form data', async () => {
  api.mockResolvedValueOnce({ _id: 'p' })
  renderPage(<NewProject />)
  await click('New project')
  await userEvent.type(screen.getByLabelText('Project name'), 'Demo')
  await save()
  expect(api).toHaveBeenCalledWith('/projects', 'post', expect.objectContaining({ name: 'Demo' }))
})
it('adds a component to the open project', async () => {
  api.mockResolvedValueOnce({ _id: 'x' })
  const reload = vi.fn()
  renderPage(<Records graph={graph} base="/projects/p" kind="component" reload={reload} />)
  await click('Add component')
  await userEvent.type(screen.getByLabelText('Component name'), 'Portal')
  await save()
  expect(api).toHaveBeenCalledWith(
    '/projects/p/components',
    'post',
    expect.objectContaining({ name: 'Portal', criticality: 'Medium' }),
  )
  expect(reload).toHaveBeenCalled()
})
it('preserves source and target order and prevents self links', async () => {
  api.mockResolvedValueOnce({ _id: 'y' })
  renderPage(<Records graph={graph} base="/projects/p" kind="dependency" reload={() => {}} />)
  await click('Add dependency')
  await userEvent.selectOptions(screen.getByLabelText('Source component'), 'a')
  await userEvent.selectOptions(screen.getByLabelText('Target component'), 'a')
  await save()
  expect(api).not.toHaveBeenCalled()
  await userEvent.selectOptions(screen.getByLabelText('Target component'), 'b')
  await save()
  expect(api).toHaveBeenCalledWith('/projects/p/dependencies', 'post', dependencies[0])
})
it('runs analysis with the selected id', async () => {
  api.mockResolvedValueOnce({ _id: 'r' })
  renderPage(<Analyze base="/projects/p" nodes={components} selected="b" select={() => {}} />)
  await click('Analyze impact')
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith('/projects/p/analyze', 'post', { componentId: 'b' }),
  )
})
it('renders saved risk, direct impact and paths from algorithm output', () => {
  const result = impact(components, dependencies, 'b')
  renderPage(
    <Results
      report={{
        project: 'p',
        componentName: 'Auth',
        level: result.risk.level,
        score: result.risk.score,
        affected: 1,
        createdAt: new Date().toISOString(),
        snapshot: { components, dependencies, project: { name: 'Portal' }, result },
      }}
    />,
  )
  expect(screen.getByText('100%')).toBeVisible()
  expect(screen.getByText('Direct · 1')).toBeVisible()
  expect(screen.getByText('1 hop')).toBeVisible()
  expect(screen.getByText('Recommended checks')).toBeVisible()
})
