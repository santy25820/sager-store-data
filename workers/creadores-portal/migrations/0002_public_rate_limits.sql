-- Short-window throttling for public password-recovery requests.
-- Only a keyed hash of the normalized email is retained; never store raw email here.
CREATE TABLE IF NOT EXISTS creator_public_rate_limits (
  email_key TEXT PRIMARY KEY,
  window_started_at TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_creator_public_rate_limits_updated
  ON creator_public_rate_limits(updated_at);
