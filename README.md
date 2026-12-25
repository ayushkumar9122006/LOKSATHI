# LOKSATHI

**Making public services easier for everyone.** सबके लिए आसान सरकारी सेवाएँ।

LOKSATHI helps people in Bihar find state and central government schemes, understand whether they may qualify, get their documents ready, and follow their application. It works in Hindi and English, on a phone or a computer.

It is an independent helper, not a government website. It never submits an application: the citizen always does that on the official portal or at the office.

![Dashboard](docs/screenshots/dashboard.png)

## 1. The problem

Many people miss benefits because the rules are scattered, the language is hard, a certificate is missing or too old, or a rejection is never explained. Someone who has a helper gets through; someone who does not often gives up.

## 2. Features

- **Find schemes** by keyword, state, type of help, education, work and income, and compare up to four.
- **Check eligibility**, even without an account. Every condition is shown with its result and official source.
- **Recommendations** with a score you can read: 80 points for conditions met, 20 for documents in hand.
- **Documents**: upload a PDF or photo, check what was read, correct it, confirm it. Or just mark "I have this at home".
- **Readiness**: what is ready, missing, expired or still to be checked for each scheme.
- **Preparation**: review your details, then download a PDF checklist in Hindi or English.
- **Tracking**: status, history, notes, own deadlines and reminders. Statuses are what the citizen records, not live government data.
- **Rejection help**: explains the reason, compares it with your details and drafts a letter you can edit.
- **Assistant** in Hindi, Hinglish and English.
- **Action plan and notifications** based on your own applications and documents.
- **Telegram bot**: the original n8n workflows, fixed and using the same eligibility engine.

## 3. Architecture

```mermaid
flowchart LR
  W[Web app<br>React] --> A[LOKSATHI API<br>Express]
  T[Telegram] --> N[n8n<br>5 workflows]
  A --> D[(Postgres)]
  N --> D
  A --> P[PDF service<br>Flask]
  N --> P
  A --> F[(Encrypted files)]
  A -. only with permission .-> G[Gemini]
  N --> G
  E[Eligibility engine<br>one file] --> A
  E -- npm run sync-engine --> N
```

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Database: [db/README.md](db/README.md).

| Part | Technology |
|---|---|
| Web app | React 19, Vite, React Router, plain CSS |
| API | Node.js, Express 5, `pg` |
| Document reading | Tesseract.js (English, Hindi), PDF.js, optional Gemini |
| PDF | Flask, ReportLab, HarfBuzz for Hindi |
| Data | Postgres or Supabase |
| Telegram bot | n8n, Gemini |
| Hosting files | Docker Compose, Caddy, Terraform (AWS) |

## 4. Agents

Each agent has one job, a list of data it may read, a time limit and a log entry. Logs never contain message or document text.

| Agent | Job | Needs permission for |
|---|---|---|
| Coordinator | Works out the language, intent and scheme, then calls the others | – |
| Scheme research | Reads the scheme list; re-checks official pages | – |
| Eligibility | Runs the rule engine | – |
| Citizen profile | Loads saved answers | profile |
| Document | Reads and classifies documents, readiness | documents |
| Application preparation | Finds gaps, builds the plan | profile, documents, applications |
| Application tracking | Lists applications | applications |
| Rejection analysis | Matches a reason with rules and evidence | profile, documents, applications |

The language model never decides eligibility and never supplies scheme facts.

## 5. Scheme data

Schemes are rows in the database, not code. Each says how far it can be trusted:

| Label | Schemes | Meaning |
|---|---|---|
| `official_extract` | 13 | Written from search extracts of official pages, linked in the app. **A person should still open those pages and confirm.** |
| `unverified` | 11 | Not confirmed, including the 10 remaining rows from Haq. Never shown as "you may be eligible". |

A deadline is shown only when a person has verified it; at present none are. After you confirm a scheme, set its `verification.status` to `verified`. `npm run check-sources` re-reads the linked pages and flags differences for review. It never edits rules.

## 6. Eligibility engine

`backend/src/engine/eligibility.js` is plain, deterministic code. Each rule passes, fails or is unknown, and unknown never counts as a pass.

- **You may be eligible**: every rule we can check passes.
- **More information needed**: nothing fails, but an answer is missing.
- **Does not match known conditions**: a rule fails.
- **Eligibility cannot be confirmed**: the scheme or one of its deciding rules is not confirmed.

## 7. Document reading

