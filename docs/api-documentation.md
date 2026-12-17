# CodeImpact REST API

Base URL for local development is `http://localhost:4000/api`. All IDs are 24-character hexadecimal MongoDB ObjectIds. Substitute real returned IDs wherever a path shows `:id`. Times use ISO 8601 UTC. All successful responses use `{"data": ...}`. The table describes the inner value. Errors use `{"error":{"message":"Resource not found."}}`.

Send `Content-Type: application/json` for bodies and `X-CodeImpact: 1` on every POST, PUT and DELETE. Use the same cookie jar for the session. Web clients must send credentials and use the configured origin. Only health, registration, login and clearing a session are public. All other endpoints require a valid account cookie and only return owned data. No client-supplied owner IDs are accepted.

## Try it with Postman

Import both files in [postman](../postman). Select **CodeImpact local**, set email and password locally for a disposable account, and enable cookies. Run from Health downwards. Register once, then skip registration on later runs. Tests save projectId, sourceId, targetId, dependencyId and analysisId. Stop before Delete report if you want to inspect the created records in the UI. The last requests delete the demo fixtures and clear the session. Avoid running the collection against a shared or production database. Never commit a populated environment.

## Operations

| Method and path                 | Body                                            | Success and returned data                                           | Common errors |
| ------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------- | ------------- |
| GET /health                     | —                                               | 200 `{"status":"ok"}`, process liveness                             | 403           |
| POST /auth/register             | Registration                                    | 201 User and cookie                                                 | 400, 409, 429 |
| POST /auth/login                | Credentials                                     | 200 User and cookie                                                 | 400, 401, 429 |
| POST /auth/logout               | `{}`                                            | 200 `{"signedOut":true}` and cleared cookie                         | 403           |
| GET /auth/me                    | —                                               | 200 User                                                            | 401           |
| GET /projects                   | —                                               | 200 Project array with components, dependencies and analyses counts | 401           |
| POST /projects                  | Project                                         | 201 Project                                                         | 400           |
| GET /projects/:id               | —                                               | 200 Project                                                         | 400, 404      |
| PUT /projects/:id               | Project                                         | 200 Updated project                                                 | 400, 404      |
| DELETE /projects/:id            | —                                               | 200 Deleted, including all children                                 | 400, 404      |
| GET /projects/:id/components    | —                                               | 200 Component array                                                 | 400, 404      |
| POST /projects/:id/components   | Component                                       | 201 Component                                                       | 400, 404, 409 |
| PUT /components/:id             | Component                                       | 200 Updated component                                               | 400, 404, 409 |
| DELETE /components/:id          | —                                               | 200 Deleted, including incident edges                               | 400, 404      |
| GET /projects/:id/dependencies  | —                                               | 200 Dependency array                                                | 400, 404      |
| POST /projects/:id/dependencies | Dependency                                      | 201 Dependency plus circular boolean                                | 400, 404, 409 |
| DELETE /dependencies/:id        | —                                               | 200 Deleted                                                         | 400, 404      |
| GET /projects/:id/graph         | —                                               | 200 Project, components, dependencies and cycles                    | 400, 404      |
| GET /projects/:id/cycles        | —                                               | 200 Array of member IDs and a closed path per group                 | 400, 404      |
| POST /projects/:id/analyze      | Selection                                       | 201 Report with snapshot                                            | 400, 404      |
| GET /projects/:id/analyses      | —                                               | 200 Report summaries newest first                                   | 400, 404      |
| GET /analyses/:id               | —                                               | 200 Report with snapshot                                            | 400, 404      |
| DELETE /analyses/:id            | —                                               | 200 Deleted                                                         | 400, 404      |
| GET /dashboard                  | —                                               | 200 Owner metrics and series                                        | 401           |
| POST /projects/import           | Project file                                    | 201 New project                                                     | 400, 413      |
| GET /projects/:id/export        | —                                               | 200 Project file, without history                                   | 400, 404      |
| POST /projects/sample           | `{"kind":"ecommerce"}` or `{"kind":"circular"}` | 201 New owned project, defaults to ecommerce                        | 400           |

All protected rows can return 401. Unapproved origins or missing verification headers return 403. Invalid values, cross-project endpoints, malformed IDs and JSON return 400. Missing and unowned records both use 404. Unique conflicts use 409. JSON above 1 MiB returns 413. Login and registration share 30 attempts per IP in 15 minutes and return 429 when exhausted. Unexpected failures return a generic 500. Deletion always returns `{"data":{"deleted":true}}` on success.

## Input examples

Registration requires a display name of 1–80 characters, valid email up to 254 characters and password with at least 8 characters and at most 72 UTF-8 bytes. Supply a local secret for the variable in the example. Credentials use just email and password.

```json
{ "name": "Demo Developer", "email": "demo@example.test", "password": "{{password}}" }
```

Project PUT and POST use the same body. Only name is required. Omitted optional fields reset to empty strings on PUT. The stack is plain text. GitHub is a reference URL.

```json
{
  "name": "Storefront",
  "description": "Order entry",
  "stack": "React, Express",
  "github": "https://github.com/example/storefront"
}
```

