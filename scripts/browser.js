import { chromium } from 'playwright'
import { createServer } from 'vite'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { strict as assert } from 'node:assert'
import { isolatedApp } from '../server/tests/database.js'

const origin = 'http://127.0.0.1:5199'
const db = await isolatedApp(origin)
let api, web, browser, page
const errors = []
try {
  api = db.app.listen(0, '127.0.0.1')
  await once(api, 'listening')
  const endpoint = 'http://127.0.0.1:' + api.address().port + '/api'
  web = await createServer({
    root: 'client',
    server: { port: 5199, host: '127.0.0.1', strictPort: true },
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(endpoint) },
  })
  await web.listen()
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  console.log('Browser', browser.version())
  page = await browser.newPage({ viewport: { width: 1500, height: 1000 } })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('401')) console.warn(m.text().slice(0, 220))
  })
  page.setDefaultTimeout(14000)
  const role = (role, name) => page.getByRole(role, { name, exact: true })
  const click = (name) => role('button', name).click()
  const link = (name) => role('link', name).click()
  const fill = (label, value) => page.getByLabel(label, { exact: true }).fill(value)
  const select = (label, text) =>
    page.getByLabel(label, { exact: true }).selectOption({ label: text })
  const seen = (text) =>
    page.getByText(text, { exact: true }).filter({ visible: true }).first().waitFor()
  async function capture(name, fullPage = false) {
    if (!process.argv.includes('--screenshots')) return
    await page.evaluate(() => globalThis.document.fonts.ready)
    await page.locator('.toast').waitFor({ state: 'hidden' })
    await page.waitForTimeout(650)
    await page.screenshot({ path: 'docs/screenshots/' + name + '.png', fullPage })
  }
  const account = 'demo@example.test',
    password = randomUUID()
  await page.goto(origin)
  await link('Create account')
  await fill('Full name', 'Demo Developer')
  await fill('Email address', account)
  await fill('Password', password)
  await click('Create account')
  await seen('Map your first project')
  await click('Sign out')
  await fill('Email address', account)
  await fill('Password', password)
  await click('Sign in')
  await seen('Map your first project')
  await page.reload()
  await seen('Map your first project')
  console.log('Registration, logout, login and reload passed')
  await click('New project')
  await fill('Project name', 'Account portal')
  await fill('Technology stack', 'React, Node.js')
  await click('Create project')
  await link('Components')
  for (const [name, type] of [
    ['Login Page', 'Frontend'],
    ['Identity API', 'API'],
    ['User Store', 'Database'],
  ]) {
    await click('Add component')
    await fill('Component name', name)
    await select('Component type', type)
    await page.locator('dialog').getByRole('button', { name: 'Add component' }).click()
    await seen(name)
  }
  await link('Dependencies')
  for (const [s, t, type] of [
    ['Login Page', 'Identity API', 'API call'],
    ['Identity API', 'User Store', 'Database access'],
  ]) {
    await click('Add dependency')
    await select('Source component', s)
    await select('Target component', t)
    await select('Dependency type', type)
    await page.locator('dialog').getByRole('button', { name: 'Add dependency' }).click()
    await role('cell', type).waitFor()
  }
  await link('Graph')
  await page.locator('.react-flow__node').nth(2).waitFor()
  assert.equal(await page.locator('.react-flow__edge').count(), 2)
  await click('Toggle fullscreen')
  await page.keyboard.press('Escape')
  await click('Vertical')
  await click('Horizontal')
  await fill('Find component', 'User Store')
  await click('User Store')
  await seen('Used by Identity API')
  await click('Analyze impact')
  await seen('What are you changing?')
  await click('Analyze impact')
  await seen('Impact paths')
  await seen('2 hops')
  await seen('100%')
  const [download] = await Promise.all([page.waitForEvent('download'), click('Export report')])
  const report = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert.equal(report.affected, 2)
  assert.equal(report.snapshot.result.maxDepth, 2)
  const pdf = await page.pdf({ format: 'A4' })
  assert.ok(pdf.length > 10000)
  await link('Analysis history')
  await seen('User Store')
  await select('All risk levels', 'Critical')
  await seen('No matching reports')
  await select('All risk levels', 'All risk levels')
  await seen('User Store')
  console.log(
    'Project, components, edges, graph selection, analysis, JSON, print and history passed',
  )
  await page.locator('aside').getByText('Projects', { exact: true }).click()
  await click('Load cycle sample')
  await role('heading', 'Dispatch network').waitFor()
  await page.locator('.cycle-marker').first().waitFor()
  await page.locator('.react-flow__edge-smoothstep').first().waitFor()
  await capture('cycles', true)
  await link('Impact analysis')
  await select('Changed component', 'Dispatch Database')
  await click('Analyze impact')
  await seen('Impact paths')
  await seen('Critical affected')
  await link('Dashboard')
  await click('Load sample project')
  await role('heading', 'Storefront').waitFor()
  await page.locator('.react-flow__node').nth(17).waitFor()
  await capture('graph', true)
  for (const [i, name] of [
    'Product Page',
    'Authentication API',
    'Inventory Service',
    'Product Database',
  ].entries()) {
    if (i === 0) await link('Impact analysis')
    else await page.locator('.tabs').getByText('Impact analysis').click()
    await select('Changed component', name)
    if (i === 1) await capture('analysis', true)
    await click('Analyze impact')
    await seen('Impact paths')
    if (i === 3) await capture('risk', true)
    await link('Analysis history')
    await seen(name)
  }
  await capture('history')
  await page.locator('aside').getByText('Projects', { exact: true }).click()
  await seen('Storefront')
  await capture('projects')
  await link('Dashboard')
  await seen('Recent analyses')
  await capture('dashboard', true)
  await click('Switch theme')
  await click('Switch theme')
  await link('Import & export')
  const requests = []
  page.on('request', (request) => {
    if (request.postData()) requests.push(request.postData())
  })
  await page.getByLabel('Individual files').setInputFiles([
    {
      name: 'home.jsx',
      mimeType: 'text/javascript',
      buffer: Buffer.from("import api from './api'; export default <p/>"),
    },
    {
      name: 'api.js',
      mimeType: 'text/javascript',
      buffer: Buffer.from("export default function api(){throw Error('LOCAL_ONLY_SOURCE')}"),
    },
  ])
  await seen('Preview · 2 files · 1 link')
  assert.equal(requests.length, 0)
  await click('Import module map')
  await role('heading', 'Module map').waitFor()
  assert.equal(requests.length, 1)
  assert.ok(!requests[0].includes('LOCAL_ONLY_SOURCE'))
  assert.deepEqual(Object.keys(JSON.parse(requests[0])).sort(), [
    'components',
    'dependencies',
    'project',
  ])
  await seen('1 dependency')
  await click('Edit Module map')
  await fill('Project name', 'Source review')
  await click('Save changes')
  await role('heading', 'Source review').waitFor()
  await link('Dependencies')
  await click('Delete home.jsx to api.js')
  await click('Delete dependency')
  await seen('No dependencies yet')
  await link('Components')
  await click('Edit home.jsx')
  await fill('Component name', 'View')
  await click('Save changes')
  await seen('View')
  await fill('Search components', 'absent')
  await seen('No matches')
  await fill('Search components', '')
  await click('Delete View')
  await click('Delete component')
  await seen('1 component')
  await link('Impact analysis')
  await select('Changed component', 'api.js')
  await click('Analyze impact')
  await seen('0%')
  await link('Analysis history')
  await click('Delete report for api.js')
  await click('Delete report')
  await seen('No reports yet')
  await click('Delete Source review')
  await click('Cancel')
  await click('Delete Source review')
  await click('Delete project')
  await role('heading', 'Projects').waitFor()
  await fill('Search projects', 'Source review')
  await seen('No matching projects')
  await link('Profile')
  await seen('Private projects')
  console.log('Local-only source preview, edits, deletes, confirmation, filters and profile passed')
  await link('Dashboard')
  await seen('Recent analyses')
  await page.setViewportSize({ width: 390, height: 844 })
  await role('button', 'Open menu').waitFor()
  assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth))
  await click('Open menu')
  await link('Import & export')
  await page.getByLabel('Project JSON').setInputFiles('sample-data/sample-import-template.json')
  await click('Import project')
  await role('heading', 'Account portal').waitFor()
  const [project] = await Promise.all([page.waitForEvent('download'), click('Export JSON')])
  assert.equal(JSON.parse(await readFile(await project.path(), 'utf8')).components.length, 2)
  await click('Open menu')
  await click('Sign out')
  await seen('Welcome back')
  assert.deepEqual(errors, [])
  console.log('Samples, dashboard, phone layout, import, export and sign-out passed')
} catch (e) {
  if (page)
    console.error(
      'Page at failure:',
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 1300),
    )
  throw e
} finally {
  await browser?.close()
  await web?.close()
  api?.close()
  await db.close()
}
