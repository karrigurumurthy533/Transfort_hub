# TransfortHub Server

TypeScript Express 5 REST API backed by PostgreSQL. Requires Node.js 18 or newer and PostgreSQL.

## Setup

1. From this directory, install dependencies with `npm install`.
2. Update `.env` with your local PostgreSQL credentials. `.env.example` documents settings; `.env` is ignored by Git.
3. Create the database named by `DB_NAME` (default: `transforthub`).
4. Apply migrations with `npm run migrate`.
5. Start the API with `npm run dev` or build and run with `npm run build` followed by `npm start`.

The API listens on port `8000` by default. Health check: `GET http://localhost:8000/api/health`.

The creation-only SQL migrations create the users/session schema, error logs, and services table. Run `npm run migrate` to apply them.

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
- `POST /signin`: Send `email` and `password`; the response includes a bearer access token.
- `POST /signout`: Send `Authorization: Bearer <access_token>` to revoke the active session.

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `.env` for manager credentials and password reset emails. Use port `465` with `SMTP_SECURE=true`, or port `587` with `SMTP_SECURE=false` (STARTTLS). `npm run smtp:check` checks TCP reachability without authenticating or sending email. Render Free web services block outbound SMTP on ports 465 and 587; use a paid instance or an HTTPS email API if SMTP egress is blocked. Set `WEB_APP_URL` to the frontend origin used in reset links. Run `npm run migrate` to create the password reset token table. A signed-in Admin bearer token is required to create Project Managers; Admin or Project Manager credentials can create Unit Managers.