The file's content decides its type, not its name. Text PDFs are read directly; photos and scans go through OCR on your own server. Gemini is used only if a key is set, the citizen agreed, and local reading was weak. Nothing counts as ready until the citizen confirms it. Only the last four Aadhaar digits are ever kept as a field.

An uploaded file itself is stored as it is, so the app suggests "I have this at home" for identity papers.

## 8. Install

You need Node.js 22, Python 3.10+ and Postgres 14+.

```bash
git clone https://github.com/ayushkumar9122006/LOKSATHI.git
cd LOKSATHI
createdb loksathi
cp backend/.env.example backend/.env
(cd backend && npm ci)
(cd frontend && npm ci && npm run build)
python3 -m venv .venv && .venv/bin/pip install -r server/pdf_service/requirements.txt
```

## 9. Configure

Edit `backend/.env`. Every setting is explained in [`backend/.env.example`](backend/.env.example).

| Setting | Needed? |
|---|---|
| `DATABASE_URL` | Always |
| `DOCUMENT_ENCRYPTION_KEY` | In production. Create with `openssl rand -hex 32` and back it up |
| `PDF_SERVICE_URL` | Default `http://localhost:3200` |
| `GEMINI_API_KEY` | Optional |
| `ENABLE_DEMO` | `true` shows "Try a demo" with a made-up citizen |

## 10. Run

Create or update the database:

```bash
cd backend && node --env-file=.env scripts/migrate.js
```

Start the PDF service (first terminal):

```bash
cd server/pdf_service && ../../.venv/bin/gunicorn -b 127.0.0.1:3200 app:app
```

Start LOKSATHI (second terminal), then open http://localhost:8000:

```bash
cd backend && node --env-file=.env src/server.js
```

While changing the interface, also run `npm run dev` in `frontend/`. To deploy, see [server/README.md](server/README.md). For the bot, see [n8n_workflows/README.md](n8n_workflows/README.md).

## 11. Test

The API tests create and delete their own databases, so the Postgres user needs permission to do that.

```bash
cd backend && TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres npm test
```

```bash
cd server/pdf_service && ../../.venv/bin/pip install pytest pypdf && ../../.venv/bin/python -m pytest
```

The browser test needs Playwright and LOKSATHI running with `ENABLE_DEMO=true`:

```bash
node e2e/demo.mjs
```

## 12. Screenshots

| | |
|---|---|
| ![Recommendations](docs/screenshots/recommendations.png) | ![Scheme](docs/screenshots/scheme.png) |
| ![Document check](docs/screenshots/document.png) | ![Preparation](docs/screenshots/prepare.png) |
| ![Tracking](docs/screenshots/tracking.png) | ![Assistant in Hindi](docs/screenshots/assistant.png) |

[Example PDF checklist](docs/screenshots/checklist.pdf) (made-up person)

## 13. Known limitations

- Scheme facts need a human check against the official pages (see section 5). The list is small.
- No connection to any government portal: no submission, no live status.
- Reminders appear inside the app. There is no SMS, email or push.
- Web and Telegram accounts are separate.
- No password reset yet, because no email service is set up.
- Rate limits are kept in memory, so they suit a single server.
- OCR struggles with handwriting and blurred photos.
- Not tested live: Gemini, Telegram, a running n8n, Supabase, AWS and the Docker images.

## 14. What could come next

Human verification of every scheme, more Bihar schemes, password reset, SMS or WhatsApp reminders, linking Telegram with a web account, DigiLocker, voice input, more languages.

## 15. Safety and privacy

Passwords and session tokens are stored hashed, files are encrypted, and every record is checked against its owner. Citizens choose what the assistant may read, can download their data and can delete everything. LOKSATHI does not bypass CAPTCHA, OTP or logins, does not invent reference numbers, and does not send grievances. Report a security problem privately to the repository owner.

## 16. Credits and license

LOKSATHI is built on **Haq**, a Telegram welfare bot by the Haq Contributors: its scheme-as-configuration database, application state machine, n8n workflows, PDF service, Terraform files and the first version of the eligibility engine. The [original README](docs/HAQ_ORIGINAL_README.md), [product document](docs/PRODUCT.md) and [build guide](docs/BUILD_GUIDE.md) are kept.

MIT License, copyright (c) 2026 Haq Contributors: see [LICENSE](LICENSE). Noto Sans Devanagari is under the [SIL Open Font License](server/pdf_service/fonts/OFL.txt); Mukta (via Fontsource) is also under the OFL.
