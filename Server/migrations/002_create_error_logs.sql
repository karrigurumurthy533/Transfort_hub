CREATE TABLE IF NOT EXISTS error_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id VARCHAR(64),
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  method VARCHAR(12),
  request_path TEXT,
  status_code INTEGER NOT NULL CHECK (status_code BETWEEN 400 AND 599),
  message TEXT NOT NULL,
  stack_trace TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS error_logs_created_at_idx ON error_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS error_logs_status_code_idx ON error_logs (status_code);
CREATE INDEX IF NOT EXISTS error_logs_user_id_idx ON error_logs (user_id);
