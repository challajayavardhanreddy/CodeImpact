# Code0 development log

Three reviews led to seven new tests. The development record distinguishes the developer’s local CodeZero sessions from the independent checks and the tests recreated for publication.

[Reverse BFS](#review-screenshots) · [Circular groups](#activity-2) · [Project ownership](#activity-3)

## Activity 1 — Review reverse BFS and test graph limits

**Completed on 17 December 2026.** The review led to two new tests. The graph algorithm stayed unchanged.

[Review screenshots](#review-screenshots) · [Test results](#verification)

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

The original suite had 26 graph tests. At the end of Activity 1, both the local run and an independent run passed all 28. [Activity 2](#activity-2) later raised the total to 31.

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

## Activity 2

**Circular groups and self-loops · Completed on 18 December 2026**

CodeZero added [three regression tests](https://github.com/challajayavardhanreddy/CodeImpact/blob/5e44ae3ceafe8036edf157d6bde6341618d0bbc8/server/tests/graph.test.js#L145-L171). All 28 earlier tests stayed intact. The review led to no changes in the production code.

### Why the two groups stay separate

The review covered [Tarjan’s algorithm](../server/src/algorithms/graph.js), [graph tests](../server/tests/graph.test.js) and the [example loop shown in the graph](../client/src/components/MapView.jsx). In a strongly connected component (SCC), every member can reach every other member. In this example, A, B and C can reach one another, as can D and E. The one-way edge C → D gives the first group a route to the second. There is no route back.

CodeZero suggested replacing `else if (active.has(w))` with an unconditional `else`. The review retained the check. Once D and E have been assigned to a completed group, using D’s index to update C can cause the algorithm to miss the group containing C.

ChatGPT/Codex compared both versions on all 120 orders of the five nodes with the same edges, `AB BA AC CA CD DE ED`. The existing code returned the correct groups and valid example loops in all 120 runs. The proposed change failed 48 runs. In a separate copy with that change, the new test starting with D and E caught the error. It found only {D, E} when it expected two groups.

### Tests added after the review

| Case                                                                                                                                                                  | Input                                      | Expected and observed result                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------ |
| [Previously completed group](https://github.com/challajayavardhanreddy/CodeImpact/blob/5e44ae3ceafe8036edf157d6bde6341618d0bbc8/server/tests/graph.test.js#L145-L151) | Visit D and E before A, B and C            | The algorithm reports both {A, B, C} and {D, E}. |
| [Self-loop](https://github.com/challajayavardhanreddy/CodeImpact/blob/5e44ae3ceafe8036edf157d6bde6341618d0bbc8/server/tests/graph.test.js#L153-L158)                  | A → A, encoded as `AA`                     | One group contains A. Its closed path is A → A.  |
| [Remove a return edge](https://github.com/challajayavardhanreddy/CodeImpact/blob/5e44ae3ceafe8036edf157d6bde6341618d0bbc8/server/tests/graph.test.js#L160-L171)       | Remove E → D while keeping C → D and D → E | Only {A, B, C} remains circular.                 |

The self-loop test exercises the algorithm directly. The [dependency route](../server/src/routes/workspace.js) and [import validator](../server/src/validators/input.js) still reject self-dependencies.

### Activity 2 screenshots

| Stage              | Original captures                                                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial review     | [Prompt](screenshots/code0-activity2-prompt.png) · [Findings](screenshots/code0-activity2-response1.png) · [Proposed change](screenshots/code0-activity2-response2.png) · [Suggested tests](screenshots/code0-activity2-response3.png) |
| Follow-up          | [Request for tests only](screenshots/code0-activity2-prompt2.png) · [CodeZero’s summary](screenshots/code0-activity2-prompt2-response.png)                                                                                             |
| Local verification | [Vitest output for all 31 graph tests](screenshots/code0-activity2-result.png)                                                                                                                                                         |

### Results and commit

The developer ran `npm run test:graph` locally. **All 31 graph tests passed** in one file. Vitest reported 28 ms of test time and 202 ms total. CodeZero reported a MongoDB download checksum mismatch in the separate API and collection tests.

The [independent verification run](testing.md) for Activity 2 used a local MongoDB 7.0.24 executable. At that stage, all 72 tests passed, including the 28 API and collection tests. Lint, the production build and the Chromium walkthrough also passed.

[Commit 5e44ae3](https://github.com/challajayavardhanreddy/CodeImpact/commit/5e44ae3ceafe8036edf157d6bde6341618d0bbc8) preserves the original test file from the local CodeZero session. ChatGPT/Codex checked the diff, tested the proposed algorithm change in isolation and prepared this record.

---

## Activity 3

**Project ownership and dependency creation · 18 December 2026**

### Ownership check

Can Bob add a dependency to Alice’s project if he knows both component IDs? CodeZero identified a missing integration test and predicted HTTP 400. The [workspace router](../server/src/routes/workspace.js) first calls [findProject](../server/src/services/projects.js) with the signed-in user’s ID and the project ID. If there is no matching project for that owner, the [error handler](../server/src/middleware/errors.js) returns HTTP 404 before the handler checks the components.

The first proposed test also used `create()`, which sends the request as Alice. The follow-up asked CodeZero to use Bob’s authenticated session for the rejection check and to keep the production code unchanged.

### Independent check

ChatGPT/Codex used two authenticated Supertest agents and an isolated MongoDB instance. It compared Alice’s graph before and after the denied request and counted the stored dependencies.

| Request                                                  | Observed response | Database result                                                                                    |
| -------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------- |
| Bob submits Alice’s two component IDs to Alice’s project | 404               | Alice’s graph is unchanged. The project still has zero dependencies.                               |
| Bob submits the same request to a nonexistent project    | 404               | No dependency is stored.                                                                           |
| Bob submits Alice’s component IDs to Bob’s own project   | 400               | The project exists for Bob, but the components belong to another project. No dependency is stored. |
| Alice submits the original request to her own project    | 201               | Exactly one matching dependency is stored.                                                         |

### Two tests recreated for GitHub

CodeZero added two integration tests in the developer’s Windows checkout. **Codex recreated both tests from the Activity 3 screenshots** for [commit eb09133](https://github.com/challajayavardhanreddy/CodeImpact/commit/eb09133704117e9bb08e0427425533106ab14073). The published cases use fresh authenticated sessions and the [isolated test database](../server/tests/database.js). All 27 earlier API tests and the production code stayed unchanged.

- [Cross-user dependency creation](https://github.com/challajayavardhanreddy/CodeImpact/blob/eb09133704117e9bb08e0427425533106ab14073/server/tests/api.test.js#L189-L212) checks that Bob receives 404 and no dependency is stored. Alice’s graph still matches its original snapshot. Alice then submits the same request, receives 201 and owns the one stored edge between Portal and Billing.
- [Missing project](https://github.com/challajayavardhanreddy/CodeImpact/blob/eb09133704117e9bb08e0427425533106ab14073/server/tests/api.test.js#L214-L224) submits a valid request to a well-formed project ID with no matching project. The test expects 404 and checks that the dependency count stays unchanged.

### Activity 3 screenshots

These screenshots show the original suggestions, including the incorrect 400 prediction. The follow-up corrects the expected status and the user session.

| Stage                         | Original captures                                                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request                       | [Review prompt](screenshots/code0-activity3-prompt.png)                                                                                                                                   |
| Initial analysis              | [Request path](screenshots/code0-activity3-response1.png) · [Predicted outcome](screenshots/code0-activity3-response2.png) · [Recommendations](screenshots/code0-activity3-response3.png) |
| Further review                | [Ownership](screenshots/code0-activity3-response4.png) · [Validation](screenshots/code0-activity3-response5.png) · [Coverage gap](screenshots/code0-activity3-response6.png)              |
| First test proposals          | [Cross-user request](screenshots/code0-activity3-response7.png) · [Missing project](screenshots/code0-activity3-response8.png)                                                            |
| Correction and implementation | [Follow-up prompt](screenshots/code0-activity3-followup.png) · [CodeZero summary and initial setup error](screenshots/code0-activity3-followup-response.png)                              |
| Windows rerun                 | [All 61 backend tests passed](screenshots/code0-activity3-result.png)                                                                                                                     |

### Verification on Windows and Linux

The first Windows run passed the 31 graph tests. A MongoDB download checksum mismatch and a cache lock error blocked database startup. The collection test failed during setup and all 29 API tests were skipped. The later Windows screenshot shows **61 of 61 backend tests passed** across three files.

On Linux, Codex ran the two recreated tests on their own, then ran the backend with one test file at a time. Both checks passed. The [full verification run](testing.md) passed all **74 tests** with normal file parallelism, plus lint, the production build and a separate Chromium walkthrough.
