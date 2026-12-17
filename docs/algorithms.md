# How a change travels

## Orientation and shortest paths

If Login Page depends on Authentication API, store Login Page → Authentication API. An arrow answers “what do I use?” A change to the API may break Login Page, so reverse the arrows to answer “who uses me?”

1. Give every component an empty forward list and reverse list. For A → B, append B to forward[A] and A to reverse[B].
2. Enqueue the selected component at distance zero. Its parent is null.
3. Read the next item using a queue index. For each unvisited reverse neighbor, record distance plus one and its first parent, then enqueue it. A distance entry is also a visited mark.
4. Skip the first queued item when counting affected nodes. Distance one means direct. Greater distances mean indirect. Missing distances mean unaffected.
5. Follow parents back to the start and reverse that list to obtain one shortest impact path. Equal paths are resolved by input edge order.

BFS visits distances in increasing order. A shorter path to an already discovered node would have required an earlier visit to its predecessor. That predecessor would already have discovered the node. This explains why a second visit cannot improve the distance in an unweighted graph.

## Dry run from the assessment

Login Page, Dashboard and Payment Service call Authentication API. Authentication API uses User Database. Order Service uses Payment Service and Notification Service uses Order Service.

| Distance  | Discovered                             | Meaning             |
| --------- | -------------------------------------- | ------------------- |
| 0         | Authentication API                     | Proposed change     |
| 1         | Login Page, Dashboard, Payment Service | 3 direct callers    |
| 2         | Order Service                          | 1 indirect caller   |
| 3         | Notification Service                   | 1 indirect caller   |
| Unreached | User Database                          | Upstream dependency |

Five of six other components are reachable, giving 83.33% coverage. The longest shortest path is Authentication API → Payment Service → Order Service → Notification Service in propagation order. If Payment Service also depended on Dashboard, its existing distance of one would win.

## Strongly connected groups

Tarjan assigns each vertex a discovery index and a low-link value. While traversing forward edges, retain unfinished vertices on a stack. A child returns its low-link value. For an edge to a vertex still on the stack, use that vertex's discovery index. Ignore edges to completed groups. When a vertex's low-link equals its own index, pop through that vertex to complete a strongly connected component.

A group with multiple members contains a cycle. The algorithm also handles a singleton self-loop for completeness, although the API rejects self-links. Group order does not imply a directed walk. For a valid example, choose an internal edge s → t, then BFS from t back to s inside the group. Prepend s to that path. A single example may cover only part of a larger group. Two separate groups can have a one-way connection and still be separate.

## Risk score

| Factor      | Points                                                                    |
| ----------- | ------------------------------------------------------------------------- |
| Coverage    | 40 × affected / other nodes, or 0 for a singleton                         |
| Criticality | 30 × sum of affected weights / (4 × affected count), or 0 with no callers |
| Depth       | Smaller of 20 and 5 × greatest BFS distance                               |
| Cycle       | 10 once if the selected node or a caller belongs to a cycle, otherwise 0  |

Weights are Low 1, Medium 2, High 3 and Critical 4. Sum the unrounded terms, clamp to 0–100 and round to two decimals. Classify that displayed score. Individual factor displays can differ from the total by 0.01 due to rounding.

- Low includes 0 through 25.
- Medium is greater than 25 through 50.
- High is greater than 50 through 75.
- Critical is greater than 75 through 100.

For two affected nodes of weights 3 and 1 out of four other nodes, depth two and an involved cycle, the sum is 20 + 15 + 10 + 10 = **55, High**. Critical affected counts only callers marked Critical. The score is an uncalibrated heuristic for planning tests. It cannot predict failure probability.

## Runtime and limits

Building both adjacency lists, reverse BFS and Tarjan each take O(V + E) time with O(V + E) total working space. Cycle searches remain linear overall because groups are disjoint and each search stays inside its own group. Path reconstruction adds O(P) time and output space where P is the sum of reported path lengths, potentially quadratic on a long chain. Serialization, storage and Dagre rendering are separate costs. The project caps of 250 nodes and 1,000 edges bound DFS recursion and snapshot size. Rules inspect the selected node, affected types and incident relationship types, then add risk-specific rollout and rollback advice.
