CREATE TABLE IF NOT EXISTS uploads (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type VARCHAR(32) NOT NULL,
  file_name TEXT NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS uploads_user_id_idx ON uploads (user_id);

INSERT INTO uploads (user_id, document_type, file_name, mime_type, storage_path)
SELECT u.id, proof.doc->>'document_type', COALESCE(proof.doc->>'file_name', 'document'),
       COALESCE(proof.doc->>'mime_type', 'application/octet-stream'), proof.doc->>'storage_path'
FROM users u
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(u.document_proofs) = 'array' THEN u.document_proofs ELSE '[]'::jsonb END
) AS proof(doc)
WHERE u.role = 'driver' AND proof.doc ? 'storage_path'
ON CONFLICT (storage_path) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'profile_photo'
  ) THEN
    INSERT INTO uploads (user_id, document_type, file_name, mime_type, storage_path)
    SELECT u.id, 'profile_photo',
           regexp_replace(u.profile_photo, '^.*/', ''),
           CASE WHEN lower(u.profile_photo) LIKE '%.png' THEN 'image/png' ELSE 'image/jpeg' END,
           u.profile_photo
    FROM users u
    WHERE u.role = 'driver' AND u.profile_photo LIKE 'uploads/drivers/%'
    ON CONFLICT (storage_path) DO NOTHING;

    ALTER TABLE users DROP COLUMN profile_photo;
  END IF;
END $$;

UPDATE users SET document_proofs = '[]'::jsonb WHERE role = 'driver';

ALTER TABLE uploads ADD COLUMN IF NOT EXISTS cloudinary_public_id TEXT;

CREATE TABLE IF NOT EXISTS driver_upload_jobs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type VARCHAR(32) NOT NULL,
  file_name TEXT NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  file_data BYTEA NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing')),
  attempts INTEGER NOT NULL DEFAULT 0,
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS driver_upload_jobs_ready_idx
  ON driver_upload_jobs (available_at, id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS driver_upload_jobs_user_document_created_idx
  ON driver_upload_jobs (user_id, document_type, created_at, id);

ALTER TABLE driver_upload_jobs
  DROP CONSTRAINT IF EXISTS driver_upload_jobs_user_id_document_type_key;
