# Architecture and data ownership

The browser owns temporary UI state such as a dragged position or a search term. Express owns validation, authorization and graph calculations. MongoDB stores project records and immutable reports.

```mermaid
flowchart TD
  Browser["React + React Router"] --> Client["Axios with cookies"]
  Client --> Guards["Origin and header checks"]
  Guards --> Auth["JWT and current user"]
  Auth --> Routes["Owner-scoped route handlers"]
  Routes --> Services["Projects and dashboard"]
  Services --> Models["Mongoose models"]
  Models --> DB[(MongoDB)]
  Services --> Analysis["Reverse BFS and Tarjan"]
  Analysis --> Risk["Risk and recommendations"]
  Risk --> Snapshot["Report snapshot"]
  Snapshot --> Models
```

## Database relationships

```mermaid
erDiagram
  USER ||--o{ PROJECT : owns
  PROJECT ||--o{ COMPONENT : contains
  PROJECT ||--o{ DEPENDENCY : defines
  PROJECT ||--o{ ANALYSIS : preserves
  COMPONENT ||--o{ DEPENDENCY : source
  COMPONENT ||--o{ DEPENDENCY : target
  USER {
    ObjectId _id PK
    string email UK
    string passwordHash
    string name
  }
  PROJECT {
    ObjectId _id PK
    ObjectId owner FK
    string name
    string description
    string stack
    string github
  }
  COMPONENT {
    ObjectId _id PK
    ObjectId project FK
    ObjectId owner FK
    string name
    string key
    string type
    string technology
    string filePath
    string criticality
  }
  DEPENDENCY {
    ObjectId _id PK
    ObjectId owner FK
    ObjectId project FK
    ObjectId source FK
    ObjectId target FK
    string type
  }
  ANALYSIS {
    ObjectId _id PK
    ObjectId owner FK
    ObjectId project FK
    string componentName
    number affected
    string level
    number score
    object snapshot
  }
```

All schemas have creation and update timestamps. Project children repeat the owner ID for direct scoped queries. A component key uses Unicode NFKC normalization, trimmed and collapsed whitespace and lowercase. Unique compound indexes enforce (project, key) and (project, source, target). The latter deliberately allows only one relationship per ordered pair. History indexes support sorting by owner, project and date.

## Consistency

A per-owner promise queue serializes operations within one API process. The server resolves the project with both ID and owner, then verifies both endpoints against that project. Deleting a component removes incident links first. Deleting a project removes links, components and reports, then the parent. Import validates the whole graph before insertion, maps aliases to new IDs and attempts cleanup if persistence fails. There are no database transactions in this standalone-compatible design. A crash or database outage during a write can leave partial data. Use replica-set transactions before multi-process deployment.

Every analysis records its original project, component and link arrays, including names and criticalities. Results reference snapshot IDs. History requests omit the large snapshot, and the detail route retrieves it. The API exposes no update method for reports. Individual reports and entire projects can be deleted.

## Authentication boundary

bcryptjs hashes passwords with cost 12. A signed HS256 JWT contains the user ID, issuer, issue time and expiry. Middleware verifies the signature, issuer and expiry and resolves the user. Cookies are HTTP-only, SameSite=Lax, and Secure with a __Host- prefix in production. Use HTTPS and the same site for the client and API. Logout clears the browser cookie. A separately copied token can still be valid until expiry.

Every browser write requires the custom X-CodeImpact header. Cross-origin JavaScript must pass preflight to set it. The server accepts a single configured origin, rejects mismatched origins and allows requests without an Origin header for clients such as Postman. Forms cannot set this header. This defense depends on the restricted origin policy. A script running inside a trusted page can still send requests. React renders user text as text and repository links use a restricted HTTPS pattern.

Strict Zod objects allow only defined fields. Object IDs are validated and request objects are never used directly as MongoDB query filters. The API sets Helmet headers, limits JSON to 1 MiB and rate-limits registration and login together per IP. Production deployments need a proxy configured for their actual network topology, shared rate limiting, monitoring, backups and a frontend content security policy.
