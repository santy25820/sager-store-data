PRAGMA foreign_keys = ON;

-- Sager Store Creator Portal: account security schema.
-- Passwords are PBKDF2 hashes; invite/session/reset tokens are SHA-256 hashes only.

CREATE TABLE IF NOT EXISTS creator_accounts (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('invited', 'active', 'suspended')),
  password_hash TEXT,
  password_salt TEXT,
  password_iterations INTEGER,
  created_at TEXT NOT NULL,
  activated_at TEXT,
  password_changed_at TEXT,
  last_login_at TEXT,
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  FOREIGN KEY (creator_id) REFERENCES creator_accounts(id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE IF NOT EXISTS creator_invitations (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  recipient_email TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  revoked_at TEXT,
  request_id TEXT NOT NULL UNIQUE,
  requested_by TEXT NOT NULL,
  FOREIGN KEY (creator_id) REFERENCES creator_accounts(id)
);

CREATE TABLE IF NOT EXISTS creator_sessions (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY (creator_id) REFERENCES creator_accounts(id)
);

CREATE TABLE IF NOT EXISTS creator_password_resets (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  revoked_at TEXT,
  request_id TEXT NOT NULL UNIQUE,
  FOREIGN KEY (creator_id) REFERENCES creator_accounts(id)
);

CREATE TABLE IF NOT EXISTS creator_security_events (
  id TEXT PRIMARY KEY,
  creator_id TEXT,
  event_type TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('creator', 'admin', 'system')),
  detail TEXT,
  FOREIGN KEY (creator_id) REFERENCES creator_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_creator_invitations_creator ON creator_invitations(creator_id, created_at);
CREATE INDEX IF NOT EXISTS idx_creator_sessions_creator ON creator_sessions(creator_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_creator_resets_creator ON creator_password_resets(creator_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_creator_security_events_creator ON creator_security_events(creator_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_creator_accounts_status ON creator_accounts(status);
