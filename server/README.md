# LOKSATHI server

Docker Compose runs four containers: `web` (API and web app), `pdf`, `n8n` (Telegram bot) and `caddy` (HTTPS). Only Caddy is reachable from outside.

The web image is built and tested on GitHub for every pull request. The four containers have not been run together, so try them on a test server first.

## You need
- A server with Docker, for example from [`../infra/`](../infra/README.md)
- A Postgres or Supabase database
- Two hostnames pointing at the server: one for the web app, one for n8n

## Set up

1. Clone the repository on the server (the web image is built from its root).
2. Create the real settings. Both files are ignored by git.
   ```bash
   cd LOKSATHI/server && cp docker-compose.example.yml docker-compose.yml && cp Caddyfile.example Caddyfile
   ```
3. Fill in the database, hostnames and `DOCUMENT_ENCRYPTION_KEY`. Create the key and keep a copy somewhere safe, because documents cannot be read without it:
   ```bash
   openssl rand -hex 32
   ```
4. Supabase signs its certificate itself. Download it from the project's database settings, save it as `server/supabase-ca.crt`, and remove the `#` from the two marked lines in `docker-compose.yml`.
5. Start:
   ```bash
   docker compose up -d --build
   ```

The web container updates the database each time it starts.

## Check
- `https://YOUR_DOMAIN/api/health` answers `{"ok":true}`
- `https://YOUR_N8N_DOMAIN` shows the n8n login

## Look after
- Back up the database, the `loksathi_documents` volume and the encryption key.
- Leave `ENABLE_DEMO=false` on a public site unless you want visitors to create demo citizens.
- Pin `n8nio/n8n` to a version you have tested.

Next: [set up the Telegram workflows](../n8n_workflows/README.md).
