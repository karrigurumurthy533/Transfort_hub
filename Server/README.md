# TransfortHub Server

TypeScript Express 5 REST API backed by PostgreSQL. Requires Node.js 18 or newer and PostgreSQL.

## Setup

1. From this directory, install dependencies with `npm install`.
2. Update `.env` with your local PostgreSQL credentials. `.env.example` documents settings; `.env` is ignored by Git.
3. Create the database named by `DB_NAME` (default: `transforthub`).
4. Apply migrations with `npm run migrate`.
5. Start the API with `npm run dev` or build and run with `npm run build` followed by `npm start`.

The API listens on port `8000` by default. Health check: `GET http://localhost:8000/api/health`.

The SQL migrations create the users/session schema, error logs, services table, and upload metadata. Run `npm run migrate` to apply them.

## Structure

- `app.ts`, `server.ts`: Express configuration and HTTP lifecycle
- `middlewares/`, `utils/`: shared request/error helpers
- `config/db.ts`: PostgreSQL connection pool
- `migrations/`: ordered creation-only SQL migration files
- `scripts/`: TypeScript migration command
## User APIs

All user endpoints are mounted under `/api/v1/user`:

- `POST /project-managers`: Admin-only. Send `full_name`, `email`, and optionally `gender`, `mobile_number`, and `full_address`. The server generates a PRO user code and temporary password, then emails the password to the entered address.
- `POST /unit-managers`: Admin or Project Manager. Send `full_name`, `email`, and optionally `gender`, `mobile_number`, `full_address`, and up to four `document_proofs` (Aadhaar, PAN, or other supporting files). The server generates a UM user code and temporary password, then emails the password to the entered address.
- `POST /change-password`: Authenticated. Send `current_password` and `new_password` to change your password.
- `POST /password-reset/request`: Send `email` to request a 30-minute password reset link. The response does not reveal whether the email belongs to an account.
- `POST /password-reset/confirm`: Send `token` and `new_password` from the reset link to set a new password.
- `POST /signup`: Creates an account with `full_name`, `email`, `password`, and `role` (`Admin`, `PM`, `UM`, or `Driver`).
- `POST /api/v1/driver/register`: Public driver onboarding using `multipart/form-data`. Send text fields `full_name`, `email`, `mobile_number`, `gender`, `date_of_birth` (`YYYY-MM-DD`), and `full_address`, plus file fields `profile_photo`, `aadhaar`, `pan`, and `vehicle_rc`. The endpoint queues document bytes in PostgreSQL and responds before Cloudinary uploads finish; a background worker uploads them with retries into Cloudinary and records metadata in `uploads`. Each file can be up to 5 MB, and the four files combined can be up to 20 MB. Bank details are not accepted or stored by this endpoint.
- `GET /api/v1/driver/documentUploadStatus`: Authenticated Driver endpoint returning `processing`, `complete`, or `incomplete` plus uploaded and total document counts.
- Driver onboarding and profile documents, plus manager proof documents, are stored in Cloudinary. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`; the `uploads` table stores each driver's secure URL and Cloudinary public ID for later replacement/deletion.
- `POST /api/v1/driver/auth/request-otp`: Send `mobile_number` as JSON to begin driver sign-in. In development, SMS is not connected and the response includes preview code `111111`.
- `POST /api/v1/driver/auth/verify-otp`: Send `mobile_number` and the six-digit `otp` as JSON to complete driver sign-in. A successful response includes a bearer `access_token`. These development preview endpoints return `503` outside `NODE_ENV=development` until an SMS provider is configured.
- `PATCH /api/v1/driver/updateDriverProfile`: Authenticated Driver profile update. Send `Authorization: Bearer <access_token>` and any subset of `full_name`, `email`, `mobile_number`, `gender`, `date_of_birth` (`YYYY-MM-DD`), or `full_address`. Use `multipart/form-data` to replace any of `profile_photo`, `aadhaar`, `pan`, or `vehicle_rc`; replacement files are queued in PostgreSQL, uploaded to Cloudinary in the background, and replace the previous asset only after upload succeeds.
- Driver attendance endpoints require `Authorization: Bearer <access_token>` and have no request body. `POST /api/v1/driver/checkInDriver` records the server timestamp for today in Asia/Kolkata; it returns `punctuality_status` as `on_time` through 9:15 AM (assuming a 9:00 AM shift start with 15 minutes' grace), otherwise `late`. Lateness is split into `hours_late` and `minutes_late`: below 60 minutes, `minutes_late` contains the delay; after 60 minutes, it returns whole hours and remaining minutes (for example, 75 minutes gives 1 hour and 15 minutes). A second check-in that day returns `409`. `POST /api/v1/driver/checkOutDriver` stamps the end time and returns `duration_seconds`; it returns `409` if the driver has not checked in or already checked out. `GET /api/v1/driver/getDriverAttendanceHistory?from=2026-12-01&to=2026-12-31` returns records (up to 366) for that date range; either date can be omitted. Attendance records are stored in `attendance`, one per driver per India-local date.
- Driver leave requests require `Authorization: Bearer <access_token>`. `POST /api/v1/driver/applyForLeave` accepts JSON `{ "start_date": "2026-12-10", "end_date": "2026-12-11", "reason": "Personal leave" }`; the dates are inclusive and use `YYYY-MM-DD`. A successful application has status `pending`. Overlapping pending or approved requests are rejected with `409`. All roles use the same `GET /api/v1/driver/getLeaves` endpoint: a driver sees only their own requests, while an admin, Project Manager, or Unit Manager sees requests across drivers. Optionally filter with `?status=pending`, `?status=approved`, or `?status=rejected`; omit `status` to get all statuses. Admins, Project Managers, and Unit Managers can use `PATCH /api/v1/driver/reviewLeave/:leaveId` with JSON `{ "status": "approved", "reviewer_note": "Optional note" }` to approve or reject (`status` can be `approved` or `rejected`). Since driver-to-manager assignment is not configured, these manager roles can review all driver leave requests. Requests are stored in `leaves`.
- `POST /signin`: Send `email` and `password`; the response includes a bearer access token.
- `POST /signout`: Send `Authorization: Bearer <access_token>` to revoke the active session.

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `.env` for manager credentials and password reset emails. Use port `465` with `SMTP_SECURE=true`, or port `587` with `SMTP_SECURE=false` (STARTTLS). `npm run smtp:check` checks TCP reachability without authenticating or sending email. Render Free web services block outbound SMTP on ports 465 and 587; use a paid instance or an HTTPS email API if SMTP egress is blocked. Set `WEB_APP_URL` to the frontend origin used in reset links. Run `npm run migrate` to create the password reset token table. A signed-in Admin bearer token is required to create Project Managers; Admin or Project Manager credentials can create Unit Managers.

