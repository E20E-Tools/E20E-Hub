# E20E-Hub architecture (www.e20e.tools)

State on 2026-12-03, after the move from Supabase to Neon. Sources: the code on `main` (9e1abc4 and later), the Vercel project `e20e-hub-main`, and the live Neon catalog (`pg_constraint`, `pg_attribute`).

## 🧭 Files in this folder

| File | What it is | Made with |
| --- | --- | --- |
| `editorial/system-architecture.html` / `.svg` / `.png` | Hand-drawn system architecture in the E20E-Hub style (shown in the admin Architecture tab) | diagram-design skill |
| `editorial/request-flow.html` / `.svg` / `.png` | Hand-drawn sequence of one data request | diagram-design skill |
| `editorial/database-overview.html` / `.svg` / `.png` | Hand-drawn database overview: main tables in eight areas | diagram-design skill |
| `system-architecture.png` / `.svg` / `.puml` | Containers and connections (C4) | diagrams skill, Kroki c4plantuml |
| `request-flow.png` / `.svg` / `.puml` | How one data request reaches Neon | diagrams skill, Kroki plantuml |
| `database-schema.svg` / `.dbml` | Database tables and real foreign keys | diagrams skill, Kroki dbml |
| `code-graph.html` | Interactive code graph: 424 files, 3,111 nodes, 10,183 edges, 91 communities | graphify skill (AST only, tests excluded) |
| `code-graph-report.md` | Graph report: core nodes, communities, cycles (none) | graphify skill |
| `complexity-hotspots.mmd` | Functions with cyclomatic complexity ≥ 25 | diagramming-code skill (trailmark 0.9.1) |
| `ARCHITECTURE.md` | This document, with Mermaid versions | markdown-mermaid-writing skill |

![System architecture](./editorial/system-architecture.svg)

The three `editorial/` diagrams are drawn by hand: the `.html` file is the source, and the `.svg` (with the Cairo font embedded) and `.png` are exported from it with the diagram-design skill. CI does not regenerate them, so redraw them when the architecture changes. The Kroki diagrams next to them are regenerated on every deploy.

## 🏗️ Components and connections

```mermaid
flowchart TB
    accTitle: E20E-Hub components and connections
    accDescr: Visitors and admins use the TanStack Start app on Vercel. Data calls go through the supabase-js adapter to the /api/selfhost API, which runs SQL on Neon under the caller's role. Server functions also call OpenAI, Turnstile and Resend. Vercel Cron triggers three jobs.

    visitor["👤 Visitor"]
    admin["🔐 Admin (2)"]

    subgraph vercel["Vercel project e20e-hub-main (functions in iad1)"]
        web["🌐 Web app<br/>TanStack Start + React, 31 routes"]
        fns["⚙️ Server functions<br/>27 modules, createServerFn"]
        shim["🔌 supabase-js adapter<br/>EAHUB_BACKEND=neon"]
        api["🛡️ /api/selfhost/*<br/>rest · auth · storage · realtime · health"]
        jobs["⏰ /api/public/jobs/*<br/>newsletter · daily-cleanup · semantic-index"]
    end

    neon[("🐘 Neon Postgres 18<br/>us-east-1, RLS")]
    openai["🤖 OpenAI API"]
    turnstile["🧱 Cloudflare Turnstile"]
    resend["✉️ Resend (not configured)"]
    cron["🕒 Vercel Cron"]
    supabase["💤 Supabase (standby)"]

    visitor -->|"pages, Archy, forms"| web
    admin -->|"/admin console"| web
    web -->|"server function calls"| fns
    web -->|"data, auth, files, realtime"| shim
    fns -->|"server client"| shim
    shim -->|"HTTPS + JWT"| api
    api -->|"SQL as request role"| neon
    fns -->|"direct SQL: newsletter, trials"| neon
    jobs -->|"cleanup, mail, index"| neon
    cron -->|"CRON_SECRET"| jobs
    fns -->|"chat + embeddings"| openai
    fns -->|"verify token"| turnstile
    fns -->|"send mail"| resend
    supabase -.->|"one-time copy"| neon

    classDef ext fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef core fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    class openai,turnstile,resend,cron,supabase ext
    class web,fns,shim,api,jobs core
    class neon data
```

| Part | Where in the code | Notes |
| --- | --- | --- |
| Routes and pages | `src/routes/*.tsx` (31) | Catalog, product pages, discover, compare, request, admin |
| Server functions | `src/lib/*.functions.ts` (27) | admin, catalog, assistant-chat, live-chat, requests, newsletter, semantic, journey… |
| Adapter (browser + server) | `src/selfhost/supabase-js` | Aliased in place of `@supabase/supabase-js` when the flag is set at build |
| Adapter API | `src/selfhost/neon`, `src/selfhost/server` | PostgREST-style compiler, JWT auth, files in Postgres, realtime by polling |
| Scheduled jobs | `src/routes/api/public/jobs/*` + `vercel.json` | Protected by `CRON_SECRET` |
| Setup and copy | `scripts/neon/setup.mjs`, `scripts/neon/copy-from-supabase.mjs` | Used for the move; re-runnable |

