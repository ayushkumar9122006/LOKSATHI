# Contributing to LOKSATHI

Thank you for helping. You do not need to write code: checking scheme details against official pages is the most useful thing anyone can do right now.

## Check or add a scheme

1. Find the official page on a `gov.in` or `nic.in` site. News sites, blogs and videos are not enough.
2. Edit `db/scheme_seed_bihar_central.sql`, or open a "Scheme correction" issue and we will do it.
3. Put the page in `sources`, and today's date in `verification.last_verified`.
4. Set `verification.status`:
   - `verified`: you opened the official page yourself and every rule, amount and document matches it
   - `official_extract`: taken from an extract of an official page, still to be confirmed
   - `unverified`: anything else
5. If you cannot confirm one rule, give it `"confirmed": false`. Never guess an amount, limit or date.

The format is explained in [db/README.md](db/README.md).

## Improve the Hindi

Text sits beside its English version, as `{ en: '…', hi: '…' }`. Use everyday words that are easy to read aloud, and avoid official jargon.

## Change the code

1. Fork the repository and create a branch.
2. Set it up with [sections 8 to 10 of the README](README.md#8-install).
3. Make one focused change, with a test.
4. Run the [tests](README.md#11-test).
5. Open a pull request. The same tests run there automatically.

| To change | Look in |
|---|---|
| Eligibility rules logic | `backend/src/engine/eligibility.js`, then run `npm run sync-engine` |
| Questions, document types, statuses | `backend/src/catalog.js` |
| What the assistant understands | `backend/src/agents/understand.js` |
| Pages | `frontend/src/pages/` |
| Telegram bot | `n8n_workflows/` |
| PDF checklist | `server/pdf_service/app.py` |

After a visible change, update the pictures while LOKSATHI runs in demo mode:

```bash
SHOTS=docs/screenshots node e2e/demo.mjs && node e2e/screenshots.mjs
```

## Rules we do not bend

- The language model never decides eligibility and never supplies scheme facts.
- An unknown answer is never treated as a yes.
- We never submit to a government portal, and never get around a CAPTCHA, OTP or login.
- We never invent reference numbers, approvals, deadlines or amounts.
- Every query for a citizen's data includes that citizen's id.
- No real person's data in issues, tests or screenshots.

Please be kind and patient; see the [code of conduct](CODE_OF_CONDUCT.md). Contributions are shared under the [MIT License](LICENSE).
