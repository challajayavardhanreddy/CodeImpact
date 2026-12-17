# Interview guide for CodeImpact

Use these as practice scripts. Adapt the wording after you run the project yourself. Only describe changes you personally made and tools you actually used.

## 30-second introduction

“CodeImpact helps a developer answer a question before changing a service. What else should we test? The developer creates a map of software components and the links between them. If an API changes, the application finds its direct and indirect callers and shows a shortest path to each one. It highlights circular dependencies, explains a risk score and saves a report. The stack is MongoDB, Express, React and Node.js.”

## Two-minute explanation

“Imagine changing how an authentication API returns a user ID. The login page calls that API directly. An order API might also call it. The checkout page calls the order API, so checkout could break even if its developer never touches the authentication code.

CodeImpact represents each component as a node. An arrow from checkout to orders means checkout uses orders. When the order API changes, I need to ask which components use it. That is why the algorithm builds a reversed list of connections. Breadth-first search follows those connections one level at a time. The first visit gives a shortest path. Marking each node immediately keeps shared callers from being counted twice.

A second algorithm, Tarjan’s algorithm, finds groups where every member can reach every other member. The application finds an actual closed route inside each group. Four factors contribute to a risk score. They are reach, importance of affected components, depth and involvement in a cycle. The score helps prioritize tests. It does not tell us that a failure will happen.

React Flow displays the map. Express validates each request and checks the signed session cookie. MongoDB stores the current system and a separate copy of each completed analysis. That way, a rename next week cannot rewrite today’s report. A useful next step would be comparing two versions of a project to see how the impact changed.”

## Why this problem fits the assessment

It combines a concrete developer problem with a visual interface, data structures, authorization and persistence. A team improving software understanding could use the map to decide which callers to review before releasing a change. That connects to the developer-productivity and dependency-understanding themes in the Frigga Cloud brief. CodeImpact is an independent assessment project. It has no integration with Frigga Cloud or its tools.

## Five-minute live demo

| Time      | Action and talking point                                                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00–0:35 | Sign in to a local demo account. Point out that an empty workspace has no invented activity. Load the Storefront sample.                                                                                                                               |
| 0:35–1:15 | Open Components. Show Product Database, its type and criticality. Open Dependencies and find Product API → Product Database. Explain that the API needs the database.                                                                                  |
| 1:15–2:00 | Open Graph, search for Product Database and choose it. Name its two direct callers. Try zoom, fit and orientation. Explain that dragging changes the view only.                                                                                        |
| 2:00–3:00 | Choose Analyze impact. Confirm Product Database and run the analysis. The unedited fixture has 7 affected out of 17 others, 2 direct and 5 indirect. The score is 53.97, High. Show the path through Inventory Service and Order API to Checkout Page. |
| 3:00–3:35 | Explain the factor totals below. Point out the two critical callers. Show the regression and staged release recommendations. Export a report and open the print preview.                                                                               |
| 3:35–4:15 | Open History. Rename the selected database in Components. Reopen the old report to prove it still uses the original name. Restore the name afterward.                                                                                                  |
| 4:15–4:45 | Go to Projects and load the cycle sample. Show that Rate Engine and Zone Lookup call each other. Point to the separate three-service group.                                                                                                            |
| 4:45–5:00 | Return to Dashboard. State one limitation and one future improvement. If asked about AI usage, show only the genuine entries from the log.                                                                                                             |

## Explain the implementation in plain English

**Frontend.** Vite serves the React application. React Router chooses a screen from the URL. The provider asks the API for the signed-in user. Page components use Axios to request data. A state change updates the UI. Recharts reads stored counts. React Flow draws nodes and arrows. Dagre calculates a starting position for each node. The browser keeps the dragged positions temporarily.

**Backend.** Node runs Express. A request passes through origin checks, the verification-header check, JSON parsing and cookie parsing. A protected request also needs a signed JWT, or JSON Web Token. The server resolves the account, checks the resource owner and validates input. Mongoose translates model operations into MongoDB queries.

**Example request.** Pressing Analyze impact sends a component ID to `POST /api/projects/:id/analyze`. The route loads the owned project, builds the graph and rejects a component from another project. The algorithm returns paths, affected and unaffected IDs, cycles, score and checks. The service saves those results with the original graph. The browser opens `/reports/:id` and fetches the snapshot.

