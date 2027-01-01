-- LOKSATHI 002 — web platform. Additive to schema.sql; safe to re-run.
-- Existing Telegram/n8n queries keep working unchanged.

-- ---------- users: a citizen may arrive by web, Telegram, or both ----------
ALTER TABLE users ALTER COLUMN tg_chat_id DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,               -- SHA-256 of the cookie, never the cookie itself
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

-- ---------- documents ----------
-- status: declared (citizen says they hold it) | needs_verification | confirmed
ALTER TABLE documents ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'needs_verification';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS field_meta JSONB NOT NULL DEFAULT '{}';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS sha256 TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS mime TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS size_bytes INT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS original_name TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS issued_on DATE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS expires_on DATE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS warnings JSONB NOT NULL DEFAULT '[]';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS extraction_method TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS documents_user_sha_key ON documents (user_id, sha256) WHERE sha256 IS NOT NULL;
CREATE INDEX IF NOT EXISTS documents_user_idx ON documents (user_id);

-- ---------- applications ----------
ALTER TABLE applications ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS applied_on DATE;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS user_deadline DATE;  -- entered by the citizen, never presented as official
ALTER TABLE applications ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE applications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE INDEX IF NOT EXISTS applications_user_idx ON applications (user_id);
CREATE INDEX IF NOT EXISTS events_application_idx ON events (application_id, id);
CREATE INDEX IF NOT EXISTS events_user_idx ON events (user_id, id);

-- Same signature as before. Now also records the previous state and the owner.
CREATE OR REPLACE FUNCTION transition(p_app INT, p_state TEXT, p_deadline TIMESTAMPTZ, p_payload JSONB)
RETURNS VOID AS $$
DECLARE v_from TEXT; v_user INT;
BEGIN
  SELECT state, user_id INTO v_from, v_user FROM applications WHERE id = p_app FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'application % not found', p_app; END IF;
  UPDATE applications
     SET state = p_state,
         state_since = CASE WHEN state = p_state THEN state_since ELSE now() END,
         deadline_at = p_deadline, updated_at = now()
   WHERE id = p_app;
  INSERT INTO events (application_id, user_id, kind, payload)
  VALUES (p_app, v_user, 'transition',
          jsonb_build_object('from', v_from, 'to', p_state) || coalesce(p_payload, '{}'));
END;
$$ LANGUAGE plpgsql;

-- ---------- new entities ----------
CREATE TABLE IF NOT EXISTS user_schemes (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  saved BOOLEAN NOT NULL DEFAULT false,
  dismissed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, scheme_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dedupe_key TEXT NOT NULL,
  type TEXT NOT NULL,
  title JSONB NOT NULL,
  body JSONB NOT NULL,
  scheme_id TEXT REFERENCES schemes(id) ON DELETE CASCADE,
  application_id INT REFERENCES applications(id) ON DELETE CASCADE,
  deadline DATE,
  source_url TEXT,
  action JSONB,
  read_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, dedupe_key)
);

CREATE TABLE IF NOT EXISTS action_completions (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  done_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS rejection_cases (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id INT REFERENCES applications(id) ON DELETE SET NULL,
  scheme_id TEXT REFERENCES schemes(id),
  reason_text TEXT NOT NULL,
  analysis JSONB NOT NULL,
  draft TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rejection_cases_user_idx ON rejection_cases (user_id);

-- One row per automated re-check of an official page (history, never edits rules).
CREATE TABLE IF NOT EXISTS scheme_source_checks (
  id BIGSERIAL PRIMARY KEY,
  scheme_id TEXT NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT,
  status TEXT NOT NULL,                      -- matches | read | needs_review | unreachable
  content_hash TEXT,
  findings JSONB NOT NULL DEFAULT '{}',
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS source_checks_idx ON scheme_source_checks (scheme_id, url, id DESC);

CREATE TABLE IF NOT EXISTS agent_executions (
  id BIGSERIAL PRIMARY KEY,
  run_id UUID NOT NULL,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  agent TEXT NOT NULL,
  status TEXT NOT NULL,                      -- ok | error | timeout | denied
  attempts INT NOT NULL DEFAULT 1,
  latency_ms INT NOT NULL,
  model TEXT, tokens_in INT, tokens_out INT,
  detail JSONB NOT NULL DEFAULT '{}',        -- counts and ids only, never citizen data
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_exec_run_idx ON agent_executions (run_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  object TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_user_idx ON audit_logs (user_id, id DESC);

-- ---------- Supabase hardening ----------
-- Supabase publishes the public schema over REST. Without RLS, anyone holding the
-- project's anon key could read every citizen's row. No policies are defined, so only
-- the table owner (used by the backend and n8n) has access.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rejection_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheme_source_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
