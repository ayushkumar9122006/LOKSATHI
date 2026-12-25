# LOKSATHI architecture

## What was kept and what is new

| Part | Origin |
|---|---|
| Postgres schema, scheme-as-config, `transition()` | Haq, extended by `db/migrations/002_web_platform.sql` |
| Eligibility engine | Haq, moved out of an n8n node, corrected, now shared |
| n8n workflows (Telegram) | Haq, bugs fixed. Files keep their `Haq_*` names so existing n8n installs can be matched up |
| Flask PDF service | Haq, now with Hindi fonts and a `/checklist` endpoint |
| Terraform, Compose, Caddy | Haq, extended and tightened |
| Web API, web app, document reading, agents, tests | New in LOKSATHI |

[`architecture.svg`](architecture.svg) shows the original Telegram deployment, which still works beside the web app.

## A request, step by step

```mermaid
sequenceDiagram
  participant C as Citizen
  participant W as Web app
  participant A as API
  participant R as Agents
  participant D as Postgres
  C->>W: question in Hindi or English
  W->>A: POST /api/assistant
  A->>A: session, same-origin header, rate limit, mask ID numbers
  A->>R: coordinator finds language, intent, scheme, facts
  R->>R: does this agent have permission for this data?
  R->>D: read schemes and permitted data
  R->>R: eligibility engine (no language model)
  R->>D: log agent, status, time (no message text)
  A-->>W: text, schemes, sources, next steps
```

## Code map

```
backend/src/engine/      eligibility rules: the only copy to edit
backend/src/services/    auth, profile, schemes, documents, applications, notifications, plan
backend/src/agents/      runtime (permissions, timeout, retry, log) and the agents
backend/src/routes/      public, account, citizen
backend/src/catalog.js   questions, document types, categories, statuses (Hindi and English)
backend/scripts/         migrate, sync-engine, check-sources
frontend/src/pages/      one file per area
db/                      schema, migration, scheme data
n8n_workflows/           Telegram bot
server/                  Dockerfile, Compose, Caddy, PDF service
e2e/                     browser test
```

## One engine, two channels

n8n code nodes cannot import files, so `npm run sync-engine` copies the engine into the Matcher workflow. Run it after every change to the engine, then import that workflow again. `npm test` fails if the two copies differ.

## Application states

```mermaid
stateDiagram-v2
  [*] --> Researching
  Researching --> Documents
  Documents --> Ready
  Ready --> Prepared: citizen reviews and approves
  Prepared --> Submitted: citizen confirms they submitted it
  Submitted --> UnderReview
  UnderReview --> InfoRequired
  InfoRequired --> UnderReview
  UnderReview --> Approved
  UnderReview --> Rejected
  Approved --> Disbursed
```

This is simplified; the exact moves are in `STATES_APP` in `catalog.js`. All changes go through `transition()`, which writes the history in the same transaction. "Submitted" is refused without the citizen's confirmation.

## Security

| Risk | Protection |
|---|---|
| Reading someone else's records | Every query includes the owner's id; a test tries every record route as another citizen |
| Stolen database | Scrypt passwords, hashed session tokens |
| Exposed files | Random names outside the web root, AES-256-GCM, sent only to the owner |
| Forged requests | SameSite cookie and a required header |
| Hostile documents | Type decided by content, size and page limits, output limited to known fields |
| Instructions hidden in pages, files or messages | They are only ever data: no agent can change rules, permissions or statuses because of text |
| Fetching internal addresses | Source checks allow only https on `gov.in` and `nic.in`, public IPs, and re-check every redirect |
| Supabase public API | Row level security on for every table with no public policies |
| Private data in logs | Errors log only the type and location |

Uploaded files are not scanned for viruses. Add a scanner before opening uploads to the public at scale.

## Outside services

| Service | Without it |
|---|---|
| Gemini | Local OCR and built-in language rules |
| PDF service | A clear message; the preparation stays saved |
| Government pages | Only `check-sources` uses them; it reports "unreachable" |