**Database.** User stores identity and a password hash. Project stores the software system. Component is a vertex. Dependency is one directed edge. Analysis holds summary fields and the historical snapshot. Separate records let the application change one component without rewriting the entire live project. Repeating the owner on children makes direct lookups easy to restrict.

**Security.** bcryptjs stores salted password hashes. A browser receives the session in an HTTP-only cookie. The server verifies every protected request. Exact origin checks and a required custom header defend cookie-authenticated writes from cross-site submission. Input schemas constrain fields and values. Rate limiting slows repeated login attempts. Logout removes the cookie on that browser.

### Dry run with the real Storefront data

Start at Product Database and follow the reverse links.

| Step | New discoveries                        | Explanation                                                                         |
| ---- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| 0    | Product Database                       | Mark the start immediately.                                                         |
| 1    | Product API, Inventory Service         | Both read the database.                                                             |
| 2    | Product Page, Shopping Cart, Order API | Product API is reachable again through Inventory Service, so skip its second visit. |
| 3    | User Dashboard, Checkout Page          | Both depend on Order API.                                                           |

The queue now has no unprocessed nodes. Of 18 components, one is the change and seven are callers. Ten remain unaffected. The weight sum is 3 + 3 + 2 + 3 + 4 + 2 + 4 = 21. Coverage adds 40 × 7 / 17 = 16.47. Criticality adds 30 × 21 / 28 = 22.50. Three hops add 15. There is no cycle, so the total is **53.97**.

For a different example, suppose A calls B, B calls C and C calls A. Each can reach the others. Tarjan marks their first visit and tracks the oldest open vertex they can reach. When it finishes the group, all three leave the stack together. The program then follows real arrows to produce a closed path. A fourth service that only calls A is a caller outside the group.

Building adjacency lists, BFS and Tarjan take O(V + E) time and total working space. V means component count and E means dependency count. Saving every full path can take O(V²) space on a chain. The network response and database write also cost time.

## Source walkthrough

| File                                | What to explain while showing it                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `shared/domain.js`                  | Types, relationships, criticality order and shared limits. normalizeName produces a comparison key.                                          |
| `scripts/setup.js`                  | Creates missing environment files and generates an independent random secret.                                                                |
| `server/src/server.js`              | Validates configuration and connects to MongoDB before listening.                                                                            |
| `server/src/app.js`                 | createApp composes the middleware, public health route and protected routers.                                                                |
| `server/src/routes/auth.js`         | grant signs a token, sets the cookie and returns safe profile fields. Subsequent middleware verifies the token.                              |
| `server/src/routes/workspace.js`    | route handles IDs, per-user ordering and project lookup. Other handlers do CRUD and call services.                                           |
| `server/src/validators/input.js`    | parse rejects invalid bodies. validateFile checks every alias, name and edge before writes.                                                  |
| `server/src/models/index.js`        | Mongoose schemas and unique indexes express storage rules.                                                                                   |
| `server/src/services/projects.js`   | graph converts database IDs to strings. analyze saves immutable results. importProject remaps aliases. removeProject cleans up.              |
| `server/src/services/dashboard.js`  | dashboard groups real records, finds cycles for each current project and counts reports by UTC day.                                          |
| `server/src/algorithms/graph.js`    | adjacency builds both directions. impact runs BFS. pathTo reconstructs a route. findCycles and cycleExample detect groups and give evidence. |
| `server/src/algorithms/risk.js`     | scoreRisk computes four factors, classify sets a label and recommend selects test actions.                                                   |
| `client/src/api/index.js`           | api sends cookies and the write header, unwraps data and signals session expiry.                                                             |
| `client/src/context/Workspace.jsx`  | Provider stores user and notification state. useData loads a page and supports retry.                                                        |
| `client/src/App.jsx`                | Shell protects navigation and controls the theme. Routes load larger pages on demand.                                                        |
| `client/src/components/UI.jsx`      | Editor sends create and update requests. Confirm handles destructive actions.                                                                |
| `client/src/pages/Project.jsx`      | Records manages components and links. Analyze submits an ID. HistoryList filters stored summaries.                                           |
| `client/src/components/MapView.jsx` | layout runs Dagre. MapView converts results to React Flow data, styles nodes and locates them. Cycles shows example paths.                   |
| `client/src/pages/Report.jsx`       | Results reads names from the snapshot, groups distances and renders the printable report.                                                    |
| `client/src/utils/scan.js`          | references reads syntax with Babel. scan resolves relative file paths locally.                                                               |
| `scripts/browser.js`                | Starts an isolated database, API and web client, then checks the real UI in Chromium.                                                        |