Project name is 1–80 characters. Description, stack and GitHub limits are 800, 200 and 300. Component name, type and criticality are required. Component description, technology and file path limits are 600, 120 and 300.

```json
{
  "name": "Product API",
  "type": "API",
  "criticality": "High",
  "technology": "Express",
  "filePath": "api/products.js",
  "description": "Returns product details"
}
```

See [shared/domain.js](../shared/domain.js) for every allowed type, relationship and criticality. Values are case-sensitive. Dependencies require two distinct IDs within the same project and a relationship type. The source depends on the target.

```json
{ "source": "aaaaaaaaaaaaaaaaaaaaaaaa", "target": "bbbbbbbbbbbbbbbbbbbbbbbb", "type": "API call" }
```

Selection uses a component ID from the route's project.

```json
{ "componentId": "bbbbbbbbbbbbbbbbbbbbbbbb" }
```

For JSON import, send the entire [template](../sample-data/sample-import-template.json) as a JSON object. The arrays components and dependencies are required, even if empty. Components add a unique `alias` with 1–64 letters, digits, underscores or hyphens. Dependency source and target refer to these aliases. Up to 250 components and 1,000 edges are allowed. Export uses the component's existing ID as an alias. Reimport assigns fresh database IDs. For a round trip, save only the inner data value. The UI does this automatically. A downloaded report is a separate historical format.

## Response examples

IDs below illustrate shape. Resource documents contain timestamps and an `_id`. Projects include owner. Nodes, links and reports include owner and project. User responses omit the password hash. Some examples omit repeated metadata for space.

```json
{
  "data": {
    "_id": "111111111111111111111111",
    "name": "Demo Developer",
    "email": "demo@example.test",
    "createdAt": "2026-12-17T11:00:00.000Z"
  }
}
```

A two-node graph response, abbreviated to the fields used for traversal, looks like this.

```json
{
  "data": {
    "project": { "_id": "cccccccccccccccccccccccc", "name": "Account portal" },
    "components": [
      {
        "_id": "aaaaaaaaaaaaaaaaaaaaaaaa",
        "name": "Login",
        "type": "Frontend",
        "criticality": "Medium"
      },
      { "_id": "bbbbbbbbbbbbbbbbbbbbbbbb", "name": "Auth", "type": "API", "criticality": "High" }
    ],
    "dependencies": [
      {
        "_id": "dddddddddddddddddddddddd",
        "source": "aaaaaaaaaaaaaaaaaaaaaaaa",
        "target": "bbbbbbbbbbbbbbbbbbbbbbbb",
        "type": "API call"
      }
    ],
    "cycles": []
  }
}
```

Adding the opposite edge would give the following cycle response.

```json
{
  "data": [
    {
      "members": ["aaaaaaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbbbbbb"],
      "path": ["aaaaaaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbbbbbb", "aaaaaaaaaaaaaaaaaaaaaaaa"]
    }
  ]
}
```

For the original graph, selecting Auth produces this report. The full snapshot also stores the project, components and dependencies above. History returns the outer summary fields with no snapshot.

```json
{
  "data": {
    "_id": "eeeeeeeeeeeeeeeeeeeeeeee",
    "componentName": "Auth",
    "level": "High",
    "score": 60,
    "affected": 1,
    "project": "cccccccccccccccccccccccc",
    "createdAt": "2026-12-17T11:10:00.000Z",
    "snapshot": {
      "result": {
        "selected": "bbbbbbbbbbbbbbbbbbbbbbbb",
        "others": 1,
        "percentage": 100,
        "maxDepth": 1,
        "involved": false,
        "affected": [
          {
            "id": "aaaaaaaaaaaaaaaaaaaaaaaa",
            "distance": 1,
            "path": ["bbbbbbbbbbbbbbbbbbbbbbbb", "aaaaaaaaaaaaaaaaaaaaaaaa"]
          }
        ],
        "unaffected": [],
        "critical": [],
        "cycles": [],
        "risk": {
          "weight": 2,
          "level": "High",
          "score": 60,
          "factors": { "coverage": 40, "criticality": 15, "depth": 5, "cycle": 0 }
        },
        "recommendations": [
          "Run unit tests for Auth and verify its public contract.",
          "Regression-test affected screens, including empty and failure states.",
          "Check API request validation, response fields and error codes against callers."
        ]
      }
    }
  }
}
```

Dashboard data contains up to five recent project and report summaries. The following excerpt shortens each chart series. In the full response, types and risk include zero-count categories, and activity contains seven UTC dates ending today. HighRisk includes both High and Critical.

```json
{
  "data": {
    "counts": { "projects": 1, "components": 2, "dependencies": 1, "cycles": 0, "highRisk": 1 },
    "types": [{ "name": "API", "value": 1 }],
    "risk": [{ "name": "High", "value": 1 }],
    "activity": [{ "name": "2026-12-17", "value": 1 }],
    "projects": [{ "name": "Account portal", "components": 2, "dependencies": 1, "analyses": 1 }],
    "recent": [{ "componentName": "Auth", "score": 60, "level": "High", "affected": 1 }]
  }
}
```
