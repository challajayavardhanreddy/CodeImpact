# CodeImpact

[Quick start](#windows-quick-start) · [Demo](#demonstration) · [Algorithms](docs/algorithms.md) · [API](docs/api-documentation.md) · [Test results](docs/testing.md) · [Code0 reviews](docs/code0-usage.md)

CodeImpact is a MERN application that maps software dependencies and shows which parts of a system could break when a component changes. Select a database, service or screen to see its direct and indirect callers, shortest impact paths, circular dependencies and suggested regression checks.

In the included Storefront example, changing **Product Database** affects **7 of 17** other components. Two call it directly and five depend on it through other components. The [risk report](docs/screenshots/risk.png) shows how coverage, criticality, depth and cycles contribute to the score.

![CodeImpact dashboard with data from the browser walkthrough](docs/screenshots/dashboard.png)

## Problem and objective

Changing an API can break a screen several calls away. Reading the API code alone can miss those callers. The goal is to make the relationships visible, identify the likely regression surface and keep an understandable record of each decision. This project was built for the Frigga Cloud Software Developer Intern assessment.

## What you can do

- Register, sign in, sign out, view your profile and return to a persistent private workspace.
- Manage projects, components, criticality levels and typed dependencies. Search and filter records. Deletions require confirmation.
- Pan, zoom, drag, locate, inspect and highlight nodes. Switch layout direction, reset positions, fit the map and expand it to fullscreen.
- Analyze a change using reverse breadth-first search, identify strongly connected groups with Tarjan and inspect actual cycle paths.
- View four risk factors and suggested checks. Filter history, reopen a saved snapshot, download JSON or print a report to PDF.
- Load e-commerce and circular examples, import and export project JSON, or preview relative JavaScript and JSX imports locally.
- Review live counts, component types, risk distribution, seven days of analysis activity and recent work. Switch between dark and light themes.

## Windows quick start

Use a Windows 10 or 11 laptop with [Node.js](https://nodejs.org/en/download) 24 LTS and its bundled npm, [MongoDB Community Server](https://www.mongodb.com/try/download/community), [VS Code](https://code.visualstudio.com/download) and [Git](https://git-scm.com/downloads). Node 22.14 or newer in the 22 line is also supported by the manifest. The test environment used Node 24. Choose a MongoDB installer compatible with your Windows version or use Atlas.

1. Install Node with npm and add it to PATH. Reopen your terminal. Check `node --version`, `npm --version` and `git --version`.
2. For local MongoDB, select the option to install it as a Windows service. Open `services.msc` and start the MongoDB service if needed. The default URI is `mongodb://127.0.0.1:27017/codeimpact`. MongoDB creates the database when data is first written. Compass is optional.
3. In PowerShell, go to a folder where you want a fresh checkout and run the commands below. If you downloaded a ZIP, choose **Extract All** and open the folder that contains `package.json`, `package-lock.json`, `client` and `server`. Skip the clone step for an existing checkout.

```powershell
git clone https://github.com/challajayavardhanreddy/CodeImpact.git
Set-Location CodeImpact
```

4. Open that folder in VS Code and choose **Terminal → New Terminal**. Run these commands from the project root.

```powershell
npm ci
npm run setup
npm run dev
```

`npm ci` uses the checked-in lockfile. `npm install` also installs both workspaces. Run only one installation command. Setup creates missing environment files and a cryptographically random 48-byte JWT secret. It leaves existing files unchanged.

5. Wait for both the Vite URL and the API listening message. Open [http://localhost:5173](http://localhost:5173). The [health endpoint](http://localhost:4000/api/health) should return `{"data":{"status":"ok"}}`. Keep both browser URLs on localhost so cookies work consistently. Stop the processes with Ctrl+C.
6. Choose **Create account**. Use a test account and a unique password of at least eight characters. The app signs you in automatically. Click **Load sample project**. You can also choose **Load cycle sample**.

For separate terminals, run `npm run dev -w server` and `npm run dev -w client` from the root. Either startup method uses the same configuration.

### MongoDB Atlas alternative

Create a database user with access to the project database, allow your current IP, and copy the Node connection string from your cluster. In `server/.env`, set MONGODB_URI to your private connection string with `codeimpact` as the database name. Encode reserved characters in the username or password. Keep database credentials out of client files and Git. Restart the API. No Atlas account is needed when using Community Server.

### Environment

| File        | Variable      | Value or meaning                                                  |
| ----------- | ------------- | ----------------------------------------------------------------- |
| server/.env | PORT          | 4000                                                              |
| server/.env | CLIENT_ORIGIN | `http://localhost:5173` without a trailing slash                  |
| server/.env | MONGODB_URI   | Local MongoDB URI above or a private Atlas URI                    |
| server/.env | JWT_SECRET    | Generated by setup. Minimum 32 characters                         |
| server/.env | SESSION_HOURS | 8 by default, range 1–168                                         |
| server/.env | NODE_ENV      | development locally. Production requires HTTPS and Secure cookies |
| client/.env | VITE_API_URL  | `http://localhost:4000/api`, public address only                  |

For manual setup, copy both .env.example files to .env in their own folders. Generate a secret with the following command and paste its output only into server/.env. Changing it invalidates all existing sessions.

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

## Demonstration

1. Load **Storefront** with the sample button. It has 18 components and 20 dependencies.
2. Open **Graph** and use Find component to locate **Product Database**. Click the result to see its callers and link types.
3. Choose **Analyze impact**, confirm the selected component and run the analysis. The unchanged sample yields 2 direct callers, 5 indirect callers, 41.18% coverage and a High score of 53.97. The server computes those values from the saved graph.
4. Review the impact paths and recommendations. Use **Export report** for JSON or **Print / PDF** and select Save as PDF. Reopen it in **History** after editing a component to see the historical snapshot.
5. Load **Dispatch network** from Projects to see two circular groups. Compare each example path with the arrowheads.
6. Use **Import & export** for the [template](sample-data/sample-import-template.json) or the optional source scanner. Select a small JS source directory, review unresolved links, then import if the metadata is appropriate to save.

![Interactive dependency map](docs/screenshots/graph.png)

[Projects](docs/screenshots/projects.png) · [Analysis selection](docs/screenshots/analysis.png) · [Risk report](docs/screenshots/risk.png) · [Cycle paths](docs/screenshots/cycles.png) · [History](docs/screenshots/history.png)

These are actual Chromium captures from an isolated test account. To regenerate them, install the Playwright browser as described below and run `npm run test:browser -- --screenshots`. That command replaces the seven demo images. The [Code0 review screenshots](docs/code0-usage.md#review-screenshots) have separate filenames and stay untouched.

## How the system works

```mermaid
flowchart TD
  UI["React and Vite"] --> Maps["React Flow and Dagre"]
  UI --> Charts["Recharts"]
  UI --> Scanner["Local JS parser"]
  UI --> HTTP["Axios with session cookie"]
  HTTP --> API["Express validation and authorization"]
  API --> Service["Project and reporting services"]
  Service --> Graph["BFS, Tarjan and risk rules"]
  Service --> ODM["Mongoose"]
  ODM --> Store[(MongoDB)]
```

**Graph direction.** A → B means A depends on B. If B changes, follow incoming edges to A. BFS starts with B already marked and assigns a caller's first distance and parent on enqueue. Direct impact is one hop. Indirect impact is two or more hops. Multiple paths and cycles never count a caller twice.

**Circular dependencies.** Tarjan groups mutually reachable nodes. For each cyclic group, an internal edge and a return path give an actual directed cycle. The group can contain more members than that one example.

**Risk.** Give up to 40 points for coverage, 30 for average affected criticality, 20 for depth at five points per hop and 10 for involvement in a cycle. The score bands end at 25, 50, 75 and 100 for Low, Medium, High and Critical. This heuristic helps prioritize regression tests. See [formulas, complexity and dry run](docs/algorithms.md).

**Database.** A user owns projects. Each project contains components, directed dependency records and analysis snapshots. Unique indexes protect email, normalized component names within a project and ordered edge pairs. Each report preserves the graph and calculated results. Read the [architecture and database relationship diagrams](docs/architecture.md).

## Stack and source guide

The client uses React 19, Vite 7, Tailwind CSS 4, React Router 7, Axios, React Flow 12, Dagre, Recharts, Lucide and Babel's parser. The API runs on Node.js with Express 5, Mongoose 9, Zod, bcryptjs, JSON Web Tokens, Helmet and a restricted CORS policy. Tests use Vitest, Supertest, React Testing Library, mongodb-memory-server-core and Playwright. See [exact versions](docs/versions.md) and the root lockfile.

| Directory    | Contents                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| client/src   | Routes, pages, components, Axios client, state, local parser and UI tests                                  |
| server/src   | Application startup, configuration, middleware, models, validators, routers, services and graph algorithms |
| server/tests | Graph, API and Postman collection replay tests and isolated database helper                                |
| shared       | Common option lists, limits and normalization                                                              |
| scripts      | Environment setup and real browser workflow                                                                |
| sample-data  | Complete e-commerce map, circular fixture and import template                                              |
| postman      | API collection with test scripts and blank environment template                                            |
| docs         | Guides, diagrams, test results, screenshots and assessment materials                                       |

## Testing and production build

Run from the root. The normal test suite never uses the configured application database. Its first run can download an isolated MongoDB 7.0.24 executable. For an existing local executable, set `MONGOMS_SYSTEM_BINARY` to the full path of mongod.exe in the same terminal. The runner still uses fresh temporary data.

```powershell
npm run test:graph
npm test
npm run lint
npm run build
```

For the separate browser test, keep port 5199 free. The test starts its own API, database and client.

```powershell
npx playwright install chromium
npm run test:browser
```

The production build writes `client/dist`. For hosting, serve that folder with an SPA rewrite to index.html, set VITE_API_URL before building, and use `npm start` to run the API separately with production environment settings. Keep the web UI and API on the same HTTPS site. No deployment is included. [Test evidence and verification gaps](docs/testing.md) cover the actual run.

## Troubleshooting

| Symptom                            | Check                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MongoDB startup failure            | Start the Windows service, confirm 27017, check the URI, or check Atlas network access and database-user permissions.                                                                |
| Login loops or CORS error          | Use localhost on both browser-facing URLs. Match CLIENT_ORIGIN exactly. Restart both apps after changing variables.                                                                  |
| Port in use                        | Stop the conflicting process. If changing PORT, update VITE_API_URL. If changing 5173, update both client/vite.config.js and CLIENT_ORIGIN.                                          |
| Missing variables or invalid JWT   | Run setup for missing files. For an existing blank secret, generate a new one manually. Confirm the correct .env extension.                                                          |
| npm reports a missing setup script | Check that `Get-ChildItem` shows `client`, `server` and `scripts` together. Run `npm run` there to confirm `setup` is listed.                                                        |
| npm update reports EBADENGINE      | Use the npm version bundled with a supported Node release. The setup does not require a separate global npm upgrade.                                                                 |
| npm fails                          | Check Node and npm versions, internet access and that the terminal is in the root folder. Try npm ci with dev dependencies. On Windows, use npm.cmd if PowerShell restricts npm.ps1. |
| Blank React page                   | Open the Vite URL, inspect the browser console, check API health and run npm run build to find import errors. Opening index.html from disk will not start the application.           |
| Graph appears empty                | Add components, reset layout and fit the map. Check Graph and Components refer to the same project. Try fullscreen for a dense map.                                                  |
| First test cannot download MongoDB | See the [MongoDB test setup](docs/testing.md#mongodb-test-setup) for a local executable and a serial retry. Use `npm run test:graph` for a database-free check.                      |
| Browser download unavailable       | Set CHROMIUM_PATH to an installed compatible Chromium executable. The browser test is separate from npm test.                                                                        |

## Assessment and further work

ChatGPT/Codex assisted with design, implementation, testing and documentation. In [Code0 Activity 1](docs/code0-usage.md), CodeZero flagged a possible error for components with no callers. The [review and example](docs/code0-usage.md#review-and-decision) show why the existing check works. CodeZero added two tests locally, and Codex recreated the cases for this repository. They cover a 250-component chain and two disconnected cycles.

In [Code0 Activity 2](docs/code0-usage.md#activity-2), a proposed change to Tarjan’s algorithm missed a circular group in 48 of 120 node orderings. The original check stayed in place. CodeZero added three regression tests covering an already completed group, a self-loop and the removal of an edge that breaks a cycle.

[Code0 Activity 3](docs/code0-usage.md#activity-3) checked whether one user can create a dependency in another user’s project. The API rejects the request with 404 before validating the components. Codex recreated both integration tests from the developer’s CodeZero screenshots. The tests verify that denied requests leave the database unchanged and the owner can still create the dependency.

The [verification record](docs/testing.md) covers **74 passing tests** across 31 graph tests, 29 API tests, one collection replay and 13 client tests. Lint, the production build and a separate Chromium walkthrough also passed.

- [Complete API guide and examples](docs/api-documentation.md)
- [Testing and observed fixes](docs/testing.md)
- [Limitations and improvements](docs/known-limitations.md), including version comparisons, pagination and transaction support
- [Interview preparation and 36 questions](docs/interview-preparation.md)
- [72-hour plan, GitHub commands, submission checklist and email](docs/submission.md)
