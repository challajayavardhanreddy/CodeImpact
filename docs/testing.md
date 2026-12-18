# Verification record

On 18 December 2026, all **74 tests** passed in Linux with Node 24.24.0, npm 11.21.3 and MongoDB 7.0.24. ESLint, the production build and the separate Chromium 158.0.8127.0 walkthrough also passed. The installation, setup, development server, archive and audit checks below come from the 17 December baseline.

## Observed results

| Check                                 | Expected                                                  | Observed                                                                                                                                                                 |
| ------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm install` and clean `npm ci`      | Both workspaces resolve from the root                     | Both succeeded. The extracted copy installed 595 packages with npm ci.                                                                                                   |
| `npm run setup` twice                 | Create missing files, then leave them untouched           | Both files created on first run, both kept on second run.                                                                                                                |
| `npm run dev` from a clean extraction | Vite on localhost:5173 and the API on localhost:4000      | Both responded. A disposable MongoDB instance with an isolated data directory was used.                                                                                  |
| `npm run test:graph`                  | Run the graph suite without a database                    | **31 passed**, including [two Activity 1 cases](code0-usage.md#follow-up-request-to-codezero) and [three Activity 2 cases](code0-usage.md#tests-added-after-the-review). |
| `npm test`                            | Graph, REST, collection replay, UI and scanner cases pass | **74 passed** across five files. The server ran 31 graph tests, 29 API tests and one collection replay. The client ran 13 tests.                                         |
| `npm run lint`                        | No errors or warnings from ESLint                         | Passed.                                                                                                                                                                  |
| `npm run build`                       | Vite writes client/dist                                   | Passed, including graph, chart and scanner bundles.                                                                                                                      |
| `npm run test:browser`                | Register through sign-out with a real browser, API and DB | Passed on desktop Chromium and selected mobile-width screens. No uncaught page errors in the walkthrough.                                                                |
| `npm audit`                           | Check the resolved dependency tree                        | Reported zero known vulnerabilities at the time of the run. This is a point-in-time package scan.                                                                        |
| Archive checks                        | Clean extraction and intact project files                 | Source, templates, tests, lockfile, screenshots and documentation included. Generated dependencies, build outputs, .env files and Git history excluded.                  |

The [Windows rerun](screenshots/code0-activity3-result.png) shows 61 passing backend tests after an earlier MongoDB setup failure. The independent Linux run used the [two API tests recreated from the Activity 3 screenshots](code0-usage.md#two-tests-recreated-for-github). Both passed in isolation. All 61 backend tests passed with serial execution and again in the full suite. This run reused the clean installation with the same lockfile because the offline npm cache was incomplete.

## What the tests verify

| Suite                                                       | Cases | Expected behavior and observed outcome                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [server/tests/graph.test.js](../server/tests/graph.test.js) |    31 | Checks caller direction, shortest paths, duplicates, disconnected nodes, cycles, depth limits, risk scores and thresholds. All 64 three-node graphs without self-loops matched independent reachability. The new cases cover completed groups, a self-loop and removal of a return edge. The assessment example returned five of six callers and 83.33%. |
| [server/tests/api.test.js](../server/tests/api.test.js)     |    29 | Supertest exercised the API with isolated MongoDB. Coverage includes authentication, ownership, CRUD, input validation, imports, saved reports and cleanup. The two recreated tests verify that cross-user and missing-project requests fail without writing a dependency. The owner can still create the same edge.                                     |
| server/tests/collection.test.js                             |     1 | Replayed the 30 Postman request definitions in order using Supertest, with a new user and cookie jar. Compared status expectations and substituted returned IDs. All 30 matched. This did not execute the Postman desktop application or its script runtime.                                                                                             |
| client/src/tests/workspace.test.jsx                         |     9 | React Testing Library checked email and password validation, empty dashboard counts, a retryable error, project creation, component entry, link direction, an analysis request and rendered report output. Mocked HTTP and graph canvas here. All passed.                                                                                                |
| client/src/tests/scan.test.js                               |     4 | Static imports, JSX, re-exports, require, index files, deduplication, unresolved and dynamic imports, syntax errors and name conflicts behaved as expected.                                                                                                                                                                                              |

## Browser journey

The separate Playwright script starts an isolated MongoDB process, API on a free loopback port and Vite on port 5199. It creates a new disposable user with a generated password. No test reads the application database URI to perform database operations.

1. Register, sign out, sign in, reload and confirm the session persists.
2. Create Account portal. Add Login Page, Identity API and User Store. Connect both edges from consumer to provider.
3. Check three real React Flow nodes and two edges. Toggle fullscreen and layout, search for User Store and verify its caller.
4. Analyze User Store. Expect two affected components, a two-hop path and 100% coverage. Confirm the JSON download's affected count and depth. Generate PDF bytes using Chromium's print pipeline. Verify the history filter and clear it.
5. Load Dispatch network, verify cycle indicators and return arrows, and analyze Dispatch Database. Load Storefront and analyze four targets. Inspect the dashboard. Capture seven screenshots with the optional flag.
6. Preview a two-file JavaScript import. Check no request bodies during preview. Check that the one import request contains graph metadata and excludes a marker embedded inside source code.
7. Rename a project, remove a dependency, edit and search components, remove a component, analyze the singleton, delete its report, cancel and confirm project deletion, search and visit the profile.
8. At a 390 × 844 viewport, check dashboard width, open mobile navigation, import the JSON template, export the new map and sign out.

The second startup check used the root development command with an independent database directory. The unmodified Storefront project returned 18 components, 20 links, zero cycle groups and a High result of 53.97 for Product Database. Seven callers out of 17 other components yielded 41.18% coverage.

## Reproduce

```powershell
npm ci
npm run setup
npm run test:graph
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
```

### MongoDB test setup

The API and collection suites start their own MongoDB processes with temporary data. They do not use the application database. If the MongoDB download fails its checksum check, keep verification enabled. Set the path to a trusted local `mongod.exe` in PowerShell and run the backend files one at a time. Adjust the example path to match the installation.

```powershell
$env:MONGOMS_SYSTEM_BINARY = "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe"
$env:MONGOMS_MD5_CHECK = "true"
npm test -w server -- --no-file-parallelism
```

To run just the two recreated Activity 3 tests, use `npm test -w server -- api.test.js -t "dependency creation permissions"`. The other API tests will appear as skipped because the command selects only these two cases.

If Playwright cannot download Chromium, set `CHROMIUM_PATH` to a compatible installed browser before running the separate walkthrough.

```powershell
$env:CHROMIUM_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run test:browser
```

## Findings and fixes

| Observation                                                                                                                                      | Resolution and check                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| The initial MongoDB driver tree had audit findings.                                                                                              | Updated Mongoose and the memory-server package. Audited again, then reran the database tests.                                                        |
| MongoDB exited with code 100 while opening a Unix socket in the sandbox.                                                                         | Disable Unix sockets for the isolated non-Windows test process. It binds to loopback TCP. The API suites passed afterward.                           |
| Vite could not resolve the Inter latin.css subpath.                                                                                              | Import the package's supported entry and bundle font files locally. The build succeeded.                                                             |
| A dropdown was difficult to target by accessible name. A browser check matched a hidden option, and another clicked before navigation completed. | Added explicit accessible labels, located a visible table cell and waited for the analysis screen before running it. The full browser script passed. |
| Opposing links overlapped, and the dashboard legend clipped its last category.                                                                   | Routed feedback edges through separate handles, adjusted the legend and reviewed fresh screenshots.                                                  |
| The browser test evaluates DOM expressions from a Node script.                                                                                   | Used the browser's globalThis inside those callbacks so lint recognizes the execution boundary.                                                      |
| An initial startup check began before the clean dependency installation finished.                                                                | Waited for npm ci and setup to finish before invoking the root dev script. Both services responded.                                                  |

## Limits of this evidence

The standard Playwright download endpoint was unavailable here. The browser tests ran with an alternate local Chromium executable supplied through CHROMIUM_PATH. The verified MongoDB executable was supplied through MONGOMS_SYSTEM_BINARY. The Windows rerun confirms the backend result. The screenshot does not identify which MongoDB executable was used. npm warned that the ESLint 9 line is deprecated. The installed lint set passed. Recheck plugin compatibility when upgrading it.

A full Windows installation and browser walkthrough, Atlas, real HTTPS deployment, multi-process concurrency, load testing, screen-reader certification, other browser engines, the operating-system print dialog and manual Postman UI execution remain unverified. The browser check generated PDF data and did not inspect every printed page. The test script does not submit the project to the employer.
