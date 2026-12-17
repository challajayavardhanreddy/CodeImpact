# Code0 development log

## Activity 1 — Review reverse BFS and test graph limits

**Completed on 17 December 2026.** The review led to two new tests. The graph algorithm stayed unchanged.

[Review screenshots](#review-screenshots) · [Test results](#verification) · [Planned reviews](#planned-reviews)

**Goal**

Check how CodeImpact finds callers when a component changes. The review focused on shortest paths, duplicate visits, invalid selections and disconnected groups.

**Files reviewed**

[graph.js](../server/src/algorithms/graph.js) and [graph.test.js](../server/tests/graph.test.js).

### Review screenshots

The prompt asked CodeZero to review the implementation before making changes. The five original files below come from that exchange. The follow-up work and test results are recorded separately below.

| Capture                                                 | Contents                                                                                     |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Prompt](screenshots/code0-activity1-prompt.png)        | Eight review questions about reverse traversal, paths, cycles, complexity and test coverage. |
| [Response 1](screenshots/code0-activity1-response1.png) | CodeZero predicts that a valid component with no callers will throw an error.                |
| [Response 2](screenshots/code0-activity1-response2.png) | Suggested edge cases, path storage concerns and a replacement membership check.              |
| [Response 3](screenshots/code0-activity1-response3.png) | The supplied file is a 2 × 6 pixel fragment with no readable text.                           |
| [Response 4](screenshots/code0-activity1-response4.png) | Summary of the proposed changes and tests.                                                   |

### Review and decision

CodeZero predicted that [`reverse.has(selected)`](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/src/algorithms/graph.js#L81-L83) would reject a valid component with no callers. The [adjacency builder](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/src/algorithms/graph.js#L4-L16) creates a key and an empty list for **every** component before adding edges. An empty list is a valid entry.

For A → B, A calls B. The reverse map contains `A: []` and `B: ['A']`. Running this example gave the following results.

| Selected component       | Observed result                                        |
| ------------------------ | ------------------------------------------------------ |
| A                        | No callers are affected. B remains unaffected.         |
| B                        | A is affected at distance 1. The impact path is B → A. |
| X, absent from the graph | The function throws `Unknown component`.               |

The existing [no-callers test](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/tests/graph.test.js#L24) covers the first row. The suite also covers [empty graphs, missing selections and singletons](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/tests/graph.test.js#L48-L51). The proposed `components.some(...)` scan would repeat the membership check, so the original check stayed in place. Reports still include a complete shortest path for each affected component.

### Follow-up request to CodeZero

Add two focused Vitest cases in `server/tests/graph.test.js`. Preserve the existing tests and leave the production algorithms unchanged.

| Test added                                                                                                                                                                                       | Expected behavior                                                                                                                                                                                          | Result |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| [`handles deep dependency chain of 250 components`](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/tests/graph.test.js#L103-L130)     | Changing the component at the end of the chain reaches 249 callers. The maximum distance is 249 hops, coverage is 100%, shortest paths follow the chain and the depth contribution is capped at 20 points. | Passed |
| [`detects two disconnected circular dependency groups`](https://github.com/challajayavardhanreddy/CodeImpact/blob/5feee39e55df7d5f0c63acbc33a7c2fbb4622695/server/tests/graph.test.js#L132-L143) | A ↔ B and C ↔ D form two groups. Changing A affects only B. Changing C affects only D.                                                                                                                     | Passed |

### Verification

The original suite had 26 graph tests. Both the local run and a separate run of the published suite passed all 28, including the two additions. Run this command from the repository root after installing dependencies.

```text
npm run test:graph
Test Files  1 passed (1)
     Tests  28 passed (28)
```

The 250-component case checks behavior at the [configured project limit](../shared/domain.js). The runtime of one test cannot establish complexity. Building the adjacency lists and traversing the graph take O(V + E) time. Constructing all paths adds work proportional to their total length, which can grow quadratically on a long chain.

See the [full verification record](testing.md) for the server, client and browser checks.

### Tool contributions and commits

CodeZero reviewed the graph implementation and added the two tests in the local project. ChatGPT/Codex assisted with the original application, the independent check, the follow-up request and this log. Codex recreated equivalent tests for GitHub from the reported scenarios and expected results. The original laptop commits remain separate from the GitHub history.

- [Published application and equivalent tests · 5feee39](https://github.com/challajayavardhanreddy/CodeImpact/commit/5feee39e55df7d5f0c63acbc33a7c2fbb4622695)
- [Original Activity 1 screenshots · 5419fa8](https://github.com/challajayavardhanreddy/CodeImpact/commit/5419fa8321cd3041b7d7f0b3308356ebc20fe977)

---

## Planned reviews

Activities 2–5 are proposed reviews. Their results and evidence fields are blank until each activity is carried out. See the [commit and verification steps](submission.md#record-a-code0-review) for the workflow.

<details>
<summary>Activity 2 — Circular groups</summary>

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

</details>

<details>
<summary>Activity 3 — MongoDB isolation and input validation</summary>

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

</details>

<details>
<summary>Activity 4 — React Flow and Dagre</summary>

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

</details>

<details>
<summary>Activity 5 — Additional edge-case tests</summary>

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

</details>