## 🔁 How a data request works

![How one data request reaches Neon](./editorial/request-flow.svg)

```mermaid
sequenceDiagram
    accTitle: Data request path to Neon
    accDescr: The browser calls the supabase-js adapter, which posts a query spec to /api/selfhost/rest. The server checks the token, compiles safe SQL and runs it on Neon under the caller's role, so RLS decides which rows come back.

    participant B as Browser
    participant S as supabase-js adapter
    participant R as /api/selfhost/rest
    participant N as Neon (RLS)

    B->>S: from("products").select().eq()
    S->>R: query spec + JWT (anon or admin)
    R->>R: verify token, rate limit, same-site check
    R->>N: BEGIN, SET LOCAL ROLE, claims, SELECT, COMMIT
    N-->>R: rows allowed by policies
    R-->>S: JSON
    S-->>B: { data, error }
```

Realtime (live chat) uses triggers that write `selfhost.realtime_changes`. The browser holds short SSE streams that poll every 2 seconds, and each changed row is read again under the subscriber's role.

## 🗄️ Database

Neon project `ea-hub-neon` (PostgreSQL 18, aws-us-east-1). Schemas: `public` (38 tables), `ea_trials` (2), `auth`, `storage`, `selfhost` (5). Only real foreign keys are drawn; most tables stand alone (settings, logs, counters).

![E20E-Hub database by area](./editorial/database-overview.svg)

```mermaid
erDiagram
    accTitle: E20E-Hub tables with foreign keys
    accDescr: Tables that have real foreign keys in the Neon database, grouped by requests and chat, newsletter and catalog, identity and files, and trials.

    AUTH_USERS ||--o{ USER_ROLES : "has role"
    STORAGE_BUCKETS ||--o{ STORAGE_OBJECTS : "holds"
    SUGGESTION_REQUESTS ||--o| REQUEST_IDENTITIES : "owned by visitor"
    SUGGESTION_REQUESTS ||--o{ REQUEST_REPLIES : "has replies"
    SUGGESTION_REQUESTS ||--o{ ARCHY_TOUR_VISITS : "raised from tour"
    LIVE_CHATS ||--o{ LIVE_CHAT_MESSAGES : "contains"
    LIVE_CHATS ||--o| LIVE_CHAT_RATINGS : "rated"
    LIVE_CHAT_MESSAGES ||--o{ LIVE_CHAT_MESSAGES : "reply to prompt"
    PRODUCTS ||--o| PRODUCT_REVIEWS : "reviewed on"
    PRODUCTS ||--o{ NEWSLETTER_LAUNCH_ALERTS : "announced"
    NEWSLETTER_MEMBERS ||--o{ NEWSLETTER_LAUNCH_ALERTS : "alerted"
    NEWSLETTER_MEMBERS ||--o{ NEWSLETTER_DELIVERIES : "received"
    NEWSLETTER_ISSUES ||--o{ NEWSLETTER_DELIVERIES : "sent as"
    TRIAL_INVITATIONS ||--o{ TRIAL_RESPONSES : "answered by"
```

Standalone tables (no foreign keys): `site_settings`, `ai_assistant_settings`, `contact_settings`, `faq_answers`, `affiliates`, `testimonials`, `support_offers`, `assistant_registrations`, `assistant_replies`, `archy_cases`, `archy_probe`, `archy_setting_events`, `archy_work_policy`, `semantic_documents`, `settings_versions`, `retention_policies`, `admin_activity`, `application_telemetry`, `rate_limit_events`, `site_visits`, `journey_aggregates`, `journey_event_receipts`, `newsletter_editorial`, `newsletter_updates`, and in `selfhost`: `object_bytes`, `realtime_changes`, `settings`, `alerts`, `backups`.

Full key columns: see `database-schema.dbml` and `database-schema.svg`.

## 🧩 Code structure (graph)

graphify grouped the 424 source files (tests excluded) into 91 communities. The largest: admin content editors (128 nodes), routes and API endpoints (115), transformation stage themes (97), semantic search and AI (80), Archy guide and assistant chat (75), admin server functions (73). Most connected: `useLanguage()` (180 edges), `Button` (177), `useAdminCopy()` (117). No import cycles were found. Open `code-graph.html` in a browser to explore.

Complexity hotspots from trailmark (cyclomatic complexity ≥ 25): `lib/requests.functions.ts` lambda (45), `SpecLayout` (43), `RequestPage` (42), `AssistantChat` (34), `LegacyDigitalStage` (32), `handleNeon` (30). Source: `complexity-hotspots.mmd`.

## ⚠️ Limits of these diagrams

- The architecture and request-flow diagrams are drawn by hand from the code and settings; edges in the code graph come only from the AST.
- trailmark found no TypeScript import edges, so its module map was empty; graphify's graph is used for structure instead.
- The code-curation steps of the code-graph skill (reading and describing each node) were not done; it is built for one subsystem at a time, not a whole app.
- Resend and the OpenAI key are shown as they are wired in code; in production, Resend is not configured yet.
