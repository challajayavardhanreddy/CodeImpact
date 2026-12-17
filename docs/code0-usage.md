# Code0 development log

## Activity 1 — Review reverse BFS and test graph limits

**17 December 2026 · Completed**

**Goal**  
Check how CodeImpact finds callers when a component changes. The review focused on shortest paths, duplicate visits, invalid selections and disconnected groups.

**Files reviewed**  
[graph.js](../server/src/algorithms/graph.js) and [graph.test.js](../server/tests/graph.test.js).

**Review and decision**

CodeZero flagged `reverse.has(selected)` as a possible bug. It predicted that a valid component with no callers would trigger an “Unknown component” error.

The check is correct. The `adjacency` function creates an empty list for every component before adding edges. For A → B, the reverse map contains both `A: []` and `B: ['A']`. A has no callers, but its key exists. The existing test named `handles no callers` checks this exact example. The review also found existing tests for an empty graph and a single component.

The proposed replacement using `components.some(...)` was declined. The existing map already answers the membership question. Path storage was left unchanged because reports need one complete shortest path for each affected component.

**Follow-up request to CodeZero**

Add two focused Vitest cases in `server/tests/graph.test.js`. Preserve the existing tests and leave the production algorithms unchanged.

| Test added                                            | Expected behavior                                                                                                                                                                                          | Result |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `handles deep dependency chain of 250 components`     | Changing the component at the end of the chain reaches 249 callers. The maximum distance is 249 hops, coverage is 100%, shortest paths follow the chain and the depth contribution is capped at 20 points. | Passed |
| `detects two disconnected circular dependency groups` | A ↔ B and C ↔ D form two groups. Changing A affects only B. Changing C affects only D.                                                                                                                     | Passed |

**Verification**

The local graph test run reported 28 passing tests, including both additions. The original suite had 26 tests. Both case names match the local test run.

```text
npm run test:graph
Test Files  1 passed (1)
     Tests  28 passed (28)
```

The 250-component case checks behavior at the configured project limit. The test duration alone cannot establish complexity. Building the adjacency lists and traversing the graph take O(V + E) time. Constructing all paths adds work proportional to their total length, which can grow quadratically on a long chain.

**Tool contributions**

CodeZero reviewed the graph logic and added two tests in the local project. The developer’s local Vitest output confirmed both passed. ChatGPT/Codex assisted with the baseline, review checks and documentation. For this publication, Codex wrote equivalent tests from the reported cases and expected results. The original local commit history and CodeZero screenshots remain on the developer’s machine.

---

The following activities are planned. Their evidence fields remain blank until each review is carried out.

## Activity 2 — Circular groups

**Objective.** Check that group detection and the displayed example are both valid.

**Files.** `server/src/algorithms/graph.js`, `client/src/components/MapView.jsx`, `server/tests/graph.test.js`

**Prompt to give Code0**

> Review findCycles and cycleExample using A → B → A, A → C → A and C → D → E → D. Check the low-link updates, the stack membership rule and whether the example ever invents an edge. Propose one test for a failure mode that the current tests miss.

**Review focus.** The difference between a strongly connected group and one actual cycle. Check that the one-way bridge keeps the groups separate.

**Independent check.** Draw the groups {A, B, C} and {D, E}. Verify that every consecutive pair in each reported example exists, including its closing edge. Remove E → D and check that only one group remains.

**Tests.** `npm run test:graph`

| Record after using Code0             | Your notes |
| ------------------------------------ | ---------- |
| Date and task actually performed     |            |
| Actual suggestions or response       |            |
| Accepted changes and reasons         |            |
| Rejected suggestions and reasons     |            |
| Commands, observed results and fixes |            |
| Final outcome                        |            |
| Commit reference, if any             |            |
| Optional screenshot link             |            |

## Activity 3 — MongoDB isolation and input validation

**Objective.** Review the server trust boundary for a new dependency.

**Files.** `server/src/models/index.js`, `server/src/validators/input.js`, `server/src/routes/workspace.js`, `server/tests/api.test.js`

**Prompt to give Code0**

> Trace POST /api/projects/:id/dependencies and the JSON import route. Show where user ownership, matching project IDs, normalized names and duplicate edges are enforced. Review the single-process queue and identify one realistic consistency gap or missing regression test. Keep MongoDB Community standalone support.

**Review focus.** Server-derived owner, strict input shape, unique compound indexes, cleanup and simultaneous requests.

**Independent check.** Use two separate local demo users. Verify the second sees no projects. Use the isolated tests to try an endpoint from another project and a duplicate pair. Inspect the returned status and confirm the edge count did not increase.

**Tests.** `npm test -w server`

| Record after using Code0             | Your notes |
| ------------------------------------ | ---------- |
| Date and task actually performed     |            |
| Actual suggestions or response       |            |
| Accepted changes and reasons         |            |
| Rejected suggestions and reasons     |            |
| Commands, observed results and fixes |            |
| Final outcome                        |            |
| Commit reference, if any             |            |
| Optional screenshot link             |            |

## Activity 4 — React Flow and Dagre

**Objective.** Improve graph readability or accessibility using a reproducible observation.

**Files.** `client/src/components/MapView.jsx`, `client/src/style.css`, `scripts/browser.js`

**Prompt to give Code0**

> Inspect the return handles, layout reset, node selection and impact highlighting. Use the Dispatch network fixture to reason about two reciprocal edges. Identify a specific small-screen or keyboard usability issue. Explain a minimal fix, a test for it and what should remain unchanged.

**Review focus.** Node identities, viewport behavior after changing direction, keyboard focus, return arrows and report colors.

**Independent check.** Load the cycle sample, use Find component, switch orientation, drag a node, fit the screen and exit fullscreen with Escape. Compare both directions of Rate Engine and Zone Lookup before and after any change.

**Tests.** `npm test -w client` and `npm run test:browser`

| Record after using Code0             | Your notes |
| ------------------------------------ | ---------- |
| Date and task actually performed     |            |
| Actual suggestions or response       |            |
| Accepted changes and reasons         |            |
| Rejected suggestions and reasons     |            |
| Commands, observed results and fixes |            |
| Final outcome                        |            |
| Commit reference, if any             |            |
| Optional screenshot link             |            |

## Activity 5 — Additional edge-case tests

**Objective.** Develop and independently check a meaningful test beyond the current suite.

**Files.** `server/src/algorithms/risk.js`, `server/tests/graph.test.js`, `server/tests/api.test.js`, `client/src/tests/scan.test.js`

**Prompt to give Code0**

> Read the existing tests first. Suggest one new, non-duplicated test for a fractional risk boundary, normalized Unicode component names or unresolved JS re-exports. Give the input, the hand-computed expected result and a focused Vitest test. Explain what defect this test would catch.

**Review focus.** An input that adds coverage, a separate expected-value calculation and no use of live data.

**Independent check.** Derive the expected result before running the suggested test. Run it alone, then the full suite. If practical, temporarily introduce the suspected bug locally to see the test fail, then restore the correct code and rerun.

**Tests.** `npm test` and `npm run lint`

| Record after using Code0             | Your notes |
| ------------------------------------ | ---------- |
| Date and task actually performed     |            |
| Actual suggestions or response       |            |
| Accepted changes and reasons         |            |
| Rejected suggestions and reasons     |            |
| Commands, observed results and fixes |            |
| Final outcome                        |            |
| Commit reference, if any             |            |
| Optional screenshot link             |            |
