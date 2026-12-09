DO $$
BEGIN
  IF to_regclass('public.driver_attendance') IS NOT NULL
     AND to_regclass('public.attendance') IS NULL THEN
    ALTER TABLE public.driver_attendance RENAME TO attendance;
  END IF;
  IF to_regclass('public.driver_leaves') IS NOT NULL
     AND to_regclass('public.leaves') IS NULL THEN
    ALTER TABLE public.driver_leaves RENAME TO leaves;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS attendance (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  check_out_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT attendance_one_per_day UNIQUE (driver_id, attendance_date),
  CONSTRAINT attendance_checkout_after_checkin CHECK (check_out_at IS NULL OR check_out_at >= check_in_at),
  CONSTRAINT attendance_duration_nonnegative CHECK (duration_seconds IS NULL OR duration_seconds >= 0)
);

CREATE INDEX IF NOT EXISTS attendance_driver_date_idx
  ON attendance (driver_id, attendance_date DESC);

CREATE TABLE IF NOT EXISTS leaves (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  reviewer_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT leaves_valid_date_range CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS leaves_driver_created_idx
  ON leaves (driver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS leaves_pending_idx
  ON leaves (created_at ASC) WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS users_active_driver_mobile_digits_idx
  ON users (regexp_replace(mobile_number, '[^0-9]', '', 'g'))
  WHERE role = 'driver' AND status = 'active';

CREATE INDEX IF NOT EXISTS leaves_active_driver_date_overlap_idx
  ON leaves (driver_id, start_date, end_date)
  WHERE status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS leaves_start_created_idx
  ON leaves (start_date DESC, created_at DESC);
