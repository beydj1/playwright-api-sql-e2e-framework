-- Optional bootstrap script for local dockerized SQL testing.
-- Runtime migrations are still handled in scripts/start-test-stack.js.
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
