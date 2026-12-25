# LOKSATHI database

One Postgres (or Supabase) database serves the web app and the Telegram bot. Uploaded files are not in it: they are encrypted on the API server's disk.

## Apply

```bash
cd backend && node --env-file=.env scripts/migrate.js
```

This is safe to run again and also upgrades an existing Haq database. It applies, in order:

1. `schema.sql`: the original tables and `transition()` (skipped if they exist)
2. `migrations/002_web_platform.sql`: accounts, documents, notifications and the rest; adds only
3. `scheme_seed_pack.sql`: the original Haq schemes (skipped if any scheme exists)
4. `scheme_seed_bihar_central.sql`: Bihar and central schemes with sources; runs again when the file changes, and marks the remaining original rows `unverified`

`demo_helpers.sql` is only for trying the Telegram bot. Never run it on real data.

The seed file overwrites the schemes it contains when it changes, so record a verified scheme in that file, not only in the database.

## Tables

| Table | Purpose |
|---|---|
| `users` | One row per web account or Telegram user. `profile` is a JSONB blob filled progressively. |
| `documents` | Data read from documents, how sure we are, and a private file reference. Aadhaar as last 4 digits only. |
| `schemes` | Versioned scheme configs (eligibility, required docs, SLAs, appeal route) — the scalability engine. |
| `applications` | An application is a state machine: `discovered → eligible → docs_pending → ready → submitting → awaiting_otp → submitted → acknowledged → under_review → approved → disbursed`. |
| `events` | Append-only log of every agent action — debugging, legal proof, and the user-facing audit timeline. |
| `sessions` | Login sessions; only a hash of the token |
| `user_schemes` | Saved and hidden schemes |
| `notifications` | One row per fact, so reminders are never repeated |
| `action_completions` | Ticked steps of the action plan |
| `rejection_cases` | Rejection text, analysis and the citizen's draft |
| `scheme_source_checks` | Results of re-reading official pages |
| `agent_executions` | Agent, result, time and tokens; no content |
| `audit_logs` | Who viewed, changed or deleted what |
| `loksathi_migrations` | Files already applied |

Row level security is on for every table and no public policy exists, so Supabase's public API cannot read them.

## The `transition()` function
Every state change to an application goes through `transition(app_id, new_state, deadline, payload)` so that an event is logged atomically. Never `UPDATE` an application directly; always call `transition()`.

## Scheme config (original example)
```json
{
  "id": "rj_widow_pension",
  "version": 1,
  "name": {"en": "Widow Pension (Rajasthan)", "hi": "विधवा पेंशन (राजस्थान)"},
  "benefit": {"type": "monthly_cash", "amount_inr": 1500},
  "effort_score": 2,
  "eligibility": {
    "all": [
      {"field": "gender", "op": "eq", "value": "female"},
      {"field": "marital_status", "op": "eq", "value": "widowed"},
      {"field": "age", "op": "gte", "value": 18},
      {"field": "annual_income", "op": "lte", "value": 48000},
      {"field": "state", "op": "eq", "value": "RJ"}
    ]
  },
  "required_docs": [...],
  "execution": {"tier2_recipe": null, "tier3_template": "templates/rj_widow_pension.pdf"},
  "slas": {"acknowledge_days": 7, "decision_days": 45},
  "appeal": {"route": "cpgrams", "grievance_dept": "..."}
}
```

Adding scheme #500 is one INSERT, not a code deploy.

New schemes also use:

| Key | Meaning |
|---|---|
| `verification` | `status` (`verified`, `official_extract`, `unverified`), `last_verified`, `notes` |
| `sources` | Official page titles and addresses |
| `eligibility` rule `label` | The condition in Hindi and English |
| `eligibility` rule `confirmed: false` | Shown to the citizen but never used to decide |
| `manual_conditions` | Conditions the citizen must check personally |
| `deadline` | Shown only with `verified: true`, `date` and `source_url` |
| `source_expectations` | Patterns `check-sources` looks for on the official pages |