## 36 likely interview questions

1. **What problem does this solve?** It helps developers identify which callers to check after a proposed change.
2. **Why a directed graph?** A page may use an API without the API using the page.
3. **What is a vertex?** One software component, such as a service or database.
4. **What is an edge?** A source component depending on a target.
5. **Why reverse the graph?** Changing B can affect A when A depends on B. The reverse list for B contains A.
6. **Why breadth-first search?** It finds the smallest number of hops to every reachable caller in an unweighted graph.
7. **Could depth-first search work?** It finds reachability, but its first route can be longer than the shortest route.
8. **Why mark a node when it enters the queue?** Two parents cannot enqueue it twice.
9. **How does a diamond behave?** The shared caller appears once with one shortest path.
10. **How is the changed node excluded?** It starts as visited and the output skips the first queue entry.
11. **Why use an index into the queue?** Repeatedly removing the first array element can require shifting remaining elements.
12. **Why an adjacency list?** It stores only real links and visits each neighbor directly.
13. **What is a strongly connected component?** A maximal group where each vertex can reach every other vertex.
14. **Why use Tarjan?** One depth-first traversal can find all such groups in linear time.
15. **Why not print the stack order as the cycle?** Consecutive stack entries may lack an edge. The example must follow real edges.
16. **What if a node has no callers?** Affected count and coverage are zero. Valid project graphs then have no involved cycle at that node.
17. **Why exclude the start from the denominator?** Only other components can count as affected.
18. **Is a score of 75 Critical?** No. It is High. Critical starts above 75.
19. **Is the score a prediction?** It is an explainable priority score without historical failure data or statistical calibration.
20. **What is Express middleware?** A function that inspects requests, ends them or passes control to the next handler.
21. **What is Mongoose?** A JavaScript library for defining schemas, indexes, validation and queries over MongoDB.
22. **Why use a compound unique index?** Two projects can share a component name, but duplicate normalized names in one project would be ambiguous.
23. **What prevents cross-project links?** The endpoint query requires both distinct IDs to belong to that project and its owner.
24. **Why do some unauthorized reads return 404?** Owner-scoped queries reveal no information about another user's resource.
25. **What does JWT signing achieve?** It detects tampering. Its payload is readable, so secrets do not belong in it.
26. **Why an HTTP-only cookie?** Page JavaScript cannot read the token. A malicious script on the page might still make requests.
27. **What is CSRF?** Cross-site request forgery tricks a browser into sending an unwanted write with a session cookie. The custom header and origin policy block ordinary cross-site writes.
28. **Why bcrypt?** Password verification uses a salted, deliberately costly hash. The original password is never stored.
29. **What happens on expiry?** The API returns 401. The React provider clears the user and the router asks for sign-in.
30. **What if two requests create the same dependency?** A per-user queue orders requests within one process and a database index rejects duplicate ordered pairs.
31. **Why keep a full report snapshot?** Old names, paths and scores remain explainable even if the live graph changes.
32. **How do you test it?** Use pure graph fixtures, isolated MongoDB integration tests, React form tests and a Chromium walkthrough. Show the actual test log.
33. **Can the source scanner discover everything?** It recognizes a subset of local static JavaScript references. Dynamic code, aliases, runtime calls and external APIs require manual review.
34. **How would you scale the system?** Paginate reports, cache a graph by version, move heavier analysis to workers and use transactions plus shared coordination before adding API replicas.
35. **What is the main consistency limitation?** Several related writes use separate database operations. A server crash can interrupt cleanup on a standalone server.
36. **How did you use AI?** Disclose that ChatGPT assisted with the initial code, tests and documentation. Demonstrate the code you understand. Describe Code0 only using real entries in the log and explain why you accepted or rejected each suggestion.
